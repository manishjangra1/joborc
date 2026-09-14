# @joborc/sdk

Official Node.js and TypeScript client SDK for [JobOrc](https://joborc.dev).

**Full public docs:** [`user-docs/`](../../user-docs/README.md) — especially [SDK reference](../../user-docs/sdk/node-typescript.md), [Quickstart](../../user-docs/getting-started/quickstart.md), and [Writing workers](../../user-docs/guides/writing-workers.md).

## Highlights

- **PC-01 North-Star Ergonomics**: `await jobs.enqueue(...)` as the primary hero verb.
- **Thin Transport**: Faithful HTTP/HTTPS `/v1` client without direct database or Redis dependencies.
- **Production-Grade Worker Runtime**: Multi-slot concurrency, long-poll claiming, automated heartbeat lease extensions, and graceful SIGTERM draining.
- **Typed `JOBORC-*` Errors**: Direct mapping from `application/problem+json` to typed error subclasses.
- **Safe Idempotency & Retries**: Automatic `Idempotency-Key` generation and bounded transport retries for transient blips.

---

## Installation

```bash
pnpm add @joborc/sdk
# or
npm install @joborc/sdk
```

---

## Quick Start (PC-01 Enqueue)

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

// Enqueue a job
const job = await joborc.jobs.enqueue(
  'email.send',
  { to: 'user@example.com', subject: 'Welcome to JobOrc' },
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
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_WORKER_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const worker = joborc.worker({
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
import {
  JobOrcRateLimitError,
  JobOrcConflictError,
  JobOrcValidationError,
} from '@joborc/sdk/errors';

try {
  await joborc.jobs.enqueue('billing.charge', { orderId: '42' });
} catch (err) {
  if (err instanceof JobOrcRateLimitError) {
    console.warn(`Rate limited. Retry after ${err.retryAfterSeconds}s`);
  } else if (
    err instanceof JobOrcConflictError &&
    err.code === 'JOBORC-CONFLICT-IDEMPOTENCY_FINGERPRINT'
  ) {
    console.error('Idempotency key reused with mismatched payload');
  } else if (err instanceof JobOrcValidationError) {
    console.error('Validation failed:', err.fieldErrors);
  } else {
    throw err;
  }
}
```

---

## Subpath Exports

- `@joborc/sdk` — Main client and resources
- `@joborc/sdk/worker` — Worker manager and runtime
- `@joborc/sdk/errors` — Typed error classes and utilities

---

## Architecture & Boundary Law

- **HTTP only**: `@joborc/sdk` communicates strictly with JobOrc's `/v1` REST API.
- **Server-Owned Job Retries**: Job retries, exponential backoffs, and DLQ dispatching are governed entirely by the server's `RetryPolicyEngine` in Postgres SoR.
- **No Browser API Keys**: Privileged API keys must never be shipped in browser client bundles.
