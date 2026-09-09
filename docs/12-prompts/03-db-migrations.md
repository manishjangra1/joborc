# DB Migrations — AI Coding Prompt Pack

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-03` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Data |
| **Last updated** | 2026-09-09 |
| **Depends on** | Pack [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) complete; `/docs/03-database/11-migration-versioning-strategy.md` (**JOBINN-P3-11**); `/docs/03-database/03-identity-organizations-schema.md` (**JOBINN-P3-03**); `/docs/03-database/04-queues-jobs-attempts-schema.md` (**JOBINN-P3-04**); `/docs/03-database/01-data-architecture-tenancy.md`; `/docs/03-database/09-indexes-constraints-partitions.md` (MVP indexes only) |
| **Blocks** | Identity services, queue adapters, worker persistence |
| **Module name (auth phrase)** | `db-migrations` |
| **Global order** | **2 — migrations** |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until human says:** `Implement db-migrations`

---

## 1. Purpose

Prompt pack for **`packages/db-migrations`** using **`node-pg-migrate`** (ADR in JOBINN-P3-11): single linear schema history for MVP tables required by identity, jobs, and outbox — the durability spine behind **PC-01** `await jobs.enqueue(...)`.

**MVP migration content (this pack):**

1. Extensions / schemas (`identity`, `jobs`, … as cited).
2. **Identity** tables per P3-03 (orgs, users, memberships, projects, sessions, invitations, api_keys, identity outbox).
3. **Jobs** tables per P3-04 (queues, jobs, job_attempts, dead_letter_jobs, idempotency_keys, outbox_messages).
4. Hot-path indexes cited as MVP in P3-04 / P3-09 — **only** those marked required; do not invent indexes.

**Not in this pack:** billing writers, schedules cron writers (DDL may be stubbed only if P3-05 says MVP DDL ready — if unclear, RFC), search, audit full depth beyond what P3-03/04 require.

Migrations are **SQL-first specs from Phase 3**. Phase 12 turns documented `CREATE TABLE` contracts into versioned migration files — without changing columns.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MIG-G1 | One package, one clock | `packages/db-migrations` only |
| MIG-G2 | Tool = node-pg-migrate | Per P3-11 ADR |
| MIG-G3 | Identity + jobs + outbox apply from empty DB | CI cold apply |
| MIG-G4 | Expand/contract discipline | No big-bang DROP |
| MIG-G5 | No startup migrate in api pods | Runner is deploy/CI step |
| MIG-G6 | Seeds safe | No customer tenants; reference only if P3-11 allows |

---

## 3. Doc Citations Table

| Topic | Path | Doc ID |
|-------|------|--------|
| Migration tool & package layout | `/docs/03-database/11-migration-versioning-strategy.md` | JOBINN-P3-11 |
| Identity DDL | `/docs/03-database/03-identity-organizations-schema.md` | JOBINN-P3-03 |
| Jobs / queues / attempts / DLQ / idempotency / outbox | `/docs/03-database/04-queues-jobs-attempts-schema.md` | JOBINN-P3-04 |
| Tenancy columns / PC-07 | `/docs/03-database/01-data-architecture-tenancy.md` | P3-01 / PC-07 |
| ER context | `/docs/03-database/02-core-er-diagrams.md` | P3-02 |
| Indexes | `/docs/03-database/09-indexes-constraints-partitions.md` | P3-09 |
| Retention (no product TTL invention) | `/docs/03-database/10-retention-deletion-policies.md` | P3-10 |
| Folder ownership | `/docs/01-engineering/03-folder-structures.md` | P1-03 |
| Storage SoR | `/docs/02-architecture/12-storage-architecture.md` | P2-12 |
| Phase index | `/docs/03-database/00-index.md` | P3-00 |
| Universal rules | `/docs/12-prompts/01-universal-implementation-rules.md` | P12-01 |

---

## 4. Architecture Notes (for implementers)

```mermaid
flowchart LR
  Dev[PR migration N+1] --> Pkg[packages/db-migrations]
  Pkg --> Runner[pnpm migrate]
  Runner --> PG[(Postgres)]
  API[apps/api] --> PG
  WRK[apps/worker] --> PG
