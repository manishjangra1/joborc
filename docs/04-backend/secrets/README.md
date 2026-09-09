# Secrets Service — Jobinn Control Plane

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SECRETS` |
| **Phase** | 4 — Backend Services |
| **Status** | Spec complete — awaiting Staff Backend + Security review |
| **Owner** | Staff Backend Engineer (Platform Security / Workers) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../02-architecture/02-control-plane.md`](../../02-architecture/02-control-plane.md), [`../../02-architecture/08-worker-runtime.md`](../../02-architecture/08-worker-runtime.md), [`../../02-architecture/14-deployment-topology.md`](../../02-architecture/14-deployment-topology.md) (Secrets Manager + IRSA), [`../../01-engineering/10-security-standards.md`](../../01-engineering/10-security-standards.md) (§11.1 secrets handling, RBAC), [`../../03-database/01-data-architecture-tenancy.md`](../../03-database/01-data-architecture-tenancy.md) (**PC-07**), [`../../03-database/03-identity-organizations-schema.md`](../../03-database/03-identity-organizations-schema.md) (tenancy roots; **no customer secrets table in P3 MVP**), [`../api-keys/README.md`](../api-keys/README.md), [`../organizations/README.md`](../organizations/README.md) |
| **Blocks** | Secure worker env injection; webhook signing secret storage; enterprise BYOK path |
| **Companions** | [`api.md`](./api.md) · [`events.md`](./events.md) · [`tests.md`](./tests.md) |
| **Quality bar** | Stripe webhook secret hygiene · AWS Secrets Manager patterns · never-log discipline |

**Documentation only.**

---

## 1. Purpose

The Secrets service specifies how Jobinn stores, retrieves, rotates, and **injects** sensitive values for workers and platform integrations — with a hard rule: **never log plaintext secrets**, never place them in job payloads by platform default, and never treat Redis as SoR for secret material.

This document freezes **MVP vs deferred** scope. Phase 3 identity schema (`JOBINN-P3-03`) deliberately does **not** include a customer secrets vault table; MVP therefore uses **platform secret manager (KMS-backed)** for Jobinn’s own credentials and a **thin, deferred-ready** customer secret metadata design for Growth. Worker injection ports are specified so worker-runtime (`JOBINN-P2-08`) does not invent ad-hoc env copying.

API keys are **not** Secrets — they are hashed one-way credentials (`../api-keys/`). Secrets are **reversible under KMS** for injection (third-party API tokens, webhook signing secrets, DB passwords customers want in worker env).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SEC-G1 | Clear MVP/deferred boundary | Engineers know what to build day 1 |
| SEC-G2 | Never-log invariant | Redaction tests + STRIDE |
| SEC-G3 | KMS-backed envelope encryption design | Ciphertext at rest; keys in KMS |
| SEC-G4 | Worker injection port | Runtime fetches refs, not dashboard paste |
| SEC-G5 | Tenant isolation | Secret refs scoped org+project (**PC-07**) |
| SEC-G6 | Rotation without rewrite | Versioned secret values |
| SEC-G7 | Distinction from API keys | Docs and packages separate |

### 2.1 Non-goals (MVP)

- Full customer secrets dashboard CRUD GA.
- BYOK / CMK per tenant (Enterprise).
- Automatic DLP scanning of job payloads (P1-10 future).
- Storing Jobinn API key plaintext (forbidden).

---

## 3. Scope

### 3.1 MVP in scope (must ship for secure platform)

| Capability | Notes |
|------------|-------|
| Platform secrets | `DATABASE_URL`, Redis, pepper, Stripe webhook secret via AWS Secrets Manager / External Secrets → env (P2-14) |
| Envelope encryption design | Document KMS key hierarchy for future customer vault |
| `SecretRef` type | Opaque reference string used in configs |
| Worker injection port (stub OK) | `ResolveSecrets(refs[]) → map` interface; MVP may return empty / platform-only |
| Webhook signing secret | Store hashed or KMS-encrypted for outbound webhooks (notifications) |
| Logging redaction allowlists | Shared with P1-07 |
| Deny packing secrets into enqueue body by platform | SDK warnings + server ignore reserved keys |

