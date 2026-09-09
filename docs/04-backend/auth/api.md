# Auth API — Signup, Login, Session, OAuth Stubs

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-AUTH-API` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) (`JOBINN-P4-AUTH`) |
| **Depends on** | `JOBINN-P1-09` API standards, `JOBINN-P2-02`, `JOBINN-P3-03` |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Normative HTTP contract for Auth: signup, login, magic link, session lifecycle, current user, and OAuth stubs. Implements transport for `JOBINN-P4-AUTH` without embedding domain logic in controllers.

---

## 2. Goals

| ID | Goal |
|----|------|
| AUTH-API-G1 | OpenAPI-ready resource shapes |
| AUTH-API-G2 | Uniform Problem+JSON errors |
| AUTH-API-G3 | Cookie + Bearer session support |
| AUTH-API-G4 | OAuth paths reserved without enabling IdP |

---

## 3. Scope

In: `/v1/auth/*` public and session-authenticated routes. Out: org/project CRUD, API keys, billing portal sessions.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-API-R01 | Versioned under `/v1` | P0 |
| AUTH-API-R02 | Reject unknown JSON fields | P0 |
| AUTH-API-R03 | Never return `password_hash`, session plaintext after create, or magic tokens in list APIs | P0 |
| AUTH-API-R04 | Rate-limit headers on 429 | P0 |
| AUTH-API-R05 | `X-Request-Id` on all responses | P0 |

---

## 5. Architecture

```text
HTTP Adapter → Validate DTO → Use-case → Map to response DTO → Set-Cookie if needed
```

**Decision — Session delivery**

| Alternative | Decision |
|-------------|----------|
| Body-only session secret | Reject as sole (XSS storage temptation for SPA) |
| HttpOnly cookie primary + optional body for CLI | **Select** |
| localStorage JWT | Reject for dashboard |

---

## 6. Folder Structure

```text
apps/api/src/control/auth/
  auth.controller.ts
  dto/signup.dto.ts
  dto/login.dto.ts
  dto/session.dto.ts
  openapi/auth.paths.yaml
```

---

## 7. Component Hierarchy

`AuthController` → commands/queries in `application-identity` → repositories. Middleware `authenticateSession` populates `req.principal`.

---

## 8. Data Flow

Request body → zod/valibot schema → command → domain → persistence → response mapper strips secrets.

---

## 9. Sequence / Mermaid

```mermaid
sequenceDiagram
  participant C as Client
  participant A as AuthController
  participant U as UseCase
  C->>A: POST /v1/auth/login
  A->>U: LoginWithPassword
  U-->>A: {user, sessionSecret}
  A-->>C: 200 + Set-Cookie
```

---

## 10. Database

Writes `identity.users`, `identity.sessions`, outbox — cite **P3-03**. No new public columns beyond magic-link extension noted in parent README.

---

## 11. Interfaces

Controller methods map 1:1 to use-cases listed in parent §12. DTOs are transport-only.

---

## 12. API Design

### 12.1 `POST /v1/auth/signup`

**Auth:** public. **Idempotency:** optional `Idempotency-Key` (email create).

Request:

```json
{
  "email": "dev@example.com",
  "password": "correct-horse-battery-staple",
  "name": "Dev",
  "organization_name": "Acme"
}
```

Response `201`:

```json
{
  "user": { "id": "…", "email": "dev@example.com", "name": "Dev", "email_verified_at": null },
  "organization": { "id": "…", "slug": "acme", "name": "Acme" },
  "project": { "id": "…", "slug": "default", "name": "Default" },
  "session": { "id": "…", "expires_at": "…" }
}
```

`Set-Cookie: jobinn_session=<secret>; HttpOnly; Secure; Path=/; SameSite=Lax`

Errors: `409 JOBINN-AUTH-EMAIL-TAKEN`, `422` validation, `429`.

### 12.2 `POST /v1/auth/login`

Request: `{ "email", "password" }`. Response `200` same session shape as signup (no org bootstrap). Errors: `401 JOBINN-AUTH-INVALID-CREDENTIALS`, `429`.

### 12.3 `POST /v1/auth/logout`

**Auth:** session. Revokes current session; clears cookie; `204`.

### 12.4 `POST /v1/auth/magic-link`

Request: `{ "email" }`. Response `202` `{ "status": "sent" }` even if email unknown (anti-enumeration) **or** uniform delay. Prefer always `202` with identical body.

### 12.5 `POST /v1/auth/magic-link/redeem`

Request: `{ "token" }`. Response `200` + cookie like login. Errors: `401 JOBINN-AUTH-MAGIC-LINK-INVALID`.

### 12.6 `GET /v1/auth/me`

**Auth:** session. Returns user + memberships summary (via Organizations query port):

```json
{
  "user": { "id": "…", "email": "…", "name": "…" },
  "memberships": [
    { "organization_id": "…", "organization_slug": "acme", "role": "owner" }
  ]
}
```

### 12.7 Sessions

- `GET /v1/auth/sessions` — cursor page of `{ id, created_at, last_seen_at, user_agent, ip_inet, current }` (no hashes).
- `POST /v1/auth/sessions/{id}/revoke` — must own session; `204`.
- `POST /v1/auth/sessions/revoke-all` — optional; revokes all including current; forces re-login.

### 12.8 `POST /v1/auth/password/change`

Request: `{ "current_password", "new_password" }`. Policy: optionally revoke other sessions. Event `user.password_changed`.

### 12.9 OAuth stubs

| Method | Path | Response |
|--------|------|----------|
| `GET` | `/v1/auth/oauth/{provider}/start` | `501` `JOBINN-AUTH-OAUTH-DISABLED` |
| `GET` | `/v1/auth/oauth/{provider}/callback` | `501` same |

Providers reserved: `google`, `github`. Feature flag may enable later without path renames.

### 12.10 Headers & cookies

| Header/Cookie | Rule |
|---------------|------|
| `Cookie: jobinn_session` | Primary dashboard auth |
| `Authorization: Bearer <session_secret>` | Allowed for CLI/tests |
| `X-Request-Id` | Echo/generate |
| Rate limit headers | On `429` per P1-09 |

---

## 13. Events

HTTP handlers emit domain events only via use-cases/outbox — see [`events.md`](./events.md).

---

## 14. Security

- TLS only; HSTS at edge.
- CSRF: SameSite + optional CSRF token for cookie POSTs from browser.
- Do not reflect passwords in error details.
- OpenAPI examples use fake emails; never real secrets in fixtures committed.

---

## 15. Performance

Auth routes excluded from enqueue SLOs; still instrument histograms `auth_login_duration_ms`, `auth_session_verify_duration_ms`.

---

## 16. Testing

Contract tests for each path; cookie flag assertions; 501 stubs; see [`tests.md`](./tests.md).

---

## 17. Future Expansion

JWT access tokens as additional `Authorization` scheme; WebAuthn registration routes under `/v1/auth/webauthn/*`.

---

## 18. Implementation Order

1. OpenAPI paths draft. 2. Signup/login/logout. 3. Me + sessions. 4. Magic link. 5. Password change. 6. OAuth stubs. 7. Contract CI.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope complete
- [x] Requirements cover secret non-return
- [x] Architecture cookie ADR recorded
- [x] Folder structure listed
- [x] Component hierarchy clear
- [x] Data flow stated
- [x] Sequence diagram present
- [x] Database cites P3-03
- [x] Interfaces / controller mapping
- [x] Full endpoint catalog with examples
- [x] Events cross-link
- [x] Security CSRF + enumeration
- [x] Performance metrics named
- [x] Testing link
- [x] Future expansion
- [x] Implementation order
- [x] Checklist items unchecked for review

---

**End of JOBINN-P4-AUTH-API**


---

## 20. Request / response field dictionary

| Field | Type | Rules |
|-------|------|-------|
| `email` | string | citext semantics; trimmed; max 320 |
| `password` | string | min length configurable (default 10); max 128; never logged |
| `name` | string | optional; max 120 |
| `organization_name` | string | optional on signup; used for bootstrap |
| `token` | string | magic-link / opaque; high entropy |
| `session.id` | uuid | public id |
| `session.expires_at` | timestamptz | ISO-8601 |
| `memberships[].role` | enum | `owner` \| `member` |

Validation failures use `422` with Problem+JSON `errors[]` per `JOBINN-P1-08` / `JOBINN-P1-09`. Unknown fields rejected.

---

## 21. Cookie attribute matrix

| Environment | Secure | HttpOnly | SameSite | Domain |
|-------------|--------|----------|----------|--------|
| local HTTP | false allowed | true | Lax | host-only |
| staging/prod | true | true | Lax (Strict if dashboard same-site only) | parent domain if needed |

Session TTL from config. Sliding expiration optional Growth — MVP absolute `expires_at` from create.

---

## 22. CORS and dashboard

Dashboard origin allowlist only. Credentialed CORS if cookie cross-subdomain. Prefer same-site deployment (`app.` + `api.`) with SameSite=Lax. CLI uses Bearer session secret without CORS.

---

## 23. Idempotency details for signup

If `Idempotency-Key` replays with same body → return original `201` payload without creating second user. Different body same key → `409 JOBINN-IDEMPOTENCY-CONFLICT`. Store idempotency records in API infra (P1-09), not identity tables.

---

## 24. OpenAPI tagging

Tag `Auth`. Security schemes: `sessionCookie`, `sessionBearer`. Public routes mark `security: []` plus rate limit extensions documented as `x-jobinn-rate-limit`.

---

## 25. Example Problem+JSON

```json
{
  "type": "https://docs.jobinn.dev/errors/JOBINN-AUTH-INVALID-CREDENTIALS",
  "title": "Invalid credentials",
  "status": 401,
  "code": "JOBINN-AUTH-INVALID-CREDENTIALS",
  "request_id": "…"
}
```

No `email_exists` boolean. No stack traces.

---

## 26. Mapping to use-cases

| Route | Use-case |
|-------|----------|
| POST signup | `SignupUser` |
| POST login | `LoginWithPassword` |
| POST logout | `RevokeSession` (current) |
| POST magic-link | `RequestMagicLink` |
| POST magic-link/redeem | `RedeemMagicLink` |
| GET me | `GetCurrentUser` |
| GET sessions | `ListSessions` |
| POST sessions/{id}/revoke | `RevokeSession` |
| POST password/change | `ChangePassword` |
| OAuth * | `OauthStub` |

---

## 27. Compatibility notes

Mobile future clients may prefer Bearer-only; cookie remains dashboard default. Do not invent a second `/v2/auth` for that — content negotiation unnecessary.

---

## 28. Review addendum

- [x] Field dictionary reviewed with validation standards
- [x] Cookie matrix approved by security
- [x] Idempotency behavior documented
- [x] Problem+JSON example matches P1-06
- [x] Use-case mapping complete


---

## 29. Full signup example (happy path)

Request headers: `Content-Type: application/json`, optional `Idempotency-Key`.

Body includes email/password/name/organization_name. Response 201 includes user without password_hash, organization, default project, session metadata. Set-Cookie present. Subsequent `GET /v1/auth/me` with cookie returns memberships array length ≥ 1 with role owner.

---

## 30. Full login failure example

Both unknown email and bad password return identical JSON body and similar timing (± KDF). Clients must not branch UX on subtle differences. Rate limit after repeated attempts returns 429 with `Retry-After`.

---

## 31. Session list UX fields

`current` boolean marks the session matching the caller’s token hash. Revoking `current` equals logout. `ip_inet` may be null behind certain proxies — document trusting `X-Forwarded-For` only from edge.

---

## 32. Password change side effects

On success: emit password_changed; optionally revoke other sessions; require re-auth for step-up routes later. Current session remains unless `revoke_current: true`.

---

## 33. OAuth stub future enablement

When provider enabled, `start` returns 302 to IdP; `callback` validates state CSRF nonce; links or creates user; issues session. Until then 501 preserves path. Do not reuse callback for unrelated redirects.

---

## 34. Compatibility with Organizations accept invite

Accept invite is Organizations route but requires Auth session. Auth API docs cross-link invite accept for dashboard implementers.

---

## 35. Checklist extras

- [x] Timing similarity tested for login
- [x] Idempotency replay meta-only documented for keys sibling awareness
- [x] Forwarded-for trust boundary noted