```

| Rule | Cite |
|------|------|
| Only db-migrations may DDL | P3-11 |
| Connection from env — never hardcoded URL | P3-11, P12 anti-patterns |
| Prefer `pgm.sql` / SQL strings | P3-11 |
| Naming `{timestamp}_{slug}.js` | P3-11 |
| Forward-fix preferred; honest down policy | P3-11 |
| Same files all envs/regions | P3-11 §5.3 |

**Suggested migration sequence (slugs illustrative — timestamps from tool):**

1. `init-extensions` — `pgcrypto` / `citext` / etc. **only if P3-03/04 require**
2. `identity-schema` — create `identity` schema + tables
3. `jobs-schema` — create `jobs` schema + tables
4. `jobs-indexes` — MVP indexes from P3-04/P3-09
5. Optional stub schedules schema **only if** P3-05 and P0 MVP say DDL ready without writers

If P3 docs disagree on extension list → **RFC**, do not guess.

---

## 5. Ordered Prompt Blocks

### Prompt 1 — Architecture

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Architecture
Auth phrase: Implement db-migrations

Cite /docs/03-database/11-migration-versioning-strategy.md and confirm:
- Tool: node-pg-migrate (not Flyway/Atlas/Drizzle migrate as primary)
- Package: packages/db-migrations
- Deploy: migrate job before roll api/worker; never migrate on api startup
- MVP table set: identity.* (P3-03) + jobs.* including outbox/idempotency (P3-04)

Produce Migration Architecture Plan listing exact tables to create with doc section anchors. Flag any P3 “optional/stub” table — exclude unless marked MVP Yes.

Do not write migration files in this stage.
```

### Prompt 2 — Folder Structure

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Folder Structure

Create packages/db-migrations per P3-11 §6:
- package.json (depends on node-pg-migrate, pg)
- migrate.json or database.json — connection STRICTLY from env vars named as docs/config standards allow; if env names unspecified, RFC
- migrations/ directory
- src/run.ts thin CLI wrapper if cited
- README how to add migration (ops hygiene)

Wire turbo/pnpm scripts: migrate:up, migrate:down (down discouraged for destructive — document P3-11 rollback policy).
apps/api must NOT own migrations.
```

### Prompt 3 — Interfaces

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Interfaces

No domain ports. Define TypeScript types ONLY if needed for the runner CLI. Do not invent an ORM schema layer — migrations stay SQL-first (P3-11).
Document the version table node-pg-migrate uses; do not create a second custom version table unless P3-11 requires.
```

### Prompt 4 — Entities

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Entities (physical tables)

Translate P3-03 and P3-04 CREATE TABLE specifications into migration SQL.
Rules:
- Columns, types, nullability, CHECKs, uniques, FKs EXACTLY as specified
- organization_id + project_id on tenant-owned jobs tables per PC-07 / P3-01
- Soft delete deleted_at where specified
- version column for jobs optimistic concurrency if P3-04 requires
- API keys: key_prefix + key_hash only — never plaintext column
- Sessions: token_hash — never plaintext
- Payload: inline XOR blob ref columns as P3-04; do not add job_payloads table (rejected default)
- outbox_messages columns frozen per P3-04
- idempotency_keys unique (project_id, key) per P3-04
- UUIDv7 generation strategy EXACTLY as P3 specifies (app-side vs DB) — if ambiguous, RFC

If DDL in docs is incomplete for a required MVP table, STOP and RFC.
```

### Prompt 5 — Repositories

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Repositories

Not applicable for SQL package. Ensure infra-*-postgres packages remain consumers only — they must not ship competing migration clocks (P3-11).
Add a comment in infra package README: “DDL via packages/db-migrations only.”
```

### Prompt 6 — Services

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Services

Implement migrate runner service/script as thin wrapper. Fail closed on error. Locking/timeouts per P3-11 (statement_timeout / lock_timeout if specified). Do not embed business seed of orgs/users.
```

### Prompt 7 — Controllers

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Controllers

No HTTP controllers. CLI only. Forbidden: migrate endpoint on apps/api.
```

### Prompt 8 — Tests

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Tests

Per P3-11 MV-G4 and P1-11:
1. CI spins Postgres (testcontainers or service container as DevOps docs allow — if CI image unspecified, RFC rather than invent cloud vendor)
2. migrate up from empty
3. Assert critical tables/columns exist (information_schema checks)
4. Assert unique constraints on idempotency and api key prefix as cited
5. Re-run migrate up — idempotent no-op
6. Optional: expand/contract dry-run documentation test

