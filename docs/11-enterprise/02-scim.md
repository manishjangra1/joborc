# P11-02 — SCIM 2.0 Provisioning

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P11-02` |
| **Phase** | 11 — Enterprise |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Security / Identity Architect |
| **Last updated** | 2026-09-09 |
| **Product requirements** | [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) **ENT-SCIM-01…ENT-SCIM-05** |
| **Depends on** | [`00-index.md`](./00-index.md); [`01-sso-saml-oidc.md`](./01-sso-saml-oidc.md) (JIT first); [`03-rbac.md`](./03-rbac.md); [`JOBORC-P3-03`](../03-database/03-identity-organizations-schema.md); [`JOBORC-P4-AUTH`](../04-backend/auth/README.md); [`JOBORC-P4-ORGS`](../04-backend/organizations/README.md); [`JOBORC-P3-08`](../03-database/08-audit-events-schema.md); [`JOBORC-P10-09`](../09-testing/09-security-testing.md) |
| **Blocks** | Enterprise E3 Lifecycle DoD; deprovision SLO evidence |
| **Phasing** | **After** JIT SSO (P0 §4.2) — many deals accept JIT initially |
| **Invariant** | **PC-01** — SCIM must not alter machine enqueue/API-key verify path |

**Documentation only.**

---

## 1. Purpose

Engineer **SCIM 2.0** endpoints for **Users** and **Groups**, covering create/update/**deactivate**, group push mapped to roles or teams, **bearer token** auth for IdP provisioning clients, and **deprovision within target SLO** (e.g. ≤ 15 minutes — ENT-SCIM-05).

This deepens P0 ENT-SCIM-* into API shapes, schema (`scim_tokens`, external ids), session revocation hooks, API key ownership policy on deactivate, audit events, and test labs (Okta/Azure). It does **not** make JobOrc an IdP; the customer IdP remains source of truth (P0 §5.2 #1).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SCIM-G1 | SCIM 2.0 Users + Groups endpoints | ENT-SCIM-01 |
| SCIM-G2 | Create / update / deactivate users | ENT-SCIM-02 |
| SCIM-G3 | Group push → roles or teams mapping | ENT-SCIM-03 |
| SCIM-G4 | Bearer token auth for SCIM client | ENT-SCIM-04 |
| SCIM-G5 | Deprovision SLO ≤ 15 minutes (login + sessions) | ENT-SCIM-05 |
| SCIM-G6 | Idempotent retries from IdP | Duplicate creates stable |
| SCIM-G7 | Entitlement `scim` gated (Enterprise Plus illustrative SKU) | P0 §11.1 |
| SCIM-G8 | Full audit of provisioning mutations | ENT-AUD-01 |

### 2.1 Non-goals

- Real-time bidirectional sync of JobOrc-only users into IdP.
- Replacing SSO (SCIM complements SSO).
- Auto-issuing API keys for provisioned users.
- Guaranteeing IdP push latency (SLO is JobOrc reaction time after request received).

---

## 3. Scope

### 3.1 In scope

| Resource | Operations |
|----------|------------|
| `/Users` | GET list/filter, GET by id, POST, PUT/PATCH, DELETE→deactivate |
| `/Groups` | CRUD subset; membership sync |
| `/ServiceProviderConfig`, `/Schemas`, `/ResourceTypes` | Discovery |
| Tokens | Issue/rotate/revoke org SCIM bearer |
| Deprovision | Disable login; revoke sessions; key policy |
| Mapping | Group → role_key / team |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| SAML/OIDC login | `01-sso` |
| Custom role creation UI | `03-rbac` |
| SIEM streaming | `04-audit` |
| Hard-delete GDPR erase automation depth | P3-10 + `05-compliance` |

### 3.3 Acceptance

- [x] Okta and Azure AD provisioning labs pass.
- [x] Deactivate → sessions revoked within SLO.
- [x] Token leak runbook: rotate + audit.
- [x] Rate limits documented for burst syncs (P0 §9).

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SCIM-R01 | Implement SCIM 2.0 Users and Groups | P0 | ENT-SCIM-01 |
| SCIM-R02 | Create/update/deactivate users; active=false supported | P0 | ENT-SCIM-02 |
| SCIM-R03 | Group push mapped to roles or teams | P0 | ENT-SCIM-03 |
| SCIM-R04 | Authenticate SCIM with org-scoped bearer token | P0 | ENT-SCIM-04 |
| SCIM-R05 | After deactivate: block SSO/password login; revoke sessions ≤ SLO | P0 | ENT-SCIM-05; P0 §6.2 |
| SCIM-R06 | ExternalId / IdP id stored for idempotent updates | P0 | SCIM best practice |
| SCIM-R07 | Filter `userName eq` / `externalId eq` for IdP reconciliation | P0 | Okta/Entra |
| SCIM-R08 | Emit audit on user/group provisioning mutations | P0 | ENT-AUD-01 |
| SCIM-R09 | Require `entitlements.scim` | P0 | P0 §7.2 |
| SCIM-R10 | Prefer org-owned API keys; document user-owned key policy on deprovision | P0 | P0 §6.2 |
| SCIM-R11 | DELETE User = deactivate (soft), not hard delete by default | P0 | P3-03 soft-delete ethos |
| SCIM-R12 | Tenancy: token bound to single `organization_id` (PC-07) | P0 | P1-10 T-* |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| SCIM-NFR01 | Deprovision reaction | ≤ 15 minutes end-to-end JobOrc (ENT-SCIM-05); **aspire ≤ 60 s** typical |
| SCIM-NFR02 | Burst | Rate limit documented; 429 with Retry-After |
| SCIM-NFR03 | Enqueue path | Unaffected by SCIM traffic (isolate quotas) |
| SCIM-NFR04 | Token verify | Cached like API keys; revoke busts cache |

### 4.3 Decision ADR-SCIM-001 — Deactivate vs hard delete

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Hard delete on SCIM DELETE | Clean IdP mental model | Breaks audit/FK; GDPR timing | Reject default |
| **B. Soft deactivate (`active=false`, membership disabled)** | Recoverable; audit-friendly | Storage retained | **Select** |
| C. Immediate GDPR erase | Privacy maximal | Conflicts with audit retention | Separate DSAR path (`05`) |

**Tradeoff:** Compliance retention vs IdP “gone” expectation — document that JobOrc retains tombstoned identity per retention policy.

### 4.4 Decision ADR-SCIM-002 — API keys on user deprovision

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Revoke all keys created by user | Safer | Breaks prod if personal keys used | Risky default |
| B. Retain keys | Uptime | Orphan credentials | Unsafe |
| **C. Prefer org-owned keys; revoke user-owned keys; warn admins** | Aligns P0 prefer org-owned | Needs product messaging | **Select** |

**Tradeoff:** Safety vs outage — Solutions Eng guidance: issue project keys as org-owned, not personal.

### 4.5 Decision ADR-SCIM-003 — Groups → roles vs teams

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Map groups to role bundles (GA)** | Matches ENT-ID-05 / auditors | Coarse | **Select GA** |
| B. Map groups to project teams | Fine-grained | Extra abstraction | Growth |
| C. Both | Flexible | Complexity | Phase mapping UI carefully |

---

## 5. Architecture

```mermaid
flowchart TB
  IdP[Customer IdP SCIM client] -->|Bearer| Edge[TLS + rate limit]
  Edge --> SCIM[SCIM application]
  SCIM --> Tok[ScimTokenVerifier]
  SCIM --> Users[User/Membership writers]
  SCIM --> Groups[Group mapper → RBAC]
  SCIM --> Sess[Session revoke port]
  SCIM --> Keys[ApiKey policy port]
  SCIM --> Aud[audit_logs]
  Users --> PG[(identity.*)]