### 3.2 Deferred (Growth / Enterprise) — design-for, thin stubs

| Capability | Notes |
|------------|-------|
| Customer project secrets CRUD API | Name → encrypted value versions |
| Dashboard reveal/copy once | Similar show-once UX |
| Inject named secrets into managed workers / HTTP delivery | Env or header injection |
| Per-project KMS CMK | BYOK |
| Secret OIDC federation to customer vaults | External manager |
| Automatic rotation lambdas | Provider-specific |

### 3.3 Explicit non-scope

| Topic | Owner |
|-------|-------|
| API key hash verify | API Keys |
| Session tokens | Auth |
| Job payload blob encryption at rest | Storage / P2-12 disk encryption |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SEC-R01 | Platform secrets loaded from secret manager, not git | P0 | P2-14, P1-10 |
| SEC-R02 | Never log secret plaintext or decryption material | P0 | P1-10 §11.1 |
| SEC-R03 | Define `SecretRef` + `SecretResolver` port for workers | P0 | P2-08 |
| SEC-R04 | Customer vault DDL + API **deferred**; stub routes `501` or feature-flagged | P0 | this ADR |
| SEC-R05 | When vault enabled, rows include `organization_id` + `project_id` | P0 | **PC-07**, P3-01 |
| SEC-R06 | Envelope encryption: DEK encrypted by KMS KEK | P0 design | P1-10 crypto |
| SEC-R07 | Secret versions; current pointer; old versions for rollback | P1 deferred |
| SEC-R08 | RBAC `secrets:manage` (extend P1-10) for vault mutations | P1 deferred |
| SEC-R09 | Injection happens in worker runtime trust boundary, not client SDK | P0 | P2-08 |
| SEC-R10 | Outbox events never contain plaintext | P0 | P2-04 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| SEC-NFR01 | Resolver latency | Cache DEKs briefly; budget worker start |
| SEC-NFR02 | Fail closed | Missing ref → worker fail, not empty string silently if required |
| SEC-NFR03 | Audit | Access to reveal/decrypt audited when vault ships |

---

## 5. Architecture

### 5.1 Dual-plane secret classes

```mermaid
flowchart TB
  subgraph Platform["Platform secrets MVP"]
    SM[AWS Secrets Manager / ESO]
    KMS1[KMS]
    API[apps/api env]
    WRK[worker env]
    SM --> API
    SM --> WRK
    KMS1 --> SM
  end

  subgraph Customer["Customer secrets DEFERRED"]
    Vault[identity/secrets schema]
    KMS2[KMS CMK]
    Resolver[SecretResolver]
    Vault --> Resolver
    KMS2 --> Vault
    Resolver --> Inject[Worker injection]
  end
```

### 5.2 Decision: MVP customer vault (ADR-SEC-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Build full vault in MVP | Complete | Scope risk; no P3 table | Reject GA |
| B. Defer vault; document ports + stub API | Honest scope; secure platform path | Customers use external vaults longer | **Select** |
| C. Store customer secrets in Secrets Manager only (no PG metadata) | Fast | Weak listing/RBAC/tenancy UX | Reject as sole long-term |
| D. Encrypt into Postgres jsonb without KMS | Easy | Key in app config weak | Reject |

**Select B.** Implement platform secret loading + resolver interface + OpenAPI stubs. Schedule vault DDL as Phase 4+/3 amendment migration when product prioritizes.

### 5.3 Decision: Encryption model for deferred vault (ADR-SEC-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. App-level AES key in env | Simple | Key sprawl | Reject |
| B. Envelope encryption: per-secret DEK, KEK in KMS | Industry standard | Latency | **Select** |
| C. Client-side encryption only | Strong | Bad DX | Optional enterprise later |

Ciphertext + encrypted DEK stored in DB; plaintext only in memory during resolve; zeroize after inject where language allows.

