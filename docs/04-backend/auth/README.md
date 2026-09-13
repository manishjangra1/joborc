# Auth Service — JobOrc Control Plane

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-AUTH` |
| **Phase** | 4 — Backend Services |
| **Status** | Spec complete — awaiting Staff Backend + Security review |
| **Owner** | Staff Backend Engineer (Identity) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../02-architecture/02-control-plane.md`](../../02-architecture/02-control-plane.md) (`JOBORC-P2-02`), [`../../03-database/03-identity-organizations-schema.md`](../../03-database/03-identity-organizations-schema.md) (`JOBORC-P3-03`), [`../../01-engineering/10-security-standards.md`](../../01-engineering/10-security-standards.md) (`JOBORC-P1-10` RBAC skeleton), [`../../03-database/01-data-architecture-tenancy.md`](../../03-database/01-data-architecture-tenancy.md) (**PC-07**), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), MVP auth (`../../00-product/10-mvp-scope.md`) |
| **Blocks** | Dashboard session UX; Organizations membership gates; API key human RBAC; worker/human principal distinction |
| **Companions** | [`api.md`](./api.md) · [`events.md`](./events.md) · [`repositories.md`](./repositories.md) · [`tests.md`](./tests.md) |
| **Quality bar** | Stripe session clarity · Supabase auth modularity · GitHub org login hygiene |

**Documentation only.** No application TypeScript in this phase. Interfaces are normative contracts for Phase 12.

---

## 1. Purpose

The Auth service is the control-plane **authentication** bounded context: how humans prove identity (email/password, magic link, OAuth stubs), how dashboard **sessions** are issued and revoked, and how the API process materializes a **Principal** for subsequent RBAC and tenancy checks.

Auth answers **who is calling** (human user with a session). It does **not** own organization/project CRUD (see [`../organizations/`](../organizations/)), API key lifecycle (see [`../api-keys/`](../api-keys/)), or customer secret vaulting (see [`../secrets/`](../secrets/)). Machine callers authenticate via API keys; Auth exposes the shared `Principal` shape and session verification used by the gateway/middleware stack described in `JOBORC-P2-02` and `JOBORC-P2-05`.

North-star: developers trust `await jobs.enqueue(...)` because keys and human sessions are fail-closed, hashed at rest, and never confused across tenants (**PC-01**, **PC-07**).

Auth is packaged as modular Clean Architecture packages inside the shared `apps/api` deployable (control-plane ADR in `JOBORC-P2-02` §5.2) — not a separate microservice on day 1.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| AUTH-G1 | Reliable human signup/login | Email+password and/or magic link work end-to-end in staging |
| AUTH-G2 | Revocable dashboard sessions | Hashed session tokens; logout and force-revoke work |
| AUTH-G3 | Stateless API replicas | No sticky sessions; any replica verifies any token |
| AUTH-G4 | Principal port for AuthZ | Downstream services call `authorize` with typed principal |
| AUTH-G5 | OAuth/SSO stubs without rewrite | Enterprise IdP adapters plug in later |
| AUTH-G6 | Secure defaults | Argon2id passwords; never log secrets; rate-limited auth routes |
| AUTH-G7 | Observability | Auth failures countable without leaking credentials |

### 2.1 Non-goals

- Full SAML/OIDC enterprise packaging (Phase 11 / `00-product/11-enterprise-scope.md`).
- SCIM user provisioning.
- API key create/verify algorithms beyond consuming shared principal types (owned by api-keys).
- Billing customer portal sessions (Billing service).

---

## 3. Scope

### 3.1 In scope (MVP)

| Capability | Notes |
|------------|-------|
| Signup | Create `identity.users`; optional bootstrap org via Organizations application command |
| Login | Email + password verify |
| Magic link | Issue one-time hashed token; redeem → session (email adapter) |
| Session create/refresh/revoke | Cookie or Bearer session secret; `identity.sessions` |
| Logout / revoke-all | Soft revoke `revoked_at` |
| Me / current user | Query under session |
| Password change / reset stubs | Reset via magic-link style tokens |
| OAuth stubs | Routes + ports return `501` / disabled; tables per P3-03 |
| Rate limiting hooks | Per-IP and per-email budgets on auth routes |
| Audit hooks | Session create/revoke, login failure aggregates |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Org/project/member CRUD | `organizations/` |
| API key hashing/verify | `api-keys/` |
| Customer project secrets | `secrets/` |
| EntitlementPort | Billing |
| UI screens | Phase 5 Dashboard |

