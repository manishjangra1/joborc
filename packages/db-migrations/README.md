# @joborc/db-migrations

| Field | Value |
|---|---|
| **Document ID** | `JOBORC-P3-11` / `JOBORC-P12-03` |
| **Tool** | `node-pg-migrate` |
| **Clock** | Single linear version history |
| **SoR** | PostgreSQL |

---

## 1. Purpose

`packages/db-migrations` is the **single source of truth** for PostgreSQL DDL across all JobOrc services.
Per **JOBORC-P3-11 §5.1**, no application service (`apps/api`, `apps/worker`, `apps/scheduler`) or infrastructure package may own an independent migration clock or run migrations on pod startup.

---

## 2. Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection DSN (with migration privileges) |
| `JOBORC_MIGRATE_LOCK_TIMEOUT` | No | `10000` | Lock timeout in ms (aborts if locks cannot be acquired) |
| `JOBORC_MIGRATE_STATEMENT_TIMEOUT` | No | `30000` | Statement timeout in ms |
| `JOBORC_MIGRATE_VERBOSE` | No | `false` | Verbose migration logging |

---

## 3. How to Run Migrations

```bash
# Run pending migrations
pnpm --filter @joborc/db-migrations migrate:up

# Roll back the last migration (LOCAL/DEV ONLY)
pnpm --filter @joborc/db-migrations migrate:down

# Create a new migration file
pnpm --filter @joborc/db-migrations migrate:create -- <slug>
```

---

## 4. Operational & Architecture Rules

### 4.1 Expand / Contract Discipline (JOBORC-P3-11 §10.2)
- **Breaking changes must never land as big-bang drops.**
- **Adding columns:** Add column as `NULLABLE` → deploy writers → backfill → set `NOT NULL`.
- **Removing columns:** Stop all readers/writers in app deployment → drop column in subsequent release.
- **Renaming columns:** Add new column → dual-write → switch read → backfill → drop old.

### 4.2 Rollback Policy (JOBORC-P3-11 §10.5)
- **Forward-fix is the preferred production strategy.**
- `down` migrations are permitted **only in local development** for developer iteration.
- Never use `down` migrations in production as a recovery strategy for destructive schema operations.

### 4.3 Locking & Safety (JOBORC-P3-11 §10.3)
- `CREATE INDEX CONCURRENTLY` must run in its own migration with transactions disabled (`singleTransaction: false` or dedicated runner step).
- Table rewrites require an RFC and maintenance schedule.
