# Schedules API

Cron and one-shot schedules that enqueue jobs automatically.

Requires `JOBORC_FF_SCHEDULES=true` on the API/worker.

## Create

```http
POST /v1/projects/{projectId}/schedules
Authorization: Bearer jk_...
Content-Type: application/json

{
  "name": "daily-analytics",
  "cron": "0 6 * * *",
  "timezone": "UTC",
  "jobType": "analytics.rollup",
  "payload": { "window": "1d" },
  "queue": "default"
}
```

`cronExpression` may be accepted as an alias depending on contract version; prefer `cron` in new clients.

## List / get / patch

```http
GET    /v1/projects/{projectId}/schedules
GET    /v1/projects/{projectId}/schedules/{scheduleId}
PATCH  /v1/projects/{projectId}/schedules/{scheduleId}
```

## Pause / resume

```http
POST /v1/projects/{projectId}/schedules/{scheduleId}/pause
POST /v1/projects/{projectId}/schedules/{scheduleId}/resume
```

## Runs

```http
GET /v1/projects/{projectId}/schedules/{scheduleId}/runs
```

Inspect historical firings and outcomes.

Guide: [Delayed jobs & schedules](../guides/delayed-jobs-and-schedules.md).
