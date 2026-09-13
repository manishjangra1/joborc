# Staging soak (VPS + Docker Compose)

Goal: prove migrations, public HTTPS API, north-star smoke, and record the result before inviting design partners.

## Prerequisites

- VPS with Docker + Docker Compose v2
- DNS `A`/`AAAA` for `app.<domain>` and `api.<domain>` pointing at the VPS
- Filled `infra/compose/.env.staging` from `.env.staging.example`
- Real **Paddle sandbox** keys (not `test_mock`) if you exercise billing
- Current SMTP credentials in `.env.staging`

## Bring-up

```bash
cd /path/to/JobOrc
cp infra/compose/.env.staging.example infra/compose/.env.staging
# edit secrets + domains; update infra/compose/Caddyfile.staging hostnames

docker compose \
  -f infra/compose/docker-compose.yml \
  -f infra/compose/docker-compose.staging.yml \
  --env-file infra/compose/.env.staging \
  --profile tls \
  up -d --build
```

## Migrations

Against the durable `postgres_data` volume:

```bash
# from repo with DATABASE_URL pointing at staging Postgres (or exec into a one-off migrate container)
pnpm --filter @joborc/db-migrations migrate:up
```

Or run your usual migrate Job/image against `postgresql://…@postgres:5432/joborc` on the compose network.

## Smoke against public URL

```bash
# Core journey (recommended on staging; extended webhooks need HTTPS endpoints)
SMOKE_EXTENDED=0 ./infra/scripts/smoke-enqueue.sh https://api.<domain> staging

# Optional extended (Paddle fixture + HTTPS webhook URL):
SMOKE_EXTENDED=1 PADDLE_WEBHOOK_SECRET=... node scripts/e2e-north-star-smoke.mjs https://api.<domain>
```

Expect exit code 0. Failures are fail-closed (script no longer soft-passes).

## SMTP check

Trigger signup or magic-link on `https://app.<domain>` and confirm mail arrives.

## Record results

| Field | Value |
|-------|-------|
| Date (UTC) | |
| Git SHA | |
| API URL | |
| Smoke | pass / fail |
| Notes | |

Promote-to-partners gate: [`promotion/checklist-staging.md`](./promotion/checklist-staging.md).

## Uptime probe

Point UptimeRobot / Better Stack at `https://api.<domain>/readyz` (expect HTTP 200). Human board: `https://app.<domain>/status` (edit `apps/dashboard/src/config/public-status.ts` when degraded).
