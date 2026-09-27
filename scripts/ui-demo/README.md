# UI demo seed / clean

Tagged demo data for dashboard UI testing. Scoped to:

| Field | Default |
|-------|---------|
| User email | `dev.jangramanish@gmail.com` |
| Org slug | `manish-org` |
| Project slug | `project-one` |

Markers (safe to delete without touching real data):

- Queues: `ui-demo-*`
- Job types: `ui.demo.*`
- Idempotency keys: `ui-demo:*`
- Schedules: `ui-demo-*` (+ `metadata.uiDemoSeed`)
- Workers: `ui-demo-worker-*` (Redis presence)

## Seed

```bash
# Local (host Postgres/Redis ports from compose)
export DATABASE_URL='postgresql://joborc:PASSWORD@127.0.0.1:5432/joborc'
export REDIS_URL='redis://127.0.0.1:6379'

pnpm ui-demo:seed
# or
node scripts/ui-demo/seed.mjs
```

On the VPS with Compose:

```bash
cd /path/to/JobOrc
set -a && source infra/.env.staging && set +a

# Reach Postgres published port, or exec through a throwaway node container
# that can import workspace packages — simplest host form if ports are published:
export DATABASE_URL="postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@127.0.0.1:${POSTGRES_PORT:-5432}/${POSTGRES_DB}"
export REDIS_URL="redis://127.0.0.1:${REDIS_PORT:-6379}"

pnpm ui-demo:seed
```

Creates: 3 queues, ~12 jobs (queued/running/succeeded/retrying/cancelled/failed+DLQ), attempts, 3 schedules, 2 workers.

## Clean (entirely removes seed data)

```bash
export DATABASE_URL=...
export REDIS_URL=...
pnpm ui-demo:clean
```

Does **not** delete the user, organization, or project.

## Override targets

```bash
SEED_USER_EMAIL=... SEED_ORG_SLUG=... SEED_PROJECT_SLUG=... pnpm ui-demo:seed
```
