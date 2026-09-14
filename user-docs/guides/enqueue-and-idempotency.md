# Enqueue & idempotency

How to put work onto JobOrc safely and predictably.

## Basic enqueue

```ts
import { createJobOrc } from '@joborc/sdk';

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const job = await joborc.jobs.enqueue(
  'order.confirmation',
  { orderId: 'ord_123', email: 'customer@example.com' },
  { queue: 'orders-critical' }
);

console.log(job.id, job.status);
```

Returns a **JobHandle**: `id`, `projectId`, `queue`, `jobType`, `status`, `createdAt`, and optionally `idempotencyReplayed`.

## Options

| Option | Type | Notes |
|--------|------|--------|
| `queue` | `string` | Default: client `defaultQueue` or `"default"` |
| `priority` | `number` | Higher priority jobs claim sooner (server policy) |
| `delaySeconds` | `number` | Eligible after N seconds — **XOR** with `runAt` |
| `runAt` | `Date \| string` | Absolute time — **XOR** with `delaySeconds` |
| `maxAttempts` | `number` | Cap server retries for this job |
| `timeoutSeconds` | `number` | Visibility / lease timeout hint |
| `idempotencyKey` | `string` | Business or UUID key; auto-generated if omitted |
| `disableIdempotencyKey` | `boolean` | Opt out of sending a key (discouraged) |
| `metadata` | `Record<string, string>` | Small string map |
| `payloadSchemaVersion` | `string` | Optional versioning hint |

## Idempotency (required for money / side effects)

### Why

Network timeouts and client retries can double-submit. JobOrc deduplicates with `Idempotency-Key`.

### SDK behavior

- By default the SDK **auto-generates** a UUID if you omit `idempotencyKey`.
- Prefer **stable business keys** for user actions:

```ts
await joborc.jobs.enqueue(
  'billing.charge',
  { orderId: 'ord_123', amountCents: 4999 },
  {
    queue: 'payments',
    idempotencyKey: `charge:ord_123`,
  }
);
```

### Rules

| Scenario | Result |
|----------|--------|
| Same key, same fingerprint | Original response replayed; `idempotencyReplayed` may be true |
| Same key, different payload | Conflict — treat as a bug in your keying scheme |
| Different key | New job |

### Conflict handling

```ts
import { JobOrcConflictError } from '@joborc/sdk/errors';

try {
  await joborc.jobs.enqueue('billing.charge', payload, {
    idempotencyKey: `charge:${orderId}`,
  });
} catch (err) {
  if (err instanceof JobOrcConflictError) {
    // Key reused with mismatched body — fix producer logic
    console.error(err.code, err.message);
  }
  throw err;
}
```

## Delayed execution

```ts
// Relative
await joborc.jobs.enqueue('reminder.send', { userId }, { delaySeconds: 3600 });

// Absolute
await joborc.jobs.enqueue('reminder.send', { userId }, {
  runAt: new Date(Date.now() + 86_400_000),
});
```

Do not set both `delaySeconds` and `runAt`.

## Inspect after enqueue

```ts
const full = await joborc.jobs.get(job.id);
console.log(full.status, full.payload);

const page = await joborc.jobs.list({ status: 'queued', queue: 'payments', limit: 50 });
for (const summary of page.data) {
  console.log(summary.id, summary.jobType);
}
```

## Cancel and replay

```ts
await joborc.jobs.cancel(job.id);
await joborc.jobs.replay(failedJobId, { resetAttempts: true });
```

Replay is for failed / DLQ jobs after you fixed the underlying issue.

## REST equivalent

```http
POST /v1/projects/{projectId}/jobs
Authorization: Bearer jk_...
Idempotency-Key: charge:ord_123
Content-Type: application/json

{
  "jobType": "billing.charge",
  "payload": { "orderId": "ord_123", "amountCents": 4999 },
  "queue": "payments"
}
```

Also available under org-prefixed paths:  
`/v1/organizations/{orgId}/projects/{projectId}/jobs`.

## Best practices

1. Use **stable `jobType` names** (`domain.action`) shared with worker handlers.
2. Keep payloads **JSON-serializable** and under size limits (large blobs go through object storage; see platform env thresholds).
3. Always set **business idempotency keys** for payments, emails with side effects, and webhook fan-in.
4. Prefer **dedicated queues** for critical vs bulk work.
5. Never enqueue from the browser with a privileged key.

Next: [Writing workers](./writing-workers.md).
