# Migration & Versioning Strategy — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P3-11` |
| **Phase** | 3 — Database Design |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md), [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md), [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md) |
| **Blocks** | Phase 4 schema application; Phase 8/9 migrate jobs in CI/CD |
| **Related** | [`09-indexes-constraints-partitions.md`](./09-indexes-constraints-partitions.md), [`10-retention-deletion-policies.md`](./10-retention-deletion-policies.md) |
| **Quality bar** | Expand/contract (Stripe-like) · Supabase SQL honesty · Turborepo/pnpm DX |

---

## 1. Purpose

This document selects Jobinn’s **schema migration tool**, **ownership model**, **version table**, **expand/contract / zero-downtime rules**, **locking**, **seed policy**, and **rollback policy** for PostgreSQL — the system of record ([`12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)).

Phase 1 folder structures allowed per-infra migrations with a single runner. Phase 3 **refines** that to a **single migrations package** with one linear history so `api`, `worker`, `scheduler`, and `outbox-relay` never diverge on schema version.

**Documentation only** — no migration files checked in as application runtime until Phase 12; this doc is the contract those files must obey.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MV-G1 | One recommended tool for the TS monorepo | ADR with tradeoffs |
| MV-G2 | Single linear schema history across services | One version table; one package |
| MV-G3 | Zero-downtime discipline via expand/contract | Breaking changes never land as big-bang DROP |
| MV-G4 | CI proves migrations from empty DB | Testing standards already require cold apply |
| MV-G5 | Rollback policy is honest (forward-fix preferred) | No fantasy “down” for data-destructive ops |
| MV-G6 | Multi-region ready: same migrations applied per regional SoR | No region-specific DDL forks in MVP |

### 2.1 Non-goals

- Choosing ORM query builder for repositories (Phase 4) — migrations stay SQL-first.
- Automating multi-region fan-out in MVP (single region — P2-15).
- Flyway-style Java ops stack as primary DX.

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Tool ADR | node-pg-migrate vs Flyway vs Atlas vs Drizzle migrate |
| Package layout | `packages/db-migrations` |
| Versioning | Schema version table + naming |
| Expand/contract | Patterns for column add/remove/rename |
| Locking | `LOCK`, `CREATE INDEX CONCURRENTLY`, timeouts |
| Seeds | What may and must not be seeded |
| Rollback | Policy + exceptions |
| Ownership | Who merges migrations; CODEOWNERS |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Redis key migrations | Ephemeral; version in app if needed |
| S3 key layout migrations | BlobStore versioning / GC |
| Data backfills as product features | Use-cases + feature flags |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| MV-R01 | All Postgres DDL applied via versioned migrations | P0 | Docs-before-code |
| MV-R02 | Single migrations package owned centrally | P0 | This ADR |
| MV-R03 | Expand/contract for incompatible changes | P0 | P1 branch strategy |
| MV-R04 | Schema version recorded in DB | P0 | Ops visibility |
| MV-R05 | Seeds limited to reference/system rows — not customer tenants | P0 | Safety |
| MV-R06 | Migration runner is a deploy step, not request-path | P0 | P2-14 stateless services |
| MV-R07 | Partial indexes / BRIN / CHECK / future PARTITION DDL expressible | P0 | P3-09 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| MV-NFR-01 | Migrate job fails closed if version mismatch | Deploy halts | Reliability |
| MV-NFR-02 | Long locks avoided on hot tables | CONCURRENTLY / expand pattern | NFR-01 |
| MV-NFR-03 | Same migration set runnable on local, preview, staging, prod | Topologies P2-14 | DX |

### 4.3 Decision — Migration tool (ADR)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **node-pg-migrate** | Native Node/TS; hand-written SQL; pnpm scripts; good for partial indexes/CHECK/PARTITION; familiar JS ecosystem | Weaker declarative drift detection than Atlas; `down` migrations tempt bad rollback habits | **Select (MVP → GA)** |
| B. Flyway | Excellent SQL versioning; battle-tested | JVM dependency in a pnpm+Turborepo beachhead; weaker DX for TS engineers | **Reject** as primary |
| C. Atlas | Declarative schema, lint destructive changes, CI plan | Extra binary/tooling surface; team must learn Atlas HCL/SQL flows | **Defer** as optional upgrade if drift lint becomes painful |
| D. Drizzle migrate | Tight TS types if Drizzle ORM chosen | Couples migrations to ORM; awkward for exclusion/BRIN/partition nuance; ORM not yet selected | **Reject until** Phase 4 explicitly selects Drizzle as infra ORM |

**Selected: `node-pg-migrate`.**

**Rationale:** Jobinn’s Phase 3 physical design needs **first-class SQL** (partial indexes, BRIN, CHECK, ready-to-partition comments, later `PARTITION BY`). A TypeScript monorepo (pnpm + Turborepo) should run migrations with Node — not a JVM sidecar. Drizzle is premature before repository ORM choice; Atlas remains a documented escape hatch.

**Refine Phase 1:** Prefer **one** `packages/db-migrations` package (linear order) over scattering version numbers across multiple `infra-*/migrations` trees. Infra packages **consume** the applied schema; they do not each own a version clock.

---

## 5. Architecture

### 5.1 Single migrations package

```mermaid
flowchart LR
  Dev[Engineer PR] --> MigPkg[packages/db-migrations]
  MigPkg --> Runner[pnpm migrate]
  Runner --> PG[(Postgres)]
  API[api] --> PG
  WRK[worker] --> PG
  SCH[scheduler] --> PG
  OUT[outbox-relay] --> PG
```

| Rule | Detail |
|------|--------|
| One clock | Only `db-migrations` may CREATE/ALTER/DROP |
| Many readers | All deployables assume schema ≥ N after migrate job |
| No startup migrate in api pods | Avoid race with multiple replicas (P2-14 HPA) |

### 5.2 Deploy topology

```text
CI: build → test (migrate from empty + integration)
CD staging/prod:
  1) migrate Job (Job/CronJob or release step) completes
  2) then roll api / worker / scheduler / outbox-relay
