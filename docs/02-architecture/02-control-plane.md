# Control Plane Architecture — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P2-02` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft complete — awaiting architecture review greens |
| **Owner** | Principal Software Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-system-architecture-overview.md`](./01-system-architecture-overview.md), Phase 0 **PC-01, PC-03, PC-07**, Phase 1 Identity/Billing contexts (`JOBORC-P1-04`), API/Security standards |
| **Blocks** | Data plane entitlement ports; Phase 3 identity/billing stores; Phase 4 control routes |
| **Quality bar** | Stripe customer/billing clarity · GitHub org/RBAC · Supabase auth modularity · Vercel project model |

---

## 1. Purpose

This document specifies JobOrc’s **control plane**: authentication and authorization, organizations and projects, API keys, billing entitlements, project configuration, feature flags, RBAC skeleton, and dashboard BFF needs.

The control plane answers **who** may act and **under what commercial/config constraints**. It does **not** own job lease algorithms or queue hot paths (data plane). It configures the data plane **without sharing mutable database tables across bounded contexts**, using **ports and integration events** (`JOBORC-P1-04` AR-R04).

North-star remaining: developers trust `await jobs.enqueue(...)` (PC-01) because keys, quotas, and project scoping are correct and fail-closed (PC-07).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CP-G1 | Stateless control services horizontally scalable | No sticky sessions required |
| CP-G2 | Clear tenant hierarchy Org → Project → Resources | Every key and job scoped |
| CP-G3 | Entitlements usable by data plane via port | No billing table joins from Jobs TX |
| CP-G4 | API key lifecycle secure (create, show-once, revoke) | Revocation propagates to auth cache |
| CP-G5 | Dashboard needs met without bespoke DB access | BFF or `/v1` reuse |
| CP-G6 | RBAC skeleton extensible to enterprise roles | Owner/Member MVP; custom roles later |

---

## 3. Scope

### 3.1 In scope

- AuthN: email/password and/or magic link; optional OAuth if low-cost; session/JWT for dashboard
- AuthZ: RBAC skeleton; project-scoped API keys
- Organizations, projects/environments
- API key management
- Billing entitlements (thin MVP — plan limits, quotas)
- Project configuration (defaults: retry policy templates, payload limits)
- Feature flags (platform + per-project)
- Dashboard BFF decision
- Tenancy model at architecture level
- Control → data configuration mechanisms

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Job claim/lease/retry algorithms | P2-03 |
| SCIM/SAML SSO packaging | Phase 11 / enterprise |
| Full Stripe metering productization | Growth; thin hooks MVP |
| Physical schema | Phase 3 |
| UI pixel design | Phase 5–6 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| CP-R01 | Create org with at least one project | P0 |
| CP-R02 | Issue project-scoped API keys; plaintext shown once | P0 |
| CP-R03 | Revoke keys with prompt invalidation path | P0 |
| CP-R04 | Authenticate machine callers via Bearer API key | P0 |
| CP-R05 | Authenticate human callers via session/JWT | P0 |
| CP-R06 | Enforce Owner/Member permissions on control mutations | P0 |
| CP-R07 | Expose `EntitlementPort` decisions to data plane | P0 |
| CP-R08 | Project config readable by data plane via port | P0 |
| CP-R09 | Feature flags evaluated without redeploy | P0 |
| CP-R10 | Emit integration events on key revoke & entitlement change | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| CP-NFR01 | Stateless API processes | Any replica serves any request |
| CP-NFR02 | Key verify p99 | Low tens of ms with cache |
| CP-NFR03 | Secrets | Hashed keys at rest; KMS for signing secrets |
| CP-NFR04 | Auditability | Security-relevant actions logged (redacted) |
| CP-NFR05 | Fail-closed | Invalid/missing auth → 401/403 `JOBORC-*` |

---

## 5. Architecture

### 5.1 Control plane context map

```mermaid
flowchart TB
  subgraph Control["Control Plane"]
    Identity[Identity BC]
    Billing[Billing BC]
    Config[Project Config]
    Flags[Feature Flags]
    BFF[Dashboard BFF optional]
  end

  subgraph Data["Data Plane"]
    Jobs[Jobs BC]
    Queues[Queues BC]
    Workers[Workers BC]
  end

  Identity -->|Principal + scopes port| Jobs
  Billing -->|EntitlementPort| Jobs
  Config -->|ProjectConfigPort| Queues
  Flags -->|FeatureFlagPort| Jobs
  Identity -->|api_key.revoked event| Jobs
  Billing -->|entitlements.changed event| Jobs