### 3.3 Documentation-only constraint

Specs, OpenAPI sketches, ports, sequences. Migrations live under `infra-identity-postgres` as cited in P3-03; not checked in here as runnable app code.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| AUTH-R01 | Signup creates user with unique active email (`citext`) | P0 | P3-03 ID-R / users |
| AUTH-R02 | Password stored as Argon2id (or approved KDF); never plaintext | P0 | P1-10 §11 |
| AUTH-R03 | Login issues session; plaintext session secret shown once to client (cookie/`Set-Cookie` or response body per ADR) | P0 | P2-02 CP-R05 |
| AUTH-R04 | Session tokens stored hashed (`token_hash`); verify constant-time | P0 | P3-03 sessions |
| AUTH-R05 | Session expiry enforced; revoked sessions fail closed `401` | P0 | P3-03 |
| AUTH-R06 | Magic link redeem is single-use and time-bounded | P0 | MVP scope |
| AUTH-R07 | OAuth/SSO endpoints exist as stubs with explicit disabled feature flag | P1 | P3-03 stubs |
| AUTH-R08 | Controllers contain zero domain logic — use-cases own flows | P0 | P1 architecture |
| AUTH-R09 | Emit outbox/audit-safe events on signup, login success, session revoke | P0 | P2-02 events |
| AUTH-R10 | Cross-tenant: Auth does not accept client-supplied `organization_id` as trust root for session | P0 | **PC-07**, P3-01 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| AUTH-NFR01 | Login p99 (cache miss) | Compatible with dashboard TTFB; typically &lt; 200 ms excluding email |
| AUTH-NFR02 | Stateless processes | Horizontal scale behind LB |
| AUTH-NFR03 | Auth route rate limits | Aggressive; documented in gateway + app |
| AUTH-NFR04 | Secrets in logs | Forbidden — redaction allowlists (`JOBORC-P1-07`) |
| AUTH-NFR05 | Fail closed | Invalid/missing auth → `401` `JOBORC-AUTH-*` Problem+JSON |

---

## 5. Architecture

### 5.1 Placement in control plane

```mermaid
flowchart TB
  subgraph Control["Control Plane — apps/api"]
    Auth[Auth application]
    Orgs[Organizations]
    Keys[API Keys]
    Authz[RBAC Policy Engine]
  end

  Dash[Dashboard] -->|session cookie/Bearer| Auth
  Auth --> Authz
  Orgs --> Authz
  Keys --> Authz
  Auth -->|Principal| Orgs
  Auth -->|users/sessions tables| PG[(identity.*)]
  Auth -->|outbox| OB[identity.outbox_messages]
```

Auth owns **users** and **sessions** aggregates and the **credential verification** adapters. Organizations owns memberships; Auth may call `EnsureBootstrapOrganization` as an application orchestration step during signup (composition root wires both), but must not SQL-join jobs tables.

### 5.2 Decision: Session model (ADR-AUTH-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Pure JWT access tokens, no server session row | Stateless verify | Hard revoke; long-lived JWT risk | Reject alone |
| B. Opaque session ID in cookie + Postgres row (hashed) | Revocable; Stripe-like | DB round-trip | **Select MVP** |
| C. Redis-only sessions | Fast | Redis not SoR (P2-12) | Reject as sole SoR |
| D. JWT access (short) + refresh session in Postgres | Best of both | Complexity | **Growth path** |

**Select B for MVP:** HttpOnly `Secure` `SameSite=Lax` (or `Strict` if same-site dashboard) cookie carrying high-entropy secret; server stores `token_hash`. Optional short-lived JWT later without changing Principal shape.

**Tradeoff:** Every authenticated dashboard request hits session verify (mitigate with short Redis cache of `{tokenHash → userId}` TTL 30–60s, busted on revoke — same pattern as API key cache in P2-02).

