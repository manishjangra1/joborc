# Queue Service — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-QS-EVT` |
| **Phase** | 4 — Backend Services |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend |
| **Depends on** | [`README.md`](./README.md), [`../00-index.md`](../00-index.md) §5.3, P1-04, P2-04, P3-04/P3-08 |
| **Blocks** | Outbox relay handlers; metrics; notifications; dashboard SSE |

---

## 1. Purpose

Define **domain** (in-process) and **integration** (outbox) events for the Jobs/Queues context, including outbox payload shapes mapped to `jobs.outbox_messages` (`JOBINN-P3-04`).

---

## 2. Goals

| Goal | Signal |
|------|--------|
| Durable cross-context facts | Outbox same-TX as state change |
| Stable type names | `jobinn.jobs.*.v1` |
| Idempotent consumers | Natural keys in `data` |
| No dual-write lies | Redis projection consumes outbox only |

---

## 3. Scope

In: job lifecycle + queue config events. Out: worker presence heartbeats as integration (may be metrics-only); schedule.fired (scheduler pack); workflow events.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| EVT-QS-01 | Integration events inserted in same TX as aggregate mutation |
| EVT-QS-02 | Envelope per Phase 4 index |
| EVT-QS-03 | `organizationId` + `projectId` in `jobinn` extension |
| EVT-QS-04 | Consumers idempotent |
| EVT-QS-05 | Payload excludes large job body by default (ref + hash only) |

---

## 5. Architecture

```mermaid
flowchart TB
  UC[Use Case] -->|TX| PG[(jobs + outbox_messages)]
  Rel[Outbox Relay] --> PG
  Rel --> Bus[In-process handlers / MessageBusPort]
  Bus --> Ready[Redis Ready Projector]
  Bus --> Met[Metrics]
  Bus --> Notif[Notifications]
  Bus --> SSE[Dashboard bridge]
```

**Decision ADR-EVT-QS-001 — payload-by-reference in events**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Full payload in every event | Convenient | Oversized outbox; PII spread | Reject |
| B. jobId + payloadSha256 + storage class | Small; fetch if needed | Extra get | **Select** |
| C. Dual full+ref | Flexible | Waste | Reject |

---

## 6. Folder Structure

```text
packages/contracts-events/
  jobinn/jobs/job.enqueued.v1.json
  jobinn/jobs/job.started.v1.json
  ...
packages/domain-jobs/src/events/   # domain-only
```

---

## 7. Component Hierarchy

`OutboxMessage` writer (UoW) → Relay claimer → `IntegrationEventHandler` per type → optional `MessageBusPort.publish`.

---

## 8. Data Flow

```text
State transition
  → domain event (optional in-memory)
  → map to integration event
  → INSERT outbox_messages
COMMIT
  → relay delivers at-least-once
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant UC
  participant PG
  participant Rel
  participant H as ReadyProjector

  UC->>PG: UPDATE job + INSERT outbox
  UC->>PG: COMMIT
  Rel->>PG: SKIP LOCKED
  Rel->>H: job.enqueued.v1
  H->>H: ZADD redis
  Rel->>PG: mark published
```

---

## 10. Database (outbox columns cite P3-04)

`jobs.outbox_messages`: `id` (UUIDv7), `organization_id`, `project_id`, `aggregate_type`, `aggregate_id`, `event_type`, `payload` jsonb, `headers`, `available_at`, `created_at`, `published_at`, `attempt_count`, etc.

---

## 11. Interfaces

```ts
interface IntegrationEvent<T> {
  id: string;
  type: string;
  source: 'jobinn/queue-service';
  time: string;
  subject: string;
  data: T;
  jobinn: {
    organizationId: string;
    projectId: string;
    traceparent?: string;
    causationId?: string;
    correlationId?: string;
  };
}

interface OutboxWriter {
  enqueue(evt: IntegrationEvent<unknown>, uow: UnitOfWork): Promise<void>;
}
```

---

## 12. API Design

N/A for outbound events. Inbound HTTP does not accept arbitrary event injection (internal only).

---

## 13. Events Catalog

### 13.1 Domain events (in-process examples)

| Name | When |
|------|------|
| `JobEnqueued` | After aggregate created |
| `JobBecameRunnable` | run_at reached (promoter) |
| `JobReachedTerminal` | succeeded/failed/cancelled |

