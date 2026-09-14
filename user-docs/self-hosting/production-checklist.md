# Production checklist

Use this before exposing a JobOrc deployment to real traffic. For cluster-level detail see `docs/PRODUCTION_DEPLOYMENT_GUIDE.md` and `ops/` runbooks.

## 1. Infrastructure

- [ ] PostgreSQL 16+ with backups and monitored disk
- [ ] Redis 7+ sized for queue depth / presence
- [ ] S3-compatible bucket for payloads (not MinIO defaults)
- [ ] TLS termination (ingress / Caddy / cloud LB)
- [ ] Separate deploy units: API, platform worker, dashboard, (scheduler / outbox-relay as packaged)

## 2. Migrations

- [ ] Run `@joborc/db-migrations` **before** rolling new API pods
- [ ] Never rely on app boot to migrate
- [ ] Prefer expand/contract for breaking schema changes

```bash
DATABASE_URL=... pnpm --filter @joborc/db-migrations migrate:up
```

## 3. Required production env

Set `NODE_ENV=production` (or `JOBORC_ENV=production`) and ensure:

| Area | Variables |
|------|-----------|
| Data | `DATABASE_URL`, `REDIS_URL` |
| Email | `SMTP_HOST`, `SMTP_FROM` (+ auth) |
| Crypto | Strong `JOBORC_PEPPER_SECRET`, `JOBORC_LEASE_SECRET`, `JOBORC_SECRETS_KEK` (≥32 chars) |
| Operator | `JOBORC_OPERATOR_TOKEN` (≥16 chars) |
| Billing | Live `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET` |
| URLs | `APP_BASE_URL`, `API_URL` / `NEXT_PUBLIC_API_URL` on HTTPS |
| Cookies | `COOKIE_SECURE=true` |
| Webhooks | `JOBORC_ALLOW_HTTP_WEBHOOKS=false` (or unset) |

## 4. Security

- [ ] Unique secrets per environment — no `.env.example` values
- [ ] Secrets in a vault / sealed secrets — not git
- [ ] OAuth apps configured only if SSO enabled
- [ ] Restrict operator token to admin networks
- [ ] API keys rotated on leak / offboarding

## 5. Observability

- [ ] `/healthz` on load balancer checks
- [ ] Log aggregation for API + worker
- [ ] Alerts: DLQ depth, worker absence, error rate, disk, Redis memory
- [ ] Dashboard reachable only over TLS / SSO as required

## 6. Capacity

- [ ] Worker replicas × concurrency sized for peak enqueue rate
- [ ] Queue concurrency limits set per workload
- [ ] Payload size limits understood (`PAYLOAD_MAX_BYTES`)

## 7. Smoke after deploy

- [ ] `GET /healthz` → 200
- [ ] Sign up / login on dashboard
- [ ] Create project + API key
- [ ] Enqueue via SDK → worker completes
- [ ] Webhook signature verify (if used)
- [ ] Optional: `pnpm test:smoke` against the environment

## 8. Kubernetes

Base manifests and overlays live under `infra/k8s/` (`preview`, `staging`, `prod`). Use your platform’s secret manager (`external-secrets` overlays) rather than plain ConfigMaps for credentials.

## Customer-hosted workers only

If you use JobOrc as a **hosted API** and only run workers in your VPC:

- [ ] Outbound HTTPS to JobOrc API allowed
- [ ] Worker keys in your secret store
- [ ] Graceful SIGTERM drain on deploy
- [ ] Idempotent handlers

You do **not** need this full platform checklist — follow the [Quickstart](../getting-started/quickstart.md) and [Writing workers](../guides/writing-workers.md) instead.