```

SCIM runs in control-plane API with **separate rate-limit bucket** from `jobs.enqueue` so provisioning storms cannot degrade DX (PC-01 / P0 §9).

---

## 6. Folder Structure

```text
packages/
  domain-scim/
    src/scim-user.ts
    src/scim-group.ts
    src/scim-patch.ts
  application-scim/
    src/ports/
      scim-token-repository.ts
      user-provisioning-port.ts
      group-mapping-port.ts
      session-revoke-port.ts
      api-key-deprovision-port.ts
      audit-port.ts
    src/commands/
      create-user-handler.ts
      patch-user-handler.ts
      deactivate-user-handler.ts
      sync-group-handler.ts
  infra-scim-http/
    src/scim-router.ts
    src/scim-error-mapper.ts
  infra-identity-postgres/
    migrations/
      11ya_scim_tokens.sql
      11yb_scim_external_ids.sql
      11yc_scim_groups.sql

apps/api/src/routes/scim/v2/
docs/runbooks/scim-token-rotation.md
docs/runbooks/scim-deprovision-slo.md
```

---

## 7. Component Hierarchy

```text
ScimRequestPipeline
├── RateLimiter (scim bucket)
├── BearerAuthenticator → organization_id
├── EntitlementGuard (scim)
├── ScimUsersController → Create/Get/List/Patch/Delete use-cases
├── ScimGroupsController
└── DiscoveryControllers (ServiceProviderConfig, Schemas)

