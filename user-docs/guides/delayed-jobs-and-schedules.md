# Delayed jobs & schedules

Run work later once, or on a recurring cron.

## Delayed / scheduled enqueue

One-off future execution is an enqueue option — no schedule resource required.

```ts
// Run in 10 minutes
await joborc.jobs.enqueue('fulfillment.remind', { orderId }, {
  delaySeconds: 600,
  queue: 'notifications',
});

// Run at an absolute time
await joborc.jobs.enqueue('fulfillment.remind', { orderId }, {
  runAt: '2026-09-15T09:00:00.000Z',
});
```

Rules:

- Use **either** `delaySeconds` **or** `runAt`, not both.
- Until the time arrives, the job is not claimable by workers.
- Combine with `idempotencyKey` if the delay is triggered by a user action that may retry.

## Recurring schedules (cron)

Schedules are first-class resources. They periodically enqueue jobs with a fixed `jobType` and payload.

Feature flag: `JOBORC_FF_SCHEDULES` (default **true** when durable schedule storage is enabled). If disabled, schedule APIs return deferred / unavailable errors.

### Create a schedule (SDK)

```ts
const schedule = await joborc.schedules.create({
  name: 'daily-analytics',
  cron: '0 6 * * *',       // or cronExpression
  timezone: 'UTC',
  jobType: 'analytics.rollup',
  payload: { window: '1d' },
  queue: 'default',
});
```

### Pause / resume / update

```ts
await joborc.schedules.pause(schedule.id);
await joborc.schedules.resume(schedule.id);

await joborc.schedules.update(schedule.id, {
  cron: '0 7 * * *',
  payload: { window: '1d', includeRefunds: true },
});
```

### List runs

```ts
const runs = await joborc.schedules.listRuns(schedule.id, { limit: 20 });
```

### CLI

```bash
jobs schedules create --name daily-analytics --cron "0 6 * * *" \
  --job-type analytics.rollup --payload '{"window":"1d"}'

jobs schedules pause <scheduleId>
jobs schedules resume <scheduleId>
jobs schedules list
```

Exact flag names follow the installed CLI — see [CLI reference](../cli/reference.md).

## REST

| Method | Path |
|--------|------|
| `POST` | `/v1/projects/{projectId}/schedules` |
| `GET` | `/v1/projects/{projectId}/schedules` |
| `GET` | `/v1/projects/{projectId}/schedules/{scheduleId}` |
| `PATCH` | `/v1/projects/{projectId}/schedules/{scheduleId}` |
| `POST` | `/v1/projects/{projectId}/schedules/{scheduleId}/pause` |
| `POST` | `/v1/projects/{projectId}/schedules/{scheduleId}/resume` |
| `GET` | `/v1/projects/{projectId}/schedules/{scheduleId}/runs` |

## Design tips

| Tip | Why |
|-----|-----|
| Keep schedule payloads small and stable | Large/changing payloads make history harder to reason about |
| Use a dedicated queue for cron storms | Protect interactive / critical queues |
| Make rollup handlers idempotent per time window | Overlapping runs or replays happen |
| Prefer `delaySeconds` for user-triggered “remind me later” | Simpler than creating one-shot schedules |
| Monitor `nextRunAt` in the dashboard | Catch paused or misconfigured crons |

## Workflows note

`JOBORC_FF_WORKFLOWS` defaults to **false**. Multi-step workflow DAGs are not part of the default MVP path — use jobs + schedules + your own orchestration for now.

Next: [Webhooks](./webhooks.md).