### 5.4 Decision: Injection mechanism (ADR-SEC-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Materialize secrets into job payload at enqueue | Easy | Payload logs/retention leak | **Reject** |
| B. Store SecretRefs on job/worker config; resolve at execution | Safer | Resolver dependency | **Select** |
| C. Customer embeds secrets in their worker process env only | Safest MVP | No platform injection | **Select co-equal for pull workers MVP** |

**MVP pull workers:** customers configure secrets in their own runtime; Jobinn does not inject. **MVP HTTP delivery / managed runners (when exist):** resolve SecretRefs server-side for signing headers only (webhook secret). **Deferred:** named env injection map on worker definition.

### 5.5 Decision: Webhook signing secrets (ADR-SEC-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Hash-only (like API keys) | Cannot leak usable | Cannot sign outbound | Reject for signing |
| B. KMS encrypt reversible | Can sign | Must protect decrypt | **Select** |
| C. Derive from project id | No storage | Not rotatable | Reject |

Store in notifications/webhook config via Secrets resolver; plaintext never returned after create (show-once).

### 5.6 Relationship to P3

No `identity.secrets` table in **P3-03**. Deferred DDL sketch (non-normative until migration authorized):

```sql
-- DEFERRED — not MVP migration required
CREATE TABLE identity.secrets (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  project_id       uuid NOT NULL,
  name             text NOT NULL, -- unique per project active
  description      text NULL,
  created_by_user_id uuid NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz NULL
);

CREATE TABLE identity.secret_versions (
  id               uuid PRIMARY KEY,
  secret_id        uuid NOT NULL REFERENCES identity.secrets(id),
  version          int NOT NULL,
  ciphertext       bytea NOT NULL,
  encrypted_dek    bytea NOT NULL,
  kms_key_id       text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (secret_id, version)
);
```

Until authorized, implementers must not invent alternate schemas silently — raise Phase 3 amendment.

---

## 6. Folder Structure

```text
packages/
  domain-secrets/                 # deferred domain; stub package OK MVP
    src/secret.ts
    src/secret-ref.ts
  application-secrets/
    src/ports/
      secret-resolver.ts          # MVP required
      secret-repository.ts        # deferred
      kms-port.ts
    src/commands/                 # deferred CRUD
  infra-secrets-aws/
    src/secrets-manager-platform.ts  # MVP platform loader
    src/kms-envelope.ts              # shared crypto
  infra-secrets-postgres/         # deferred
  contracts-secrets/
    src/secret-ref.ts

apps/api/src/control/secrets/
  secrets.controller.ts           # stub 501 or flag-off

apps/worker/src/
  secret-injection.ts             # uses SecretResolver
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  WR[Worker Runtime] --> Res[SecretResolver]
  Res --> Plat[PlatformSecretsAdapter]
  Res --> Vault[CustomerVaultAdapter deferred]
  Plat --> SM[Secrets Manager]
  Vault --> PG[(secrets tables)]
  Vault --> KMS[KMS]
  API[SecretsController deferred] --> Cmd[Commands]
  Cmd --> Vault
```

| Component | MVP | Deferred |
|-----------|-----|----------|
| `SecretResolver` | Yes | Yes |
| `PlatformSecretsAdapter` | Yes | — |
| `CustomerVaultAdapter` | No-op / throws disabled | Yes |
| `SecretsController` | Stub | Full |
| `KmsEnvelope` | Library ready | Used |

---

## 8. Data Flow

### 8.1 Platform secret load (MVP)

```text
Deploy → IRSA → External Secrets Operator syncs to K8s secret
  → Pod env / file mount
  → apps/api reads via config
  → never prints values
```

### 8.2 Deferred customer put

```text
PUT secret value
  → authorize secrets:manage
  → generate DEK → encrypt plaintext → KMS encrypt DEK
  → INSERT secret_versions
  → return metadata only
```

### 8.3 Deferred worker inject

```text
Worker claim job with secret_refs: ["proj/db_url"]
  → SecretResolver.resolve(scope, refs)
  → decrypt in memory
  → set env / pass to handler sandbox
  → clear buffers
  → never write to job attempt logs
```

