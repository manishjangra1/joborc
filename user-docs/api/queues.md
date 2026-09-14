# Queues API

Manage named queues inside a project.

## Create

```http
POST /v1/projects/{projectId}/queues
Authorization: Bearer jk_...
Content-Type: application/json

{
  "name": "emails",
  "description": "Transactional email",
  "concurrencyLimit": 20,
  "visibilityTimeoutSeconds": 60,
  "defaultPriority": 0,
  "rateLimitPerSecond": 50
}
```

## List / get

```http
GET /v1/projects/{projectId}/queues
GET /v1/projects/{projectId}/queues/{queueName}
```

## Update (patch)

```http
PATCH /v1/projects/{projectId}/queues/{queueName}
Content-Type: application/json

{
  "concurrencyLimit": 40,
  "isPaused": true,
  "rateLimitPerSecond": null
}
```

Use `isPaused: true` to shed load during incidents without deleting the queue.

## Fields that matter operationally

| Field | Effect |
|-------|--------|
| `concurrencyLimit` | Max concurrent running jobs for the queue |
| `visibilityTimeoutSeconds` | Lease length before reclaim |
| `rateLimitPerSecond` | Soft throttle on claim/enqueue pressure |
| `isPaused` | Stop new claims / protect downstream |

## DLQ

Dead-letter jobs are listed at:

```http
GET /v1/projects/{projectId}/dead-letter-jobs
```

Replay via the [Jobs API](./jobs.md).

Guide: [Retries, failures & DLQ](../guides/retries-failures-dlq.md).
