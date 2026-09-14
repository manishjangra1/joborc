# Local setup

Run the full JobOrc stack on your machine: PostgreSQL, Redis, MinIO, API, platform worker, and dashboard.

## Prerequisites

| Tool | Version |
|------|---------|
| **Node.js** | 20+ |
| **pnpm** | 9.15.4 (repo `packageManager`) |
| **Docker** + Compose v2 | Required for durable local parity |

```bash
node -v
pnpm -v
docker compose version
```

## Path A — Recommended: Docker Compose (full stack)

This starts Postgres, Redis, MinIO, API (`:8080`), platform worker, and dashboard (`:3000`).

### 1. Clone and enter the repo

```bash
git clone <your-joborc-remote> JobOrc
cd JobOrc
```

### 2. Create environment files

```bash
cp .env.example .env
cp infra/compose/.env.example infra/compose/.env   # if present
```

For local development the defaults in `.env.example` are enough. Do **not** use those secrets in production.

Key values you will use as a client later:

```bash
# already in .env.example — set after you create a key in the dashboard
JOBORC_BASE_URL=http://localhost:8080
JOBORC_API_KEY=
JOBORC_PROJECT_ID=
```

### 3. Start infrastructure + apps

From the **repository root**:

```bash
docker compose up -d --build
```

Root `docker-compose.yml` includes `infra/compose/docker-compose.yml`.

Wait until healthy:

```bash
curl -sf http://localhost:8080/healthz && echo OK
```

| Service | URL |
|---------|-----|
| API | http://localhost:8080 |
| Dashboard | http://localhost:3000 |
| MinIO console | http://localhost:9001 (default `minioadmin` / `minioadmin`) |
| Postgres | `localhost:5432` |
| Redis | `localhost:6379` |

### 4. Apply database migrations

Compose may run a migrate job depending on your overlay; if the API logs schema errors, run:

```bash
pnpm install
pnpm --filter @joborc/db-migrations migrate:up
```

Requires `DATABASE_URL` pointing at local Postgres (default in `.env.example`):

```text
postgresql://joborc:joborc_dev_password@localhost:5432/joborc
```

### 5. Sign up and create credentials

1. Open http://localhost:3000
2. Sign up / log in
3. Create an **organization** and **project**
4. Create an **API key** (`jk_…`)
5. Put them in `.env` or your shell:

```bash
export JOBORC_BASE_URL=http://localhost:8080
export JOBORC_API_KEY='jk_...'
export JOBORC_PROJECT_ID='...'
```

### 6. Smoke-test enqueue + worker

Follow the [Quickstart](./quickstart.md) against `http://localhost:8080`.

Optional monorepo smoke:

```bash
pnpm test:smoke
```

---

## Path B — Hybrid: Compose deps + local Node processes

Use this when you iterate on API/dashboard code without rebuilding Docker images every time.

### 1. Start only data services

```bash
docker compose up -d postgres redis minio
```

### 2. Install and migrate

```bash
cp .env.example .env
pnpm install
pnpm --filter @joborc/db-migrations migrate:up
```

### 3. Run API, worker, dashboard

```bash
# Terminal 1 — API
pnpm --filter @joborc/api dev

# Terminal 2 — platform worker (leases, schedules, outbox, metrics)
pnpm --filter @joborc/worker dev

# Terminal 3 — dashboard
pnpm --filter @joborc/dashboard dev
```

Or from root (Turbo):

```bash
pnpm dev
```

Ensure `.env` has:

- `DATABASE_URL`, `REDIS_URL`
- Blob/MinIO settings (`BLOB_BACKEND=minio`, `S3_*`)
- Dev secrets (`JOBORC_PEPPER_SECRET`, `JOBORC_LEASE_SECRET`, `JOBORC_SECRETS_KEK`, …) from `.env.example`

### 4. In-memory mode (no Docker)

If `DATABASE_URL` / `REDIS_URL` are unset, the API can use **in-memory** adapters for local experiments. Data is lost on restart and is **not** production-like. Prefer Path A or B for real integration testing.

---

## Verify the stack

| Check | Command / action |
|-------|------------------|
| API health | `curl -sf http://localhost:8080/healthz` |
| Pricing catalog (public) | `curl -sf http://localhost:8080/v1/pricing/catalog` |
| Dashboard | Open http://localhost:3000 |
| Enqueue | [Quickstart](./quickstart.md) |
| North-star smoke | `pnpm test:smoke` |

---

## Feature flags (local)

| Variable | Default | Meaning |
|----------|---------|---------|
| `JOBORC_FF_SCHEDULES` | `true` | Cron / schedule APIs |
| `JOBORC_FF_WORKFLOWS` | `false` | Workflow engine (off for MVP) |
| `JOBORC_FF_METRICS_COMPACTOR` | `true` | Metrics rollup worker |
| `JOBORC_FF_METRICS_EXPORT` | `true` | Metrics export worker |
| `JOBORC_ALLOW_HTTP_WEBHOOKS` | `true` (local) | Allow `http://` webhook URLs outside production |

---

## Stopping and resetting

```bash
docker compose down
# wipe volumes (destroys local DB / Redis / MinIO data):
docker compose down -v
```

---

## Next steps

- [Core concepts](./concepts.md)
- [Docker Compose details](../self-hosting/docker-compose.md)
- [Environment variables](../self-hosting/environment-variables.md)
- [Writing workers](../guides/writing-workers.md)
