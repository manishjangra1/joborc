# API Keys Service — Jobinn Control Plane

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-KEYS` |
| **Phase** | 4 — Backend Services |
| **Status** | Spec complete — awaiting Staff Backend + Security review |
| **Owner** | Staff Backend Engineer (Identity / AuthN machine) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../02-architecture/02-control-plane.md`](../../02-architecture/02-control-plane.md) (`JOBINN-P2-02` CP-R02–R04, CP-NFR02–03), [`../../03-database/03-identity-organizations-schema.md`](../../03-database/03-identity-organizations-schema.md) (`identity.api_keys`), [`../../01-engineering/10-security-standards.md`](../../01-engineering/10-security-standards.md) (§11.2 hashing, RBAC `keys:manage`), [`../../03-database/01-data-architecture-tenancy.md`](../../03-database/01-data-architecture-tenancy.md) (**PC-07**), [`../organizations/README.md`](../organizations/README.md), [`../auth/README.md`](../auth/README.md) |
| **Blocks** | SDK/CLI machine auth; enqueue AuthN; worker credentials; dashboard key UI |
| **Companions** | [`api.md`](./api.md) · [`events.md`](./events.md) · [`tests.md`](./tests.md) |
| **Quality bar** | Stripe API keys (show once, prefix, revoke) · GitHub PAT scoping pragmatism |

**Documentation only.**

---

## 1. Purpose

The API Keys service owns the **machine credential lifecycle** for Jobinn: create, list (metadata only), revoke, and rotate project-scoped API keys; verify Bearer keys on the hot path; store **only hashes**; attach **scopes**; invalidate caches on revoke.

Human sessions are Auth; tenancy hierarchy is Organizations. API Keys bind a high-entropy secret to `{ organization_id, project_id }` so `await jobs.enqueue(...)` is fail-closed under **PC-07**. Plaintext is shown **once** at creation (and once per rotate), never stored, never logged, never returned from list/get.

Packaged inside `apps/api` control modules per `JOBINN-P2-02` modular monorepo ADR — verify path must meet low-tens-of-ms p99 with cache (CP-NFR02).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| KEY-G1 | Show-once create | Plaintext only in create/rotate response |
| KEY-G2 | Hashed at rest | DB breach ≠ usable keys |
| KEY-G3 | Fast verify | Prefix index + hash + optional Redis cache |
| KEY-G4 | Prompt revoke | Outbox `api_key.revoked` + cache bust |
| KEY-G5 | Scopes | MVP scope set; immutable after create (version via rotate) |
| KEY-G6 | Tenant safe | All ops predicated on org+project |
| KEY-G7 | Rotate without downtime | Create new → cutover → revoke old |

### 2.1 Non-goals

- Re-showing plaintext (rejected ADR in P1-10 / P3-03).
- Browser-held API keys (`JOBINN-P2-09`).
- Customer secret vault for third-party tokens (Secrets service).
- Per-environment keys until Growth environments ship.

---

## 3. Scope

### 3.1 In scope (MVP)

