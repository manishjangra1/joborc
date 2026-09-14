# Node / TypeScript SDK (`@joborc/sdk`)

Official client for enqueueing jobs, managing queues/schedules, and running workers.

## Install

```bash
pnpm add @joborc/sdk
```

Requires **Node.js 20+**.

## Create a client

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL, // default https://api.joborc.dev
});
```

Full options: [Configuration](./configuration.md).

## Namespaces

| Namespace | Purpose |
|-----------|---------|
| `joborc.jobs` | Enqueue, get, list, cancel, replay |
| `joborc.queues` | Create, list, get, update |
| `joborc.schedules` | Cron / schedule CRUD, pause, resume, runs |
| `joborc.workers` | Low-level claim/heartbeat/complete/fail/list |
| `joborc.worker(config)` | High-level WorkerManager |

## Jobs

```ts
const handle = await joborc.jobs.enqueue('email.send', { to: 'a@b.com' }, {
  queue: 'emails',
  delaySeconds: 30,
  priority: 10,
  idempotencyKey: 'welcome:user_42',
});

const job = await joborc.jobs.get(handle.id);
const page = await joborc.jobs.list({ status: 'queued', cursor: page?.nextCursor ?? undefined });
await joborc.jobs.cancel(handle.id);
await joborc.jobs.replay(handle.id, { resetAttempts: true });
```

Guide: [Enqueue & idempotency](../guides/enqueue-and-idempotency.md).

## Queues

```ts
await joborc.queues.create({
  name: 'emails',
  concurrencyLimit: 20,
  visibilityTimeoutSeconds: 60,
  rateLimitPerSecond: 50,
});

const q = await joborc.queues.get('emails');
await joborc.queues.update('emails', { isPaused: true });
```

## Schedules

```ts
const s = await joborc.schedules.create({
  name: 'nightly',
  cron: '0 2 * * *',
  timezone: 'UTC',
  jobType: 'analytics.rollup',
  payload: {},
  queue: 'default',
});

await joborc.schedules.pause(s.id);
await joborc.schedules.resume(s.id);
```

Requires schedules feature flag on the server.

## Worker manager

```ts
const worker = joborc.worker({
  queues: ['default', 'emails'],
  concurrency: 5,
  handlers: {
    'email.send': async (payload, ctx) => {
      await ctx.heartbeat();
    },
  },
});

await worker.start();
await worker.stop({ drainTimeoutMs: 30_000 });
```

Guide: [Writing workers](../guides/writing-workers.md).

## Webhooks helpers

```ts
import { verifyWebhookSignature, parseWebhookEvent } from '@joborc/sdk/webhooks';
```

Guide: [Webhooks](../guides/webhooks.md).

## Subpath exports

| Import | Contents |
|--------|----------|
| `@joborc/sdk` | Client, types, errors, webhooks re-exports |
| `@joborc/sdk/worker` | Worker runtime pieces |
| `@joborc/sdk/errors` | Typed error classes |
| `@joborc/sdk/webhooks` | Signature verify / parse |

## Boundaries (important)

- HTTP to `/v1` only — no direct Postgres/Redis from the SDK.
- Job retries are server-owned.
- Never ship API keys in browser bundles.

## Errors

See [SDK errors](./errors.md).

## Versioning

The SDK follows semver. Breaking public method/option changes require a major bump. Pin versions in production (`"@joborc/sdk": "1.x"`).
