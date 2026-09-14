# SDK errors

The SDK maps `application/problem+json` API responses to typed error classes.

## Import

```ts
import {
  JobOrcError,
  JobOrcValidationError,
  JobOrcAuthenticationError,
  JobOrcPermissionError,
  JobOrcNotFoundError,
  JobOrcConflictError,
  JobOrcRateLimitError,
  JobOrcUnavailableError,
  JobOrcApiError,
  JobOrcTransportError,
} from '@joborc/sdk/errors';
// also available from '@joborc/sdk'
```

## Hierarchy

```text
JobOrcError
  ├── JobOrcValidationError      (400)
  ├── JobOrcAuthenticationError  (401)
  ├── JobOrcPermissionError      (403)
  ├── JobOrcNotFoundError        (404)
  ├── JobOrcConflictError        (409)
  ├── JobOrcRateLimitError       (429) — often includes retryAfterSeconds
  ├── JobOrcUnavailableError     (503-ish)
  └── JobOrcApiError             (other API failures)

JobOrcTransportError             (network / timeout — no HTTP body)
```

## Handling pattern

```ts
import {
  JobOrcRateLimitError,
  JobOrcConflictError,
  JobOrcValidationError,
} from '@joborc/sdk/errors';

try {
  await joborc.jobs.enqueue('billing.charge', { orderId: '42' }, {
    idempotencyKey: 'charge:42',
  });
} catch (err) {
  if (err instanceof JobOrcRateLimitError) {
    console.warn('Retry after', err.retryAfterSeconds);
    return;
  }
  if (err instanceof JobOrcConflictError) {
    console.error('Conflict', err.code, err.message);
    return;
  }
  if (err instanceof JobOrcValidationError) {
    console.error('Validation', err.fieldErrors);
    return;
  }
  throw err;
}
```

## Error fields

Common properties on `JobOrcError`:

| Field | Meaning |
|-------|---------|
| `code` | Stable `JOBORC-*` code |
| `message` | Human detail |
| `status` | HTTP status when from API |
| `requestId` | Correlate with server logs |
| `fieldErrors` | Validation map (when present) |

## Transport vs job failure

| Kind | Meaning |
|------|---------|
| `JobOrcTransportError` | Could not reach API / timeout |
| API 4xx/5xx mapped errors | Server understood the request |
| Handler throw inside worker | Job **attempt** failure → server retry/DLQ — not an enqueue error |

## Problem+JSON

Wire format follows API standards: `application/problem+json` with JobOrc codes. Treat `code` as the stable contract for branching; messages may change.