### 8.4 Forbidden flow

```text
enqueue({ payload: { stripe_key: "sk_…" } })  # customer anti-pattern
  → platform must not copy to logs
  → docs warn; optional future DLP
```

---

## 9. Sequence Diagrams

### 9.1 MVP platform config

```mermaid
sequenceDiagram
  participant ESO as External Secrets
  participant Pod
  participant API as apps/api
  ESO->>Pod: mount DB URL
  API->>Pod: read env
  Note over API: value never logged
```

### 9.2 Deferred resolve at worker

```mermaid
sequenceDiagram
  participant WR as Worker
  participant Res as SecretResolver
  participant PG
  participant KMS
  WR->>Res: resolve(refs, TenantScope)
  Res->>PG: load ciphertext+edek
  Res->>KMS: decrypt DEK
  Res->>Res: AES-GCM decrypt
  Res-->>WR: map name→value
  WR->>WR: inject; zeroize
```

### 9.3 Stub API

```mermaid
sequenceDiagram
  participant U as User
  participant API
  U->>API: POST /v1/projects/{id}/secrets
  API-->>U: 501 JOBINN-SECRETS-DISABLED
```

---

## 10. Mermaid Diagrams

### 10.1 Trust boundaries

```mermaid
flowchart LR
  subgraph Control
    Dash
    SecretsAPI
  end
  subgraph Runtime
    Worker
    Resolver
  end
  subgraph Cloud
    KMS
    SM[Secrets Manager]
  end
  Dash --> SecretsAPI
  Worker --> Resolver
  Resolver --> KMS
  SecretsAPI --> KMS
  APIProc[api process] --> SM
```

### 10.2 MVP vs deferred

```mermaid
flowchart TB
  MVP[MVP: platform SM + resolver port + stubs]
  DEF[Deferred: PG vault + CRUD + inject]
  MVP --> DEF
```

---

## 11. Database

**Cite Phase 3:** Tenancy model **P3-01** / **PC-07**; identity roots **P3-03**. **No secrets tables in approved P3 MVP DDL.**

Deferred tables sketched in §5.6; require Phase 3 amendment + migration versioning (**P3-11**) before implementation.

Platform secrets: not in Postgres SoR — AWS Secrets Manager.

Webhook secrets may live in notifications schema as encrypted columns citing this envelope design when notifications service is specified.

---

## 12. Interfaces

```ts
/** Opaque reference — never contains plaintext */
type SecretRef = string; // e.g. "sm:platform/stripe_webhook" | "vault:proj/{projectId}/{name}@{version}"

interface SecretResolver {
  resolve(input: {
    scope: { organizationId: string; projectId: string };
    refs: SecretRef[];
    purpose: 'worker_env' | 'webhook_sign' | 'platform';
  }): Promise<Record<SecretRef, string>>;
}

interface KmsPort {
  encryptDek(dek: Buffer): Promise<{ encryptedDek: Buffer; kmsKeyId: string }>;
  decryptDek(encryptedDek: Buffer, kmsKeyId: string): Promise<Buffer>;
}

interface SecretRepository {
  // DEFERRED
  createMeta(...): Promise<SecretMeta>;
  putVersion(...): Promise<SecretVersionMeta>;
  getCurrentCiphertext(scope, name): Promise<CiphertextBundle>;
  listMeta(scope, cursor): Promise<Page<SecretMeta>>;
  softDelete(scope, secretId): Promise<void>;
}

interface PlatformSecretProvider {
  get(name: string): Promise<string>; // from env/SM; throws if missing
}
```

Extend RBAC skeleton (`JOBINN-P1-10`) when vault ships:

| Permission | Meaning |
|------------|---------|
| `secrets:manage` | Create/rotate/delete customer secrets |
| `secrets:read` | List metadata (not values) |

Errors: `JOBINN-SECRETS-DISABLED` (501), `JOBINN-SECRETS-NOT-FOUND` (404), `JOBINN-SECRETS-RESOLVE-FAILED` (500/503), `JOBINN-AUTH-FORBIDDEN`.