Domain events need not hit outbox unless mapped.

### 13.2 Integration events

#### `jobinn.jobs.job.enqueued.v1`

```json
{
  "jobId": "018f...",
  "queueId": "018f...",
  "queueName": "default",
  "jobType": "email.send",
  "status": "queued",
  "priority": 0,
  "runAt": "2026-09-09T10:00:00Z",
  "payloadStorage": "inline",
  "payloadSha256": "…",
  "payloadBytes": 128,
  "idempotencyKey": "order-42",
  "maxAttempts": 5
}
```

**Consumers:** Redis ready/delayed projector; metrics; audit.

#### `jobinn.jobs.job.started.v1`

```json
{
  "jobId": "…",
  "queueId": "…",
  "attemptNumber": 2,
  "workerId": "worker_abc",
  "leaseFence": "7",
  "startedAt": "…"
}
```

#### `jobinn.jobs.job.succeeded.v1`

```json
{
  "jobId": "…",
  "queueId": "…",
  "attemptNumber": 2,
  "finishedAt": "…",
  "durationMs": 340
}
```

#### `jobinn.jobs.job.failed.v1`

```json
{
  "jobId": "…",
  "queueId": "…",
  "attemptNumber": 2,
  "retrying": true,
  "nextRunAt": "…",
  "errorCode": "JOBINN-JOB-HANDLER_FAILED",
  "errorMessage": "redacted…",
  "terminal": false
}
```

#### `jobinn.jobs.job.dead_lettered.v1`

```json
{
  "jobId": "…",
  "queueId": "…",
  "reasonCode": "ATTEMPTS_EXHAUSTED",
  "lastErrorCode": "…",
  "deadLetteredAt": "…"
}
```

#### `jobinn.jobs.job.cancelled.v1`

```json
{
  "jobId": "…",
  "fromStatus": "queued",
  "cancelledAt": "…"
}
```

#### `jobinn.jobs.job.replayed.v1`

```json
{
  "jobId": "…",
  "fromStatus": "failed",
  "resetAttempts": false,
  "runAt": "…"
}
```

#### Queue events

| Type | Data highlights |
|------|-----------------|
| `jobinn.queues.queue.created.v1` | queueId, name, concurrencyLimit, vt |
| `jobinn.queues.queue.updated.v1` | changed fields |
| `jobinn.queues.queue.paused.v1` | queueId, pausedAt |

---

## 14. Security

- Events may flow to multi-tenant consumers — **must** filter by org/project.
- No secrets in `data`.
- Error messages redacted/truncated.
- Signed webhooks (notifications) derive from these events later — never expose internal fence tokens externally if avoidable (workerId ok; lease secrets no).

---

## 15. Performance

- Outbox batch size tunable; `SKIP LOCKED`.
- Projector idempotent on `jobId`+`status` version.
- LISTEN/NOTIFY optional wakeup (P2-04).
- Poison outbox: isolate by aggregate; metric `jobinn_outbox_poison_total`.

---

## 16. Testing

| Case | Expect |
|------|--------|
| Enqueue TX rollback | No outbox row |
| Double delivery of enqueued | Projector no-op second time |
| Schema fixture | JSON schema validates |
| Ordering | started not before enqueued for same job under single writer |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| `.v2` payloads | Additive first; bump on break |
| Kafka topic mapping | `jobinn.jobs.v1` topic |
| Customer webhooks | notifications service maps subset |
| CDC drain | Debezium alternative to poller |

---

## 18. Implementation Order

1. Envelope types in `contracts-events`.
2. Outbox writer in UoW.
3. Relay + ready projector for `enqueued`/`replayed`/`cancelled`.
4. Lifecycle handlers for metrics.
5. Schema CI.

---

## 19. Review Checklist

- [x] Purpose covers domain + integration
- [x] Goals include idempotent consumers
- [x] Envelope cites phase index
- [x] Payload-by-ref ADR
- [x] Full job lifecycle catalog
- [x] Outbox column cite P3
- [x] Security redaction
- [x] Testing matrix seeds
- [x] Checklist `- [ ]`

---

## 20. Mapping: transition → event

| Transition | Outbox type |
|------------|-------------|
| insert queued | `job.enqueued` |
| → running | `job.started` |
| → succeeded | `job.succeeded` |
| → retrying/failed (non-DLQ) | `job.failed` |
| → DLQ | `job.failed` + `job.dead_lettered` |
| → cancelled | `job.cancelled` |
| replay → queued | `job.replayed` (+ projector treats like enqueue) |