### 5.3 Decision: Password vs magic-link primary (ADR-AUTH-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Password only | Familiar | Credential stuffing; reset UX | Accept as co-equal |
| B. Magic link only | Fewer passwords | Email latency; phishing | Accept as co-equal |
| C. Both with feature flags | PLG flexibility | Two paths to test | **Select** |
| D. Passkeys day 1 | Strong | UX/browser variance | Defer |

MVP ships **both** password and magic link behind config. Product may default magic link for new signups.

### 5.4 Decision: Signup bootstrap org (ADR-AUTH-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Signup creates user only; org later | Clean BC | Empty account UX | Reject MVP |
| B. Signup TX creates user + org + owner membership + default project | TTFV | Crosses Auth→Orgs packages | **Select** via application orchestrator |
| C. Separate “onboarding” service | Clear | Premature | Reject |

Orchestrator lives in `application-identity` (or thin `SignupUser` that depends on org ports). Controllers still stay dumb.

### 5.5 Decision: OAuth stub strategy (ADR-AUTH-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Omit routes until Phase 11 | Less surface | Dashboard/SDK invent paths | Reject |
| B. Stub routes + ports returning `JOBORC-AUTH-OAUTH-DISABLED` | Stable contracts | Dead code | **Select** |
| C. Full Google/GitHub OAuth MVP | Speed to social | Scope creep; secret ops | Optional if low-cost; not required |

### 5.6 Trust boundaries

```text
Internet
  → Edge TLS / WAF / rate limit (P2-05)
    → Auth HTTP adapters (/v1/auth/*)
      → Application use-cases
        → Domain (User, Session, Credential)
        → Ports: UserRepo, SessionRepo, PasswordHasher, EmailSender, Clock, Outbox
```

Never trust `X-User-Id` headers from clients. Principal is derived only from verified session or API key middleware.

---

## 6. Folder Structure

Aligned with `JOBORC-P2-02` §6 and `JOBORC-P1-03`:

```text
packages/
  domain-identity/
    src/
      user.ts
      session.ts
      credential-policy.ts
      events/
        user-registered.ts
        session-created.ts
        session-revoked.ts
  application-identity/
    src/
      commands/
        signup-user.ts
        login-with-password.ts
        request-magic-link.ts
        redeem-magic-link.ts
        revoke-session.ts
        revoke-all-sessions.ts
        change-password.ts
      queries/
        get-current-user.ts
        list-sessions.ts
      ports/
        user-repository.ts
        session-repository.ts
        password-hasher.ts
        email-sender.ts
        magic-link-store.ts
        clock.ts
        outbox.ts
        authorize.ts          # consumed, not owned
  infra-identity-postgres/
    src/session-repository.pg.ts
    src/user-repository.pg.ts
    migrations/               # P3-03 order
  infra-identity-auth/
    src/argon2-password-hasher.ts
    src/session-token.ts
    src/magic-link-token.ts
  contracts-identity/
    src/principal.ts
    src/auth-errors.ts

apps/api/src/control/auth/
  auth.controller.ts          # transport only
  session.middleware.ts
  rate-limit.auth.ts
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  C[AuthController] --> SU[SignupUser]
  C --> LP[LoginWithPassword]
  C --> ML[Request/RedeemMagicLink]
  C --> RS[RevokeSession]
  C --> ME[GetCurrentUser]

  SU --> UserAgg[User aggregate]
  SU --> OrgPort[CreateOrgBootstrapPort]
  LP --> UserAgg
  LP --> SessAgg[Session aggregate]
  ML --> SessAgg

  UserAgg --> UserRepo
  SessAgg --> SessRepo
  SU --> Hasher[PasswordHasher]
  LP --> Hasher
  SU --> Outbox
  LP --> Outbox
```

