# Retries, failures & DLQ

How JobOrc handles errors after a worker attempt fails.

## Mental model

```text
Handler throws / fail()
        │
        ▼
 Server RetryPolicyEngine
        │
        ├── retryable + attempts remaining → status retrying → re-queue with backoff
        └── exhausted / non-retryable     → failed + dead-letter list
```

**Important:** Job retries are **server-owned**. Do not implement your own sleep-and-re-enqueue loop for transient failures inside the handler unless you have a strong reason — report failure and let JobOrc retry.

SDK **HTTP transport retries** (connection resets, 429/5xx on idempotent calls) are separate and do not replace job attempt retries.

## Failing intentionally

Throwing from a handler is enough:

```ts
'erp.sync': async (payload) => {
  const res = await fetchErp(payload);
  if (res.status >= 500) {
    throw new Error(`ERP unavailable: ${res.status}`);
  }
  if (res.status === 400) {
    // Non-retryable business error — still throw; classify via platform policy / error codes
    throw new Error(`ERP rejected payload: ${await res.text()}`);
  }
},
```

Design error messages to be useful in the dashboard timeline.

## Inspecting failures

```ts
const job = await joborc.jobs.get(jobId);
console.log(job.status, job.lastErrorCode, job.lastErrorMessage, job.attemptCount);
```

Dashboard → job detail → **timeline** / **logs** for attempt history.

REST:

- `GET /v1/projects/{projectId}/jobs/{jobId}`
- `GET /v1/projects/{projectId}/jobs/{jobId}/timeline`
- `GET /v1/projects/{projectId}/jobs/{jobId}/logs`

## Dead-letter queue (DLQ)

Jobs that cannot succeed appear in the dead-letter list.

### List DLQ jobs

```http
GET /v1/projects/{projectId}/dead-letter-jobs
Authorization: Bearer jk_...
```

Use the dashboard **Dead letter** view for the same data.

### Replay

After fixing code or data:

```ts
await joborc.jobs.replay(jobId, { resetAttempts: true });
```

Or CLI:

```bash
jobs jobs replay <jobId> --yes
```

`resetAttempts: true` clears the attempt counter so the full retry budget applies again.

## Cancel

Stop work that should never run:

```ts
await joborc.jobs.cancel(jobId);
```

Cancelled jobs should not be processed further.

## Idempotency under retries

Because delivery is **at-least-once**:

1. Make handler side effects idempotent.
2. Use enqueue `idempotencyKey` so producers do not create duplicate jobs.
3. Prefer upserts keyed by business id inside handlers.

## Tuning attempts

Per-job:

```ts
await joborc.jobs.enqueue('fragile.task', payload, { maxAttempts: 8 });
```

Queue-level visibility timeout and concurrency also affect how fast retries become visible again — see [Queues API](../api/queues.md).

## Operational checklist

| Symptom | Action |
|---------|--------|
| Spike of retries | Check dependency outages; pause queue if needed |
| Same job in DLQ repeatedly | Fix handler bug; resetAttempts on replay |
| Invisible “stuck” running jobs | Lease reclaim will recover; check worker heartbeats |
| Rate limit storms | Lower concurrency; set queue rate limits |

Next: [Delayed jobs & schedules](./delayed-jobs-and-schedules.md) · [Observability](./observability.md).