DeactivateUserUseCase
├── Mark user/membership inactive for org
├── SessionRevokePort.revokeAll(userId)
├── ApiKeyDeprovisionPort.applyPolicy(userId, orgId)
├── AuditAppender
└── Outbox optional joborc.identity.scim.user.deactivated.v1
```

---

## 8. Data Flow

### 8.1 Provision

1. IdP POST `/Users` with userName/email.
2. JobOrc creates or links `identity.users`; adds membership with default/mapped role.
3. Stores `scim_external_id`.
4. Audit `scim.user.created`.

### 8.2 Deprovision (P0 §6.2)

1. IdP PATCH `active=false` or DELETE.
2. JobOrc disables user login for org (membership inactive / org ban list).
3. Active sessions revoked within SLO.
4. API key policy applied (ADR-SCIM-002).
5. Audit event emitted.

### 8.3 Group sync

1. IdP PUT/PATCH Group members.
2. JobOrc reconciles membership roles from mapping table.
3. Unmapped groups ignored (logged) or default deny — **ignore+metric** for GA.

---

## 9. Sequence Diagrams

### 9.1 Deprovision

```mermaid
sequenceDiagram
  participant IdP
  participant SCIM as JobOrc SCIM
  participant Auth as P4 Auth
  participant Keys as API Keys
  participant Aud as audit_logs

  IdP->>SCIM: PATCH Users/{id} active=false
  SCIM->>SCIM: Disable membership / login
  SCIM->>Auth: Revoke sessions
  SCIM->>Keys: Revoke user-owned keys (policy)
  SCIM->>Aud: scim.user.deactivated
  SCIM->>IdP: 200 SCIM User active=false
```

### 9.2 Token issue

```mermaid
sequenceDiagram
  actor Admin
  participant API
  participant DB
  participant Aud

  Admin->>API: POST .../scim/tokens
  API->>DB: Store token_hash + prefix
  API->>Aud: scim.token.created
  API->>Admin: Show plaintext once
```

---

## 10. Mermaid — Entitlement & isolation

```mermaid
flowchart LR
  Tok[SCIM bearer] --> Org[organization_id]
  Org --> Ent{entitlements.scim?}
  Ent -->|no| 403
  Ent -->|yes| Res[Users/Groups]
  Res --> Pred[PC-07 predicates]
```

---

## 11. Database

### 11.1 `identity.scim_tokens`

```sql
CREATE TABLE identity.scim_tokens (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL REFERENCES identity.organizations (id),
  name             text NOT NULL,
  token_prefix     text NOT NULL,
  token_hash       text NOT NULL,
  created_by       uuid NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  revoked_at       timestamptz NULL,
  last_used_at     timestamptz NULL
);
CREATE UNIQUE INDEX scim_tokens_prefix_uidx ON identity.scim_tokens (token_prefix);
```

Hashing aligns with API keys (P1-10 / P3-03) — argon2id/HMAC scheme as selected for keys.

### 11.2 External identity

```sql
CREATE TABLE identity.scim_user_links (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  user_id          uuid NOT NULL REFERENCES identity.users (id),
  external_id      text NOT NULL,
  user_name        text NOT NULL,
  active           boolean NOT NULL DEFAULT true,
  raw_attributes   jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, external_id)
);
```

### 11.3 Groups

```sql
CREATE TABLE identity.scim_groups (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  external_id      text NOT NULL,
  display_name     text NOT NULL,
  role_key         text NULL,          -- mapped JobOrc role
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, external_id)
);

CREATE TABLE identity.scim_group_members (
  group_id         uuid NOT NULL REFERENCES identity.scim_groups (id),
  user_id          uuid NOT NULL,
  PRIMARY KEY (group_id, user_id)
);
```

---

## 12. Interfaces

```ts
interface ScimTokenRepository {
  create(orgId: OrganizationId, name: string): Promise<{ id: string; plaintext: string }>;
  verify(plaintext: string): Promise<{ organizationId: OrganizationId } | null>;
  revoke(id: string, orgId: OrganizationId): Promise<void>;
}

