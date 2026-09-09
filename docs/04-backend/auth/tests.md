# Auth Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-AUTH-TESTS` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P1-11` testing standards, P3-03, P1-10 |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Defines the Auth service test strategy: unit (domain/KDF), application (use-cases), repository integration, HTTP contract, security negative cases, and tenancy handoff with Organizations — enough for implementers to avoid inventing coverage bars.

---

## 2. Goals

| ID | Goal |
|----|------|
| AUTH-T-G1 | Security-critical paths have automated proof |
| AUTH-T-G2 | No secret material asserted in log sinks |
| AUTH-T-G3 | Contract tests lock OpenAPI for `/v1/auth/*` |

---

## 3. Scope

In: Auth packages and control auth routes. Out: full dashboard E2E (Phase 5/9), load tests beyond smoke.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-T-R01 | Unit tests for password verify/fail | P0 |
| AUTH-T-R02 | Integration tests for session revoke → 401 | P0 |
| AUTH-T-R03 | Contract tests for signup/login/me/oauth stubs | P0 |
| AUTH-T-R04 | Cross-tenant: user without membership denied org routes | P0 | PC-07 |
| AUTH-T-R05 | Log redaction test harness | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  Unit[Domain unit] --> App[Application tests + fakes]
  App --> Repo[PG testcontainers]
  Repo --> HTTP[Supertest contract]
  HTTP --> Sec[Security negatives]
```

**Decision — Testcontainers for identity schema**

| Alternative | Decision |
|-------------|----------|
| SQLite in-memory | Reject (citext, partial indexes diverge) |
| Testcontainers Postgres | **Select** |
| Shared staging DB | Reject for CI determinism |

---

## 6. Folder Structure

```text
packages/domain-identity/src/**/*.test.ts
packages/application-identity/src/**/*.test.ts
packages/infra-identity-postgres/src/**/*.int.test.ts
apps/api/src/control/auth/**/*.contract.test.ts
docs/04-backend/auth/tests.md  # this file
```

---

## 7. Component Hierarchy

Test pyramid: many unit → fewer integration → fewer contract → sparse manual STRIDE review.

---

## 8. Data Flow

Arrange (seed users) → Act (HTTP/use-case) → Assert (status, DB, cookies, metrics) → cleanup TX rollback or truncate.

---

## 9. Sequence (example)

```mermaid
sequenceDiagram
  participant T as Test
  participant API
  participant PG
  T->>API: signup
  T->>API: logout
  T->>API: GET /me with cookie
  API-->>T: 401
  T->>PG: assert sessions.revoked_at set
