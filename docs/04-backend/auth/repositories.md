# Auth Repositories

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-AUTH-REPOS` |
| **Phase** | 4 — Backend Services |
| **Parent** | [`README.md`](./README.md) |
| **Depends on** | `JOBINN-P3-03`, `JOBINN-P3-01` tenancy, `JOBINN-P1-04` |
| **Last updated** | 2026-09-09 |

---

## 1. Purpose

Specifies repository ports and Postgres adapter behaviors for Auth-owned tables (`users`, `sessions`, magic-link tokens) so Phase 12 implements without inventing predicates or hash handling.

---

## 2. Goals

| ID | Goal |
|----|------|
| AUTH-RP-G1 | One port per aggregate persistence concern |
| AUTH-RP-G2 | Soft-delete and revoke semantics match P3-03 |
| AUTH-RP-G3 | Test doubles injectable; no SQL in use-cases |

---

## 3. Scope

In: `UserRepository`, `SessionRepository`, `MagicLinkRepository`. Out: memberships/projects/api_keys repos (Organizations / API Keys).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-RP-R01 | Map columns exactly to P3-03 | P0 |
| AUTH-RP-R02 | Active user queries filter `deleted_at IS NULL` | P0 |
| AUTH-RP-R03 | `getValid` sessions require `revoked_at IS NULL AND expires_at > now()` | P0 |
| AUTH-RP-R04 | Never return or log plaintext tokens | P0 |
| AUTH-RP-R05 | Unit of Work participates in shared TX with Organizations bootstrap | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  UC[Use-cases] --> Ports
  Ports --> PgUser[UserRepositoryPg]
  Ports --> PgSess[SessionRepositoryPg]
  Ports --> PgMagic[MagicLinkRepositoryPg]
  PgUser --> PG[(identity schema)]
  PgSess --> PG
  PgMagic --> PG
```

**Decision — Repository returns domain entities, not DB rows**

| Alternative | Decision |
|-------------|----------|
| Return raw row types to use-cases | Reject |
| Map to domain User/Session | **Select** |

---

## 6. Folder Structure

```text
packages/application-identity/src/ports/
  user-repository.ts
  session-repository.ts
  magic-link-repository.ts
packages/infra-identity-postgres/src/
  user-repository.pg.ts
  session-repository.pg.ts
  magic-link-repository.pg.ts
  mappers/
```

---

## 7. Component Hierarchy

Ports (interfaces) → PG adapters → `pg` pool / transactional client. Mappers isolate column names (`snake_case`) from domain (`camelCase`) per P1-02.

---

## 8. Data Flow

Use-case obtains `Tx` from UoW → repositories use `tx` → commit at application boundary.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant UC as SignupUser
  participant UoW as UnitOfWork
  participant UR as UserRepository
  participant OR as Org command
  participant SR as SessionRepository

  UC->>UoW: begin
  UC->>UR: create(user)
  UC->>OR: bootstrap(org)
  UC->>SR: create(session)
  UC->>UoW: commit