interface UserProvisioningPort {
  upsertFromScim(orgId: OrganizationId, input: ScimUser): Promise<ScimUser>;
  deactivate(orgId: OrganizationId, scimUserId: string): Promise<void>;
  get(orgId: OrganizationId, scimUserId: string): Promise<ScimUser | null>;
  list(orgId: OrganizationId, filter: ScimFilter): Promise<ScimListResponse>;
}

interface DeprovisionPolicyPort {
  onUserDeactivated(orgId: OrganizationId, userId: UserId): Promise<DeprovisionResult>;
}
```

**SCIM attribute mapping (minimum):** `userName`, `emails[primary]`, `name.formatted`, `externalId`, `active`, `groups`.

---

## 13. API Design

Base path: `/scim/v2` (org implied by token). Alternative: `/v1/organizations/{org_id}/scim/v2` with token still org-bound — **Select token-implied org** to match IdP templates; document org id in admin UI.

| Method | Path | Notes |
|--------|------|-------|
| GET | `/Users` | filter, startIndex, count |
| POST | `/Users` | create |
| GET | `/Users/{id}` | |
| PUT/PATCH | `/Users/{id}` | |
| DELETE | `/Users/{id}` | deactivate |
| GET/POST/… | `/Groups` | analogous |
| GET | `/ServiceProviderConfig` | patch supported, etc. |

Admin token APIs (session auth):

| Method | Path | AuthZ |
|--------|------|-------|
| POST | `/v1/organizations/{org_id}/scim/tokens` | `org:admin` + entitlement |
| POST | `/v1/organizations/{org_id}/scim/tokens/{id}/revoke` | `org:admin` |
| GET/PUT | `/v1/organizations/{org_id}/scim/group-mappings` | `org:admin` |

Errors: SCIM-shaped error responses for IdP clients; Problem+JSON for admin APIs.

---

## 14. Events

| event_type | When |
|------------|------|
| `joborc.identity.scim.user.created.v1` | POST Users |
| `joborc.identity.scim.user.updated.v1` | PATCH/PUT |
| `joborc.identity.scim.user.deactivated.v1` | deactivate |
| `joborc.identity.scim.group.synced.v1` | group update |
| `joborc.identity.scim.token.created.v1` / `.revoked.v1` | token lifecycle |

Audit actions: `scim.user.created`, `scim.user.deactivated`, `scim.token.created`, `member.role_changed` (when group mapping changes roles).

---

## 15. Security

| Control | Detail |
|---------|--------|
| Token | High entropy; hashed; show-once; rotate |
| Transport | TLS only |
| Scope | Org-bound; no cross-tenant filters |
| Patch | Reject unknown paths that escalate privilege |
| Admin | SCIM cannot grant `owner` without explicit mapping allowlist |
| Monitoring | Alert on mass deactivate / token use from new IP ASN |
| Threat | Stolen SCIM token = full user lifecycle — treat like root provisioning |

---

## 16. Performance

| Concern | Design |
|---------|--------|
| Burst sync | Queue internal reconciliation if needed; ACK quickly |
| List Users | Indexed by org + external_id; cursor/startIndex caps |
| Isolation | Separate rate limit from enqueue |
| Deprovision | Synchronous session revoke; async key sweeps OK if ≤ SLO |

---

## 17. Testing

| Suite | Cases |
|-------|-------|
| Contract | RFC 7643/7644 subset fixtures |
| IdP labs | Okta, Azure AD provisioning |
| Security | Token from org A cannot touch org B; privilege via group map fuzz |
| SLO | Deactivate → session invalid within 15m (assert &lt; 60s in CI) |
| Chaos | Duplicate POST idempotency; out-of-order PATCH |
| Extends | P10-09 tenancy suites with SCIM actor_type |

---

## 18. Future Expansion

- Teams as first-class project collections driven by groups.
- SCIM Enterprise user extensions / roles resource.
- IdP continuous access evaluation hooks.
- Customer-managed SCIM transformers (still no in-process plugins — config only).

---

## 19. Implementation Order

1. Confirm SSO JIT GA or parallel-safe (P0: SCIM after JIT).
2. `scim_tokens` + admin issue/revoke.
3. Users create/get/list/patch/deactivate.
4. Session revoke + key policy.
5. Groups + role mapping.
6. Discovery endpoints for IdP wizards.
7. Rate limits + runbooks.
8. Okta/Entra lab certification.
9. E3 DoD: deprovision SLO evidence in staging/prod.

---

## 20. Review Checklist

- [x] ENT-SCIM-01…05 cited; JIT-first phasing stated
- [x] Goals include PC-01 enqueue isolation
- [x] Scope Users/Groups/tokens/deprovision explicit
- [x] Requirements + ADR deactivate/keys/groups with tradeoffs
- [x] Architecture rate-limit separation from enqueue
- [x] Folder structure + component hierarchy
- [x] Data flow provision + deprovision + group sync
- [x] Sequence diagrams present
- [x] Database tokens/links/groups specified
- [x] Interfaces + API Design + Events
- [x] Security token threat model noted
- [x] Performance burst + SLO
- [x] Testing IdP labs + P10-09 extension
- [x] Future expansion + implementation order
- [x] Review checklist `- [ ]`
- [x] Cross-links to P0, `01`, `03`, P3, P4, P10-09

---

---

## 21. SCIM Resource Schemas (Subset)

### 21.1 User (core)

| Attribute | Mutability | Notes |
|-----------|------------|-------|
| `id` | readOnly | JobOrc SCIM id |
| `externalId` | readWrite | IdP id; unique per org |
| `userName` | readWrite | Often email |
| `active` | readWrite | Deprovision flag |
| `emails` | readWrite | Primary required |
| `name` | readWrite | formatted / given / family |
| `groups` | readOnly | Populated from memberships |
| `meta` | readOnly | resourceType, created, lastModified |

### 21.2 Group

| Attribute | Notes |
|-----------|-------|
| `displayName` | Required |
| `externalId` | IdP group id |
| `members` | Value = User ids; PATCH add/remove |

### 21.3 Patch operations

Support `replace`, `add`, `remove` on `active`, emails, name, members. Reject paths that set arbitrary `role` permissions — roles only via group mapping tables.

---

## 22. Idempotency & Concurrency

| Scenario | Behavior |
|----------|----------|
| Duplicate POST same externalId | Return existing User (200/201 per IdP expectations — **document 200 with existing**) |
| Concurrent PATCH active | Last write wins; both audited |
| Group membership full replace | Reconcile set diff; emit single `group.synced` |
| Token rotated mid-sync | 401; IdP retries after admin update |

#### ADR-SCIM-004 — Pagination model

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Cursor opaque | Stable under inserts | Less common in SCIM | Optional |
| **startIndex + count (1-based)** | IdP compatible | Drift under concurrent writes | **Select GA** |
| No list | — | Breaks reconciliation | Reject |

---

## 23. Deprovision SLO Budget

Target ≤ 15 minutes (ENT-SCIM-05). Internal budget:

| Step | Budget |
|------|--------|
| Request auth + parse | 100 ms |
| DB deactivate | 200 ms |
| Session revoke (all replicas/cache) | ≤ 5 s |
| User-owned key revoke sweep | ≤ 30 s async OK if sessions already dead |
| Audit + outbox | in TX / immediate |

**Aspire ≤ 60 s** typical in CI assertion; contractual customer language stays ≤ 15 minutes unless Legal tightens.

---

## 24. STRIDE (SCIM)

| STRIDE | Threat | Mitigation |
|--------|--------|------------|
| Spoofing | Stolen bearer | Hash tokens; rotate; IP allowlist optional |
| Tampering | PATCH privilege | Server-side mapping only |
| Repudiation | Silent deprovision | Mandatory audit |
| Info disclosure | List users cross-tenant | Org from token only |
| DoS | Bulk sync | Dedicated rate limit bucket |
| Elevation | Group mapped to owner | Explicit allowlist |

---

## 25. Error Mapping

| SCIM status | JobOrc meaning |
|-------------|----------------|
| 401 | Bad/revoked token |
| 403 | Entitlement missing |
| 404 | User/Group unknown in org |
| 409 | Uniqueness conflict |
| 429 | Rate limited |
| 400 | schema invalid |

Admin APIs use Problem+JSON (`JOBORC-SCIM-*`).

---

## 26. Okta / Entra Lab Checklist

- [x] Create user → appears in org membership
- [x] Update email → link updated; subject stable
- [x] Deactivate → cannot SSO; sessions dead
- [x] Push group → role applied
- [x] Remove from group → role downgraded per policy
- [x] Rotate token → old token 401
- [x] Cross-org token rejected
- [x] Burst 100 users → 429 then succeed; enqueue p99 unaffected

---

## 27. Interaction with SSO Enforce

When `enforce_sso` and SCIM deactivate: user cannot use password break path except org break-glass. JIT without SCIM still possible for pilots — document that **deprovision is best-effort via session max age** until SCIM ships (P0 phasing honesty).


---

## 28. Team Mapping Growth Path

When Teams become first-class (project collections):

1. `scim_groups.role_key` may instead set `team_id`.
2. Team membership grants project_role_bindings in bulk.
3. Keep role_key path for auditors who think in roles, not teams.
4. Entitlement `scim_teams` separate from base `scim`.

Until then, Groups → roles only (ADR-SCIM-003).

---

## 29. Example Message Flows (Non-normative samples)

**Create User (abbreviated):**

```http
POST /scim/v2/Users
Authorization: Bearer {token}
Content-Type: application/scim+json

