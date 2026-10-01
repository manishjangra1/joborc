# JobOrc — Features & Integration

JobOrc is a background job platform: you enqueue work; it schedules, retries, observes, and scales.

---

## Features for public users (Dashboard)

| Feature | What you can do |
|---------|-----------------|
| **Sign up / login** | Create an account and manage sessions |
| **Organizations** | Team / billing boundary |
| **Projects** | Isolate jobs, queues, keys, metrics |
| **API keys** | Create / rotate project keys (`jk_…`) |
| **Jobs** | View, filter, cancel, replay jobs and attempts |
| **Queues** | Create, pause/resume, set concurrency & rate limits |
| **Workers** | See active workers and presence |
| **Dead-letter (DLQ)** | Inspect failed jobs and replay them |
| **Schedules** | Cron / delayed recurring job runs |
| **Webhooks** | Register HTTPS endpoints for job events |
| **Metrics** | Job/queue health and throughput |
| **Billing** | Plan and usage |
| **Settings** | Project / org settings |

---

## Features you can integrate in your project

| Feature | Use |
|---------|-----|
| **Enqueue jobs** | Push durable work (`jobType` + payload) |
| **Idempotency** | Safe retries with `idempotencyKey` |
| **Delay / priority** | Run later or order work |
| **Workers** | Claim → heartbeat → complete / fail |
| **Queues** | Isolate workloads (`emails`, `orders`, …) |
| **Retries & DLQ** | Platform retries; exhausted jobs go to DLQ |
| **Schedules** | Cron-based enqueue |
| **Webhooks** | Signed callbacks on job lifecycle |
| **Jobs API** | Get / list / cancel / replay |
| **Self-host** | Run API + worker + dashboard yourself |

---

## How to integrate

### 1. Get an API key

Dashboard → Project → **Settings → API keys** → Create.

```bash
export JOBORC_API_KEY='jk_...'
# Local only:
# export JOBORC_BASE_URL='http://localhost:8080'
```

### 2. SDK (recommended — Node 20+)

```bash
pnpm add @joborc/sdk
```

**Enqueue**

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({ apiKey: process.env.JOBORC_API_KEY! });

await joborc.jobs.enqueue('email.send', { to: 'user@example.com' }, {
  queue: 'default',
  idempotencyKey: 'welcome:user_42',
});
```

**Worker**

```ts
const worker = joborc.worker({
  queues: ['default'],
  concurrency: 2,
  handlers: {
    'email.send': async (payload, ctx) => {
      await ctx.heartbeat(); // optional for long work
      // your logic
    },
  },
});

await worker.start();
```

**Other SDK surfaces:** `joborc.queues`, `joborc.schedules`, `joborc.jobs.cancel` / `replay`, webhook helpers (`@joborc/sdk/webhooks`).

### 3. REST API

Base: `http://localhost:8080` (local) or your hosted API. Auth: `Authorization: Bearer <api-key>`.

| Action | Endpoint (typical) |
|--------|--------------------|
| Enqueue | `POST /v1/projects/{projectId}/jobs` |
| Get / list / cancel | Jobs under `/v1/projects/{projectId}/jobs` |
| Queues | `/v1/projects/{projectId}/queues` |
| Workers (claim / heartbeat / complete) | Worker protocol under `/v1` |
| Schedules | `/v1/projects/{projectId}/schedules` |

See `user-docs/api/` for full reference.

### 4. CLI (ops / scripting)

```bash
jobs login --api-key "$JOBORC_API_KEY"
jobs jobs list
jobs queues list
jobs whoami
```

Binary: `jobs` / `joborc` (`@joborc/cli`).

### 5. Webhooks

1. Add endpoint + secret in dashboard.
2. Verify HMAC (`JobOrc-Signature` + `JobOrc-Timestamp`) with SDK `verifyWebhookSignature`.
3. Return `2xx` quickly.

### 6. Self-host (optional)

```bash
cp .env.example .env
docker compose up -d --build
# migrate, then open http://localhost:3000
```

---

## Quick path

1. Create project + API key in the dashboard  
2. `pnpm add @joborc/sdk`  
3. Enqueue from your API  
4. Run a worker with handlers  
5. (Optional) Add webhooks + watch the dashboard  

Full docs: [`user-docs/README.md`](./user-docs/README.md)
