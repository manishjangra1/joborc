# Observability

See what your jobs are doing — in the dashboard, via API, and with metrics.

## Dashboard

Open the dashboard (local default http://localhost:3000).

Typical views:

| Area | Use |
|------|-----|
| **Jobs** | Filter by status, queue, type; open detail |
| **Job timeline** | Attempt history, state transitions |
| **Logs** | Per-job log lines from workers / platform |
| **Queues** | Depth, pause state, concurrency settings |
| **Workers** | Presence / last heartbeat |
| **Dead letter** | Poison messages awaiting replay |
| **Schedules** | Next run, pause/resume |
| **Metrics / usage** | Volume and plan usage |
| **API keys / settings** | Credentials and project config |

## Programmatic inspection

```ts
const job = await joborc.jobs.get(id);
const list = await joborc.jobs.list({ status: 'failed', limit: 50 });

// REST also exposes:
// GET .../jobs/{id}/timeline
// GET .../jobs/{id}/logs
// GET .../workers
// GET .../metrics/usage
```

CLI:

```bash
jobs jobs list --status failed --json
jobs jobs get <id> --json
jobs workers list
jobs logs <jobId>          # if supported by your CLI version
```

## Metrics

- Project/org **usage** endpoints power billing and capacity planning.
- Platform workers can compact and export metrics when `JOBORC_FF_METRICS_*` flags are on.
- Prefer the dashboard for day-to-day ops; use API exports for your own warehouses.

## Webhooks as push observability

If you need your own systems (PagerDuty, Slack bots, data warehouse) to react in real time, register [webhooks](./webhooks.md) instead of polling.

## Health endpoints

| Endpoint | Audience |
|----------|----------|
| `GET /healthz` | Load balancers / Compose healthchecks |

## Suggested alerts

| Signal | Why |
|--------|-----|
| DLQ depth rising | Broken handlers or dependency outage |
| No worker heartbeats | Deploy / crash / credential issue |
| Queue paused unexpectedly | Accidental ops action |
| Elevated retry rate | Downstream brownout |
| Enqueue 429 / rate limits | Need capacity or backoff |

## Sample app

The ShopFlow sample exercises enqueue, delayed jobs, heartbeats, multi-queue workers, retries/DLQ, and cron — useful as an observability sandbox:

```bash
pnpm test:sample
```

Next: [SDK reference](../sdk/node-typescript.md) · [API overview](../api/overview.md).
