# Docker Compose

Run JobOrc dependencies and apps with Docker Compose.

## Files

| File | Purpose |
|------|---------|
| `docker-compose.yml` (repo root) | Includes the compose stack |
| `infra/compose/docker-compose.yml` | Local services definition |
| `infra/compose/docker-compose.staging.yml` | Staging overlay (TLS, etc.) |
| `infra/compose/.env.example` | Infra-oriented env template |
| `infra/compose/Caddyfile.staging` | Staging reverse proxy |

## Local stack services

| Service | Port | Role |
|---------|------|------|
| `postgres` | 5432 | System of record |
| `redis` | 6379 | Hot queues / presence / caches |
| `minio` | 9000 / 9001 | S3-compatible payload storage |
| `api` | 8080 | REST `/v1` |
| `worker` | — | Lease reclaim, schedules, metrics, outbox |
| `dashboard` | 3000 | Operator UI |

## Commands

```bash
# from repository root
cp .env.example .env

docker compose up -d --build
docker compose ps
docker compose logs -f api

curl -sf http://localhost:8080/healthz

docker compose down
docker compose down -v   # destroy volumes
```

## Migrations

```bash
pnpm install
pnpm --filter @joborc/db-migrations migrate:up
```

Set `DATABASE_URL` to the published Postgres port on the host.

## Staging

```bash
# see ops/staging-soak.md for the authoritative soak procedure
docker compose -f infra/compose/docker-compose.yml \
  -f infra/compose/docker-compose.staging.yml \
  --env-file .env.staging \
  up -d --build
```

Staging expects real secrets, TLS (Caddy), and production-like fail-fast env validation.

## Not for

- Multi-region DR
- Production HA without Kubernetes overlays (`infra/k8s/`)

For production packing lists see [Production checklist](./production-checklist.md) and `docs/PRODUCTION_DEPLOYMENT_GUIDE.md`.

Full walkthrough: [Local setup](../getting-started/local-setup.md).