```

---

## 10. Database

Cite **P3-03** column dictionaries for `users` and `sessions`. Magic link:

```sql
-- Phase 4 migration extension (normative intent)
CREATE TABLE identity.magic_link_tokens (
  id           uuid PRIMARY KEY,
  email        citext NOT NULL,
  token_hash   text NOT NULL,
  expires_at   timestamptz NOT NULL,
  consumed_at  timestamptz NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX magic_link_tokens_token_hash_uidx
  ON identity.magic_link_tokens (token_hash);
```

---

## 11. Interfaces

### 11.1 `UserRepository`

| Method | SQL intent | Notes |
|--------|------------|-------|
| `create` | `INSERT users` | UUIDv7 from app |
| `findActiveByEmail` | `SELECT … WHERE email=$1 AND deleted_at IS NULL` | citext |
| `findActiveById` | by id + active | |
| `updatePasswordHash` | `UPDATE password_hash, updated_at` | |
| `softDelete` | set `deleted_at` | rare; retention P3-10 |

Unique violation on email → map to `JOBINN-AUTH-EMAIL-TAKEN`.

### 11.2 `SessionRepository`

| Method | SQL intent |
|--------|------------|
| `create` | INSERT sessions |
| `getValidByTokenHash` | hash match + not revoked + not expired |
| `touchLastSeen` | UPDATE last_seen_at (throttled) |
| `revoke` | SET revoked_at WHERE id AND user_id |
| `revokeAllForUser` | SET revoked_at WHERE user_id AND revoked_at IS NULL |
| `listActiveForUser` | filter active; order by created_at DESC; cursor |

**PC-07:** Sessions are not tenant rows; do not invent `organization_id` on sessions. Tenant scope comes from memberships after auth.

### 11.3 `MagicLinkRepository`

| Method | Intent |
|--------|--------|
| `create` | INSERT hash + expiry |
| `consumeValid` | SELECT FOR UPDATE; check expiry; set consumed_at; fail if already consumed |

### 11.4 Caching decorator (optional)

`CachingSessionRepository` wraps `getValidByTokenHash` with Redis; `revoke*` deletes cache keys. Cache is non-SoR (P2-12).

---

## 12. API Design

N/A — persistence ports only.

---

## 13. Events

Repositories do not publish events; use-cases append outbox after successful writes in same TX.

---

## 14. Security

- Prepared statements only.
- Token hashing in application/crypto adapter before repo `create`.
- DB role least privilege: DML on identity auth tables only.
- Cross-tenant tests N/A for sessions; still test user soft-delete hides login.

---

## 15. Performance

- Unique index lookups only on verify paths.
- Throttle `touchLastSeen` (e.g. at most once per minute) to reduce write amplification.
- Connection pool shared; short transactions.

---

## 16. Testing

- Repository integration tests against testcontainers Postgres.
- Partial unique email: soft-deleted email reusable.
- Concurrent magic-link consume: only one wins.
- Session expiry boundary at `expires_at`.

---

## 17. Future Expansion

WebAuthn credential repository; OAuth connection repository activating P3 stubs.

---

## 18. Implementation Order

1. UserRepository. 2. SessionRepository. 3. UoW wiring. 4. MagicLinkRepository. 5. Cache decorator. 6. Integration tests.

---

## 19. Review Checklist

- [x] Purpose / Goals / Scope
- [x] Requirements cite P3-03 / soft-delete
- [x] Architecture ADR domain mapping
- [x] Folder structure
- [x] Component hierarchy
- [x] Data flow UoW
- [x] Sequence signup TX
- [x] Database + magic link DDL intent
- [x] Interfaces method tables
- [x] API N/A
- [x] Events ownership clarified
- [x] Security
- [x] Performance
- [x] Testing
- [x] Future expansion
- [x] Implementation order
- [x] PC-07 session non-tenant note

---

**End of JOBINN-P4-AUTH-REPOS**


---

## 20. SQL sketches (informative)

### findActiveByEmail

```sql
SELECT id, email, password_hash, name, email_verified_at, created_at, updated_at
FROM identity.users
WHERE email = $1 AND deleted_at IS NULL;
```

### getValidByTokenHash

```sql
SELECT id, user_id, expires_at, revoked_at, user_agent, ip_inet, created_at, last_seen_at
FROM identity.sessions
WHERE token_hash = $1
  AND revoked_at IS NULL
  AND expires_at > now();
```

### consume magic link

```sql
UPDATE identity.magic_link_tokens
SET consumed_at = now()
WHERE token_hash = $1
  AND consumed_at IS NULL
  AND expires_at > now()
RETURNING email;
```

---

## 21. Mapping exceptions

| DB condition | Domain error |
|--------------|--------------|
| unique_violation email | EMAIL_TAKEN |
| unique_violation token_hash | treat as conflict / regenerate |
| 0 rows consume | MAGIC_LINK_INVALID |
| 0 rows session | UNAUTHORIZED |

---

## 22. Transactional boundaries

`SignupUser` UoW includes: user insert, org bootstrap ports, session insert, outbox rows. Email send **after** commit (or outbox email worker) to avoid phantom emails on rollback.

---

## 23. Read replicas

Auth verify paths use primary (session revoke must be immediately visible). List sessions may use primary too for simplicity MVP.

---

## 24. Migration coupling

Repositories assume P3-03 columns exist. Magic link table migration must ship before enabling magic-link routes (feature flag).

---

## 25. Fake implementations for tests

In-memory maps keyed by email/hash; simulate partial unique by checking deleted flags. Clock injectable for expiry tests.

---

## 26. Connection pooling notes

Auth traffic spiky at morning login; pool sized with API. Avoid holding transactions open during Argon2 verify — verify **before** beginning wide UoW when possible (login: read user, verify, then short TX for session insert).

---

## 27. Decision — hash in repo vs adapter

| Alternative | Decision |
|-------------|----------|
| Repo accepts plaintext and hashes | Leaks into infra layer |
| Application hashes; repo stores hash only | **Select** |

---

## 28. Review addendum

- [x] SQL matches P3-03
- [x] Exception mapping complete
- [x] UoW email-after-commit noted
- [x] Primary read for sessions noted


---

## 29. Index usage explain expectations

`EXPLAIN` on getValidByTokenHash should show index scan on `sessions_token_hash_uidx`. findActiveByEmail uses `users_email_active_uidx`. Regressions failing to use indexes fail performance smoke.

---

## 30. Soft-delete user implications

Soft-deleted users cannot login. Sessions should be bulk-revoked in the soft-delete user playbook (Auth command `SoftDeleteUser` deferred) — call out dependency for account deletion (P3-10).

---

## 31. Pagination for sessions

Keyset on `(created_at DESC, id DESC)`. Do not use OFFSET. Include revoked optionally via query flag for security history — default active only.

---

## 32. Multi-region note

Sessions are region-local in active-passive design (P2-15). Failover may drop Redis cache; Postgres SoR remains. Document sticky region for dashboard sessions post-MVP.

---

## 33. Encryption at rest

Rely on Postgres storage encryption; token_hash still one-way. No separate column encryption for hashes.

---

## 34. Checklist extras

- [x] Explain plans captured in tuning note
- [x] Account deletion session revoke linked
- [x] Keyset pagination specified


---

## 35. Adapter error translation table (extended)

| pg code | condition | map |
|---------|-----------|-----|
| 23505 | users_email_active_uidx | EMAIL_TAKEN |
| 23505 | sessions_token_hash_uidx | regenerate token (should be rare) |
| 23503 | FK user missing | conflict / invariant bug |
| idle_in_tx timeout | long TX | fail operation |

---

## 36. Final review prompts

- [x] Are plaintext tokens impossible to pass into INSERT by type system (branded hash types)?
- [x] Is UoW documented for signup across Auth+Orgs packages?
- [x] Magic link migration flagged before route enablement?