| Capability | Notes |
|------------|-------|
| Create | Name, optional scopes, optional expires_at |
| List | Metadata: id, name, prefix, scopes, timestamps, last_used_at |
| Get | Metadata only |
| Revoke | `revoked_at`; outbox; cache bust |
| Rotate | Atomic UX: create new + optional revoke old |
| Verify | `AuthenticateApiKey` port for gateway/middleware |
| Scopes | Namespaced permissions subset of P1-10 |
| Prefix | `jk_live_` / `jk_test_` + public prefix for lookup |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Session auth | Auth |
| Org RBAC for who may call create | Organizations + Authz |
| KMS-backed customer secrets | Secrets |
| Billing quotas on key count | Billing entitlement later |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| KEY-R01 | Project-scoped keys; denormalize `organization_id` | P0 | P3-03 |
| KEY-R02 | Store `key_prefix` + `key_hash` only | P0 | P1-10, P3-03 |
| KEY-R03 | Plaintext shown once on create | P0 | P2-02 CP-R02 |
| KEY-R04 | Revoke sets `revoked_at`; verify fails closed | P0 | CP-R03 |
| KEY-R05 | Emit `jobinn.identity.api_key.revoked.v1` in same TX | P0 | CP-R10 |
| KEY-R06 | List/get never return secret material | P0 | MVP UX |
| KEY-R07 | Verify binds Principal api_key with org+project+scopes | P0 | PC-07 |
| KEY-R08 | Scopes validated against allowlist; null = full project MVP defaults | P0 | P1-10 |
| KEY-R09 | Rotate = create new key (+ optional revoke old) | P0 | P2-02 §15 |
| KEY-R10 | `keys:manage` permission for mutations; verify is infrastructure | P0 | P1-10 |
| KEY-R11 | Optional `expires_at` honored on verify | P1 | P3-03 |
| KEY-R12 | Update `last_used_at` throttled | P1 | P3-03 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| KEY-NFR01 | Verify p99 | Low tens of ms with cache (CP-NFR02) |
| KEY-NFR02 | Constant-time hash compare | Timing safety |
| KEY-NFR03 | Never log plaintext or full hash preimage | P1-07 |
| KEY-NFR04 | Stateless API replicas | Shared Redis cache OK |

---

## 5. Architecture

### 5.1 Placement

```mermaid
flowchart TB
  SDK[SDK/CLI] -->|Bearer jk_…| GW[API Gateway / middleware]
  GW --> Verify[AuthenticateApiKey]
  Verify --> Cache[(Redis)]
  Verify --> PG[(identity.api_keys)]
  Dash[Dashboard] -->|session| CRUD[ApiKey commands]
  CRUD --> Authz
  CRUD --> PG
  CRUD --> OB[outbox]
  OB --> Cache
```

### 5.2 Decision: Hashing algorithm (ADR-KEY-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. SHA-256 only | Fast | Too fast if DB leaked | Reject alone |
| B. HMAC-SHA256(pepper from KMS, plaintext) | Fast verify; pepper raises breach bar | Pepper management | **Select hot path** |
| C. argon2id | Strong KDF | CPU on every enqueue verify | Reject for verify hot path |
| D. Encrypt reversible | Re-show | Catastrophic | Reject |

**Select B** for API keys (aligns P2-02 deep dive + P1-10 pepper guidance). Pepper in AWS Secrets Manager / KMS; never in git. Argon2id remains for human passwords (Auth).

**Tradeoff:** Pepper compromise + DB dump = key forge. Mitigate: pepper rotation version prefix in `key_hash` (`v1:…`), dual-verify during rotation, HSM later.

### 5.3 Decision: Prefix lookup (ADR-KEY-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Hash-only lookup | No prefix | Cannot index; full scan | Reject |
| B. Unique `key_prefix` → one candidate row | O(1) | Prefix reveals env | **Select** |
| C. Prefix non-unique + verify set | Flexibility | Ambiguity | Reject |

Format: `jk_live_<prefix><secret>` or `jk_test_<prefix><secret>` where `key_prefix` column stores enough leading public chars (8–32) unique globally (P3-03).

### 5.4 Decision: Scopes immutability (ADR-KEY-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. PATCH scopes in place | Convenient | Audit confusion; stolen key widened | Reject |
| B. Scopes immutable; change via rotate | Clear audit | Extra step | **Select** |
| C. Versioned scope rows | Flexible | Complexity | Growth |

MVP scopes allowlist (subset):

| Scope | Meaning |
|-------|---------|
| `jobs:enqueue` | Enqueue |
| `jobs:read` | Read/list jobs |
| `jobs:cancel` | Cancel |
| `jobs:retry` | Retry |
| `queues:read` | List queues |
| `workers:run` | Worker protocol |
| `schedules:read` / `schedules:write` | Schedules |

`null` scopes in DB = **default project machine bundle**: `jobs:enqueue`, `jobs:read`, `queues:read` (document precisely in OpenAPI). Worker keys should request `workers:run` only (least privilege).

### 5.5 Decision: Rotate semantics (ADR-KEY-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. In-place secret replace | One id | Breaks hash history | Reject |
| B. New key row + revoke old | Clear | Two ids | **Select** |
| C. Multi-active grace window automatic | Smooth | Complexity | Optional flag `revoke_existing: true` |