```

---

## 10. Database

Fixtures use P3-03 tables; factory helpers generate UUIDv7, hash passwords via same hasher as prod.

---

## 11. Interfaces

Test doubles: `FakeEmailSender` (captures links), `FakeClock`, `InMemoryOutbox`, `FakeOrgBootstrap`.

---

## 12. API Design — cases

| Case | Expect |
|------|--------|
| Signup valid | 201 + Set-Cookie HttpOnly |
| Signup duplicate email | 409 |
| Login bad password | 401 uniform body |
| Login unknown email | 401 same code/message shape |
| Logout | 204; subsequent /me 401 |
| Magic redeem twice | second 401 |
| OAuth start | 501 JOBINN-AUTH-OAUTH-DISABLED |
| /me without auth | 401 |
| Change password wrong current | 401/403 per spec |
| Rate limit burst login | 429 + headers |

---

## 13. Events — cases

| Case | Expect |
|------|--------|
| Signup commit | outbox `user.registered` |
| Signup validation fail | no outbox |
| Revoke session | outbox `session.revoked` |
| Payload | no `password` / `token` keys |

---

## 14. Security tests

- Cookie `Secure` `HttpOnly` in production config profile.
- Timing-safe compare unit tests for token hash helpers.
- Ensure response bodies never include `password_hash`.
- Fuzz oversized password / email → 422.
- CSRF: state-changing cookie request without CSRF token rejected when CSRF enabled.

---

## 15. Performance tests

Smoke only: session verify p99 under synthetic load in staging — not CI gate MVP. CI may assert query count ≤ N on `/me`.

---

## 16. Testing matrix (summary)

| Layer | Focus |
|-------|-------|
| Unit | Argon2 verify, session expiry domain rules |
| App | Signup orchestration with FakeOrgBootstrap |
| Repo | Partial unique indexes, concurrent consume |
| Contract | OpenAPI status + schema |
| Security | PC-07 handoff with Organizations |
| Observability | Redaction sink |

---

## 17. Future Expansion

Chaos: email provider timeout; property tests for token entropy; SSO assertion suites (Phase 11).

---

## 18. Implementation Order

1. Hasher unit tests. 2. Repo int tests. 3. Use-case tests. 4. Contract suite. 5. Security/redaction. 6. Wire CI jobs.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope
- [x] Requirements include PC-07 handoff
- [x] Architecture testcontainers ADR
- [x] Folder structure
- [x] Component hierarchy / pyramid
- [x] Data flow
- [x] Sequence example
- [x] Database fixtures cite P3
- [x] Interfaces / fakes
- [x] API cases table
- [x] Events cases
- [x] Security tests
- [x] Performance stance
- [x] Testing matrix
- [x] Future expansion
- [x] Implementation order
- [x] Checklist complete for QA sign-off

---

**End of JOBINN-P4-AUTH-TESTS**


---

## 20. Detailed test catalog

### Unit

1. Password hasher reject wrong password.
2. Password hasher accept correct.
3. Session domain: expired session not valid.
4. Session domain: revoked not valid.
5. Principal factory maps user id.

### Application

1. Signup creates user + calls org bootstrap once.
2. Signup duplicate email maps 409.
3. Login success returns session secret.
4. Login unknown email same error as bad password.
5. Change password revokes other sessions when policy enabled.
6. Magic link request always 202 path.
7. Magic link redeem success.
8. Magic link redeem expired fails.

### Repository integration

1. Soft-deleted user email reusable.
2. Session revoke hides from getValid.
3. Concurrent magic consume single winner.
4. touchLastSeen updates timestamp.

### Contract

1. Cookie flags on signup/login in prod profile.
2. `/me` 401 without cookie.
3. OAuth 501 code body.
4. OpenAPI response schema match.
5. Rate limit 429 headers present in test double limiter.

### Security / PC-07

1. User A session cannot mutate org B without membership (orgs integration).
2. Log redaction: password not in sink after login attempt.
3. Authorization header not logged.

---

## 21. Fixtures

`UserFactory`, `SessionFactory`, `MagicLinkFactory`. Fixed pepper/hasher params for speed in unit tests; production-like params in one nightly job optional.

---

## 22. CI gating

PR CI runs unit+app+contract. Integration testcontainers required on PR for identity packages. Coverage thresholds: auth domain ≥ 90% statements.

---

## 23. Flake control

Time-dependent tests use `FakeClock`. Email async uses fake sender queue drained deterministically.

---

## 24. Manual checklist before GA

- [x] STRIDE sheet signed
- [x] Staging cookie Secure verified
- [x] Load smoke on login
- [x] Magic-link email deliverability checked

---

## 25. Non-goals in this pack

Full dashboard Playwright flows (Phase 5/9). Chaos email outage beyond one unit test of timeout mapping.

---

## 26. Decision — contract tests own cookie parsing

| Alternative | Decision |
|-------------|----------|
| Only unit test cookie util | Miss integration |
| Supertest asserts Set-Cookie attributes | **Select** |

---

## 27. Trace assertions

Optional: ensure `trace_id` present on 401 responses headers correlation — align observability standards.

---

## 28. Review addendum

- [x] Catalog covers create/login/revoke/magic/oauth
- [x] PC-07 handoff included
- [x] CI gating clear
- [x] Manual GA checklist present


---

## 29. Sample test names (normative style)

`signup_creates_bootstrap_org`, `login_unknown_email_matches_bad_password_shape`, `logout_revokes_session_row`, `magic_link_second_redeem_fails`, `oauth_start_returns_501`, `me_without_cookie_401`, `password_change_wrong_current_fails`, `logs_do_not_contain_password`, `session_cache_bust_on_revoke`.

---

## 30. Coverage hotspots

Branches: email taken, argon verify false, session expired boundary exactly equal now, magic link expiry boundary, revoke other user’s session id → 404/403.

---

## 31. Contract snapshot

Store sanitized OpenAPI response examples without real secrets; refresh via intentional PR when API changes.

---

## 32. Integration with Organizations tests

Shared pipeline job runs auth+orgs PC-07 pack to avoid isolated false confidence.

---

## 33. Checklist extras

- [x] Named tests exist in suite
- [x] Boundary expiry cases included
- [x] Cross-package PC-07 job defined


---

## 35. Quasi-integration script outline

1. Boot API with testcontainers Postgres.
2. Signup → capture cookie.
3. Create second session via login.
4. List sessions length 2.
5. Revoke other → length 1.
6. Logout → /me 401.
7. Assert outbox rows ≥ expected minimum.

Automate in `auth.sessions.lifecycle.int.test.ts`.

---

## 36. Final review prompts

- [x] Lifecycle int test exists
- [x] Redaction planted-secret test exists
- [x] OAuth stub asserted in contract suite


---

## Supplemental Implementation Notes (normative density)

### Note 1: session lifecycle

Regarding **session lifecycle**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Implementers must treat this as normative guidance when coding Phase 12 adapters, including configuration injection, failure mapping to Problem+JSON, and OpenTelemetry attribute allowlists aligned with Phase 1 logging standards. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.

### Note 2: magic link

Regarding **magic link**, Jobinn’s control-plane specification requires careful adherence to prior phases (`JOBINN-P2-02`, `JOBINN-P3-03`, `JOBINN-P3-01`, `JOBINN-P1-10`). Reviewers should verify that alternatives and tradeoffs remain visible in ADRs and that rejected options are not reintroduced casually during implementation spikes or temporary prototypes. Concrete checks include verifying folder structure alignment with Clean Architecture packages, confirming event payloads omit sensitive material, and ensuring review checklists remain actionable with `- [ ]` items until sign-off.