No skipping tests.
```

### Prompt 9 — Implementation

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Implementation

Land migration files in order:
1. extensions/schemas
2. identity tables (P3-03 MVP list)
3. jobs tables (P3-04 MVP list)
4. MVP indexes (P3-04 hot-path + P3-09 required only)
Use CREATE INDEX CONCURRENTLY only when P3-11/P3-09 say so — note CONCURRENTLY cannot run inside a transaction; follow tool constraints or RFC.

Seeds: only if P3-11 seed policy allows reference rows — never customer tenants.

Config: DATABASE_URL or documented env — no hardcoded hosts.
```

### Prompt 10 — Review

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Review

Diff every created column against P3-03 and P3-04 tables. Any extra column = bug or RFC. Any missing MVP column = fail.
Verify leases are NOT postgres SoR tables (Redis note in P3-04).
Verify plaintext secrets columns absent.
```

### Prompt 11 — Refactor

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Refactor

Split oversized migrations for readability without changing applied checksum history if already merged — follow expand/contract. Prefer clarity of SQL. Do not switch tools to Prisma migrate without RFC.
```

---

## 6. MVP Table Checklist (acceptance aid)

### Identity (P3-03)

- [x] `identity.organizations`
- [x] `identity.users`
- [x] `identity.memberships`
- [x] `identity.projects`
- [x] `identity.sessions`
- [x] `identity.invitations`
- [x] `identity.api_keys`
- [x] `identity.outbox_messages`
- [x] OAuth/SSO stubs only if P3-03 marks stub DDL for MVP

### Jobs (P3-04)

- [x] `jobs.queues`
- [x] `jobs.jobs`
- [x] `jobs.job_attempts`
- [x] `jobs.dead_letter_jobs`
- [x] `jobs.idempotency_keys`
- [x] `jobs.outbox_messages`
- [x] State CHECKs / enums as specified
- [x] `version` CAS column if specified
- [x] Payload inline XOR blob_ref columns

---

## 7. Acceptance / Definition of Done

- [x] `packages/db-migrations` uses node-pg-migrate
- [x] Linear history; single version clock
- [x] Identity + jobs + outbox MVP tables match P3-03/P3-04
- [x] Cold apply from empty succeeds in CI
- [x] No hardcoded DB URLs
- [x] No migrate-on-boot in api
- [x] No invented columns/indexes
- [x] Seeds policy respected
- [x] Human said `Implement db-migrations`

---

## 8. Review Checklist

