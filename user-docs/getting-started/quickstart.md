# Quickstart

Get from zero to a processed job in about five minutes. This path assumes you already have a JobOrc API (hosted or [local](./local-setup.md)).

## Prerequisites

- Node.js **20+**
- A JobOrc **project ID** and **API key** (`jk_…`)
  - Dashboard → your project → **Settings → API keys** → Create
- API base URL (hosted: `https://api.joborc.dev`, local: `http://localhost:8080`)

## 1. Install the SDK

```bash
pnpm add @joborc/sdk
# or: npm install @joborc/sdk
# or: yarn add @joborc/sdk
```

## 2. Configure environment

```bash
export JOBORC_API_KEY='jk_...'
export JOBORC_PROJECT_ID='your-project-uuid'
export JOBORC_BASE_URL='http://localhost:8080'   # omit for default https://api.joborc.dev
```

## 3. Enqueue a job

Create `enqueue.mjs` (or `.ts`):

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL, // optional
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
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: process.env.JOBORC_BASE_URL,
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
console.log('Worker running. Press Ctrl+C to stop.');

process.on('SIGINT', async () => {
  await worker.stop({ drainTimeoutMs: 15_000 });
  process.exit(0);
});
```

In a second terminal:

```bash
node worker.mjs
```

The worker claims the job, runs your handler, and marks it succeeded. Refresh the dashboard to confirm.

## 5. What you just built

```text
enqueue.mjs ──POST /v1/projects/{id}/jobs──► API ──► Postgres + Redis
                                                      │
worker.mjs  ◄── claim / heartbeat / complete ─────────┘
```

## Common next steps

| Goal | Doc |
|------|-----|
| Idempotent payments / checkouts | [Enqueue & idempotency](../guides/enqueue-and-idempotency.md) |
| Multi-queue workers, heartbeats | [Writing workers](../guides/writing-workers.md) |
| Failures and replay | [Retries, failures & DLQ](../guides/retries-failures-dlq.md) |
| Cron / delayed work | [Delayed jobs & schedules](../guides/delayed-jobs-and-schedules.md) |
| Event callbacks to your HTTP server | [Webhooks](../guides/webhooks.md) |
| Full local platform (API + DB + dashboard) | [Local setup](./local-setup.md) |

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `JOBORC: Missing API key` | Set `JOBORC_API_KEY` or pass `apiKey` to `createJobOrc` |
| `Missing Project ID` | Set `JOBORC_PROJECT_ID` |
| `Insecure HTTP protocol rejected` | Localhost is allowed; for remote HTTP set `allowInsecureHttp: true` (dev only) |
| Job stays `queued` forever | Start a worker listening on the same queue name |
| `401` / auth errors | Key must belong to the project; regenerate in dashboard if unsure |
