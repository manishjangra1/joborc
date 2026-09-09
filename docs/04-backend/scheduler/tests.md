# Scheduler — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SCH-TEST` |
| **Status** | Authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), P1-11, P2-07 |

---

## 1. Purpose

Unit/integration/contract matrix for scheduler: TZ/DST, idempotent fire, leader fence, catch-up, feature flag, delayed promoter collaboration.

---

## 2. Goals

Deterministic time via `FakeClock`; no flaky wall-clock sleeps in unit tests; PG integration for unique fire_bucket.

---

## 3. Scope

Schedules domain/app/infra + tick loop. Out: full multi-region.

---

## 4. Requirements

| ID | Req |
|----|-----|
| T-SCH-01 | DST transition fixtures for at least one TZ |
| T-SCH-02 | Duplicate fire suppressed |
| T-SCH-03 | Leader stale fence cannot renew |
| T-SCH-04 | Each catch-up policy tested |
| T-SCH-05 | Flag off API 404 |

---

## 5. Architecture

```mermaid
flowchart TB
  U[Unit cron/policy] --> I[PG leader+runs]
  I --> C[OpenAPI contract]
```

**Decision:** Use frozen instants, not `Date.now()`, in domain tests.

---

## 6. Folder Structure

`domain-schedules/**/*.test.ts`, `application-schedules/**/*.test.ts`, `infra-schedules-postgres/**/*.int.test.ts`, `apps/worker/src/scheduler/**/*.int.test.ts`.

---

## 7. Component Hierarchy

Fakes: `FakeEnqueueJobPort`, `FakeCronParser` (or real parser with fixtures), `RecordingOutbox`.

---

## 8. Data Flow

```text
set clock → insert due schedule → run tick once → assert enqueue called with key
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant Test
  participant Tick
  participant Enq as FakeEnqueue
  Test->>Tick: run
  Tick->>Enq: sched:id:fire:bucket
  Test->>Test: run tick again
  Note over Enq: no second create / tryBeginFire exists
```

---

## 10. Database

Assert unique `(schedule_id, fire_bucket)`; leader lease columns.

---

## 11. Interfaces

N/A.

---

## 12. API Design tests

| Case | Expect |
|------|--------|
| Flag off | 404 |
| Invalid cron | 400 |
| Invalid TZ | 400 |
| Idempotent create | replay header |

---

## 13. Events tests

Fired payload includes fireBucket; rollback suppresses event.

---

## 14. Security

Cross-tenant get schedule → 404; tick cannot enqueue for wrong project (tenant copied from schedule row).

---

## 15. Performance

Tick processes N due schedules under budget in integration smoke.

---

## 16. Testing Matrix

### Unit

| ID | Case |
|----|------|
| U1 | next() across DST spring forward |
| U2 | next() across DST fall back |
| U3 | fire_bucket stable |
| U4 | catch-up skip |
| U5 | catch-up fire_once |
| U6 | catch-up fire_all_capped respects max |
| U7 | overlap forbid skips enqueue |
| U8 | overlap allow enqueues |

### Application / integration

| ID | Case |
|----|------|
| A1 | Fire calls Enqueue with deterministic key |
| A2 | Second fire same bucket no duplicate job create |
| A3 | Leader B with higher fence wins |
| A4 | Enqueue failure leaves due for retry / reconciles run status |
| A5 | Pause excludes from due scan |
| A6 | One-shot completes status after fire |

### Contract

| ID | Case |
|----|------|
| C1 | Schedule schema |
| C2 | Feature flag |

### Delayed promoter (shared)

| ID | Case |
|----|------|
| D1 | Job with future run_at not claimed |
| D2 | After clock advance, promoter makes claimable |

---

## 17. Future Expansion

Property tests for cron sets; chaos kill leader mid-fire.

---

## 18. Implementation Order

Cron unit → policies → PG unique fire → tick integration → API contract → promoter.

---

## 19. Review Checklist

- [x] DST tests required
- [x] Idempotent fire covered
- [x] Leader fence covered
- [x] Catch-up matrix
- [x] Delayed promoter cases
- [x] Checklist `- [ ]`

---

## 20. Golden Vectors

Maintain `fixtures/cron-dst.json` with at least:

- America/New_York spring 2026
- America/New_York fall 2026
- UTC trivial every hour

Each vector: expr, tz, after, expectedNext, expectedBucket.

---

## 21. Chaos Cases

| Case | Expect |
|------|--------|
| Kill leader mid-enqueue | Either run row without job reconciled OR idempotent enqueue completes |
| Dual leaders brief overlap | fence prevents double advance; fire_bucket unique |

---

## 22. Review Checklist (expanded)

- [x] Golden vectors required
- [x] Chaos cases listed


---

## 23. Detailed Unit Cases

| ID | Name | Arrange | Assert |
|----|------|---------|--------|
| U9 | once schedule next null after fire | kind once due | status completed |
| U10 | pause removes due | paused_at set | listDue excludes |
| U11 | forbid overlap | prior job running | no enqueue |
| U12 | allow overlap | prior running | enqueue called |
| U13 | jitter bounds | catch-up capped | delays within window |
| U14 | bucket stable across TZ format | same instant | equal strings |

---

## 24. Integration SQL Assertions

```sql
SELECT count(*) FROM schedule_runs WHERE schedule_id=$1 AND fire_bucket=$2;
-- expect 1 after two ticks
```

```sql
SELECT fence FROM scheduler_leader_leases WHERE lock_name='global';
-- expect increase after failover
```

---

## 25. Contract OpenAPI Paths

When FF on in test env: create/list/get/pause/resume/runs documented responses validate against schema.

---

## 26. Load Smoke

Insert 500 schedules all due; one tick batch processes BATCH size; remaining remain due; no panic; lag metric recorded.

---

## 27. FakeEnqueue Assertions

Capture commands; assert idempotency key pattern `^sched:[0-9a-f-]+:fire:`.

---

## 28. Review Checklist (final)

- [x] Detailed unit table expanded
- [x] SQL assertions present
- [x] Load smoke defined

---

## Appendix — Continuity

### Appendix §1

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 7-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 7-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 7-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 7-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 7-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 7-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBINN-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