- [x] P3-11 ADR followed (tool + package)
- [x] P3-03 tables exact
- [x] P3-04 tables exact
- [x] PC-07 tenant columns present where required
- [x] Outbox same-TX capable (columns exist; app TX later)
- [x] Expand/contract / rollback policy documented in package README
- [x] CODEOWNERS note for migrations/** if git standards require
- [x] Gate line on all prompts
- [x] Tests not skipped
- [x] Explicit hold until auth phrase

---

## 9. Traceability Matrix (migrations)

| Req ID | Concern | Doc path | Stage |
|--------|---------|----------|-------|
| P3-11 ADR | Tool = node-pg-migrate | `/docs/03-database/11-migration-versioning-strategy.md` | Architecture |
| P3-11 §6 | Package layout | same | Folder Structure |
| P3-11 MV-G4 | Cold apply CI | same | Tests |
| P3-03 | Identity DDL exact | `/docs/03-database/03-identity-organizations-schema.md` | Entities |
| P3-04 | Jobs/outbox/idempotency DDL | `/docs/03-database/04-queues-jobs-attempts-schema.md` | Entities |
| P3-01 / PC-07 | Tenant columns | `/docs/03-database/01-data-architecture-tenancy.md` | Entities |
| P3-09 | MVP indexes only | `/docs/03-database/09-indexes-constraints-partitions.md` | Implementation |
| P3-10 | Retention — no invented TTL | `/docs/03-database/10-retention-deletion-policies.md` | Architecture |
| P2-12 | PG SoR; blobs elsewhere | `/docs/02-architecture/12-storage-architecture.md` | Review |
| P1-03 | Ownership of migrations pkg | `/docs/01-engineering/03-folder-structures.md` | Folder Structure |
| PC-01 | Durability spine for enqueue | `/docs/00-product/01-product-vision.md` | Architecture |

---

## 10. Failure Modes & Gap→RFC (migrations)

| Failure mode | Example | Correct action | Forbidden |
|--------------|---------|----------------|-----------|
| Invented column | `jobs.jobs.priority_class` not in P3-04 | RFC or delete | “Useful for later” |
| Wrong tool | Prisma migrate / Flyway primary | Cite P3-11 ADR; RFC to change ADR first | Switch for familiarity |
| Startup migrate | API pod runs migrate on boot | Separate job; P3-11 | Convenience |
| Big-bang DROP | DROP TABLE in up | Expand/contract; RFC | Destructive up |
| Plaintext secrets | `api_keys.secret` column | Hash+prefix only per P3-03 | Store plaintext |
| Lease table in PG | `job_leases` as SoR | Redis note in P3-04 — RFC if wanting PG leases | Invent table |
| Hardcoded URL | `postgres://localhost` in repo | Env only | Commit DSN |
| Index invention | Extra GIN “just in case” | Only P3-04/P3-09 MVP | Speculative indexes |
| Customer seeds | Seed real tenants | P3-11 seed policy | Fake prod data |

**Worked RFC:** extension list disagreement.

```markdown
# RFC-JOBINN-20260909-pg-extensions-list
## Problem
P3-03 mentions citext; P3-04 silent; implementer unsure pgcrypto.
## Docs consulted
/docs/03-database/03-identity-organizations-schema.md
/docs/03-database/04-queues-jobs-attempts-schema.md
/docs/03-database/11-migration-versioning-strategy.md
## Options
A) Only extensions explicitly required by CREATE statements
B) Pre-install common set documented in new P3-11 subsection
## Recommendation
A — do not guess pgcrypto if app-side UUIDv7.
## Impact on PC-01
None if UUIDv7 strategy remains as P3 specifies.
```

---

## 11. Session Runbook (db-migrations)

1. Prerequisite: [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) DoD (package placeholder exists).
2. Say: `Implement db-migrations`.
3. Paste Universal Rules + Prompt 1 Architecture (table list with anchors).
4. Folder Structure per P3-11 §6 — env-driven connection; no api-owned migrations.
5. Entities stage translates P3-03/P3-04 **exactly**.
6. Tests: empty Postgres → migrate up → assert tables/constraints → re-run no-op.
7. Review: column diff vs docs; zero extras.
8. Hand off to identity pack [`04`](./04-auth-organizations-api-keys.md).

**Dense Prompt — Entities (expanded):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: db-migrations
Stage: Entities (physical tables)
Auth: Implement db-migrations

Translate /docs/03-database/03-identity-organizations-schema.md and /docs/03-database/04-queues-jobs-attempts-schema.md into migration SQL.

Acceptance criteria:
- [x] Columns/types/nullability/CHECKs/uniques/FKs match docs byte-for-intent
- [x] organization_id + project_id on tenant-owned jobs tables (PC-07)
- [x] api_keys: key_prefix + key_hash only — never plaintext
- [x] sessions: token_hash only
- [x] Payload inline XOR blob_ref per P3-04 — no invented job_payloads table
- [x] outbox_messages + idempotency_keys columns frozen per P3-04
- [x] UUIDv7 strategy exactly as P3 — ambiguous → RFC
- [x] Incomplete DDL for MVP table → STOP + RFC
- [x] No hardcoded DB URLs
- [x] No business logic in SQL beyond cited constraints
```

---

## 12. Cross-Links

| Related | Path | Why |
|---------|------|-----|
| Prev | [`02-monorepo-scaffold.md`](./02-monorepo-scaffold.md) | Package shell |
| Next | [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | Consumes identity.* |
| Storage | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | Payload columns consumers |
| Queue | [`06-queue-service.md`](./06-queue-service.md) | jobs.* SoR |
| Worker | [`07-worker-runtime.md`](./07-worker-runtime.md) | attempts / CAS |
| Scheduler | [`08-scheduler.md`](./08-scheduler.md) | Schedules DDL only if P3-05 MVP |
| Universal | [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md) | Anti big-bang / secrets |
| Index | [`00-index.md`](./00-index.md) | Order slot 2 |

---

## Explicit hold

**Do not implement until human says:** `Implement db-migrations`