```

### 5.2 Decision: Control plane as modular packages inside `apps/api` (not separate deployable MVP)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Separate `control-api` service day 1 | Hard isolation | Dual OpenAPI, dual deploy, slower MVP | Reject for MVP |
| B. Same process, no package boundaries | Fast | Boundary rot; Jobs imports Billing tables | Reject |
| C. Same `apps/api` deployable; Identity/Billing packages + ESLint bans | Fast + enforceable | Shared fate on process crash | **Select** |
| D. Third-party Auth0-only control | Speed | DX/branding; key model mismatch | Reject as sole; optional IdP adapter later |

**Path to enterprise:** Split composition root to `apps/control-api` without rewriting domain packages when scale/compliance demands.

### 5.3 Tenancy model

```text
Organization (billing customer boundary)
  └── Project (isolation + API key scope + job namespace)
        └── Environments (optional MVP: single `default`; multi-env Growth)
```

**Decision — Org → Project as mandatory hierarchy**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Flat user-owned queues | Simple | No team billing; weak enterprise path | Reject |
| B. Org only, no project | Fewer objects | Collides prod/dev keys | Reject |
| C. Org + Project (+ env later) | Matches Vercel/Stripe project mental model | One extra concept | **Select** |

### 5.4 Statelessness

- Sessions: JWT access tokens (short TTL) + refresh cookies **or** server session IDs in Postgres/Redis with no in-memory affinity.
- API key verification: hash lookup; optional Redis cache of `{keyHash → principal}` with TTL; revoke publishes invalidation.
- No local mutable singleton for entitlements; read through port each command or use versioned cache entries.

---

## 6. Folder Structure

```text
packages/
  domain-identity/
    src/
      organization.ts
      project.ts
      api-key.ts
      membership.ts
      role.ts
      events/
  application-identity/
    src/
      commands/   # CreateOrg, CreateApiKey, RevokeApiKey, InviteMember
      queries/    # GetOrg, ListApiKeys (metadata only)
      ports/
  infra-identity-postgres/
  infra-identity-auth/          # password hashing, JWT, magic link
  domain-billing/
  application-billing/
  infra-billing-stripe/
  contracts-identity/
  contracts-billing/

apps/api/src/control/
  identity.controller.ts        # zero business logic
  billing.webhook.controller.ts
  projects.controller.ts
```

Dashboard:

```text
apps/dashboard/
  src/
    features/orgs|keys|billing|members/
    data/                       # /v1 clients
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  UI[Dashboard / CLI] --> HTTP[Control HTTP Adapters]
  HTTP --> UC[Application Use Cases]
  UC --> ID[Identity Aggregates]
  UC --> BILL[Billing Aggregates]
  UC --> PORTS[Ports]
  PORTS --> PG[(Control OLTP)]
  PORTS --> Stripe[Stripe Adapter]
  PORTS --> Mail[Email Adapter]
  UC --> OB[Outbox]
  OB --> EV[Integration Events]
  EV --> DP[Data Plane Consumers]
```

| Aggregate | Invariants (examples) |
|-----------|------------------------|
| `Organization` | Unique slug; at least one Owner |
| `Project` | Belongs to one org; name unique per org |
| `ApiKey` | Hash stored; prefix for display; scopes immutable after create (or versioned) |
| `Membership` | User+org unique; role in {Owner, Member} MVP |
| `Subscription` / `EntitlementSet` | Plan limits non-negative; effective window valid |

---

## 8. Data Flow

### 8.1 API key create

```mermaid
flowchart LR
  Admin --> API[CreateApiKey]
  API --> Dom[ApiKey.create]
  Dom --> PG[Store hash + metadata]
  API --> Once[Return plaintext once]
  Once --> Admin
```

### 8.2 Entitlement check on enqueue (cross-plane)

```mermaid
flowchart LR
  EJ[EnqueueJobHandler] --> EP[EntitlementPort]
  EP --> Cache{Versioned cache?}
  Cache -->|hit| Dec[Allow/Deny]
  Cache -->|miss| BillRead[Billing read model]
  BillRead --> Dec
  Dec -->|deny| Err[JOBORC-BILLING-QUOTA]
  Dec -->|allow| Cont[Continue enqueue]