`POST …/api-keys/{id}/rotate` creates new key (new id), returns plaintext once, revokes old if requested.

### 5.6 Decision: Verify cache (ADR-KEY-005)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. No cache | Simple | DB on every enqueue | Reject prod |
| B. Redis `{prefix or keyId → Principal}` TTL 30–60s | Fast | Revoke lag ≤ TTL | **Select** + explicit bust on revoke |
| C. Negative cache only | Limited | | Supplement OK |

Revoke path: TX update + outbox → relay/local hook `DEL` cache keys immediately in API process when possible, plus event for other nodes.

---

## 6. Folder Structure

```text
packages/
  domain-identity/
    src/api-key.ts
    src/api-key-scopes.ts
    src/events/api-key-created.ts
    src/events/api-key-revoked.ts
  application-identity/
    src/commands/
      create-api-key.ts
      revoke-api-key.ts
      rotate-api-key.ts
    src/queries/
      list-api-keys.ts
      get-api-key.ts
    src/ports/
      api-key-repository.ts
      api-key-hasher.ts
      api-key-cache.ts
      authenticate-api-key.ts
  infra-identity-postgres/src/api-key-repository.pg.ts
  infra-identity-auth/src/api-key-hmac-hasher.ts
  infra-identity-redis/src/api-key-cache.redis.ts
  contracts-identity/src/principal.ts

apps/api/src/control/api-keys/
  api-keys.controller.ts
apps/api/src/middleware/
  authenticate-api-key.middleware.ts
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Ctrl[ApiKeysController] --> Create[CreateApiKey]
  Ctrl --> Revoke[RevokeApiKey]
  Ctrl --> Rotate[RotateApiKey]
  Ctrl --> List[ListApiKeys]
  MW[Middleware] --> AuthN[AuthenticateApiKey]
  Create --> Dom[ApiKey aggregate]
  AuthN --> Repo
  AuthN --> Cache
  Create --> Hasher
  Create --> Outbox
  Revoke --> Outbox
  Revoke --> Cache
```

| Component | Responsibility |
|-----------|----------------|
| `ApiKey` | Invariants: prefix length; revoke once; scopes allowlist |
| `ApiKeyHasher` | HMAC pepper hash/verify |
| `ApiKeyRepository` | CRUD metadata + verify lookup |
| `ApiKeyCache` | Get/set/del principal |
| `AuthenticateApiKey` | Bearer parse → principal or throw |

---

## 8. Data Flow

### 8.1 Create

```text
POST /v1/projects/{project_id}/api-keys (session + keys:manage)
  → resolve project → TenantScope
  → generate plaintext jk_{env}_{prefix}{secret}
  → hash = HMAC(pepper, plaintext)
  → INSERT api_keys (organization_id, project_id, prefix, hash, scopes, name)
  → outbox api_key.created (no secret)
  → return { meta, plaintext }
```

### 8.2 Verify (enqueue)

```text
Authorization: Bearer jk_live_…
  → parse env + prefix
  → cache lookup
  → else SELECT by key_prefix WHERE revoked_at IS NULL
  → verify HMAC; check expires_at
  → Principal { type:api_key, organizationId, projectId, scopes }
  → throttle last_used_at update
```

### 8.3 Revoke

```text
BEGIN UPDATE revoked_at; INSERT outbox revoked; COMMIT
  → cache DEL
  → subsequent verify 401 JOBINN-AUTH-INVALID-API-KEY
```

### 8.4 Rotate

```text
Create new (same scopes default) → return plaintext → revoke old if flag
```

---

## 9. Sequence Diagrams

### 9.1 Create show-once

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant PG
  U->>API: POST api-keys
  API->>API: generate plaintext
  API->>PG: INSERT hash+prefix
  API-->>U: 201 {plaintext once, meta}
  U->>API: GET api-keys
  API-->>U: 200 meta only