| Component | Responsibility |
|-----------|----------------|
| `User` | Email uniqueness invariant (enforced with repo); password hash attach; soft delete |
| `Session` | Create with expiry; revoke; never store plaintext |
| `PasswordHasher` | Argon2id hash/verify; params from config |
| `MagicLinkStore` | Ephemeral hashed tokens (Postgres table or Redis with TTL — prefer Postgres for audit) |
| `PrincipalFactory` | Map session → `{ type: 'user', userId, … }` |
| `AuthzPolicyEngine` | Owned jointly with security package; Auth does not embed org role matrices |

---

## 8. Data Flow

### 8.1 Signup (password) → bootstrap org

```text
POST /v1/auth/signup
  → validate email/password (P1-08)
  → BEGIN
      INSERT identity.users (password_hash)
      → CreateOrgBootstrapPort (org + owner membership + default project)  # Organizations
      INSERT identity.sessions (token_hash, expires_at)
      INSERT identity.outbox_messages (user.registered / org.created as applicable)
  → COMMIT
  → Set-Cookie session + 201 { user, organization, project }  # no password
```

### 8.2 Login

```text
POST /v1/auth/login
  → find user by email WHERE deleted_at IS NULL
  → verify password (constant-time / KDF)
  → on fail: increment rate counter; 401 JOBORC-AUTH-INVALID-CREDENTIALS (same message for unknown email)
  → create session row; outbox session.created (optional)
  → Set-Cookie
```

### 8.3 Request authentication (dashboard)

```text
Cookie joborc_session=…
  → hash token
  → SessionRepository.getValid(tokenHash)
  → optional Redis cache hit
  → attach Principal to request context
  → downstream authorize(permission, resource)
```

### 8.4 Logout

```text
POST /v1/auth/logout
  → revoke current session (revoked_at)
  → bust cache
  → clear cookie
  → outbox session.revoked
```

---

## 9. Sequence Diagrams

### 9.1 Password login

```mermaid
sequenceDiagram
  participant U as User
  participant D as Dashboard
  participant API as AuthController
  participant UC as LoginWithPassword
  participant PG as identity.*
  participant Cache as Redis optional

  U->>D: email + password
  D->>API: POST /v1/auth/login
  API->>UC: execute(cmd)
  UC->>PG: SELECT users by email
  UC->>UC: PasswordHasher.verify
  UC->>PG: INSERT sessions (token_hash)
  UC->>PG: outbox (optional)
  UC-->>API: sessionSecret + user
  API-->>D: Set-Cookie + 200
  Note over Cache: warm principal cache on first authenticated request
```

### 9.2 Magic link redeem

```mermaid
sequenceDiagram
  participant U as User
  participant Mail as EmailSender
  participant API as Auth API
  participant PG as identity.*

  U->>API: POST /v1/auth/magic-link {email}
  API->>PG: upsert pending magic token hash
  API->>Mail: send link with plaintext token
  API-->>U: 202 Accepted
  U->>API: POST /v1/auth/magic-link/redeem {token}
  API->>PG: lookup hash; check expiry; mark used
  API->>PG: INSERT session
  API-->>U: Set-Cookie + 200
```

### 9.3 Session revoke → fail closed

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant PG
  participant Cache
  participant Dash as Later request

  Admin->>API: POST /v1/auth/sessions/{id}/revoke
  API->>PG: UPDATE revoked_at
  API->>Cache: DEL principal:{hash}
  Dash->>API: Cookie old secret
  API->>PG: getValid → null
  API-->>Dash: 401 JOBORC-AUTH-UNAUTHORIZED
```

### 9.4 OAuth stub

```mermaid
sequenceDiagram
  participant U as User
  participant API as Auth API
  U->>API: GET /v1/auth/oauth/google/start
  API-->>U: 501 Problem+JSON JOBORC-AUTH-OAUTH-DISABLED
```

---

## 10. Mermaid Diagrams

### 10.1 Principal types

```mermaid
flowchart LR
  subgraph Human
    Sess[Session verified] --> PU[Principal user]
  end
  subgraph Machine
    Key[API key verified] --> PK[Principal api_key]
  end
  PU --> Authz[RBAC + tenancy]
  PK --> Authz
```

### 10.2 Context map

```mermaid
flowchart LR
  Auth -->|userId| Orgs
  Auth -->|Principal| Keys
  Auth -->|events| Audit
  Orgs -->|membership queries| Authz
  Keys -->|AuthenticateApiKey| Gateway