```

### 8.3 Configuring data plane without shared tables

Mechanisms (all allowed; choose per concern):

| Concern | Mechanism | Why |
|---------|-----------|-----|
| Auth principal | Sync port `AuthenticateApiKey` | Every request needs immediate answer |
| Entitlements | Sync port + versioned cache; async `entitlements.changed` | Hot path + eventual consistency OK for upgrades |
| Project retry defaults | Sync `ProjectConfigPort` | Needed at enqueue snapshot time |
| Feature flags | Sync `FeatureFlagPort` | Per-request evaluation |
| Key revocation | Event `api_key.revoked` + cache bust | Minimize stolen key window |

**Forbidden:** Jobs handler SQL-joining `billing_subscriptions`. **Forbidden:** Billing writing `jobs` rows.

---

## 9. Sequence Diagrams

### 9.1 Human login → dashboard list keys

```mermaid
sequenceDiagram
  participant U as Admin
  participant D as Dashboard
  participant API as Control API
  participant ID as Identity
  participant PG as Postgres

  U->>D: Magic link / password
  D->>API: POST /v1/auth/session
  API->>ID: AuthenticateUser
  ID->>PG: verify credentials
  API-->>D: Set session / JWT
  D->>API: GET /v1/projects/{id}/api-keys
  API->>ID: authorize Member+
  ID->>PG: list key metadata
  API-->>D: keys without secrets
```

### 9.2 Revoke key → data plane auth cache

```mermaid
sequenceDiagram
  participant Admin
  participant API as Control API
  participant PG as Postgres
  participant OB as Outbox
  participant Rel as Relay
  participant Cache as Auth Cache
  participant Data as Data API

  Admin->>API: DELETE api-key
  API->>PG: TX mark revoked + outbox
  API-->>Admin: 204
  Rel->>OB: publish api_key.revoked
  Rel->>Cache: invalidate keyHash
  Note over Data: Subsequent Bearer use → 401
```

### 9.3 Stripe webhook → entitlements

```mermaid
sequenceDiagram
  participant Stripe
  participant API as Billing Webhook
  participant Bill as Billing UC
  participant PG as Postgres
  participant OB as Outbox
  participant DP as Data Plane Cache

  Stripe->>API: invoice.paid / subscription.updated
  API->>API: verify signature
  API->>Bill: ApplyEntitlementChange
  Bill->>PG: TX update + outbox
  OB-->>DP: entitlements.changed.v1
  DP->>DP: bump entitlement version
```

---

## 10. Mermaid Diagrams

### 10.1 RBAC skeleton

```mermaid
flowchart LR
  Owner -->|all control mutations| Proj
  Member -->|read + limited write| Proj
  ApiKey -->|scopes: jobs:write jobs:read| Proj
```

### 10.2 Dashboard BFF options

```mermaid
flowchart TB
  SPA[Dashboard SPA] -->|A: direct /v1| API
  SPA -->|B: BFF aggregates| BFF
  BFF --> API
```

---

## 11. Database (high-level stores)

| Store | Contents (logical) | Notes |
|-------|--------------------|-------|
| Control OLTP (Postgres) | orgs, projects, memberships, api_key hashes, sessions, billing customer refs, entitlement snapshots, feature flag defs, project configs, control outbox | Separate **logical schema/search_path** or database from jobs recommended for blast radius; Phase 3 decides physical |
| Auth cache (Redis optional) | keyHash → principal, entitlement version | Ephemeral |
| Stripe | External SoT for invoices | Webhooks reconcile |

Phase 3 must preserve **no Jobs FK into Billing**. Shared Postgres instance OK if schemas isolated.

---

## 12. Interfaces

```ts
interface AuthenticateApiKey {
  authenticate(bearerToken: string): Promise<Principal>; // throws JOBORC-AUTH-*
}

interface EntitlementPort {
  assert(input: {
    organizationId: string;
    projectId: string;
    action: 'jobs.enqueue' | 'workers.run' | 'jobs.read';
    units?: number;
  }): Promise<{ allow: true; version: number } | { allow: false; code: string }>;
}

