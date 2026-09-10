# @jobinn/sdk

Official Node.js and TypeScript client SDK for [Jobinn](https://jobinn.dev).

## Highlights

- **PC-01 North-Star Ergonomics**: `await jobs.enqueue(...)` as the primary hero verb.
- **Thin Transport**: Faithful HTTP/HTTPS `/v1` client without direct database or Redis dependencies.
- **Production-Grade Worker Runtime**: Multi-slot concurrency, long-poll claiming, automated heartbeat lease extensions, and graceful SIGTERM draining.
- **Typed `JOBINN-*` Errors**: Direct mapping from `application/problem+json` to typed error subclasses.
- **Safe Idempotency & Retries**: Automatic `Idempotency-Key` generation and bounded transport retries for transient blips.

---

## Installation

```bash
pnpm add @jobinn/sdk
# or
npm install @jobinn/sdk
```

---

## Quick Start (PC-01 Enqueue)

```ts
import { createJobinn } from '@jobinn/sdk';

const jobinn = createJobinn({
  apiKey: process.env.JOBINN_API_KEY!,
  projectId: process.env.JOBINN_PROJECT_ID!,
});

// Enqueue a job
const job = await jobinn.jobs.enqueue(
  'email.send',
  { to: 'user@example.com', subject: 'Welcome to Jobinn' },
  {
    queue: 'emails',
    delaySeconds: 10,
    priority: 1,
    idempotencyKey: 'welcome-user-42',
  }
);

console.log('Enqueued job:', job.id, 'status:', job.status);
```

---

## Worker Manager (Worker Runtime)

```ts
import { createJobinn } from '@jobinn/sdk';

const jobinn = createJobinn({
  apiKey: process.env.JOBINN_WORKER_KEY!,
  projectId: process.env.JOBINN_PROJECT_ID!,
});

const worker = jobinn.worker({
  queues: ['default', 'emails'],
  concurrency: 5,
  handlers: {
    'email.send': async (payload, ctx) => {
      console.log(`Processing job ${ctx.jobId} (attempt #${ctx.attemptNumber})`);
      // Perform business logic here
    },
  },
});

await worker.start();

process.on('SIGTERM', async () => {
  console.log('Gracefully stopping worker...');
  await worker.stop({ drainTimeoutMs: 30000 });
  process.exit(0);
});
```

---

## Error Handling

```ts
import { RateLimitError, ConflictError, ValidationError } from '@jobinn/sdk/errors';

try {
  await jobinn.jobs.enqueue('billing.charge', { orderId: '42' });
} catch (err) {
  if (err instanceof RateLimitError) {
    console.warn(`Rate limited. Retry after ${err.retryAfterSeconds}s`);
  } else if (err instanceof ConflictError && err.code === 'JOBINN-CONFLICT-IDEMPOTENCY_FINGERPRINT') {
    console.error('Idempotency key reused with mismatched payload');
  } else if (err instanceof ValidationError) {
    console.error('Validation failed:', err.fieldErrors);
  } else {
    throw err;
  }
}
```

---

## Subpath Exports

- `@jobinn/sdk` — Main client and resources
- `@jobinn/sdk/worker` — Worker manager and runtime
- `@jobinn/sdk/errors` — Typed error classes and utilities

---

## Architecture & Boundary Law

- **HTTP only**: `@jobinn/sdk` communicates strictly with Jobinn's `/v1` REST API.
- **Server-Owned Job Retries**: Job retries, exponential backoffs, and DLQ dispatching are governed entirely by the server's `RetryPolicyEngine` in Postgres SoR.
- **No Browser API Keys**: Privileged API keys must never be shipped in browser client bundles.
