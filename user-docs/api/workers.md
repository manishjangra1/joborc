# Workers API

Low-level worker protocol. Most applications should use `joborc.worker(...)` instead of calling these directly.

## Claim

```http
POST /v1/projects/{projectId}/worker/claim
Authorization: Bearer jk_...
Content-Type: application/json

{
  "workerId": "host-1:pid:uuid",
  "queues": ["default", "emails"],
  "limit": 5,
  "waitSeconds": 20
}
```

**Response:** `{ "jobs": [ { id, queue, jobType, attemptNumber, payload, priority, leaseToken, visibilityTimeoutSeconds, ... } ] }`

Long-polls up to `waitSeconds` when the queue is empty.

## Heartbeat

```http
POST /v1/projects/{projectId}/worker/heartbeat
Content-Type: application/json

{
  "jobId": "...",
  "leaseToken": "...",
  "workerId": "..."
}
```

Extends the visibility lease so long jobs are not reclaimed.

## Complete

```http
POST /v1/projects/{projectId}/worker/complete
Content-Type: application/json

{
  "jobId": "...",
  "leaseToken": "...",
  "workerId": "...",
  "result": { }
}
```

## Fail

```http
POST /v1/projects/{projectId}/worker/fail
Content-Type: application/json

{
  "jobId": "...",
  "leaseToken": "...",
  "workerId": "...",
  "error": { "message": "...", "code": "..." }
}
```

Server retry policy decides the next attempt or DLQ.

## Presence

```http
GET /v1/projects/{projectId}/workers
```

Lists recent worker presence / heartbeats for the project.

## Protocol rules

1. Only the holder of a valid `leaseToken` may heartbeat/complete/fail.
2. After visibility timeout without heartbeat, the platform reclaims the job.
3. Delivery is **at-least-once** — handlers must be idempotent.

Guide: [Writing workers](../guides/writing-workers.md).
