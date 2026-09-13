# Auth + Organizations + API Keys — AI Coding Prompt Pack

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P12-04` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Identity |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`03-db-migrations.md`](./03-db-migrations.md); `/docs/04-backend/auth/**`; `/docs/04-backend/organizations/**`; `/docs/04-backend/api-keys/**`; `/docs/02-architecture/02-control-plane.md`; `/docs/03-database/03-identity-organizations-schema.md`; `/docs/01-engineering/10-security-standards.md` |
| **Blocks** | Machine AuthN for enqueue; dashboard sessions; project-scoped keys for PC-01 |
| **Module name (auth phrase)** | `auth-organizations-api-keys` |
| **Global order** | **3 — identity** |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until human says:** `Implement auth-organizations-api-keys`

---

## 1. Purpose

Combined control-plane pack covering JobOrc’s MVP **identity triangle**:

| Context | Folder | Owns |
|---------|--------|------|
| Auth | `/docs/04-backend/auth/` | Human AuthN, sessions, Principal materialization |
| Organizations | `/docs/04-backend/organizations/` | Orgs, projects, memberships, invitations, RBAC skeleton |
| API Keys | `/docs/04-backend/api-keys/` | Machine credentials; show-once secrets; verify port |

Together they make **`await jobs.enqueue(...)`** safely scoped under **PC-07**: project API keys (`jk_…`) and worker keys (`jw_…` if cited) bind to `{organization_id, project_id}` with hashed-at-rest secrets.

Packaged inside **`apps/api`** modular packages (not a separate microservice) per P2-02 / ADR-P4-001.

Implement **in sub-order inside this pack:** Auth → Organizations → API Keys (matches P4 reading dependencies).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| IDP-G1 | Signup/login + revocable sessions | P4-AUTH |
| IDP-G2 | Org → default project → owner membership | P4-ORGS |
| IDP-G3 | Create/list/revoke/rotate keys; plaintext once | P4-KEYS |
| IDP-G4 | `AuthenticateApiKey` verify port for gateway | CP-NFR02 |
| IDP-G5 | Zero BL in controllers | P1 / INV-04 |
| IDP-G6 | Outbox on lifecycle events | P2-02 / companions events.md |

---

## 3. Doc Citations Table

| Topic | Path | Doc ID |
|-------|------|--------|
| Auth README + api/events/repos/tests | `/docs/04-backend/auth/README.md`, `api.md`, `events.md`, `repositories.md`, `tests.md` | JOBORC-P4-AUTH |
| Organizations pack | `/docs/04-backend/organizations/*` | JOBORC-P4-ORGS |
| API keys pack | `/docs/04-backend/api-keys/*` | JOBORC-P4-KEYS |
| Control plane | `/docs/02-architecture/02-control-plane.md` | JOBORC-P2-02 |
| API gateway auth | `/docs/02-architecture/05-api-gateway.md` | P2-05 |
| Identity schema | `/docs/03-database/03-identity-organizations-schema.md` | P3-03 |
| Tenancy | `/docs/03-database/01-data-architecture-tenancy.md` | PC-07 |
| Security / hashing / RBAC | `/docs/01-engineering/10-security-standards.md` | P1-10 |
| API standards | `/docs/01-engineering/09-api-standards.md` | P1-09 |
| Errors | `/docs/01-engineering/06-error-handling-standards.md` | P1-06 |
| Folder CA packages | `/docs/01-engineering/03-folder-structures.md` | P1-03 |
| MVP identity first | `/docs/00-product/10-mvp-scope.md` §15 | P0-10 |
| AuthN matrix | `/docs/04-backend/00-index.md` §25 | P4-00 |
| Universal rules | `/docs/12-prompts/01-universal-implementation-rules.md` | P12-01 |

---

## 4. Architecture (composition)

```mermaid
flowchart TB
  GW[Gateway / middleware] --> Sess[Session verify Auth]
  GW --> Key[AuthenticateApiKey]
  Sess --> Princ[Principal]
  Key --> Princ
  Princ --> OrgsUC[Organizations use-cases]
  Princ --> KeysUC[API Keys use-cases]
  AuthUC[Auth use-cases] --> SessRepo[sessions]
  OrgsUC --> OrgRepos[orgs/projects/members]
  KeysUC --> KeyRepos[api_keys hashed]
  AuthUC --> Outbox1[identity.outbox]
  OrgsUC --> Outbox1
  KeysUC --> Outbox1
```

**Invariants:**

- Plaintext passwords never stored (Argon2id per AUTH-R02).
- Session secrets hashed (`token_hash`).
- API key plaintext shown **once** on create/rotate; list/get metadata only.
- Controllers do not decide RBAC — AuthzPolicyEngine / requireRole ports per ORGS docs.
- Client-supplied `organization_id` is never trust root for sessions (AUTH-R10).

---

## 5. Ordered Prompt Blocks

Paste Universal preamble. Human must say: `Implement auth-organizations-api-keys`. Prefer completing Auth stages before Orgs before Keys when a stage touches all three — or run three vertical slices in that order.

### Prompt 1 — Architecture

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Architecture
Auth: Implement auth-organizations-api-keys

Read:
- /docs/04-backend/auth/README.md
- /docs/04-backend/organizations/README.md
- /docs/04-backend/api-keys/README.md
- /docs/02-architecture/02-control-plane.md
- /docs/02-architecture/05-api-gateway.md
- /docs/03-database/03-identity-organizations-schema.md
- /docs/01-engineering/10-security-standards.md
- /docs/04-backend/00-index.md §25 AuthN/AuthZ matrix
- /docs/12-prompts/01-universal-implementation-rules.md

Deliver Architecture Plan:
1. Package mapping: domain-identity / application-identity / infra-identity-auth (+ postgres adapters)
2. Sub-order: Auth → Organizations → API Keys
3. Principal shape shared across contexts — cite exact interface from auth docs; do not invent fields
4. OAuth/SSO: stubs/501/feature-flag OFF per AUTH scope
5. How enqueue will later call AuthenticateApiKey (no queue code yet)
6. PC-01 / PC-07 implications: project-scoped jk_ keys; tenant predicates

Acceptance criteria:
- [x] Human said Implement auth-organizations-api-keys
- [x] Citations include P4-AUTH, P4-ORGS, P4-KEYS, P2-02, P3-03, P1-10
- [x] No separate apps/auth deployable (ADR-P4-001)
- [x] Forbidden: plaintext secrets columns, invented scopes, controller RBAC, hardcoded Argon2/TTL/URLs
- [x] Tests will not be skipped; pipeline order respected
- [x] Conflict between P2-02 and P4 packs → RFC
- [x] No code this stage
```

### Prompt 2 — Folder Structure

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Folder Structure

Create/extend packages per auth/organizations/api-keys README Folder Structure sections AND P1-03:
- domain-identity (users, sessions, orgs aggregates as separate modules/files per docs)
- application-identity (commands: signup, login, createOrg, createProject, createApiKey, revokeApiKey, … EXACT names from docs)
- infra-identity-auth / infra-identity-postgres adapters
- apps/api routes under /v1 as api.md specifies ONLY

Do not create a separate apps/auth deployable.
```

### Prompt 3 — Interfaces

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Interfaces

Extract ports EXACTLY from:
- auth/repositories.md + README Interfaces
- organizations/repositories.md
- api-keys companions (AuthenticateApiKey, ApiKeyRepository, etc.)

Include: PasswordHasher, SessionRepository, UserRepository, OrganizationRepository, ProjectRepository, MembershipRepository, InvitationRepository, ApiKeyRepository, ApiKeyVerifier, OutboxPort, Clock, EmailPort (magic link) as cited.

If a port is named differently across files, RFC — do not pick silently.
Scopes allowlist for keys: copy from P1-10 / KEY-R08 — do not invent scopes like admin:*.
```

### Prompt 4 — Entities

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Entities

Implement domain entities/aggregates:
- User, Session
- Organization, Project, Membership (roles owner|member ONLY unless docs add more)
- Invitation
- ApiKey (prefix, hash, scopes, revoked_at, expires_at)

Invariants from P3-03 / P4 READMEs: unique active email, unique org slug, last-owner guard, key never holds plaintext after create response mapping.

UUIDv7 ids. Soft delete via deleted_at where specified.
```

### Prompt 5 — Repositories

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Repositories

Postgres adapters against identity.* tables from migrations pack.
Every tenant query predicates organization_id (and project_id for project-scoped rows).
Constant-time hash compare for sessions and API keys.
Optional Redis cache for key verify ONLY if KEY docs specify — with revoke bust via outbox consumer; never Redis as SoR for keys.
```

### Prompt 6 — Services

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Services / use-cases

Implement use-cases in order:

AUTH: Signup, Login, MagicLinkIssue/Redeem, SessionRefresh/Revoke, Me, Password flows stubs as cited.
ORGS: CreateOrganization (default project + owner membership in one TX + outbox), project CRUD subset, memberships, invitations accept/revoke.
KEYS: CreateApiKey (return plaintext DTO once), List/Get metadata, Revoke, Rotate, AuthenticateApiKey.

Emit events named EXACTLY in each events.md (e.g. joborc.identity.api_key.revoked.v1).
Rate-limit hooks on auth routes per AUTH docs — budgets from config, not hardcoded.
```

### Prompt 7 — Controllers

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Controllers

Thin controllers mapping OpenAPI from:
- /docs/04-backend/auth/api.md
- /docs/04-backend/organizations/api.md
- /docs/04-backend/api-keys/api.md

Rules:
- Zero business logic
- Problem+JSON JOBORC-* errors
- Cookie/Bearer session mechanics per Auth ADR — if ADR picks cookie vs bearer, follow; if both allowed, config switch
- Never log Authorization headers or plaintext keys/passwords
- Cursor pagination on list endpoints (P1-09)
```

### Prompt 8 — Tests

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Tests

Execute matrices in auth/tests.md, organizations/tests.md, api-keys/tests.md plus P1-11:
- Unit: domain invariants (last owner, revoke, scope allowlist)
- Integration: signup→create org→create key→verify→revoke→verify fails
- Tenant isolation: user A cannot read org B; key cannot verify across projects
- Show-once: list endpoints never contain secret material
- Session revoke fail-closed

Skipping tests forbidden.
```

### Prompt 9 — Implementation

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Implementation

Wire DI in apps/api composition root. Feature-flag OAuth stubs off.
Config: argon2 params, session TTL, invite TTL, key prefix jk_live_/jk_test_ (or exact prefixes from KEY docs), cache TTL — all from env/config schema.
Do not hardcode Pepper/secrets — load from secret manager interface if docs require; else env with fail-fast if missing.
```

### Prompt 10 — Review

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Review

Run Review Checklists at bottom of auth/organizations/api-keys README docs AND this pack.
Verify PC-01 readiness: a project key with jobs:write scope can be issued for later queue pack.
```

### Prompt 11 — Refactor

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Refactor

Deduplicate Principal mapping; ensure Authz checks live in application layer. Do not merge api-keys into auth package if docs keep separate bounded contexts — preserve boundaries.
```

---

## 6. Acceptance / Definition of Done

- [x] Auth signup/login/session revoke works per api.md
- [x] Org create yields default project + owner membership
- [x] Invitations hashed, single-accept
- [x] API key create returns plaintext once; DB has hash+prefix only
- [x] Revoke + AuthenticateApiKey fail-closed
- [x] Outbox events for cited lifecycle transitions
- [x] Controllers thin; use-cases own flows
- [x] Tests green including cross-tenant negatives
- [x] No hardcoded secrets/URLs/limits
- [x] OAuth remains stubbed/disabled
- [x] Human said `Implement auth-organizations-api-keys`

---

## 7. Review Checklist

- [x] Citations cover P4-AUTH, P4-ORGS, P4-KEYS, P2-02, P3-03, P1-10
- [x] Sub-order Auth → Orgs → Keys respected
- [x] PC-07 predicates on all tenant mutations
- [x] Show-once key UX preserved
- [x] Argon2id / hashed sessions
- [x] Scopes from allowlist only
- [x] Gate line on every stage prompt
- [x] INV-04 / INV-05 honored
- [x] Events names match events.md
- [x] Explicit hold until human auth phrase

---

## 8. Traceability Matrix (identity triangle)

| Req ID | Concern | Doc path | Stage |
|--------|---------|----------|-------|
| P4-AUTH | Sessions, Principal | `/docs/04-backend/auth/README.md` + companions | Interfaces→Services |
| P4-ORGS | Org/project/RBAC skeleton | `/docs/04-backend/organizations/*` | Services |
| P4-KEYS | Show-once keys; verify port | `/docs/04-backend/api-keys/*` | Services |
| P2-02 | Control plane composition | `/docs/02-architecture/02-control-plane.md` | Architecture |
| P2-05 | Gateway AuthN | `/docs/02-architecture/05-api-gateway.md` | Controllers |
| P3-03 | identity.* tables | `/docs/03-database/03-identity-organizations-schema.md` | Repositories |
| PC-07 | Tenant isolation | `/docs/03-database/01-data-architecture-tenancy.md` | Repositories/Tests |
| P1-10 | Argon2id, scopes allowlist | `/docs/01-engineering/10-security-standards.md` | Entities/Services |
| P1-09 | OpenAPI / Problem+JSON | `/docs/01-engineering/09-api-standards.md` | Controllers |
| P4 §25 | AuthN matrix | `/docs/04-backend/00-index.md` §25 | Architecture |
| PC-01 | Project key jobs:write | `/docs/00-product/01-product-vision.md` | Review |
| INV-04/05 | Thin controllers; AuthZ app layer | P1-04 / P4 INV | Controllers/Services |

---

## 9. Failure Modes & Gap→RFC (identity)

| Failure mode | Example | RFC / fix | Forbidden |
|--------------|---------|-----------|-----------|
| Plaintext key storage | Column or log of secret | Fail Review | Debug logging Authorization |
| Invented scopes | `admin:*` | Cite KEY-R08 / P1-10 allowlist | Convenient super-scope |
| Trust client org id | Session uses body org as root | AUTH-R10 — reject | “Faster multi-tenant UI” |
| Separate auth microservice | `apps/auth` | ADR-P4-001 RFC | Split day 1 |
| OAuth enabled silently | Real OIDC without docs | Keep stub/FF off | Ship Google login early |
| Cross-tenant 403 | Existence leak | Prefer 404 | Detailed 403 |
| Skip show-once | List returns secret | Fail KEY DoD | “DX convenience” |
| Hardcoded Argon2/TTL | Magic numbers | Config schema | Inline params |
| Controller RBAC | if role==owner in controller | Authz port in application | Ad-hoc checks |

**Worked RFC:** cookie vs bearer session ADR ambiguous.

```markdown
# RFC-JOBORC-20260909-session-transport
## Problem
Auth ADR allows cookie and bearer; implementer needs one MVP default.
## Docs consulted
/docs/04-backend/auth/README.md, api.md, /docs/01-engineering/10-security-standards.md
## Options
A) Config switch default cookie for dashboard, bearer for API
B) Bearer-only MVP
C) Cookie-only MVP
## Recommendation
Follow explicit ADR default if present; else A with config — do not hardcode.
## Impact on PC-01
Machine path remains API keys (jk_), not sessions.
```

---

## 10. Session Runbook (auth-organizations-api-keys)

1. Prerequisite: migrations identity.* applied ([`03`](./03-db-migrations.md)).
2. Say: `Implement auth-organizations-api-keys`.
3. Universal preamble → Architecture (sub-order Auth → Orgs → Keys).
4. Prefer vertical slices in that sub-order when stages span all three.
5. Tests must include signup→org→key→verify→revoke and cross-tenant negatives.
6. Review: confirm project key with `jobs:write` issuable for queue pack.
7. Hand off to storage ([`05`](./05-storage-blobstore.md)) then queue ([`06`](./06-queue-service.md)).

**Dense Prompt — Services (expanded):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: auth-organizations-api-keys
Stage: Services / use-cases
Auth: Implement auth-organizations-api-keys

Implement use-cases EXACTLY named in P4 AUTH/ORGS/KEYS docs.

Acceptance criteria:
- [x] AUTH: Signup/Login/session revoke/Me per api.md; OAuth stubbed/FF off
- [x] ORGS: CreateOrganization creates default project + owner membership one TX + outbox
- [x] KEYS: Create returns plaintext once; DB hash+prefix; AuthenticateApiKey fail-closed after revoke
- [x] Event names exact from each events.md
- [x] Rate limits / TTLs from config — no hardcoded budgets
- [x] Scopes from allowlist only
- [x] Zero business logic reserved for controllers stage
- [x] PC-07 predicates on tenant mutations
- [x] Gap in port naming across files → RFC not silent pick
```

---

## 11. Cross-Links

| Related | Path | Why |
|---------|------|-----|
| Migrations | [`03-db-migrations.md`](./03-db-migrations.md) | identity.* DDL |
| Storage | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | Next durability dependency |
| Queue | [`06-queue-service.md`](./06-queue-service.md) | Consumes AuthenticateApiKey |
| Worker | [`07-worker-runtime.md`](./07-worker-runtime.md) | Worker keys `jw_` if cited |
| Dashboard | [`11-dashboard-pages.md`](./11-dashboard-pages.md) | Session UX later |
| SDK | [`12-node-sdk.md`](./12-node-sdk.md) | Uses project API keys |
| Billing | [`09-billing-notifications-metrics.md`](./09-billing-notifications-metrics.md) | Org entitlements later |
| Universal / Index | [`01`](./01-universal-implementation-rules.md), [`00`](./00-index.md) | Law + order |

---

## Explicit hold

**Do not implement until human says:** `Implement auth-organizations-api-keys`
