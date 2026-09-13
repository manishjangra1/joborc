# Client ship checklist (Phase 7/8)

Quick pre-release checks beyond unit tests. Prefer the automated smoke when an API is up.

## Automated

```bash
# API must be reachable (default port 8081 in local scripts; compose uses 8080)
pnpm test:smoke
# or:
node scripts/e2e-north-star-smoke.mjs http://127.0.0.1:8080

# Skip optional verify-email / webhook / paddle steps:
SMOKE_EXTENDED=0 node scripts/e2e-north-star-smoke.mjs
```

Smoke covers: signup → org/project → API key → queue → enqueue → claim → complete → timeline → operator auth deny; plus (unless `SMOKE_EXTENDED=0`) verify-email 4xx stub, webhook endpoint create, Paddle `transaction.completed` → `pro` subscription.

For local/CI smoke, start the API **without** `SMTP_HOST` (in-memory mail) and with empty/`test_*` Paddle keys so signup and checkout do not depend on live vendors.

## Manual / env

- [ ] Production boot fails without `DATABASE_URL`, `REDIS_URL`, `SMTP_HOST`+`SMTP_FROM`, peppers/`JOBORC_SECRETS_KEK`, `JOBORC_OPERATOR_TOKEN`, live Paddle key+webhook secret (`NODE_ENV` or `JOBORC_ENV=production`)
- [ ] Local/sandbox Paddle fake-mode: empty or `test_*` `PADDLE_API_KEY` (not production)
- [ ] Dashboard: `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` + `NEXT_PUBLIC_PADDLE_ENV` set for overlay checkout
- [ ] SMTP delivers verification / magic-link mail in a staging mailbox
- [ ] Migrations applied (`pnpm --filter @joborc/db-migrations migrate:up`)
- [ ] Compose: API/worker/dashboard have SMTP + Paddle vars from `.env.example`
- [ ] Dashboard route `/verify-email` ships (`apps/dashboard/src/app/(auth)/verify-email/page.tsx`)
- [ ] API route `POST /v1/webhooks/paddle` wired (smoke step 12 covers signed fixture)
- [ ] Quote `SMTP_PASSWORD` in `.env` when it contains spaces (Gmail app passwords)