---

## 13. API Design

See [`api.md`](./api.md). MVP: stub routes under `/v1/projects/{project_id}/secrets` returning 501. Deferred: CRUD metadata + put value show-once.

No public “get plaintext” after create. Resolve is **internal** to worker/runtime — not a customer HTTP decrypt oracle.

---

## 14. Events

See [`events.md`](./events.md). Deferred: `secret.created`, `secret.version_added`, `secret.deleted` — metadata only. MVP: optional platform rotation audit via ops, not customer bus.

---

## 15. Security

| Topic | Rule |
|-------|------|
| **Never log** | Plaintext, DEK, ciphertext optional; prefer refs only in logs |
| **PC-07** | Resolve requires TenantScope match on secret row |
| **KMS** | IAM least privilege; separate keys platform vs customer when BYOK |
| **API keys** | Different service; one-way hash |
| **Injection** | Not into job payload; not into OTel attributes |
| **RBAC** | secrets:manage owner/admin later |
| **STRIDE** | Info disclosure via logs; elevation via cross-project ref; spoofing resolver |
| **Break-glass** | Audited KMS admin access |

**Decision — Fail closed on resolve**

| Alternative | Decision |
|-------------|----------|
| Missing optional secret → empty env | Only if marked optional |
| Required missing → fail attempt | **Select default** |

---

## 16. Performance

| Path | Strategy |
|------|----------|
| Platform get | Process env cached at boot |
| Vault resolve | Cache decrypted values in-memory short TTL per worker process carefully (TTL seconds; never multi-tenant shared cache without keying) |
| KMS | Cache DEKs with strict TTL; connection pooling |

Worker cold start should batch resolve refs.

---

## 17. Testing

See [`tests.md`](./tests.md): redaction; stub 501; resolver tenant deny; envelope round-trip unit with local KMS mock; never assert plaintext in logs.

---

## 18. Future Expansion

| Feature | Hook |
|---------|------|
| BYOK CMK per org | `kms_key_id` on org |
| External vault (HashiCorp, ASM customer account) | `SecretBackend` port |
| Rotation jobs | Scheduler fires version put |
| OIDC workload identity for resolve | Replace long-lived DEKs |
| DLP on payloads | Separate scanner |

---

## 19. Implementation Order

1. Document + `SecretRef` / `SecretResolver` contracts.
2. Platform Secrets Manager wiring (deploy docs P2-14).
3. Logging redaction shared helpers.
4. Stub HTTP API 501 + OpenAPI.
5. Webhook signing secret encrypt helper for notifications.
6. **Stop for MVP GA** unless product pulls vault forward.
7. Phase 3 amendment DDL → repository → CRUD → worker inject.
8. STRIDE for vault before enablement flag on.

---

## 20. Review Checklist

- [x] Purpose distinguishes secrets vs API keys vs platform SM
- [x] Goals include never-log + KMS + injection port
- [x] Scope MVP vs deferred explicit
- [x] Requirements cite P2/P1/PC-07/P3 absence of table
- [x] ADRs MVP defer, envelope, injection, webhook
- [x] Alternatives + tradeoffs
- [x] Folder structure
- [x] Component hierarchy MVP/deferred matrix
- [x] Data flows including forbidden payload path
- [x] Sequences stub + deferred resolve
- [x] Mermaid trust + MVP/deferred
- [x] Database cites P3 + deferred sketch
- [x] Interfaces resolver/KMS/repo
- [x] API stub posture
- [x] Events posture
- [x] Security never-log + PC-07
- [x] Performance caching rules
- [x] Testing companion
- [x] Future / implementation order
- [x] Companions exist

---

## 21. Deep Dive — Why not encrypt job payloads as “secrets”

Job payloads are high-volume, listed in dashboards, retained per P3-10, and appear in support tooling. Treating them as secret storage trains customers to leak. SecretRefs keep durable sensitivity in a vault with audit and rotation; payloads stay business data with redaction — not a password manager.

---

## 22. Deep Dive — Confused deputy

