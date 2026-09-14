# JobOrc Public Documentation

**JobOrc** makes durable background work as easy as a function call: you enqueue; the platform schedules, retries, observes, and scales.

```ts
await joborc.jobs.enqueue('email.send', { to: 'user@example.com' });
```

This folder is the **public user documentation** (Markdown for GitHub / offline reading) — setup, integration, and day-to-day usage.

**The live website** (`/docs` on the dashboard app) is a separate Next.js surface under  
`apps/dashboard/src/app/(marketing)/docs/`. Pulling this repo alone does **not** update the site until you **rebuild/restart the `dashboard` container**.

Internal engineering specifications live under [`/docs`](../docs/README.md) and are not required to integrate as a customer.

---

## Start here

| Goal | Guide |
|------|--------|
| Understand the product in 2 minutes | [What is JobOrc?](./getting-started/what-is-joborc.md) |
| First job in ~5 minutes | [Quickstart](./getting-started/quickstart.md) |
| Run the full platform on your laptop | [Local setup](./getting-started/local-setup.md) |
| Learn jobs, queues, leases, DLQ | [Core concepts](./getting-started/concepts.md) |

---

## Guides

| Topic | Guide |
|-------|--------|
| Enqueue safely (idempotency, delay, priority) | [Enqueue & idempotency](./guides/enqueue-and-idempotency.md) |
| Process jobs in your app | [Writing workers](./guides/writing-workers.md) |
| Retries, failures, dead-letter queue | [Retries, failures & DLQ](./guides/retries-failures-dlq.md) |
| Delayed jobs and cron schedules | [Delayed jobs & schedules](./guides/delayed-jobs-and-schedules.md) |
| Receive signed event webhooks | [Webhooks](./guides/webhooks.md) |
| Orgs, projects, and API keys | [Organizations, projects & API keys](./guides/organizations-projects-api-keys.md) |
| Dashboard, logs, metrics | [Observability](./guides/observability.md) |

---

## Reference

| Surface | Doc |
|---------|-----|
| Node / TypeScript SDK | [SDK reference](./sdk/node-typescript.md) |
| SDK config & env | [SDK configuration](./sdk/configuration.md) |
| Typed errors | [SDK errors](./sdk/errors.md) |
| CLI (`jobs` / `joborc`) | [CLI reference](./cli/reference.md) |
| REST API overview | [API overview](./api/overview.md) |
| Auth | [API authentication](./api/authentication.md) |
| Jobs / queues / workers / schedules | [Jobs](./api/jobs.md) · [Queues](./api/queues.md) · [Workers](./api/workers.md) · [Schedules](./api/schedules.md) |

---

## Self-hosting & ops

| Topic | Doc |
|-------|-----|
| Docker Compose (local / staging) | [Docker Compose](./self-hosting/docker-compose.md) |
| Every environment variable | [Environment variables](./self-hosting/environment-variables.md) |
| Production checklist | [Production checklist](./self-hosting/production-checklist.md) |

---

## Security

| Topic | Doc |
|-------|-----|
| API keys & least privilege | [API keys](./security/api-keys.md) |
| Webhook HMAC verification | [Webhook signatures](./security/webhook-signatures.md) |

---

## Recommended path

1. Read [What is JobOrc?](./getting-started/what-is-joborc.md) and [Concepts](./getting-started/concepts.md).
2. Follow either:
   - **Hosted / existing API:** [Quickstart](./getting-started/quickstart.md)
   - **Self-host locally:** [Local setup](./getting-started/local-setup.md)
3. Integrate with the [SDK](./sdk/node-typescript.md): enqueue from your API, run a [worker](./guides/writing-workers.md).
4. Add [webhooks](./guides/webhooks.md) and watch jobs in the [dashboard](./guides/observability.md).

---

## Sample application

A realistic e-commerce reference integration (*ShopFlow*) lives in the sibling repo [`joborc-sample-app`](../../joborc-sample-app). From this monorepo:

```bash
pnpm test:sample    # end-to-end against local API
pnpm test:webhook   # webhook signature tests
```