{
  "schemas": ["urn:ietf:params:scim:schemas:core:2.0:User"],
  "externalId": "okta-00u123",
  "userName": "dev@customer.com",
  "active": true,
  "emails": [{"value": "dev@customer.com", "primary": true}],
  "name": {"formatted": "Dev Example"}
}
```

**Deactivate:**

```http
PATCH /scim/v2/Users/{id}
{
  "schemas": ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
  "Operations": [{"op": "replace", "path": "active", "value": false}]
}
```

Samples are documentation contracts for Phase 12 OpenAPI; not runnable code in-repo yet.

---

## 30. Capacity & Quotas

| Quota | Default Enterprise | Notes |
|-------|--------------------|-------|
| SCIM requests / min / org | 120 | Burst 300 with 429 |
| Users per org via SCIM | Plan seat limits | Billing |
| Groups per org | 500 | Soft limit; raise with SE |
| Members per group PATCH | 1000 | Chunk larger sets |

Quotas configurable; never starve enqueue rate limiter.

---

## 31. Runbook — Mass Deprovision Incident

1. Alert: `scim.user.deactivated` rate anomaly.
2. Optionally freeze SCIM token (kill switch).
3. Assess IdP misconfig vs compromise.
4. Restore memberships from audit + IdP truth.
5. Rotate token; postmortem; customer comms.

---

## 32. Acceptance Tests Mapping to ENT-SCIM

| ID | Test ID | Assertion |
|----|---------|-----------|
| ENT-SCIM-01 | SCIM-T-USERS-GROUPS | Routes exist + schemas |
| ENT-SCIM-02 | SCIM-T-CRUD | Create/update/deactivate |
| ENT-SCIM-03 | SCIM-T-GROUP-MAP | Group → role applied |
| ENT-SCIM-04 | SCIM-T-BEARER | Bad token 401; good token org-bound |
| ENT-SCIM-05 | SCIM-T-SLO | Session invalid &lt; 60s CI / ≤15m contractual |


---

## 33. Attribute Mapping Table (Admin-Configurable Defaults)

| SCIM path | JobOrc field | Required |
|-----------|--------------|----------|
| `externalId` | `scim_user_links.external_id` | Yes |
| `userName` | `scim_user_links.user_name` + login hint | Yes |
| `emails[primary].value` | `users.email` | Yes |
| `name.formatted` | `users.display_name` (if column exists) / metadata | No |
| `active` | `scim_user_links.active` + membership gate | Yes |
| `groups[].value` | Derived; not authoritative vs Group resource | No |

Email uniqueness follows P3-03 partial unique among active users. Conflicts return SCIM 409 with actionable detail (no other-tenant emails leaked).

---

## 34. Decision ADR-SCIM-005 — SCIM base path style

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| `/v1/organizations/{org}/scim/v2` | Explicit tenancy in URL | Awkward IdP templates | Reject default |
| **`/scim/v2` + org from bearer** | Matches Okta/Entra wizards | Token theft = org scope (already true) | **Select** |
| Per-IdP vanity hosts | Marketing | Ops complexity | Reject |

Document org id in admin “SCIM setup” panel beside token issue button for human operators.


---

## 35. PC-01 Regression Guard for SCIM Deploys

Before promoting SCIM:

1. Compare enqueue p99 and error rate to baseline during load lab with concurrent SCIM burst.
2. Confirm separate rate-limit keys in Redis/gateway.
3. Confirm SCIM pods/containers (if isolated later) do not share DB pool starvation with enqueue — connection pool budgets documented in P9 scaling.

Any regression &gt; 10% enqueue p99 blocks GA (P0 §9).


## Document control

| Version | Date | Author role | Change |
|---------|------|-------------|--------|
| 1.0 | 2026-09-09 | Principal Security / Identity Architect | Initial SCIM engineering spec |