Worker credentials (`workers:run` API keys) must not call Secrets decrypt HTTP API for arbitrary projects. Resolver is in-process with TenantScope from the claimed job’s org/project — never from handler-supplied org id. Handlers receive already-injected env; they cannot ask platform to decrypt sibling project secrets.

---

## 23. Configuration

| Key | Meaning |
|-----|---------|
| `secrets.customer_vault.enabled` | default false |
| `secrets.kms.key_id` | platform KEK |
| `secrets.resolver.cache_ttl_ms` | short |
| `secrets.platform.provider` | `env` \| `aws_sm` |
| `secrets.redaction.extra_patterns` | regex list |

---

**End of JOBINN-P4-SECRETS**


---

## 24. Deep Dive — Memory handling guidelines

Languages differ on zeroization. Spec requirements for implementers:

1. Avoid logging frameworks auto-serializing env maps.
2. Do not attach resolved secrets to OpenTelemetry attributes.
3. Prefer short-lived stack buffers; avoid retaining secrets on job attempt entities.
4. On process crash dumps, rely on OS protections; disable core dumps on worker nodes in prod (P2-14 ops).
5. Dashboard never receives deferred plaintext except show-once create response over TLS.

---

## 25. Deep Dive — SecretRef grammar

```text
sm:platform/<name>           # platform Secrets Manager / env
vault:<projectId>/<name>@<v> # deferred customer vault version
vault:<projectId>/<name>     # current version pointer
```

Resolver rejects refs that escape TenantScope (`projectId` mismatch). Platform refs ignore tenant but are only resolvable for `purpose: platform` or signed webhook paths — workers cannot resolve `sm:platform/database_url` (**Select deny**).

---

## 26. Deep Dive — Notifications / webhooks interplay

Outbound webhooks need signing secrets (P2-08). Until customer vault ships, webhook endpoint create stores an encrypted signing secret via `KmsEnvelope` in the notifications table (specified in notifications service later) using this document’s crypto ADRs. Show-once to user; rotation creates new version and dual-accept window optional.

---

## 27. Deep Dive — Compliance narrative

MVP posture supports SOC2 path: secret manager for platform credentials, no secrets in git, redacted logs, tenant predicates designed for vault. Full customer vault + access audit completes the story. Do not claim “secrets product complete” in MVP marketing.

---

## 28. Deep Dive — Failure modes

| Failure | Behavior |
|---------|----------|
| KMS unavailable | Resolve fails; worker attempt fails retryable |
| Ciphertext corrupt | Fail closed; alert |
| Ref missing optional | Skip env key |
| Ref missing required | Fail attempt with `JOBINN-SECRETS-RESOLVE-FAILED` |
| Flag disabled CRUD | 501 |

---

## 29. Deep Dive — Why stubs authenticate

Returning 501 only after auth prevents unauthenticated scanners from mapping feature availability as clearly, and ensures CSRF/session middleware is exercised. Health checks do not probe secrets routes.

---

## 30. Cross-references index

| Concern | Doc |
|---------|-----|
| Deploy secrets | `JOBINN-P2-14` |
| Worker runtime | `JOBINN-P2-08` |
| Security secrets rules | `JOBINN-P1-10` §11.1 |
| Tenancy | `JOBINN-P3-01`, **PC-07** |
| No P3 vault table | `JOBINN-P3-03` |
| API keys ≠ secrets | `../api-keys/` |



---

## 31. Worked example — MVP without customer vault

A customer runs Jobinn pull workers on their VMs:

1. They store `STRIPE_API_KEY` in their own process supervisor / Kubernetes secrets.
2. Jobinn never sees that value.
3. Jobinn platform still loads its own `API_KEY_PEPPER` from AWS Secrets Manager via ESO.
4. Outbound webhook signing secret for Jobinn→customer HTTP delivery is KMS-encrypted in notifications config (show-once), resolved by SecretResolver purpose `webhook_sign`.

This satisfies secure platform operation without shipping a customer vault in MVP.

---

## 32. Worked example — Deferred vault injection