```

---

## 11. Database (cite Phase 3)

Normative DDL: **`JOBORC-P3-03`** — tables used by Auth:

| Table | Auth usage |
|-------|------------|
| `identity.users` | SoR for human principals; `password_hash`, `email`, soft delete |
| `identity.sessions` | Hashed session secrets; expiry; revoke |
| `identity.outbox_messages` | Integration events |
| `identity.oauth_connections` | Enterprise stub only |
| `identity.sso_configs` | Enterprise stub only |

Auth **reads** memberships only via Organizations ports when building org-aware “me” responses — prefer not embedding membership SQL in Auth repositories (keeps PC boundaries). Signup bootstrap calls Organizations command in same TX via Unit of Work shared connection.

**Indexes relied upon:** `users_email_active_uidx`, `sessions_token_hash_uidx`, `sessions_expires_at_idx` (P3-03).

**Magic link storage (MVP extension):** Prefer a small `identity.magic_link_tokens` table (hash, email, expires_at, consumed_at) added in Phase 4 migration after P3-03 base — document in migration strategy (`JOBORC-P3-11`). Until then, invitations-style pattern is acceptable. Do **not** store plaintext tokens.

Tenancy (**PC-07** / P3-01): sessions are **user-scoped**, not org-scoped. Org context is selected after login via memberships. Never accept `organization_id` from an unauthenticated body as authorization.

---

## 12. Interfaces

```ts
/** Shared across control plane — contracts-identity */
type Principal =
  | { type: 'user'; userId: string; sessionId: string }
  | { type: 'api_key'; apiKeyId: string; organizationId: string; projectId: string; scopes: string[] | null }
  | { type: 'system'; reason: string };

interface PasswordHasher {
  hash(plaintext: string): Promise<string>;
  verify(plaintext: string, passwordHash: string): Promise<boolean>;
}

interface UserRepository {
  create(input: { id: string; email: string; passwordHash: string | null; name?: string }): Promise<User>;
  findActiveByEmail(email: string): Promise<User | null>;
  findActiveById(id: string): Promise<User | null>;
  updatePasswordHash(userId: string, passwordHash: string): Promise<void>;
}

interface SessionRepository {
  create(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    userAgent?: string;
    ipInet?: string;
  }): Promise<Session>;
  getValidByTokenHash(tokenHash: string): Promise<Session | null>;
  touchLastSeen(sessionId: string, at: Date): Promise<void>;
  revoke(sessionId: string, userId: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<number>;
  listActiveForUser(userId: string): Promise<SessionMeta[]>;
}

interface SignupUser {
  execute(cmd: {
    email: string;
    password?: string;
    name?: string;
    bootstrapOrgName?: string;
  }): Promise<{ user: UserPublic; sessionSecret: string; organizationId: string; projectId: string }>;
}

interface LoginWithPassword {
  execute(cmd: {
    email: string;
    password: string;
    userAgent?: string;
    ipInet?: string;
  }): Promise<{ user: UserPublic; sessionSecret: string; sessionId: string }>;
}

