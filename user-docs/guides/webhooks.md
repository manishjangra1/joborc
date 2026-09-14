# Webhooks

Receive signed HTTP callbacks from JobOrc when events occur (job lifecycle, deliveries, etc.).

## Setup overview

1. Create a **webhook endpoint** in the dashboard (or via API) with an HTTPS URL.
2. Store the endpoint **secret** securely (shown once / rotatable).
3. Expose an HTTP handler that reads the **raw body**, verifies the signature, then processes the event.
4. Return `2xx` quickly; do heavy work by enqueueing another JobOrc job if needed.

Local / staging: set `JOBORC_ALLOW_HTTP_WEBHOOKS=true` to allow `http://` URLs. Production should use HTTPS only.

## Signature format

| Header | Meaning |
|--------|---------|
| `JobOrc-Signature` | `v1=<hex>`, comma-separated if multiple |
| `JobOrc-Timestamp` | Unix seconds |

Signed string:

```text
`${timestamp}.${rawBody}`
```

Algorithm: **HMAC-SHA256** with the endpoint secret. Default clock skew tolerance: **300 seconds**.

## Verify with the SDK

```ts
import {
  verifyWebhookSignature,
  parseWebhookEvent,
} from '@joborc/sdk/webhooks';
// also exported from '@joborc/sdk'

export async function POST(req: Request) {
  const rawBody = await req.text(); // MUST be raw string, not re-serialized JSON
  const signatureHeader = req.headers.get('joborc-signature') ?? '';
  const timestampHeader = req.headers.get('joborc-timestamp') ?? '';

  const ok = verifyWebhookSignature({
    rawBody,
    signatureHeader,
    timestampHeader,
    secret: process.env.JOBORC_WEBHOOK_SECRET!,
    // secret: [current, previous] during rotation
  });

  if (!ok) {
    return new Response('invalid signature', { status: 401 });
  }

  const event = JSON.parse(rawBody);
  // handle event.type / event.data
  return new Response('ok', { status: 200 });
}
```

Or parse in one step (throws on invalid signature):

```ts
const event = parseWebhookEvent({
  rawBody,
  signatureHeader,
  timestampHeader,
  secret: process.env.JOBORC_WEBHOOK_SECRET!,
});

console.log(event.id, event.type, event.organizationId, event.data);
```

### Event shape

```ts
interface WebhookEvent<TData = Record<string, unknown>> {
  id: string;
  type: string;
  timestamp: string;
  organizationId: string;
  projectId?: string;
  data: TData;
}
```

## Express / Node gotcha

Many frameworks parse JSON before your handler runs. You **must** verify against the exact raw bytes/string JobOrc signed. Use a raw-body middleware (or equivalent) for the webhook route only.

```ts
import express from 'express';

const app = express();

app.post(
  '/webhooks/joborc',
  express.raw({ type: 'application/json' }),
  (req, res) => {
    const rawBody = req.body.toString('utf8');
    // verifyWebhookSignature({ rawBody, ... })
    res.sendStatus(200);
  }
);
```

## Secret rotation

`verifyWebhookSignature` accepts `secret: string | string[]`. During rotation, pass `[newSecret, oldSecret]` until all in-flight deliveries using the old secret complete. Rotate via dashboard or the notifications webhook rotate-secret API.

## Delivery behavior

- JobOrc delivers via an **outbox relay** with retries.
- Non-2xx responses are retried according to platform policy.
- You can inspect delivery history and **replay** deliveries from the dashboard / API.

Keep handlers fast and idempotent keyed by `event.id`.

## Security checklist

- [ ] HTTPS in production
- [ ] Verify signature + timestamp on every request
- [ ] Reject if skew > tolerance
- [ ] Store secrets in a vault / env — never in git
- [ ] Do not trust `event` fields without verification
- [ ] Rate-limit your webhook URL at the edge if exposed publicly

Deep dive: [Webhook signatures](../security/webhook-signatures.md).

Next: [Organizations, projects & API keys](./organizations-projects-api-keys.md).