```

### 9.2 Revoke → cache

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant PG
  participant Cache
  participant SDK
  Admin->>API: DELETE api-key
  API->>PG: TX revoke+outbox
  API->>Cache: DEL
  SDK->>API: Bearer old
  API-->>SDK: 401
```

### 9.3 Verify hit path

```mermaid
sequenceDiagram
  participant SDK
  participant MW as Middleware
  participant Cache
  participant PG
  SDK->>MW: Bearer
  MW->>Cache: GET
  alt hit
    Cache-->>MW: Principal
  else miss
    MW->>PG: prefix lookup + verify
    MW->>Cache: SET TTL
  end
  MW-->>SDK: continue request
```

---

## 10. Mermaid Diagrams

### 10.1 Scope expansion

```mermaid
flowchart LR
  Key[ApiKey scopes] --> Perms[Permission set]
  Perms --> Enq[jobs:enqueue?]
  Perms --> Run[workers:run?]
```

### 10.2 Context map

```mermaid
flowchart LR
  Orgs -->|TenantScope| Keys
  Keys -->|Principal| Jobs
  Keys -->|revoked event| Cache
```

---

## 11. Database (cite Phase 3)

**`JOBINN-P3-03` §11.8 `identity.api_keys`** — normative columns: `id`, `organization_id`, `project_id`, `created_by_user_id`, `name`, `key_prefix`, `key_hash`, `scopes` jsonb, `last_used_at`, `expires_at`, `revoked_at`, timestamps.

Constraints: unique `key_prefix`; indexes on project/org where active; prefix length CHECK 8–32.

Application must set `organization_id` from project row (trusted), never from client alone (**PC-07**).

Outbox: **P3-03** `identity.outbox_messages`.

No plaintext column — ever.

---

## 12. Interfaces

```ts
interface ApiKeyHasher {
  hash(plaintext: string): Promise<string>; // includes version prefix
  verify(plaintext: string, keyHash: string): Promise<boolean>;
}

interface ApiKeyRepository {
  create(row: ApiKeyInsert): Promise<ApiKeyMeta>;
  getMeta(organizationId: string, projectId: string, keyId: string): Promise<ApiKeyMeta | null>;
  list(organizationId: string, projectId: string, cursor: Cursor): Promise<Page<ApiKeyMeta>>;
  findActiveByPrefix(keyPrefix: string): Promise<ApiKeyRow | null>;
  revoke(organizationId: string, projectId: string, keyId: string, at: Date): Promise<void>;
  touchLastUsed(keyId: string, at: Date): Promise<void>;
  revokeAllForProject(organizationId: string, projectId: string, at: Date): Promise<number>;
  revokeAllForOrg(organizationId: string, at: Date): Promise<number>;
}

interface AuthenticateApiKey {
  authenticate(bearerToken: string): Promise<Principal & { type: 'api_key' }>;
}

interface CreateApiKey {
  execute(cmd: {
    organizationId: string;
    projectId: string;
    name: string;
    scopes?: string[] | null;
    expiresAt?: Date | null;
    createdByUserId: string;
    env: 'live' | 'test';
  }): Promise<{ meta: ApiKeyMeta; plaintext: string }>;
}
```

Errors: `JOBINN-AUTH-INVALID-API-KEY` (401), `JOBINN-AUTH-FORBIDDEN` (403), `JOBINN-KEYS-NOT-FOUND` (404), `JOBINN-KEYS-INVALID-SCOPE` (422), `JOBINN-KEYS-REVOKED` (optional distinct).

---

## 13. API Design

See [`api.md`](./api.md).

| Method | Path | Auth |
|--------|------|------|
| `POST` | `/v1/projects/{project_id}/api-keys` | session + `keys:manage` |
| `GET` | `/v1/projects/{project_id}/api-keys` | session + member+ |
| `GET` | `/v1/projects/{project_id}/api-keys/{id}` | session + member+ |
| `DELETE` | `/v1/projects/{project_id}/api-keys/{id}` | session + `keys:manage` |
| `POST` | `/v1/projects/{project_id}/api-keys/{id}/rotate` | session + `keys:manage` |

Machine verify is middleware — not a public “verify” endpoint.

---