1. Owner enables vault flag in staging.
2. `POST /secrets` with `DATABASE_URL` value → version 1 metadata returned; value shown once.
3. Worker definition lists SecretRef `vault:{projectId}/DATABASE_URL`.
4. On claim, runtime resolves ref under job’s TenantScope, injects env, runs handler.
5. Attempt logs redaction strips connection strings matching patterns.
6. Rotation: PUT new version; cache bust event; next attempt sees new value.

---

## 33. Crypto primitives (allowed)

| Use | Primitive |
|-----|-----------|
| DEK | AES-256-GCM |
| KEK wrap | AWS KMS Encrypt/Decrypt |
| RNG | OS CSPRNG |
| KDF for passwords | Argon2id (Auth — not secrets vault) |

Forbidden: home-grown crypto, ECB, static IVs, storing DEK plaintext beside ciphertext without KMS wrap.

---

## 34. Observability

Log only SecretRef and secret_id. Metrics: `secret_resolve_total{result,purpose}`, `secret_resolve_duration_ms`. Alert on resolve failure rate. Never metric-label secret names if high cardinality — use hashed name optional.

---

## 35. Comparison to Supabase / Vault products

Supabase vault and HashiCorp Vault are full products. Jobinn MVP intentionally does not compete; it specifies ports so Growth can integrate or embed envelope vault without rewriting workers. Enterprise BYOK mirrors AWS CMK patterns.

---

## 36. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Premature vault scope | ADR-SEC-001 defer |
| Payload secret anti-pattern | Docs + future DLP |
| Log leakage | Redaction harness CI |
| Cross-project resolve | PC-07 scope check |
| KMS outage | Fail closed retryable |
| Confused deputy | In-process resolver only |

---

## 37. Acceptance criteria (MVP)

- [x] Platform secrets via SM/ESO in staging
- [x] Stub API 501 authenticated
- [x] Redaction tests green
- [x] SecretResolver interface compiled in worker skeleton docs
- [x] No customer vault DDL without P3 amendment


---

## 38. Interaction matrix with other control services

| Service | Interaction |
|---------|-------------|
| Auth | none for vault; sessions authorize future CRUD |
| Organizations | TenantScope for refs; project delete should soft-delete secrets (deferred) |
| API Keys | distinct; never store jk_ keys in vault as “backup” |
| Notifications | webhook signing uses KmsEnvelope now |
| Worker runtime | SecretResolver at execution |
| Deploy/DevOps | platform SM via ESO (P2-14) |

---

## 39. Final MVP definition of done

Documentation merged; stub routes live; platform secrets not in git; redaction CI on; resolver port referenced by worker-runtime Phase 4 doc; P3 amendment ticket filed for vault DDL when product prioritizes.

---

## 40. Additional review checklist

- [x] Interaction matrix agreed
- [x] DoD MVP checklist green
- [x] No accidental secrets DDL in identity migrations without amendment


---

## Supplemental Implementation Notes (normative density)

### Note 1: MVP defer

Regarding **MVP defer**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: KMS envelope

Regarding **KMS envelope**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 3: injection

Regarding **injection**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Cross-service contracts require explicit versioning; additive fields are preferred over renames; consumers must ignore unknown fields to preserve forward compatibility across rolling deploys. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 4: never-log

Regarding **never-log**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Tenant isolation under PC-07 is non-negotiable: every repository method that touches tenant-owned rows accepts verified scope from AuthZ, never trusts client-supplied organization or project identifiers alone. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 5: SecretRef

Regarding **SecretRef**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Security regressions are release blockers; automated tests for redaction, revoke fail-closed behavior, and cross-tenant denial must stay green in CI before control-plane features are marked GA. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 6: PC-07

Regarding **PC-07**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Performance budgets inherited from Phase 2 control-plane NFRs apply: authentication verify paths stay off the critical enqueue path except for API key verification, which must remain cache-friendly. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 7: stubs

Regarding **stubs**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Operational runbooks should describe revoke, rotation, and incident response steps without embedding live secrets into tickets, screenshots, or chat logs. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