```

Preview envs: migrate against ephemeral Postgres per preview (P2-14).

### 5.3 Multi-region

When region pins exist (post-MVP), **the same migration files** apply to each regional primary. Do not fork `migrations/eu/` vs `migrations/us/` for product schema. Region-specific *data* (pins) is row content, not DDL ([`15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)).

---

## 6. Folder Structure

```text
packages/
  db-migrations/
    package.json                 # depends on node-pg-migrate, pg
    migrate.json | database.json # connection from env
    migrations/
      1736450000000_init-extensions.js
      1736450001000_identity.js
      1736450002000_jobs.js
      1736450003000_jobs_indexes.js
      …
    src/
      run.ts                     # thin CLI wrapper
    README.md                    # how to add a migration
apps/
  api/                           # does NOT own migrations
scripts/
  migrate.ts                     # optional turbo pipeline entry → db-migrations
```

**File style:** Prefer migrations that embed SQL strings (`pgm.sql` / `pgm.func`) for clarity; TypeScript only for control flow that SQL cannot express.

**Naming:** `{timestamp}_{slug}.js` (node-pg-migrate default). Slug matches intent: `add_jobs_terminal_at`, `ix_jobs_claim_ready`.

---

## 7. Component Hierarchy

| Component | Role |
|-----------|------|
| `packages/db-migrations` | Source of truth for DDL versions |
| Migrate CI job / CD step | Applies pending migrations |
| CODEOWNERS `@data-platform` | Required review on `migrations/**` |
| `infra-*-postgres` | Queries only; may ship *suggested* SQL in docs/PRs but lands via db-migrations |
| Feature flags | Gate app reads/writes during expand/contract |

---

## 8. Data Flow

```text
PR adds migration N+1
  → CI spins Postgres
  → migrate up from 0
  → integration tests
  → merge
CD:
  → migrate up to N+1 (locks version table row)
  → deploy services compatible with N+1 (and N during expand window)
```

---

## 9. Sequence / Mermaid

### 9.1 Expand / contract column rename