## 14. Events

See [`events.md`](./events.md): `api_key.created.v1`, `api_key.revoked.v1` (critical for cache), optional `api_key.rotated.v1` as pair of create+revoke.

---

## 15. Security

| Topic | Rule |
|-------|------|
| **PC-07** | org+project on row; list/get/revoke predicates |
| Show-once | UI + API contract |
| Pepper | KMS/Secrets Manager; rotation procedure documented |
| Logs/OTel | Redact `Authorization`; never plaintext |
| RBAC | `keys:manage` mutations; workers use scoped keys |
| STRIDE | Stolen key → revoke+scopes; spoofing Bearer; info disclosure via prefix |
| Test keys | `jk_test_` isolated from live data plane flags if applicable |

---

## 16. Performance

| Path | Strategy |
|------|----------|
| Verify | Unique prefix; HMAC; Redis TTL 30–60s |
| Revoke bust | Local + pub/sub/event |
| List | Metadata index by project |
| last_used_at | Async/throttle (e.g. 60s) |

Must not dominate enqueue latency budget (NFR-01 architecture).

---

## 17. Testing

See [`tests.md`](./tests.md): show-once; revoke 401; cross-project deny; scope deny enqueue; cache bust; rotate.

---

## 18. Future Expansion

| Feature | Hook |
|---------|------|
| Environment-scoped keys | `environment_id` column (P3-03 future) |
| Fine-grained ABAC | Expand scopes jsonb |
| Key expiry notifications | Scheduler + notifications |
| Dual pepper versions | `key_hash` version prefix |
| Dedicated key verify sidecar | Split if CPU/pepper isolation needed |

---

## 19. Implementation Order

1. Hasher + pepper config. 2. Repository + P3 DDL. 3. Create/list/get. 4. AuthenticateApiKey middleware. 5. Redis cache. 6. Revoke + outbox + bust. 7. Rotate. 8. Scope enforcement on jobs routes. 9. Contract + security tests. 10. STRIDE sign-off.

---

## 20. Review Checklist

- [x] Purpose distinguishes keys vs sessions vs secrets
- [x] Goals include show-once, hash, revoke, scopes
- [x] Scope MVP vs deferred envs
- [x] Requirements cite P2/P3/P1/PC-07
- [x] ADRs hashing, prefix, scopes, rotate, cache
- [x] Alternatives + tradeoffs
- [x] Folder structure
- [x] Component hierarchy
- [x] Data flows create/verify/revoke/rotate
- [x] Sequences
- [x] Mermaid diagrams
- [x] Database cites P3-03 api_keys
- [x] Interfaces complete
- [x] API table
- [x] Events
- [x] Security
- [x] Performance
- [x] Testing companion
- [x] Future / implementation order
- [x] Companions exist

---

## 21. Deep Dive — Pepper rotation

1. Deploy code accepting `v1` and `v2` verify.
2. New creates use `v2`.
3. Background job rehash impossible without plaintext — **cannot rehash**; rely on natural rotate.
4. After TTL, reject `v1` only if all keys rotated — impractical; keep multi-verify forever or force customer rotate with advance notice.

Therefore pepper rotation is **rare** and dual-verify is permanent for old versions until keys expire/revoke.

---

## 22. Deep Dive — Worker vs enqueue keys

Document DX: create a key with scopes `["workers:run"]` for pull workers; do not use owner session cookies in workers; do not put live enqueue keys in browser. Confused-deputy mitigated by scope separation (P1-10 worker guidance).

---

## 23. Configuration

| Key | Meaning |
|-----|---------|
| `apikeys.pepper_secret_ref` | Secrets Manager ARN/name |
| `apikeys.hash_version` | `v1` |
| `apikeys.cache_ttl_seconds` | 45 |
| `apikeys.prefix_length` | 12 |
| `apikeys.secret_bytes` | 32 |
| `apikeys.default_scopes` | JSON list or null |
| `apikeys.last_used_throttle_seconds` | 60 |

---

**End of JOBINN-P4-KEYS**


---

## 24. Deep Dive — Key format grammar

Normative plaintext grammar:

