# What is JobOrc?

JobOrc is a **developer-first background job platform**. You enqueue work from your application; JobOrc stores it durably, schedules it, runs it on workers, retries failures, and gives you a dashboard to observe everything.

## The one-liner

```ts
await joborc.jobs.enqueue('order.confirmation', { orderId: '42' });
```

Everything after that call — queuing, leasing, heartbeats, retries, dead-lettering, metrics — is platform responsibility.

## What you get

| Capability | What it means for you |
|------------|------------------------|
| **Durable enqueue** | Jobs survive process crashes; Postgres is the system of record |
| **Queues** | Isolate workloads (`orders-critical`, `emails`, `default`) with concurrency and rate limits |
| **Workers** | Your code claims jobs, heartbeats long tasks, completes or fails them |
| **Retries & DLQ** | Server-owned retry policy; exhausted jobs land in a dead-letter queue for replay |
| **Delay & schedules** | Run later (`delaySeconds` / `runAt`) or on cron |
| **Webhooks** | Signed HTTPS callbacks when job lifecycle events happen |
| **Dashboard** | Human UI for jobs, queues, workers, keys, billing, metrics |
| **SDK + CLI** | `@joborc/sdk` for apps; `jobs` CLI for operators |

## How the pieces fit together

```text
Your app (SDK / REST)
        │
        ▼
   JobOrc API (/v1)
        │
        ├──► PostgreSQL   (source of truth)
        ├──► Redis        (hot queues / presence)
        └──► S3 / MinIO   (large payloads)

Your worker process (SDK worker)
        │
        ▼
   claim → heartbeat → complete / fail
```

- **Control plane:** signup, orgs, projects, API keys, billing, webhook config, dashboard.
- **Data plane:** enqueue, claim, execute, retry, schedule, deliver webhooks.

## Who it is for

- Backend teams that need reliable async work without building their own queue infrastructure.
- Products that already use Node/TypeScript and want `await jobs.enqueue(...)` ergonomics.
- Operators who want a dashboard + CLI instead of raw Redis/Bull introspection.

## What JobOrc is not

- Not a general-purpose workflow engine for every DAG (workflows exist as a feature flag / roadmap).
- Not a browser SDK — never put API keys in client bundles.
- Not a replacement for your business logic — you still write handlers; JobOrc runs and observes them.

## Integration surfaces

| Surface | Use when |
|---------|----------|
| **[@joborc/sdk](../sdk/node-typescript.md)** | Enqueue from services; run workers |
| **[REST `/v1`](../api/overview.md)** | Non-Node clients or custom tooling |
| **[CLI](../cli/reference.md)** | Ops, scripting, local DX |
| **Dashboard** | Humans: inspect jobs, keys, billing |

## Next steps

- New to JobOrc? → [Quickstart](./quickstart.md)
- Running the platform yourself? → [Local setup](./local-setup.md)
- Need vocabulary? → [Core concepts](./concepts.md)