```mermaid
sequenceDiagram
  participant Dev
  participant Mig as db-migrations
  participant API as api/worker
  participant PG as Postgres

  Dev->>Mig: M1 expand: ADD new_col; backfill
  Mig->>PG: APPLY M1
  Dev->>API: Deploy dual-read/write old+new
  Dev->>Mig: M2 backfill finish / enforce NOT NULL
  Mig->>PG: APPLY M2
  Dev->>API: Deploy new_col only
  Dev->>Mig: M3 contract: DROP old_col
  Mig->>PG: APPLY M3
```

### 9.2 Zero-downtime index add

```mermaid
sequenceDiagram
  participant Mig
  participant PG
  Mig->>PG: CREATE INDEX CONCURRENTLY (not in TX)
  Note over Mig,PG: node-pg-migrate: disable transaction for this migration
  Mig->>PG: record version
```

---

## 10. Database

### 10.1 Schema version table

`node-pg-migrate` uses:

```text
pgmigrations (
  id serial,
  name varchar,
  run_on timestamp
)
```

** Normative rules:**

- Never edit rows manually in prod without incident review.
- Never delete a migration file that has been applied to staging/prod.
- Optional: also store `git_sha` in an ops table later — not required for MVP.

### 10.2 Expand / contract patterns

| Change | Expand | Contract |
|--------|--------|----------|
| Add column | ADD NULLABLE → deploy writers → backfill → SET NOT NULL | — |
| Remove column | Stop writers (deploy) → DROP | After no readers |
| Rename | Add new → dual write → switch read → drop old | Never `RENAME` in place under load without dual |
| Enum / status | ADD value (PG careful) / prefer CHECK replace in expand steps | Drop old value only when data gone |
| Index | `CREATE INDEX CONCURRENTLY` | `DROP INDEX CONCURRENTLY` |
| FK | Add NOT VALID → VALIDATE | Drop when unused |
| Partition attach | Growth runbook (P3-09) as multi-PR expand | |

### 10.3 Locking & safety

| Practice | Rule |
|----------|------|
| Statement timeout | Set on migrate session; abort pathological locks |
| Lock timeout | Prefer fail migrate over blocking enqueue indefinitely |
| Hot table ALTER | Prefer expand patterns; avoid `ALTER … TYPE` rewrite without plan |
| `CREATE INDEX CONCURRENTLY` | Own migration with **transactions disabled** |
| Table rewrite | Maintenance window + RFC |
| Advisory locks | Migrate runner should be **singleton** per environment |

### 10.4 Seed data policy

| Allowed seeds | Forbidden seeds |
|---------------|-----------------|
| Extensions (`pgcrypto`, etc.) | Fake customer orgs in prod |
| System roles / plan catalog rows | API keys with real secrets |
| Feature flag defaults (if stored) | Random job history |
| Local/dev fixtures via **separate** `seeds/dev.sql` | Running dev seeds in prod migrate path |

**Decision:** Production migrate path is **DDL + essential reference data only**. Dev seeds are opt-in scripts, never automatic on migrate up in prod.

### 10.5 Rollback policy

| Situation | Policy |
|-----------|--------|
| Migration failed mid-way (TX aborted) | Fix forward; re-run |
| Migration succeeded; app bug | **Forward-fix** with new migration; feature flag off |
| `down` migrations | Allowed in **local/dev only** for iteration; **not** used as prod rollback strategy |
| Destructive data loss | Restore from PITR (P2-12); accept RPO of backup window — not “migrate down” |
| Expand already deployed | Contract only after app no longer depends on old shape |

**Honesty rule:** `down` that cannot restore deleted customer rows is forbidden as a safety narrative.

---

## 11. Interfaces

```text
# package scripts (illustrative)
pnpm --filter @jobinn/db-migrations migrate:up
pnpm --filter @jobinn/db-migrations migrate:down   # local only
pnpm --filter @jobinn/db-migrations migrate:create -- <slug>
pnpm --filter @jobinn/db-migrations migrate:status
```

Env:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres DSN (migrate role) |
| `JOBINN_MIGRATE_LOCK_TIMEOUT` | Lock timeout |
| `JOBINN_MIGRATE_STATEMENT_TIMEOUT` | Statement timeout |