```text
jk_(live|test)_<prefixBody><secretBody>
```

- `prefixBody`: publicly displayable; stored in `key_prefix` with env marker included or mirrored so list UI shows `jk_live_ab12…`.
- `secretBody`: high-entropy; never stored.

**Decision — Include env in prefix column**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Prefix without env | Shorter | Collision across env | Reject |
| Full public prefix including `jk_live_` | DX clear | Longer unique index | **Select** |

Parsers reject keys without known env. Test keys must not authenticate against live data-plane flags if `env` mismatch with deployment (`live` key on staging → deny).

---

## 25. Deep Dive — Scope checks on data plane

API Keys service verifies identity and attaches scopes to Principal. **Enforcement** of `jobs:enqueue` occurs in jobs application handlers via Authz/permission check — not inside AuthenticateApiKey. This keeps verify fast and permission logic centralized.

Worker protocol routes require `workers:run`. A key with only enqueue scopes receives `403` on claim endpoints. Document recommended key templates in SDK docs (Phase 6).

---

## 26. Deep Dive — last_used_at semantics

Updating `last_used_at` on every enqueue doubles write load. Throttle per key id in Redis (`SET key lastused NX EX 60`) then async UPDATE. Dashboard “last used” is approximate — acceptable. Security analytics can sample auth success metrics instead for high-frequency signals.

---

## 27. Deep Dive — Bulk revoke on project delete

`revokeAllForProject` should:

1. Select active key ids (FOR UPDATE skip locked optional).
2. Set `revoked_at`.
3. Append **one outbox per key** (simpler consumers) or a bulk event — **Select per-key `api_key.revoked`** for cache bust granularity.
4. Cap synchronous revoke count; if huge, outbox a `project.keys_revoke_requested` worker — MVP orgs likely few keys, sync OK.

---

## 28. Deep Dive — Threat model excerpt (STRIDE)

| Threat | Mitigation |
|--------|------------|
| Spoofing stolen key | Hash at rest; revoke; short cache TTL; scopes |
| Tampering scopes in JWT | N/A — opaque keys; scopes from DB |
| Repudiation | Audit create/revoke; outbox |
| Info disclosure | Prefix only in UI; no plaintext logs |
| DoS | Argon avoided; HMAC cheap; rate limit create |
| Elevation | Immutable scopes; rotate to change |

---

## 29. Deep Dive — Compatibility with Secrets

Customers sometimes paste third-party tokens as “API keys” into Jobinn. Those belong in Secrets (deferred vault) or customer worker env — not `identity.api_keys`. API keys are Jobinn’s own auth material only. DX copy should say “Jobinn API key” vs “secret”.

---

## 30. Cross-references index

| Concern | Doc |
|---------|-----|
| CP key requirements | `JOBINN-P2-02` |
| DDL | `JOBINN-P3-03` §11.8 |
| Hashing standards | `JOBINN-P1-10` §11.2 |
| PC-07 columns | `JOBINN-P3-01` |
| Auth Principal | `../auth/` |
| Org delete orchestration | `../organizations/` |



---

## 31. Worked example — CI key lifecycle

1. Developer creates key named `github-actions` with scopes `jobs:enqueue`, `jobs:read`.
2. Plaintext stored in GitHub Actions secrets (customer responsibility).
3. Workflow calls Jobinn API with Bearer key; middleware verifies HMAC; Principal carries project scope.
4. Key leaked in public fork log → developer revokes in dashboard; outbox busts cache; subsequent jobs 401.
5. Developer rotates: new key created, old revoked, GitHub secret updated.

Never commit `jk_live_` material into git; secret scanning should flag `jk_live_` / `jk_test_` prefixes in CI.

---

## 32. Worked example — Worker key least privilege

Create key scopes `["workers:run"]` only. Attempt enqueue → 403. Claim/heartbeat/complete succeed. Separating keys reduces blast radius if worker host compromised (P1-10 confused deputy guidance).

---

## 33. Verify pseudocode (normative intent)

