# Environment variables

Complete reference for configuring JobOrc. Copy `.env.example` to `.env` and adjust.

> **Production:** unset optional local shortcuts. Fail-fast validation requires durable DB/Redis/SMTP, strong secrets, operator token, and live Paddle credentials when `NODE_ENV=production` or `JOBORC_ENV=production`.

## 1. Runtime

| Variable | Default / example | Notes |
|----------|-------------------|-------|
| `NODE_ENV` | `development` | `production` enables fail-fast ship checks |
| `JOBORC_ENV` | — | Also triggers production fail-fast when `production` |
| `JOBORC_ENVIRONMENT` | `local` | Logical env label |
| `PORT` | `8080` | API listen port |

## 2. PostgreSQL

| Variable | Notes |
|----------|-------|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `POSTGRES_PORT` | Compose Postgres |
| `DATABASE_URL` | **Required in production.** Local may omit → in-memory job repos |
| `JOBORC_MIGRATE_LOCK_TIMEOUT` | Default `10000` ms |
| `JOBORC_MIGRATE_STATEMENT_TIMEOUT` | Default `30000` ms |
| `JOBORC_MIGRATE_VERBOSE` | Default `false` |

## 3. Redis

| Variable | Notes |
|----------|-------|
| `REDIS_PORT` | Host publish port |
| `REDIS_URL` | **Required in production.** Local may omit → in-memory queue/presence |

## 4. SMTP

| Variable | Notes |
|----------|-------|
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` | Mail transport |
| `SMTP_FROM` | From address |
| `SMTP_SECURE` | `true` for port 465 |
| `EMAIL_THEME` | Optional `light` / `dark` |

Required in production (`SMTP_HOST` + `SMTP_FROM`).

## 5. Object storage

| Variable | Notes |
|----------|-------|
| `BLOB_BACKEND` | `in-memory` \| `minio` \| `s3` |
| `BLOB_BUCKET` / `BLOB_ENDPOINT` | Blob routing |
| `MINIO_*` | Local MinIO credentials/ports |
| `S3_BUCKET` / `S3_ENDPOINT` / `S3_REGION` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_FORCE_PATH_STYLE` | S3 API |
| `PAYLOAD_INLINE_THRESHOLD_BYTES` | Default `32768` |
| `PAYLOAD_MAX_BYTES` | Default `262144` |
| `BLOB_GC_GRACE_HOURS` / `BLOB_GC_SWEEP_INTERVAL_MS` | GC policy |

## 6. Secrets & crypto

| Variable | Notes |
|----------|-------|
| `API_KEY_PEPPER` / `JOBORC_PEPPER_SECRET` | API key hashing (≥32 chars in prod) |
| `JOBORC_LEASE_SECRET` | Lease tokens |
| `SESSION_SECRET` | Session cookies |
| `JOBORC_SECRETS_KEK` | AES-GCM KEK for TOTP secrets (≥32 chars) |
| `JOBORC_OPERATOR_TOKEN` | Internal storage routes (≥16 chars in prod) |
| `COOKIE_SECURE` | `true` behind HTTPS |

**Never commit real values. Rotate if leaked.**

## 7. Platform worker loops

| Variable | Default-ish | Notes |
|----------|-------------|-------|
| `WORKER_CONCURRENCY` | `10` | Platform worker concurrency |
| `LEASE_RECLAIM_INTERVAL_MS` | `15000` | Reclaim cadence |
| `VISIBILITY_TIMEOUT_SECONDS` | `30` | Default visibility |
| `OUTBOX_RELAY_INTERVAL_MS` | `1000` | Webhook outbox relay |

## 8. Feature flags

| Variable | Default | Notes |
|----------|---------|-------|
| `JOBORC_FF_SCHEDULES` | `true` | Schedules API |
| `JOBORC_FF_WORKFLOWS` | `false` | Workflows off |
| `JOBORC_FF_METRICS_COMPACTOR` | `true` | Metrics rollup |
| `JOBORC_FF_METRICS_EXPORT` | `true` | Metrics export |
| `METRICS_COMPACTOR_INTERVAL_MS` | `60000` | |
| `METRICS_EXPORT_INTERVAL_MS` | `15000` | |
| `JOBORC_ALLOW_HTTP_WEBHOOKS` | local `true` | Allow http webhook URLs outside prod |

## 9. Billing (Paddle)

| Variable | Notes |
|----------|-------|
| `PADDLE_ENV` | `sandbox` / live |
| `PADDLE_API_KEY` | Required non-mock in production |
| `PADDLE_WEBHOOK_SECRET` | Required in production |
| `PADDLE_CLIENT_TOKEN` / `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | Checkout overlay |
| `NEXT_PUBLIC_PADDLE_ENV` | Dashboard client env |
| `PADDLE_CUSTOMER_PORTAL_URL` | Portal link |
| `PADDLE_PRICE_*` | Price IDs for plans |

Empty/test keys → local fake mode (no live Paddle HTTP).

## 10. Dashboard / URLs

| Variable | Notes |
|----------|-------|
| `API_URL` / `NEXT_PUBLIC_API_URL` | API base for dashboard |
| `APP_BASE_URL` | Public dashboard origin (emails, logos, OAuth callback URLs). Never `0.0.0.0`. |
| `JOBORC_PASSWORD_RESET_TTL_SECONDS` | Default `1800` |
| `JOBORC_EMAIL_VERIFICATION_TTL_SECONDS` | Default `86400` |

## 11. Client (SDK / CLI)

| Variable | Notes |
|----------|-------|
| `JOBORC_BASE_URL` | e.g. `http://localhost:8080` |
| `JOBORC_API_KEY` | Project key |
| `JOBORC_PROJECT_ID` / `JOBORC_ORG_ID` | Context (optional for platform worker) |

## 12. OAuth SSO

Set these on the **dashboard** process (not only the API). Register this GitHub callback URL:

`{APP_BASE_URL}/api/proxy/auth/oauth/github/callback`

| Provider | Variables |
|----------|-----------|
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Microsoft | `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` |

## Quick local minimum

```bash
NODE_ENV=development
JOBORC_ENVIRONMENT=local
PORT=8080
DATABASE_URL=postgresql://joborc:joborc_dev_password@localhost:5432/joborc
REDIS_URL=redis://localhost:6379
BLOB_BACKEND=minio
# secrets from .env.example defaults
JOBORC_ALLOW_HTTP_WEBHOOKS=true
APP_BASE_URL=http://localhost:3000
API_URL=http://localhost:8080
NEXT_PUBLIC_API_URL=http://localhost:8080
```

See also: [Production checklist](./production-checklist.md).
