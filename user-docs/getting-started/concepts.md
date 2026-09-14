# Core concepts

Short glossary of how JobOrc thinks about work. Read this once before designing queues and handlers.

## Job

A **job** is one unit of durable work: a `jobType` string (for example `email.send`), a JSON **payload**, and a lifecycle **status**.

Typical statuses:

| Status | Meaning |
|--------|---------|
| `queued` | Waiting to be claimed |
| `running` | Claimed by a worker under an active lease |
| `retrying` | Failed a retryable attempt; waiting for next attempt |
| `succeeded` | Handler finished successfully |
| `failed` | Exhausted retries or non-retryable failure (often also in DLQ) |
| `cancelled` | Cancelled before completion |

You create jobs with `jobs.enqueue(jobType, payload, options)` or `POST /v1/projects/{projectId}/jobs`.

## Job type

`jobType` is an application-defined string. Workers register **handlers** keyed by the same string. Treat them as a contract between producers and consumers.

## Queue

A **queue** is a named lane inside a project (`default`, `emails`, `orders-critical`). Queues control:

- Concurrency limits
- Visibility / lease timeout
- Optional rate limit
- Pause / resume

Enqueue into a queue with `{ queue: 'emails' }`. Workers subscribe with `queues: ['emails', 'default']`.

## Attempt

Each time a worker runs a job it is an **attempt**. JobOrc tracks attempt number. Retries increment attempts until `maxAttempts` is exceeded.

## Lease & visibility timeout

When a worker **claims** a job, it receives a **lease token** and a **visibility timeout**. During that window the job is invisible to other workers.

- Call `ctx.heartbeat()` on long work to extend the lease.
- If the worker dies without completing/failing, the platform **reclaims** the job after the lease expires so another worker can retry.

## Idempotency

Enqueue supports an **Idempotency-Key** (SDK option `idempotencyKey`, or auto-generated UUID).

- Same key + same request fingerprint → safe replay of the original response (no duplicate work).
- Same key + different payload → conflict error (`JOBORC-CONFLICT-IDEMPOTENCY_FINGERPRINT`).

Use business keys for payments/checkouts (`checkout:${orderId}`). See [Enqueue & idempotency](../guides/enqueue-and-idempotency.md).

## Retry policy

**Server-owned.** The platform decides backoff and whether an error is retryable. Your worker reports success (`complete`) or failure (`fail`); you do not implement exponential backoff in the SDK for job retries.

Transport HTTP retries (network blips) are separate and handled by the SDK client.

## Dead-letter queue (DLQ)

Jobs that exhaust retries (or are marked non-retryable) appear in the project **dead-letter** list. Operators can **replay** them after fixing the root cause.

## Schedule

A **schedule** enqueues jobs on a cron (or one-shot) cadence. Feature-flagged with `JOBORC_FF_SCHEDULES` (on by default when durable schedule repos are wired).

## Organization & project

| Concept | Role |
|---------|------|
| **Organization** | Billing and membership boundary |
| **Project** | Isolation for jobs, queues, keys, metrics |
| **API key** | Machine credential scoped to a project (`jk_…` typical for enqueue; worker keys may use `jw_…`) |

Always pass `projectId` to the SDK. Never ship keys to browsers.

## Webhook

Outbound HTTPS (or HTTP in local/dev) callbacks to your endpoints. Payloads are signed with HMAC-SHA256 (`JobOrc-Signature`, `JobOrc-Timestamp`). Verify with `@joborc/sdk` webhook helpers.

## Control plane vs data plane

| Plane | Examples |
|-------|----------|
| **Control** | Auth, orgs, projects, API keys, billing, webhook config, dashboard |
| **Data** | Enqueue, claim, heartbeat, complete/fail, schedules, outbox delivery |

## Mental model checklist

1. **Producer** enqueues with a stable `jobType` and idempotency key when needed.
2. **Queue** isolates urgency and concurrency.
3. **Worker** handlers map 1:1 to `jobType`.
4. **Heartbeat** long jobs; fail with clear errors; let the platform retry.
5. **Observe** in dashboard; use DLQ + replay for poison messages.
6. **Notify** your systems via signed webhooks if you need push events.

Next: [Quickstart](./quickstart.md) or [Writing workers](../guides/writing-workers.md).
