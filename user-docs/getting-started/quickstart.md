# Quickstart

Get from zero to a processed job in about five minutes. This path assumes you already have a JobOrc API (hosted or [local](./local-setup.md)).

## Prerequisites

- Node.js **20+**
- A JobOrc **API key** (`jk_…`)
  - Dashboard → your project → **Settings → API keys** → Create

## 1. Install the SDK

```bash
pnpm add @joborc/sdk
# or: npm install @joborc/sdk
# or: yarn add @joborc/sdk
```

## 2. Configure environment

```bash
export JOBORC_API_KEY='jk_...'
# Local/self-host only:
# export JOBORC_BASE_URL='http://localhost:8080'
```

The API key binds to a project — you do not need `JOBORC_PROJECT_ID`.

## 3. Enqueue a job

Create `enqueue.mjs` (or `.ts`):

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
});

const job = await joborc.jobs.enqueue(
  'email.send',
  { to: 'you@example.com', subject: 'Hello from JobOrc' },
  {
    queue: 'default',
    idempotencyKey: 'quickstart-welcome-1',
  }
);

console.log('Enqueued:', job.id, job.status);
```

Run it:

```bash
node enqueue.mjs
```

You should see a job id and status `queued` (or equivalent). Open the dashboard — the job appears under **Jobs**.

## 4. Run a worker

Jobs stay queued until a **worker** claims them. Create `worker.mjs`:

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
});

const worker = joborc.worker({
  queues: ['default'],
  concurrency: 2,
  handlers: {
    'email.send': async (payload, ctx) => {
      console.log(`Sending email for job ${ctx.jobId}`, payload);
      // your business logic here
      await ctx.heartbeat(); // optional for long work
    },
  },
});

await worker.start();

process.on('SIGINT', async () => {
  await worker.stop({ drainTimeoutMs: 15_000 });
  process.exit(0);
});
```

## 5. Verify

Open the project **Jobs** view. You should see enqueue → running → succeeded.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `Missing API key` | Set `JOBORC_API_KEY` or pass `apiKey` |
| Job stays `queued` | Start a worker on the same queue name |
| `401` | Regenerate the API key in the console |
