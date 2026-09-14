# Webhook signatures

How to cryptographically verify JobOrc outbound webhooks.

## Headers

| Header | Example |
|--------|---------|
| `JobOrc-Signature` | `v1=abcdef1234...` (comma-separated list allowed) |
| `JobOrc-Timestamp` | `1730000000` (unix seconds) |

Header names are matched case-insensitively (`joborc-signature`, etc.).

## Signed payload

```text
`${timestamp}.${rawBody}`
```

- `timestamp` — exact value from `JobOrc-Timestamp`
- `rawBody` — **exact** UTF-8 request body bytes as received (do not `JSON.stringify` a parsed object)

## Algorithm

1. Reject if timestamp skew exceeds tolerance (default **300s**).
2. Compute `HMAC-SHA256(secret, signedPayload)` → hex digest.
3. Compare to each `v1=` signature using a **timing-safe** equal.
4. During rotation, try each active secret.

## SDK helper

```ts
import { verifyWebhookSignature, parseWebhookEvent } from '@joborc/sdk/webhooks';

const ok = verifyWebhookSignature({
  rawBody,
  signatureHeader,
  timestampHeader,
  secret: process.env.JOBORC_WEBHOOK_SECRET!, // or [newSecret, oldSecret]
  toleranceSeconds: 300,
});
```

## Threats mitigated

| Threat | Mitigation |
|--------|------------|
| Forged events | HMAC with secret |
| Replay of old payloads | Timestamp + skew window |
| Timing attacks on compare | `timingSafeEqual` |
| Secret rotation gaps | Multiple secrets accepted |

## Implementation checklist

- [ ] Raw body capture on the webhook route
- [ ] Verify before parsing business logic
- [ ] Return 401 on failure; 2xx only after accept
- [ ] Idempotent handling by `event.id`
- [ ] HTTPS endpoints in production

Full integration guide: [Webhooks](../guides/webhooks.md).
