# Scheduler — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SCH-EVT` |
| **Status** | Authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), Phase 4 envelope, P3-05 |

---

## 1. Purpose

Domain + integration events for schedules, including fire payloads that correlate to Jobs enqueue without embedding full job payloads.

---

## 2. Goals

Durable `schedule.fired`; idempotent consumers; tenant fields always present.

---

## 3. Scope

Schedule lifecycle + fire/catch-up. Out: job.* (queue-service).

---

## 4. Requirements

| ID | Req |
|----|-----|
| EVT-SCH-01 | Fire event after schedule_runs acquire + enqueue attempt recorded |
| EVT-SCH-02 | Include fireBucket + jobId when known |
| EVT-SCH-03 | Same TX outbox as schedule advance when possible |

---

## 5. Architecture

```mermaid
flowchart LR
  Fire[FireSchedule] --> OB[outbox]
  OB --> Met[metrics]
  OB --> Audit[audit]
```

**Decision:** Emit `schedule.fired` even when enqueue returns idempotent existing job — **Select yes** (fire means tick handled).

---

## 6. Folder Structure

`packages/contracts-events/jobinn/schedules/*.json`

---

## 7. Component Hierarchy

UoW outbox writer → relay → handlers.

---

## 8. Data Flow

```text
schedule_runs insert → enqueue → update next_run_at → outbox fired
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant T as Tick
  participant PG
  participant Rel as Relay
  T->>PG: TX run+advance+outbox
  Rel->>Rel: schedule.fired.v1
```

---

## 10. Database

Outbox in schedules schema or shared pattern per P3-05/P3-08 — follow Phase 3 ownership (schedules context outbox table or jobs outbox only for job events). **Select:** schedules context has its own `outbox_messages` or uses shared infra outbox with `aggregate_type=schedule` — cite P3-08; do not write into `jobs.outbox_messages` for schedule aggregates (AR-R04).

---

## 11. Interfaces

Standard `IntegrationEvent<T>` envelope from Phase 4 index; `source: jobinn/scheduler`.

---

## 12. API Design

N/A.

---

## 13. Events Catalog

### `jobinn.schedules.schedule.created.v1`

```json
{
  "scheduleId": "…",
  "name": "nightly-report",
  "kind": "cron",
  "cronExpression": "0 0 * * *",
  "timezone": "America/New_York",
  "queue": "default",
  "jobType": "report.generate",
  "nextRunAt": "…"
}
```

### `jobinn.schedules.schedule.updated.v1`

Changed field patch + scheduleId.

### `jobinn.schedules.schedule.paused.v1` / `resumed.v1`

scheduleId + timestamps.

### `jobinn.schedules.schedule.fired.v1`

```json
{
  "scheduleId": "…",
  "fireBucket": "2026-09-09T00:00:00Z",
  "jobId": "…",
  "enqueueResult": "created|idempotent_hit|failed",
  "catchUp": false,
  "firedAt": "…"
}
```

### `jobinn.schedules.schedule.catch_up.v1`

```json
{
  "scheduleId": "…",
  "policy": "fire_all_capped",
  "plannedBuckets": 3,
  "enqueued": 3,
  "skipped": 0
}
```

### Domain-only

`ScheduleBecameDue`, `CatchUpEvaluated` — in-process.

---

## 14. Security

No payload secrets; redacted errors on fire failure events if added.

---

## 15. Performance

Fire events high cardinality — sample metrics; keep payload small.

---

## 16. Testing

| Case | Expect |
|------|--------|
| Duplicate tick | Single logical job; possibly two fired suppressed at runs unique — assert one run row |
| Rollback | No fired event |

---

## 17. Future Expansion

Customer webhook on schedule.fired; `.v2` with calendar ids.

---

## 18. Implementation Order

created/updated → fired → catch_up → pause/resume.

---

## 19. Review Checklist

- [x] Purpose clear
- [x] Fired even on idempotent enqueue decision
- [x] AR-R04 outbox ownership noted
- [x] Catalog complete
- [x] Checklist `- [ ]`

---

## 20. Correlation With Jobs

`schedule.fired.data.jobId` joins to jobs for dashboard “triggered by schedule” UX. Jobs may denormalize `scheduled_job_id` / schedule id column per P3-04/P3-05.

---

## 21. Idempotent Consumer Example

Metrics consumer increments `fires` using `event.id` or `(scheduleId, fireBucket)` unique insert into daily rollup table.

---

## 22. Review Checklist (expanded)

- [x] Job correlation documented
- [x] Consumer example present


---

## 23. Full Fired Envelope Example

```json
{
  "id": "018f...",
  "type": "jobinn.schedules.schedule.fired.v1",
  "source": "jobinn/scheduler",
  "time": "2026-09-09T04:00:00.050Z",
  "subject": "018f-schedule-id",
  "data": {
    "scheduleId": "018f-schedule-id",
    "fireBucket": "2026-09-09T04:00:00Z",
    "jobId": "018f-job-id",
    "enqueueResult": "created",
    "catchUp": false,
    "firedAt": "2026-09-09T04:00:00.050Z"
  },
  "jobinn": {
    "organizationId": "018f...",
    "projectId": "018f...",
    "traceparent": "00-..."
  }
}
```

---

## 24. Domain vs Integration Mapping

| Domain | Integration |
|--------|-------------|
| ScheduleCreated | schedule.created.v1 |
| ScheduleFired | schedule.fired.v1 |
| CatchUpPlanned | schedule.catch_up.v1 |
| SchedulePaused | schedule.paused.v1 |

---

## 25. Failure Event (optional Growth)

`jobinn.schedules.schedule.fire_failed.v1` with errorCode when enqueue fails after run acquired — helps ops without scraping logs.

---

## 26. Consumer Checklist

- [x] Metrics increments by fireBucket uniqueness
- [x] Audit stores event.id
- [x] Dashboard SSE filters projectId

---

## 27. Ordering & Lag

Fired events may trail job.enqueued by milliseconds; UIs should join by jobId not assume order.

---

## 28. Security

Schedule names may be sensitive? treat as metadata; payloads never in fired event (job holds payload).

---

## 29. Testing Events

Assert schema + fixture; assert no fired on tryBeginFire exists path without enqueue attempt metrics bump.

---

## 30. Review Checklist (final)

- [x] Full envelope example
- [x] Domain mapping table
- [x] Consumer checklist

---

## Appendix — Continuity

### Appendix §1

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 6-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 6-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 6-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 6-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 6-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 6-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 6-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBINN-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