Migrate role privileges: DDL on app schema; not a superuser in prod if avoidable (extensions may need bootstrap once).

---

## 12. API Design

N/A public. Internal contract:

- Services expose `/readyz` requiring schema compatibility — optional check that `pgmigrations` latest name ≥ bundled `MINIMUM_SCHEMA_VERSION` constant shipped with the binary.
- Mismatch → fail ready (avoid half-old traffic).

---

## 13. Events

Schema migrations do **not** emit domain outbox events. Ops may emit metric/log:

| Signal | Meaning |
|--------|---------|
| `jobinn_migrate_success` | Version applied |
| `jobinn_migrate_duration_seconds` | Observe lock risk |
| Structured log | migration name, git sha |

---

## 14. Security

| Control | Detail |
|---------|--------|
| Credentials | Migrate DSN from secret manager (P2-14); not in app runtime secret if separable |
| Least privilege | Migrate role ≠ app CRUD role when feasible |
| Review | CODEOWNERS on migrations; P1 review process for lock risk |
| No customer data in migration files | Use backfill jobs for data, reviewed separately |
| Injection | Migrations are trusted code — still avoid string-concat from env into SQL identifiers unsafely |

---

## 15. Performance

- Run migrate **before** traffic shift.
- Shadow-measure `CREATE INDEX CONCURRENTLY` duration on staging clone.
- Split huge backfills into app-level batched jobs gated by flags (not one multi-hour transaction).
- Future partition conversion (P3-09) is its own RFC with capacity plan.

---

## 16. Testing

| Test | Assert |
|------|--------|
| CI cold start | Empty DB → all migrations up → integration suite green |
| Idempotency | Second migrate up is no-op |
| Expand/contract fixture | Dual-write period tested with old and new app builds if feasible |
| Lock regression | PR template asks “lock risk?” ([`15-review-process.md`](../01-engineering/15-review-process.md)) |
| Preview | Ephemeral DB migrates on each preview deploy |

---

## 17. Future Expansion

| Capability | Change |
|------------|--------|
| Atlas lint in CI | Optional shadow schema diff without replacing node-pg-migrate history |
| Drizzle ORM | Keep SQL migrations; do **not** auto-switch to Drizzle Kit as SoT without ADR |
| Multi-region | Same package; CD fans out migrate job per regional DSN |
| Dedicated tenant DBs | Apply same versions per cell; track version per DSN |
| Partition DDL | Still node-pg-migrate SQL migrations |

---

## 18. Implementation Order

1. Scaffold `packages/db-migrations` with node-pg-migrate + CI cold apply.
2. Port Phase 3 DDL (P3-03…P3-09) into ordered migrations.
3. Wire CD migrate-before-rollout for staging/prod.
4. Add `MINIMUM_SCHEMA_VERSION` ready check in api/worker.
5. Document expand/contract examples in package README.
6. Enforce CODEOWNERS + review checklist.
7. Revisit Atlas only if destructive-change lint gaps appear.

---

## 19. Review Checklist

- [x] Tool ADR selects **node-pg-migrate** with Flyway / Atlas / Drizzle tradeoffs recorded
- [x] Single migrations package (`packages/db-migrations`) supersedes per-service version clocks
- [x] Schema version table (`pgmigrations`) documented
- [x] Expand/contract + zero-downtime index rules defined
- [x] Locking / CONCURRENTLY / timeout practices defined
- [x] Seed policy: reference data only on prod migrate path
- [x] Rollback = forward-fix; `down` not prod strategy
- [x] Multi-service ownership clarified; migrate not on request path
- [x] Multi-region: same DDL per regional SoR (P2-15 anti-corner)
- [x] CI cold-apply requirement cited
- [x] Documentation only — no application code introduced

---

## 20. References

- [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md) — monorepo; prior migrate ownership note  
- [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md) — expand/contract on `main`  
- [`../01-engineering/15-review-process.md`](../01-engineering/15-review-process.md) — migration review obligations  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)  
- [`09-indexes-constraints-partitions.md`](./09-indexes-constraints-partitions.md)  
- [`10-retention-deletion-policies.md`](./10-retention-deletion-policies.md)  