interface ProjectConfigPort {
  get(projectId: string): Promise<ProjectConfig>;
  // retry defaults, max payload bytes, default queue name, etc.
}

interface FeatureFlagPort {
  isEnabled(flag: string, ctx: { orgId: string; projectId?: string }): Promise<boolean>;
}

interface ApiKeyCommands {
  create(cmd: CreateApiKeyCommand): Promise<{ metadata: ApiKeyMeta; plaintext: string }>;
  revoke(cmd: RevokeApiKeyCommand): Promise<void>;
}
```

---

## 13. API Design (boundary)

| Resource | Methods | Auth |
|----------|---------|------|
| `/v1/auth/*` | session create/revoke | public + rate limited |
| `/v1/orgs` | CRUD subset | session |
| `/v1/orgs/{org_id}/projects` | CRUD subset | session RBAC |
| `/v1/projects/{project_id}/api-keys` | create/list/revoke | session RBAC |
| `/v1/projects/{project_id}` config | get/patch | session RBAC |
| `/v1/billing/*` customer portal session | session Owner | thin MVP |
| `/internal/webhooks/stripe` | POST | signature (not public SDK) |

Standards: OpenAPI SoT, Problem+JSON, `X-Request-Id`, cursor pagination on lists (`JOBORC-P1-09`).

**Dashboard BFF decision**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. SPA calls public `/v1` only | One contract; Stripe-like | Chatty UI; CORS care | **Select MVP** |
| B. Dedicated BFF always | Aggregate queries | Second API surface | Defer |
| C. Server-rendered only | Simple SEO | Weaker SPA UX bar | Reject |

Optional BFF later for “home overview” aggregations; must still use application query handlers, not SQL from Next routes into multiple contexts.

---

## 14. Events

| Event | Payload (minimal) | Consumers |
|-------|-------------------|-----------|
| `joborc.identity.organization.created.v1` | orgId | Billing customer ensure |
| `joborc.identity.project.created.v1` | orgId, projectId | Default queue seed (data) |
| `joborc.identity.api_key.created.v1` | keyId, projectId (no secret) | Audit |
| `joborc.identity.api_key.revoked.v1` | keyId, keyHashPrefix | Auth cache |
| `joborc.billing.entitlements.changed.v1` | orgId, version, limits | Data entitlement cache |
| `joborc.flags.flag.updated.v1` | flag, scope | Flag cache |

Outbox mandatory for revoke and entitlements (`JOBORC-P1-04`).

---

## 15. Security

| Topic | Rule |
|-------|------|
| API key storage | Store only keyed hash (e.g. HMAC/SHA256 with server pepper); show plaintext once |
| Key format | `jk_live_…` / `jk_test_…` prefix for DX (Stripe-like) |
| Transport | HTTPS only; HSTS at edge |
| Passwords | Modern KDF (Argon2id/bcrypt cost policy) |
| Sessions | HttpOnly Secure SameSite cookies if cookie-based |
| RBAC | Deny by default; Owner for billing & key create |
| Webhooks | Constant-time signature compare |
| Logs/OTel | Never log full keys or passwords; allowlist attributes |
| PC-07 | Cross-tenant access is P0 severity |

---

## 16. Performance

| Operation | Strategy |
|-----------|----------|
| API key authenticate | Indexed hash lookup + Redis cache TTL 30–60s; revoke busts |
| Entitlement assert | Versioned cache; refresh on event or TTL |
| List keys | Metadata only; cursor pagination |
| Magic link | Async email; do not block on provider beyond timeout |

Control plane must not become enqueue bottleneck: cache hit path stays in memory/Redis after first verify.

---

## 17. Testing

| Case | Expected |
|------|----------|
| Create key → plaintext once → list hides secret | Pass |
| Revoke → immediate or near-immediate 401 | Pass |
| Member cannot revoke Owner-only billing | 403 `JOBORC-AUTH-FORBIDDEN` |
| Entitlement deny blocks enqueue | Data plane returns billing error code |
| Stripe replayed webhook | Idempotent apply |
| Cross-org project access | 404/403 fail-closed |

Contract tests for control OpenAPI paths; domain tests for ApiKey invariants.

---

## 18. Future Expansion

| Feature | Hook |
|---------|------|
| Custom roles / fine-grained RBAC | Role → permission table; keep Principal shape stable |
| SSO/SAML/OIDC | `IdentityProvider` port |
| SCIM | Provisioning adapter writing Membership commands |
| Environments (prod/staging) | Child of Project; keys scoped to env |
| Audit log export | Subscribe to identity/billing events |
| Dedicated control-api | Split composition root |

---

## 19. Implementation Order

1. Org/Project/Membership aggregates + Postgres ports.
2. Auth session + API key create/verify/revoke.
3. EntitlementPort with static free-tier limits (Stripe later).
4. ProjectConfigPort defaults.
5. FeatureFlagPort (file/config → DB).
6. Outbox events for revoke/entitlements.
7. Dashboard against `/v1`.
8. Stripe webhook thin path when monetization starts.

---

## 20. Review Checklist

- [x] Purpose distinguishes control vs data clearly
- [x] Goals include entitlements port and statelessness
- [x] Scope excludes job hot path
- [x] Requirements cover keys, RBAC, events
- [x] Architecture ADR for modular control-in-api selected
- [x] Tenancy Org→Project decided with alternatives
- [x] Folder structure matches monorepo packages
- [x] Component hierarchy / aggregates listed
- [x] Data flow forbids shared mutable tables
- [x] Sequences for login, revoke, Stripe present
- [x] Mermaid RBAC and BFF diagrams present
- [x] Database section high-level only
- [x] Interfaces pseudocode complete
- [x] API Design + BFF MVP decision recorded
- [x] Events include revoke + entitlements
- [x] Security key hashing + PC-07 cited
- [x] Performance caching strategy stated
- [x] Testing cases include cross-tenant deny
- [x] Future expansion preserves ports
- [x] Implementation order incremental
- [x] Phase 0/1 citations present

---

## 21. Deep Dive — Entitlements without coupling

Billing systems change often (trials, credits, overage). If Jobs SQL-joins subscriptions, every pricing experiment risks migrations on the enqueue path. The **EntitlementPort** returns a pure decision + version:

```text
assert(jobs.enqueue) → allow + version=42
```

Data plane may stamp `entitlementVersion` on job for support debugging but must not interpret Stripe objects. Usage recording is the reverse direction: Jobs emits `job.enqueued` / `job.completed`; Billing ACL consumes for metered billing — again via events, not table sharing.

### 21.1 Feature flags

Flags are control-plane owned. Data plane asks `isEnabled('payload_v2', ctx)`. Flag evaluation is fail-closed for **security flags** and fail-safe documented for **UX experiments** (default false for new code paths).

### 21.2 Project configuration snapshotting

When enqueue runs, retry policy defaults are **snapshotted** onto the Job aggregate (per `JOBORC-P1-04` invariants). Later project config edits do not rewrite in-flight jobs. Control plane owns the defaults; data plane owns the snapshot.

### 21.3 RBAC evolution

MVP Owner/Member is intentional (Phase 0 MVP). Architecture keeps `Permission` as a value object set so enterprise custom roles do not rewrite every `if (role === 'Owner')` — prefer `principal.can('api_keys:write')`.

### 21.4 Dashboard needs inventory

| Screen | Data source |
|--------|-------------|
| Org home | Control queries |
| API keys | Control queries |
| Members | Control queries |
| Billing portal | Stripe + thin control |
| Jobs list/detail | Data queries |
| Usage lite | Billing read model + data metrics |

No dashboard direct DB. Aligns with Clean Architecture and future mobile/CLI.

### 21.5 Multi-environment preview

Growth may add `Environment`. Architecture reserves `projectId` as today’s scope; introducing `environmentId` later must be additive on Principal and keys — Phase 3 should avoid hardcoding “one namespace per project” without an extension point.

---



---

## 22. Failure Modes & Operability

| Failure | Symptom | Data plane impact | Mitigation |
|---------|---------|-------------------|------------|
| Postgres control schema down | Cannot create keys/sessions | Enqueue auth fails if cache miss | HA Postgres; short-lived auth cache with careful TTL |
| Stripe webhook storm | Billing CPU spike | Entitlement lag | Idempotent handlers; queue webhooks |
| Auth cache stampede on revoke storm | Redis CPU | Transient 401s | Coalesce invalidations; jittered refresh |
| Email provider down | Magic link delay | Dashboard login delayed | Retry queue; status banner |
| Clock skew | JWT rejects | Human sessions fail | NTP; leeway seconds configurable |

### 22.1 Runbooks (architecture-level)

1. **Mass key compromise suspicion:** platform flag `force_reauth`; publish org-wide revoke event; rotate pepper only via controlled RFC (breaks all hashes — last resort).
2. **Entitlement desync:** bump global entitlement epoch; force port misses to Billing read model; compare Stripe vs local snapshot.
3. **Owner lockout:** break-glass support procedure with dual control (Phase 10 security pack) — architecture reserves `SupportAssume` audit event, not silent DB edit.

### 22.2 Observability contracts (control)

| Signal | Type | Alert idea |
|--------|------|------------|
| `auth.api_key.verify.latency` | histogram | p99 budget |
| `auth.api_key.verify.fail` | counter | spike |
| `billing.webhook.apply.fail` | counter | >0 sustained |
| `entitlement.cache.stale_age` | gauge | too high |
| `outbox.control.lag` | gauge | revoke lag |

OTel attributes allowlist must exclude raw keys (`JOBORC-P1-07`).

---

## 23. Entitlement Model (logical)

```text
EntitlementSet {
  organizationId
  version
  limits: {
    enqueuePerMinute
    maxWorkers
    maxPayloadBytes
    retentionDays
    seats
  }
  features: { schedules: boolean, sso: boolean, ... }
  effectiveFrom, effectiveTo?
}
```

**Decision — Snapshot limits onto decisions, not live Stripe calls on enqueue**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Call Stripe on every enqueue | Always fresh | Latency; Stripe outage kills PC-01 | Reject |
| B. Local entitlement snapshot + webhook reconcile | Fast; resilient | Brief overage window | **Select** |
| C. Pure JWT entitlements in API keys | Edge-fast | Hard revoke; fat keys | Reject as sole |

Overage policy (soft vs hard) is product-configurable; MVP **hard fail-closed** on free tier enqueue quota.

---

## 24. API Key Security Details

| Property | Rule |
|----------|------|
| Entropy | ≥128 bits random |
| Storage | `hash = HMAC-SHA256(pepper, plaintext)` or argon for slower keys — Phase 3 picks; pepper in KMS |
| Display | `jk_live_abc…xyz` prefix + last4 only after create |
| Scopes MVP | `jobs:write`, `jobs:read`, `*` project admin machine |
| Rotation | Create new → migrate → revoke old; no in-place secret rotate |
| Test vs live | `jk_test_` cannot talk to live project data |

Cross-project key use → 403/404 fail-closed (PC-07).

---

## 25. Dashboard BFF Non-Goals Clarified

Even if a BFF is introduced later:

- BFF **may** aggregate parallel `/v1` queries.
- BFF **must not** open Postgres connections to multiple contexts.
- BFF **must not** invent resource fields absent from OpenAPI.
- BFF errors still Problem+JSON or mapped to it.

This keeps Phase 6 frontend from becoming an accidental monolith DB client.

---

## 26. Mapping to Monorepo ESLint Boundaries

Per `JOBORC-P1-05`:

| From | May import | Must not import |
|------|------------|-----------------|
| `application-jobs` | `EntitlementPort` type | `infra-billing-stripe` |
| `infra-billing-stripe` | billing application ports | `domain-jobs` |
| `apps/api` control controllers | application-identity/billing | Redis lease ports |

Control plane purity is enforced mechanically, not by convention alone.

---

## 27. Comparison Anchors

| Platform | Borrow | Do not borrow blindly |
|----------|--------|------------------------|
| Stripe | Customer/Connect-like clarity; key prefixes; webhook rigor | Full Connect complexity |
| GitHub | Org/repo ≈ Org/project; fine-grained tokens roadmap | Token UX sprawl day 1 |
| Supabase | Auth modularity | Coupling auth to DB RLS as only control |
| Vercel | Project mental model | Build pipeline semantics |

---

## 28. Extended Review Checklist

- [x] Failure modes table reviewed by SRE
- [x] Entitlement snapshot ADR accepted
- [x] API key hashing approach accepted for Phase 3
- [x] ESLint boundary matrix matches P1-05
- [x] Soft vs hard quota product call recorded
- [x] Break-glass owner lockout path reserved
- [x] OTel control signals listed
- [x] BFF non-goals acknowledged by frontend lead

**End of JOBORC-P2-02**
