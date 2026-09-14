# Jobs API

Project-scoped job lifecycle endpoints. Prefer the SDK for day-to-day use.

Base path examples use `/v1/projects/{projectId}` — org-prefixed variants are equivalent.

## Enqueue

```http
POST /v1/projects/{projectId}/jobs
Authorization: Bearer jk_...
Idempotency-Key: charge:ord_123
Content-Type: application/json

{
  "jobType": "billing.charge",
  "payload": { "orderId": "ord_123" },
  "queue": "payments",
  "priority": 10,
  "delaySeconds": 0,
  "maxAttempts": 5,
  "timeoutSeconds": 60
}
```

**Success:** `201` with job handle. May include idempotency-replayed semantics when the key was seen before.

## List

```http
GET /v1/projects/{projectId}/jobs?status=queued&queue=payments&limit=50&cursor=...
```

Returns a cursor page of job summaries (payloads omitted for bandwidth).

## Get

```http
GET /v1/projects/{projectId}/jobs/{jobId}
```

Full job including payload and error fields.

## Timeline & logs

```http
GET /v1/projects/{projectId}/jobs/{jobId}/timeline
GET /v1/projects/{projectId}/jobs/{jobId}/logs
```

## Cancel

```http
POST /v1/projects/{projectId}/jobs/{jobId}/cancel
```

## Replay

```http
POST /v1/projects/{projectId}/jobs/{jobId}/replay
Content-Type: application/json

{ "resetAttempts": true }
```

## Dead-letter list

```http
GET /v1/projects/{projectId}/dead-letter-jobs
```

## Status values

`queued` · `running` · `succeeded` · `failed` · `retrying` · `cancelled`

## Errors

| HTTP | Typical code family |
|------|---------------------|
| 400 | Validation |
| 401/403 | Auth / permission |
| 404 | `JOBORC-JOB-NOT_FOUND` |
| 409 | Idempotency fingerprint conflict |
| 429 | Rate limit |

Guide: [Enqueue & idempotency](../guides/enqueue-and-idempotency.md).