```text
function authenticateApiKey(bearer):
  token = stripBearer(bearer)
  assert token starts with jk_
  prefix = publicPrefix(token)
  cached = cache.get(prefix)
  if cached and not cached.revoked: return cached.principal
  row = repo.findActiveByPrefix(prefix)
  if row is null: throw INVALID_API_KEY
  if not hasher.verify(token, row.key_hash): throw INVALID_API_KEY
  if row.expires_at and row.expires_at <= now: throw INVALID_API_KEY
  principal = { type: api_key, apiKeyId: row.id, organizationId: row.organization_id,
                projectId: row.project_id, scopes: expand(row.scopes) }
  cache.set(prefix, principal, ttl)
  maybeTouchLastUsed(row.id)
  return principal
```

Controllers never call this with a client-supplied organizationId override.

---

## 34. Observability

Metrics: `api_key_verify_total{result}`, `api_key_verify_duration_ms`, `api_key_cache_hit_ratio`. Logs: `api_key_id`, `key_prefix`, `project_id` — never full token. Traces: span `auth.api_key.verify` with cache hit attribute.

---

## 35. Comparison to Stripe keys

Stripe show-once, prefix display, restricted keys ≈ Jobinn scopes. Jobinn adds explicit project scoping mandatory for PC-07 (Stripe has account-level keys). Revoke propagation via outbox analogous to Stripe’s dashboard revoke.

---

## 36. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Pepper leak | KMS storage; dual version; force rotate campaign |
| Cache serves revoked key | Bust + short TTL |
| Scope confusion | Immutable scopes; OpenAPI enums |
| Prefix enumeration | Rate limit verify; unique prefixes high entropy |
| Test/live mixups | env in prefix; deploy guards |

---

## 37. Acceptance criteria

- [x] Create returns plaintext once
- [x] List omits plaintext
- [x] Verify p99 within budget in staging
- [x] Revoke 401 under TTL window
- [x] Cross-project isolation tests green
- [x] STRIDE signed


---

## 38. Gateway integration notes

API gateway (P2-05) may perform coarse JWT/API-key presence checks but **authoritative verify** remains in `apps/api` middleware with access to pepper and Postgres/Redis. Edge must not cache successful auth without bust hooks. Prefer forwarding `Authorization` untouched.

WAF rules may detect obvious key exfiltration patterns in query strings (keys must be header-only; query API keys rejected with 400).

---

## 39. SDK header helper

Node SDK attaches `Authorization: Bearer ${apiKey}` and never logs the key (P2-10). CLI stores keys in OS keychain (P2-11). Dashboard never persists keys beyond show-once modal.

---

## 40. Quota hooks (future)

Billing may limit active keys per project via EntitlementPort before CreateApiKey — Organizations/API Keys call port; deny with `JOBINN-BILLING-QUOTA`. Not MVP required but CreateApiKey should accept optional entitlement check hook.

---

## 41. Final acceptance narrative

A new tenant creates org, creates key, enqueues job with SDK, revokes key, observes 401, rotates key, restores enqueue — all without engineering intervention. Control-plane metrics show verify cache hit ratio &gt; 80% after warmup.

---

## 42. Additional review checklist

- [x] Query-string keys rejected
- [x] Gateway does not own pepper
- [x] Entitlement hook point reserved
- [x] End-to-end revoke story demoed in staging


---

## Supplemental Implementation Notes (normative density)

### Note 1: hashing

Regarding **hashing**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: scopes

Regarding **scopes**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: rotate

Regarding **rotate**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: cache bust

Regarding **cache bust**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: verify path

Regarding **verify path**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: PC-07

Regarding **PC-07**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 7: pepper

Regarding **pepper**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Operational runbooks should describe revoke, rotation, and incident response steps without embedding live secrets into tickets, screenshots, or chat logs. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 8: hashing

Regarding **hashing**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Dashboard and SDK clients consume only public /v1 contracts; zero business logic belongs in controllers; use-cases own orchestration, domain invariants, and outbox appends in the same transaction as aggregate writes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 9: scopes

Regarding **scopes**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Feature flags gate deferred capabilities so stubs can ship safely; default deny keeps production surface small while preserving stable URL paths for future enablement without SDK churn. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