---

## 21. Consumer Idempotency Patterns

| Consumer | Idempotency key |
|----------|-----------------|
| Ready projector | `jobId` + target membership state |
| Metrics counter | Prefer additive metrics; use event.id dedupe window optional |
| Webhook notifier | `event.id` stored in delivered_webhooks |
| SSE bridge | Best-effort; duplicates acceptable |

### 21.1 Ordering expectations

For a single `jobId`, producers write events in causal order within one TX boundary per transition. Cross-relay races may deliver `started` before delayed `enqueued` redelivery — consumers that project Redis should upsert desired state from job snapshot fields in event, not assume strict global order.

---

## 22. Outbox Payload Envelope Example (full)

```json
{
  "id": "018f8a2e-7c3b-7e11-9c1a-7a6b5c4d3e2f",
  "type": "jobinn.jobs.job.enqueued.v1",
  "specversion": "1.0",
  "source": "jobinn/queue-service",
  "time": "2026-09-09T10:15:30.123Z",
  "subject": "018f8a2e-7c3b-7e11-9c1a-111122223333",
  "datacontenttype": "application/json",
  "data": {
    "jobId": "018f8a2e-7c3b-7e11-9c1a-111122223333",
    "queueId": "018f8a2e-7c3b-7e11-9c1a-aaaabbbbcccc",
    "queueName": "default",
    "jobType": "email.send",
    "status": "queued",
    "priority": 0,
    "runAt": "2026-09-09T10:15:30.123Z",
    "payloadStorage": "inline",
    "payloadSha256": "sha256:…",
    "payloadBytes": 128,
    "idempotencyKey": "welcome-email-42",
    "maxAttempts": 5
  },
  "jobinn": {
    "organizationId": "018f…",
    "projectId": "018f…",
    "traceparent": "00-…"
  }
}
```

---

## 23. Review Checklist (expanded)

- [x] Consumer idempotency patterns listed
- [x] Ordering expectations honest
- [x] Full envelope example present


---

## 24. Versioning & Compatibility Matrix

| Event type | Additive fields OK? | Breaking change rule |
|------------|---------------------|----------------------|
| job.enqueued.v1 | yes | bump v2 if rename/remove |
| job.started.v1 | yes | bump v2 |
| job.succeeded.v1 | yes | bump v2 |
| job.failed.v1 | yes | bump v2 |
| job.dead_lettered.v1 | yes | bump v2 |
| job.cancelled.v1 | yes | bump v2 |
| job.replayed.v1 | yes | bump v2 |
| queue.*.v1 | yes | bump v2 |

Consumers must ignore unknown fields (forward compatible).

---

## 25. Relay Handler Registration Table

| Event type | Handler class (name) | Side effect |
|------------|----------------------|-------------|
| job.enqueued.v1 | ProjectReadyHandler | Redis ZADD |
| job.replayed.v1 | ProjectReadyHandler | Redis ZADD |
| job.cancelled.v1 | RemoveReadyHandler | Redis ZREM |
| job.started.v1 | MetricsStartedHandler | counters |
| job.succeeded.v1 | MetricsTerminalHandler | counters |
| job.failed.v1 | MetricsTerminalHandler | counters |
| job.dead_lettered.v1 | DlqMetricsHandler | counters |
| queue.paused.v1 | PauseProjector | mark queue paused flag redis |

---

## 26. Dead-Letter Outbox Policy

If a handler throws repeatedly for one outbox row:

1. Increment attempt_count.
2. After threshold, set `dead_lettered_at` on outbox row (P3-08 fields).
3. Emit metric; page if rate high.
4. Continue other rows via SKIP LOCKED.

Manual replay tooling is Phase 8/ops.

---

## 27. Security & PII in Events

| Field | Allowed |
|-------|---------|
| jobId, queueId, jobType | yes |
| payload body | no (hash/ref only) |
| errorMessage | truncated ≤256, redacted secrets patterns |
| workerId | yes |
| lease HMAC | never |

---

## 28. Review Checklist (final)

- [x] Versioning matrix present
- [x] Handler registration table present
- [x] Outbox DLQ policy present
- [x] PII rules present