interface AuthenticateSession {
  authenticate(sessionSecret: string): Promise<Principal>; // throws JOBORC-AUTH-*
}
```

Error codes (Problem+JSON, `JOBORC-P1-06` / `JOBORC-P1-09`):

| Code | HTTP | When |
|------|------|------|
| `JOBORC-AUTH-INVALID-CREDENTIALS` | 401 | Bad password or unknown email (uniform) |
| `JOBORC-AUTH-UNAUTHORIZED` | 401 | Missing/invalid/expired/revoked session |
| `JOBORC-AUTH-EMAIL-TAKEN` | 409 | Signup conflict |
| `JOBORC-AUTH-RATE-LIMITED` | 429 | Auth budget exceeded |
| `JOBORC-AUTH-MAGIC-LINK-INVALID` | 401 | Bad/expired/used token |
| `JOBORC-AUTH-OAUTH-DISABLED` | 501 | Stub |
| `JOBORC-AUTH-FORBIDDEN` | 403 | Authenticated but not allowed (rare in Auth itself) |

---

## 13. API Design

Public surface (detail in [`api.md`](./api.md)):

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `POST` | `/v1/auth/signup` | public + rate limit | Create user (+ bootstrap org) |
| `POST` | `/v1/auth/login` | public + rate limit | Password login |
| `POST` | `/v1/auth/logout` | session | Revoke current |
| `POST` | `/v1/auth/magic-link` | public + rate limit | Request email |
| `POST` | `/v1/auth/magic-link/redeem` | public + rate limit | Redeem → session |
| `GET` | `/v1/auth/me` | session | Current user |
| `GET` | `/v1/auth/sessions` | session | List own sessions |
| `POST` | `/v1/auth/sessions/{id}/revoke` | session | Revoke one |
| `POST` | `/v1/auth/password/change` | session | Change password |
| `GET` | `/v1/auth/oauth/{provider}/start` | public | Stub |
| `GET` | `/v1/auth/oauth/{provider}/callback` | public | Stub |

Standards: OpenAPI SoT, cursor pagination on session list, `X-Request-Id`, no API keys in browser (`JOBORC-P2-09`).

**Cookie vs Authorization header**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Cookie only | CSRF care needed; good for SPA same-site | CLI awkward | Dashboard default |
| `Authorization: Bearer <session>` | CLI/tests easy | XSS exfil risk if stored in JS | Allow for non-browser |
| Both | Flexible | Two parsers | **Select** |

---

## 14. Events

See [`events.md`](./events.md). Summary:

| Event | When | Consumers |
|-------|------|-----------|
| `joborc.identity.user.registered.v1` | Signup | Analytics; Billing ensure customer (async) |
| `joborc.identity.session.created.v1` | Login / redeem | Audit; anomaly detection later |
| `joborc.identity.session.revoked.v1` | Logout / revoke | Cache bust |
| `joborc.identity.user.password_changed.v1` | Password change | Audit; revoke-all optional policy |

Payloads never include passwords, session secrets, or magic-link tokens.

---

## 15. Security

| Topic | Rule |
|-------|------|
| **PC-07** | Session identifies user only; org access via memberships; no client-trusted tenant headers |
| Passwords | Argon2id; min length + breach checks optional Growth; pepper not required if Argon2id params strong |
| Sessions | High entropy (≥256-bit); hashed at rest; HttpOnly Secure cookies |
| Enumeration | Uniform error messages and similar timing on login |
| Rate limits | Per IP + per email; magic-link stricter |
| CSRF | SameSite cookies + optional double-submit for state-changing cookie auth |
| Logs/OTel | Allowlist attributes; never `password`, `token`, `cookie` |
| RBAC skeleton | Auth issues Principal; `JOBORC-P1-10` permission checks on other services |
| Threat model | STRIDE sheet required before GA (P1-10): spoofing stolen session, stuffing, magic-link phishing |

**Decision — Uniform login failure messages**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Distinct “unknown email” | UX | Account enumeration | Reject |
| Uniform invalid credentials | Safer | Slightly worse UX | **Select** |

---

## 16. Performance

| Path | Strategy |
|------|----------|
| Session verify | Unique hash index; Redis cache TTL 30–60s; revoke deletes key |
| Password verify | Budget CPU; consider worker isolation if DoS |
| Magic link send | Async email; API returns 202 after persist |
| Signup TX | Keep short; email verification can be async |
| List sessions | Index `user_id`; metadata only |

Auth must not sit on the enqueue hot path; machine auth is API keys (`../api-keys/`).

---

## 17. Testing

See [`tests.md`](./tests.md). Must-pass themes:

- Signup duplicate email → 409.
- Login wrong password → 401 uniform.
- Revoked session → 401.
- Expired session → 401.
- Magic link double redeem → fail.
- Cookie flags in integration tests.
- No secret leakage in logs (assertion helpers).
- Cross-org: authenticated user without membership cannot pass org RBAC (integration with Organizations).

---

## 18. Future Expansion

| Feature | Hook |
|---------|------|
| Short-lived JWT + refresh | Extend ADR-AUTH-001 path D |
| Passkeys / WebAuthn | New credential table (P3-03 future) |
| SSO/SAML/OIDC | Enable `sso_configs`; `IdentityProvider` port |
| Step-up auth | Re-auth for key create / billing |
| Device sessions UX | Enrich `user_agent` / geo (privacy review) |
| Account lockout | Progressive delays after N failures |
| Split `apps/control-api` | Same packages; new composition root |

---

## 19. Implementation Order

1. `contracts-identity` Principal + error codes.
2. `PasswordHasher` + `SessionToken` utilities.
3. User + Session repositories against P3-03 DDL.
4. Signup + Login use-cases (without org bootstrap).
5. Wire Organizations bootstrap port into Signup.
6. Session middleware + `/me`.
7. Logout / revoke / list sessions.
8. Magic link request/redeem + email adapter (dev = log sink with redaction).
9. Rate limits + audit/outbox events.
10. OAuth stub routes.
11. Contract tests + OpenAPI freeze.
12. STRIDE sign-off.

---

## 20. Review Checklist

- [x] Purpose distinguishes Auth vs Organizations vs API keys
- [x] Goals include statelessness and Principal port
- [x] Scope lists MVP vs OAuth stubs vs Phase 11
- [x] Requirements cite P2-02, P3-03, P1-10, **PC-07**
- [x] Architecture ADRs for session, password/magic-link, signup bootstrap, OAuth stubs
- [x] Alternatives + tradeoffs recorded for each ADR
- [x] Folder structure matches monorepo Clean Architecture
- [x] Component hierarchy / aggregates listed
- [x] Data flows for signup, login, verify, logout
- [x] Sequence diagrams include magic link and revoke
- [x] Mermaid principal + context diagrams present
- [x] Database section cites P3-03 tables only (plus documented magic-link extension)
- [x] Interfaces complete; zero BL in controllers stated
- [x] API Design table + cookie/Bearer decision
- [x] Events listed without secrets in payloads
- [x] Security: hashing, enumeration, CSRF, logging, STRIDE
- [x] Performance: session cache + non-hot-path note
- [x] Testing themes + companion link
- [x] Future expansion preserves ports
- [x] Implementation order incremental
- [x] Companions `api.md` / `events.md` / `repositories.md` / `tests.md` exist

---

## 21. Deep Dive — Principal and AuthZ handoff

Auth stops at **identity proof**. Authorization is:

```text
Principal → load Membership (Organizations) → expand role → permissions (P1-10)
         → assert permission on resource under TenantScope { organizationId, projectId? }
