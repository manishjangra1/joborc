# Writing workers

Workers are long-running processes that **claim** jobs, run your handlers, **heartbeat** leases, and **complete** or **fail** attempts.

## Minimal worker

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!, // or a worker-scoped key
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const worker = joborc.worker({
  queues: ['default', 'emails'],
  concurrency: 5,
  handlers: {
    'email.send': async (payload, ctx) => {
      ctx.log('sending', { to: (payload as { to: string }).to });
      // ... send email ...
    },
    'invoice.pdf': async (payload, ctx) => {
      await generatePdf(payload);
      await ctx.heartbeat(); // extend lease during long work
    },
  },
  onError: (err, job) => {
    console.error('worker error', job?.id, err);
  },
});

await worker.start();

async function shutdown() {
  await worker.stop({ drainTimeoutMs: 30_000 });
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
```

## Worker config

| Option | Default | Purpose |
|--------|---------|---------|
| `queues` | default queue | Which queues to claim from |
| `concurrency` | `1` | Parallel in-process slots |
| `handlers` | required | Map of `jobType` → async function |
| `apiKey` | client key | Override (e.g. `jw_…` worker key) |
| `workerId` | auto | Stable id for presence / debugging |
| `waitSeconds` | `20` | Long-poll wait on claim (max ~25s) |
| `claimLimit` | `min(concurrency, 32)` | Jobs per claim poll |
| `heartbeatIntervalMs` | ~half visibility | Background lease renewal |
| `onError` | — | Unhandled handler / runtime errors |

## Job context (`ctx`)

| Field / method | Use |
|----------------|-----|
| `jobId` | Correlate logs |
| `queue`, `jobType`, `attemptNumber` | Branching / metrics |
| `leaseToken` | Internal; SDK uses for heartbeat/complete |
| `visibilityTimeoutSeconds` | Know how long you have |
| `signal` | AbortSignal for cancellation / drain |
| `heartbeat()` | Extend lease during long work |
| `log(msg, fields?)` | Scoped logging helper |

## Handler contract

```ts
type JobHandler = (payload: unknown, ctx: JobContext) => Promise<unknown | void>;
```

- **Resolve** → SDK marks the attempt **complete** (success).
- **Throw** → SDK marks the attempt **fail**; server retry policy decides next attempt or DLQ.
- Register every `jobType` you enqueue; missing handlers fail the job.

## Multi-queue pattern

```ts
joborc.worker({
  queues: ['orders-critical', 'notifications', 'default'],
  concurrency: 10,
  handlers: {
    'order.confirmation': handleOrderConfirmation,
    'notification.push': handlePush,
    'analytics.rollup': handleAnalytics,
  },
});
```

Critical queues should have enough workers dedicated or higher concurrency so bulk queues cannot starve them. Tune queue `concurrencyLimit` on the server as well.

## Heartbeats for long jobs

If work can exceed the visibility timeout (PDF, video, ERP calls):

```ts
'invoice.pdf': async (payload, ctx) => {
  for (const page of pages) {
    await renderPage(page);
    await ctx.heartbeat();
    if (ctx.signal.aborted) return;
  }
},
```

Missed heartbeats → lease expires → another worker may pick up the job (at-least-once). Design handlers to be **idempotent**.

## Graceful shutdown

Always drain on deploy:

```ts
await worker.stop({ drainTimeoutMs: 30_000 });
```

The manager stops claiming new work and waits for in-flight handlers (up to the timeout).

## At-least-once delivery

JobOrc guarantees **at-least-once** execution under failures. Your handlers must tolerate duplicates:

- Use DB unique constraints keyed by `jobId` or business id.
- Make external side effects idempotent (provider idempotency keys).
- Prefer enqueue-time idempotency for producer retries.

## Low-level protocol (without WorkerManager)

Prefer `joborc.worker(...)`. If you build a custom runtime, the HTTP protocol is:

1. `POST .../worker/claim`
2. `POST .../worker/heartbeat`
3. `POST .../worker/complete` or `POST .../worker/fail`

See [Workers API](../api/workers.md).

## Deployment tips

- Run workers as separate processes/containers from your HTTP API.
- Scale horizontally by replica count × concurrency.
- Give workers their own API keys with least privilege when available.
- Health-check that `worker.running === true` and recent heartbeats appear in the dashboard.

Next: [Retries, failures & DLQ](./retries-failures-dlq.md).