```

Controllers call `authorize('keys:manage', { organizationId, projectId })` — they do not switch on `role === 'owner'` inline. MVP role bundles map `owner` / `member` to permission sets; Growth adds `admin` / `viewer` without changing Principal.

API key principals already carry `organizationId` + `projectId` from key verify (**PC-07** denormalized columns on `api_keys` per P3-03). User principals must never invent project scope from the client body alone.

---

## 22. Deep Dive — Transactional outbox on auth events

Signup and revoke participate in the identity outbox (`identity.outbox_messages`) so Billing and Audit do not dual-write. Relay semantics: at-least-once; consumers idempotent on `event_id` / aggregate version (`JOBORC-P2-04`).

Do not put email content or tokens in outbox payloads — only IDs and safe metadata.

---

## 23. Configuration surface (no hardcoding)

| Key | Meaning |
|-----|---------|
| `auth.session.ttl_hours` | Session lifetime |
| `auth.session.cookie_name` | Cookie name |
| `auth.session.cookie_same_site` | Lax/Strict |
| `auth.password.argon2.*` | KDF params |
| `auth.magic_link.ttl_minutes` | Link lifetime |
| `auth.rate_limit.login.*` | Budgets |
| `auth.oauth.enabled_providers` | Empty = stubs only |
| `auth.cache.session_ttl_seconds` | Redis principal cache |

All injectable via `@joborc/config` (`JOBORC-P1-03`).

---

**End of JOBORC-P4-AUTH**


---

## 24. Deep Dive — Rate limiting and abuse

Auth routes are the highest-value target for credential stuffing and magic-link spam. JobOrc applies **layered** limits:

1. **Edge / gateway** (P2-05): IP budgets for `/v1/auth/*`.
2. **Application**: per-email budgets independent of IP (shared NAT otherwise bypasses).
3. **Progressive delay** (Growth): exponential backoff after N failures for an email.

**Decision — Separate counters for login vs magic-link**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Single auth bucket | Simple | Magic-link spam blocks login | Reject |
| Separate counters + shared IP ceiling | Precise | More config | **Select** |

Counters live in Redis (ephemeral OK). Exhaustion returns `429 JOBORC-AUTH-RATE-LIMITED` with `Retry-After` and standard rate-limit headers (`JOBORC-P1-09`). Metrics: `auth_login_failures_total{reason}`, `auth_rate_limited_total`.

Never include the attempted password in metrics labels. Email may be hashed for cardinality control.

---

## 25. Deep Dive — Email verification policy

MVP may allow enqueue via API keys before email verification (keys are project-scoped machine credentials created by a logged-in user). Dashboard features that mutate billing should require `email_verified_at IS NOT NULL` when billing ships.

**Decision — Soft verify for MVP dashboard**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Block all until verified | Safer | Friction vs TTFV | Reject MVP |
| Allow session; gate billing/SSO later | Fast PLG | Abuse accounts | **Select** |
| Require verify before org create | Strong | Blocks signup bootstrap | Reject |

Magic-link redeem and verify-email token can share storage patterns but distinct purpose codes in the token record to prevent cross-protocol replay.

---

## 26. Deep Dive — Multi-device session UX

`GET /v1/auth/sessions` supports security UX (“log out other devices”). Each row exposes coarse `user_agent` and `ip_inet` without geolocation productization in MVP. Revoking another session requires ownership; there is no org-admin remote revoke of another user’s sessions in MVP (Enterprise support tooling later with break-glass audit).

`touchLastSeen` throttling prevents write amplification when the dashboard polls `/me` frequently (SSE or short polling). Recommended throttle: update if `now - last_seen_at > 60s`.

---

## 27. Deep Dive — Error taxonomy vs AuthZ

Auth service owns **authentication** failures (`401 JOBORC-AUTH-*`). Authorization failures after a valid session (`403 JOBORC-AUTH-FORBIDDEN`) are emitted by the shared AuthzPolicyEngine used by Organizations and API Keys — Auth documents the Principal only. This prevents duplicate role matrices.

When `/me` includes memberships, it **queries** Organizations ports; it does not authorize project-level permissions itself.

---

## 28. Deep Dive — Compatibility with API key middleware

Request pipeline order (normative):

```text
1. Correlation ids / tracing
2. Try API key Bearer (jk_*) → Principal api_key
3. Else try session cookie / Bearer session → Principal user
4. Else anonymous (only public auth routes)
5. Route handler + authorize()
```

Ambiguous Bearer tokens that look like neither must fail closed `401`, not fall through as anonymous on protected routes. Prefix `jk_` disambiguates machine keys from opaque session secrets (session secrets should use a distinct prefix e.g. `jsess_` — **Select** for clarity).

---

## 29. Operational runbooks (spec-level)

| Incident | Action |
|----------|--------|
| Pepper/session signing concern | Rotate session secrets mass-revoke; force re-login |
| Email provider down | Magic-link 503/queued; password login remains |
| Credential stuffing spike | Tighten IP limits; enable CAPTCHA flag (Growth) |
| Suspected session theft | User revoke-all; audit `session.revoked` |

---

## 30. Cross-references index

| Concern | Doc |
|---------|-----|
| Control plane | `JOBORC-P2-02` |
| Sessions DDL | `JOBORC-P3-03` §11.6 |
| Tenancy | `JOBORC-P3-01`, **PC-07** |
| RBAC skeleton | `JOBORC-P1-10` §11.3 |
| API errors | `JOBORC-P1-09`, `JOBORC-P1-06` |
| Logging redaction | `JOBORC-P1-07` |
| Organizations | `../organizations/` |
| API keys | `../api-keys/` |

