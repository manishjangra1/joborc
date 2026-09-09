# Scheduler Service — Backend Specification

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SCH-00` |
| **Phase** | 4 — Backend Services |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Staff Backend / Data-plane |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-index.md`](../00-index.md), P2-07, P2-06, P3-05, P3-04, P1-04/P1-09, PC-01 |
| **Blocks** | Dashboard schedules UI; Phase 7 schedule helpers; cron product cut |
| **Companions** | [`api.md`](./api.md), [`events.md`](./events.md), [`tests.md`](./tests.md) |
| **Quality bar** | croner/quartz TZ honesty · idempotent fire · no thundering herds |

---

## 1. Purpose

The **scheduler** turns **time** into durable jobs without embedding broker logic. It owns schedule definitions (cron, one-shot), durable `next_run_at`, catch-up policy, leader election for ticks, and **fire → enqueue** via the Jobs ACL (`EnqueueJobCommand`) so every scheduled execution shares the same lifecycle as `await jobs.enqueue(...)` (**PC-01**).

**Product posture (binding):**

| Capability | MVP | Notes |
|------------|-----|-------|
| Delayed jobs (`run_at`) | **MUST** | Shared queue clock / delayed promoter in queue-service + worker — not necessarily a `schedules` row |
| Cron / one-shot product API | **Next** (DDL ready behind flag) | P0 MVP WON’T full cron UX; architecture + schema + service spec ready |
| Workflow sleeps | Out of scope | `workflow-engine` |

**Documentation only.** Cite `JOBINN-P2-07`, `JOBINN-P3-05`.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SCH-G1 | Fires create normal jobs | ACL enqueue only; no parallel runtime |
| SCH-G2 | Idempotent under failover | `fire_bucket` + Jobs Idempotency-Key |
| SCH-G3 | IANA timezone correctness | No server-local TZ |
| SCH-G4 | Explicit catch-up | skip / fire_once / fire_all_capped |
| SCH-G5 | Tick lag bounded | p99 ≤5s healthy (P2-07) |
| SCH-G6 | Feature-flag safe | MVP can ship delayed-only without cron writers enabled |

---

## 3. Scope

### 3.1 In scope

- Schedule aggregate CRUD (API designed; gated).
- Scheduler runtime tick: due scan, fire, enqueue, advance `next_run_at`.
- Leader lease (`scheduler_leader_leases`).
- Overlap policies: forbid / allow / replace (replace may stub).
- Catch-up cursor + policies.
- Delayed promoter collaboration (queue-service) as “shared clock.”
- Metrics: fire lag, catch-up counts, leader changes.

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Business calendars / blackouts | Growth |
| Customer K8s CronJob as product | Non-goal |
| Handler execution | worker-runtime |
| Workflow timers | workflow-engine |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SCH-FR-01 | Cron + IANA TZ | P0 design / Next ship | P2-07 |
| SCH-FR-02 | One-shot `runAt` | P0 design | P2-07 |
| SCH-FR-03 | Delayed via queue `run_at` | P0 MVP | P2-06 |
| SCH-FR-04 | Persist schedules per org/project | P0 | P3-05 |
| SCH-FR-05 | Durable `next_run_at` | P0 | P3-05 |
| SCH-FR-06 | Fire enqueue key `sched:{scheduleId}:fire:{fireBucket}` | P0 | P3-05 SW-R06 |
| SCH-FR-07 | Overlap forbid/allow/replace | P0/P1 | P2-07 |
| SCH-FR-08 | Catch-up policies | P0 | ADR-SCH-004 |
| SCH-FR-09 | Pause/resume | P1 | |
| SCH-FR-10 | Emit `jobinn.schedules.schedule.fired.v1` | P0 | |
| SCH-FR-11 | Tenant isolation | P0 | PC-07 |
| SCH-FR-12 | Leader fencing | P0 | P3-05 |

### 4.2 Non-functional

| ID | Target |
|----|--------|
| SCH-NFR-01 | Tick lag p99 ≤5s |
| SCH-NFR-02 | Crash resume ≤30s |
| SCH-NFR-03 | Jitter + per-tenant fire caps |
| SCH-NFR-04 | OTel fire spans |

---

## 5. Architecture

### 5.1 Position

```mermaid
flowchart LR
  API[Schedules HTTP] --> App[application-schedules]
  App --> Dom[domain-schedules]
  Tick[Scheduler Tick Worker] --> App
  App -->|EnqueueJobCommand ACL| Jobs[application-jobs]
  App --> PG[(schedules.*)]
  Jobs --> JobsPG[(jobs.*)]
```

### 5.2 Decision ADR-SCH-P4-001 — At-least-once fire + idempotent enqueue

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Exactly-once fire globally | Marketing | Impossible under crash without heavy coord | Reject claim |
| B. At-least-once + deterministic idempotency key | Honest; simple | Duplicate tick suppressed at jobs | **Select** (P2-07) |
| C. External Quartz cluster | Familiar | Ops + dual SoR | Reject |

### 5.3 Decision ADR-SCH-P4-002 — Postgres leader MVP

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Single replica Deployment | Simple | SPOF until restart | Acceptable tiny |
| B. Postgres lease fence table | Durable; multi-replica safe | Extra table | **Select** |
| C. Redis Redlock only | Fast | Redis not SoR for leadership product truth | Reject sole |
| D. Sharded by schedule id day 1 | Scale | Complexity | Growth |

### 5.4 Decision ADR-SCH-P4-003 — Fire bucket identity

`fire_bucket` = canonical instant key for the logical fire (e.g. UTC truncated cron tick id). Unique `(schedule_id, fire_bucket)` on `schedule_runs`.

Enqueue Idempotency-Key: `sched:{scheduleId}:fire:{fireBucket}`.

### 5.5 Catch-up policies

| Policy | Behavior |
|--------|----------|
| `skip` | Jump `next_run_at` to next future; record skipped |
| `fire_once` | Enqueue one catch-up job for latest missed; then advance |
| `fire_all_capped` | Enqueue up to `max_catch_up` missed buckets with jitter |

### 5.6 Overlap policies

| Policy | Behavior |
|--------|----------|
| `forbid` | Skip fire if prior run job still non-terminal |
| `allow` | Always enqueue |
| `replace` | Cancel prior running/queued sibling if supported; else degrade to forbid |

### 5.7 Delayed promoter (MVP shared clock)

Delayed enqueue does **not** require schedules rows. `apps/worker` delayed-promoter moves Redis delayed → ready when `run_at<=now`, and/or reconciles from Postgres. Scheduler service still documents this as part of the **time → runnable** story.

```mermaid
stateDiagram-v2
  [*] --> Defined: create schedule
  Defined --> Due: next_run_at <= now
  Due --> Fired: insert schedule_runs + enqueue
  Fired --> Defined: compute next_run_at
  Defined --> Paused: pause
  Paused --> Defined: resume
```

---

## 6. Folder Structure

### Docs

```text
docs/04-backend/scheduler/
  README.md api.md events.md tests.md
```

### Target packages

```text
packages/
  domain-schedules/
  application-schedules/
  infra-schedules-postgres/
apps/api/src/modules/schedules/     # feature-flagged routes
apps/worker/src/scheduler/
  leader.ts
  tick-loop.ts
  catch-up.ts
apps/worker/src/promoters/delayed-promoter.ts  # queue clock
```

---

## 7. Component Hierarchy

```text
SchedulesController (zero BL)
  → CreateSchedule / Update / Pause / List / Get
SchedulerLeader
  → acquire/renew fence
TickLoop
  → DueScanner → FireSchedule → EnqueueJob ACL → AdvanceCursor
CatchUpEvaluator
DelayedPromoter (queue-service collaboration)
```

---

## 8. Data Flow

### 8.1 Create schedule

```text
POST schedule
  → validate cron + TZ
  → compute next_run_at
  → insert schedules + outbox schedule.created
```

### 8.2 Fire

```text
Leader tick
  → SELECT due schedules FOR UPDATE SKIP LOCKED / lease shard
  → evaluate catch-up
  → INSERT schedule_runs (fire_bucket) ON CONFLICT DO NOTHING
  → if inserted: EnqueueJobCommand with deterministic key
  → UPDATE next_run_at, catch_up_cursor_at
  → outbox schedule.fired
```

If enqueue idempotently returns existing job, still treat fire as success (duplicate tick).

---

## 9. Sequence Diagrams

### 9.1 Fire happy path

```mermaid
sequenceDiagram
  participant T as TickLoop
  participant PG as schedules PG
  participant Jobs as EnqueueJob ACL
  participant JPG as jobs PG

  T->>PG: claim due schedule
  T->>PG: insert schedule_runs
  T->>Jobs: enqueue key=sched:...
  Jobs->>JPG: job+idempotency+outbox
  T->>PG: next_run_at=next
  T->>PG: outbox schedule.fired
```

### 9.2 Leader failover

```mermaid
sequenceDiagram
  participant A as Leader A
  participant PG
  participant B as Leader B

  A->>PG: hold lease fence=5
  Note over A: crash
  B->>PG: acquire fence=6
  B->>PG: tick continues
  Note over B: duplicate fire suppressed by fire_bucket / idempotency
```

### 9.3 Delayed job (no schedule row)

```mermaid
sequenceDiagram
  participant SDK
  participant QS as queue-service
  participant Prom as DelayedPromoter
  participant RD as Redis

  SDK->>QS: enqueue runAt=+10m
  QS->>RD: delayed ZADD
  Prom->>RD: move to ready when due
```

---

## 10. Database (cite P3-05)

| Table | Role |
|-------|------|
| `schedules.schedules` | Definition, cron, TZ, next_run_at, policies, payload template refs |
| `schedules.schedule_runs` | Per fire_bucket attempt log; unique (schedule_id, fire_bucket) |
| `schedules.scheduler_leader_leases` | Leader fencing |

Jobs created land in `jobs.jobs` with optional `scheduled_job_id` / linkage columns per P3-04/P3-05.

**IDs:** UUIDv7. **Tenancy:** `organization_id`, `project_id`.

Redis: optional tick wakeup; **not** leadership SoR.

---

## 11. Interfaces

```ts
interface ScheduleRepository {
  insert(s: NewSchedule, uow: UnitOfWork): Promise<Schedule>;
  get(tenant: TenantRef, id: Uuid): Promise<Schedule | null>;
  listDue(now: Instant, limit: number): Promise<Schedule[]>;
  casAdvance(id: Uuid, expectedVersion: number, next: AdvancePatch, uow: UnitOfWork): Promise<void>;
}

interface ScheduleRunRepository {
  tryBeginFire(scheduleId: Uuid, fireBucket: string, uow: UnitOfWork): Promise<'acquired'|'exists'>;
}

interface SchedulerLeaderPort {
  tryAcquire(nodeId: string): Promise<{ acquired: boolean; fence: number }>;
  renew(nodeId: string, fence: number): Promise<boolean>;
}

interface EnqueueJobPort {
  execute(cmd: EnqueueJobCommand): Promise<EnqueueResult>;
}

interface CronParser {
  validate(expr: string, tz: string): void;
  next(expr: string, tz: string, after: Instant): Instant;
  bucket(expr: string, tz: string, fireAt: Instant): string;
}
```

---

## 12. API Design

See [`api.md`](./api.md). Summary:

| Method | Path |
|--------|------|
| POST | `/v1/projects/{projectId}/schedules` |
| GET | `/v1/projects/{projectId}/schedules` |
| GET | `/v1/projects/{projectId}/schedules/{scheduleId}` |
| PATCH | `/v1/projects/{projectId}/schedules/{scheduleId}` |
| POST | `/v1/projects/{projectId}/schedules/{scheduleId}/pause` |
| POST | `/v1/projects/{projectId}/schedules/{scheduleId}/resume` |
| GET | `/v1/projects/{projectId}/schedules/{scheduleId}/runs` |

Feature flag `JOBINN_FF_SCHEDULES` — when off, API returns `404` or `501` with `JOBINN-FEATURE-DISABLED` (select consistent code in implementation).

Delayed jobs use queue-service enqueue with `runAt` — no schedules API required.

---

## 13. Events

See [`events.md`](./events.md):

- `jobinn.schedules.schedule.created.v1`
- `jobinn.schedules.schedule.updated.v1`
- `jobinn.schedules.schedule.paused.v1`
- `jobinn.schedules.schedule.resumed.v1`
- `jobinn.schedules.schedule.fired.v1`
- `jobinn.schedules.schedule.catch_up.v1`

---

## 14. Security

| Control | Detail |
|---------|--------|
| AuthZ | `schedules:write` / `schedules:read` |
| Tenant | All queries predicated |
| Cron injection | Parser allowlist; reject exotic features MVP |
| Payload templates | Size limits same as jobs |
| Leader | Internal only; no public leader API |

---

## 15. Performance

| Technique | Purpose |
|-----------|---------|
| Due index `(status, next_run_at)` | Tick scan |
| SKIP LOCKED / lease shards | Multi-worker Growth |
| Jitter | Herd control |
| Per-tenant fire rate cap | Fairness |
| Batch size | Bound tick duration |

---

## 16. Testing

See [`tests.md`](./tests.md): TZ/DST cases, idempotent fire, leader fence, catch-up policies, feature flag.

---

## 17. Future Expansion

| Item | When |
|------|------|
| Calendar blackouts | Growth |
| Sharded schedulers | Scale |
| Schedule CRON UI assistants | Dashboard |
| Replace overlap hard cut | Next |
| Multi-region active scheduler | P2-15 |

---

## 18. Implementation Order

1. Delayed promoter (MVP path) — queue-service worker.
2. P3-05 migrations gated.
3. Domain cron parser + policies.
4. ScheduleRepository + leader lease.
5. Tick loop + Enqueue ACL.
6. HTTP API behind flag.
7. Metrics + catch-up.
8. Load test tick lag.

---

## 19. Review Checklist

- [x] Purpose distinguishes delayed MVP vs cron Next
- [x] Goals include idempotent fire
- [x] Scope excludes workflows
- [x] Requirements cite P2-07/P3-05
- [x] ADR at-least-once + idempotency
- [x] ADR Postgres leader
- [x] fire_bucket key format frozen
- [x] Catch-up + overlap tables
- [x] Folder + component hierarchy
- [x] Sequences: fire, failover, delayed
- [x] Database cites P3-05
- [x] Interfaces include EnqueueJobPort
- [x] API feature flag noted
- [x] Events listed
- [x] Security + performance
- [x] Testing companion linked
- [x] Implementation order
- [x] Checklist `- [ ]`

---

## 20. Responsibilities Quick Card

| Owns | Does not own |
|------|--------------|
| When to enqueue | How worker executes |
| Cron/TZ math | Redis lease claim |
| schedule_runs idempotency | Job retry policy |
| Leader tick | Dashboard rendering |

---

## 21. Failure Modes

| Failure | Handling |
|---------|----------|
| Enqueue 503 | Leave schedule due; retry next tick; schedule_runs may be acquired — use job idempotency / run status fields to reconcile |
| Bad cron at create | 400 validation |
| DST gap/fold | Documented parser behavior; tests required |
| Clock skew | NTP; reject huge past runAt on one-shot beyond limit |
| Leader split brain | Fence token; loser renew fails |

---

## 22. Collaboration

| Partner | Contract |
|---------|----------|
| queue-service | `EnqueueJobPort` / ACL |
| worker-runtime | Executes resulting jobs |
| metrics | Consumes `schedule.fired` |
| dashboard | Lists schedules/runs when flag on |

---

## 23. Observability

| Metric | Labels |
|--------|--------|
| `jobinn_scheduler_fire_total` | project, result |
| `jobinn_scheduler_fire_lag_seconds` | |
| `jobinn_scheduler_catch_up_total` | policy |
| `jobinn_scheduler_leader_changes_total` | |
| `jobinn_delayed_promotions_total` | queue |

---

## 24. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Authorized scheduler README |

---

## 25. Cron & Timezone Deep Dive

### 25.1 Expression profile (MVP/Next)

Support a Quartz-like or croner subset:

```text
┌─────── minute (0-59)
│ ┌───── hour (0-23)
│ │ ┌─── day of month (1-31)
│ │ │ ┌─ month (1-12)
│ │ │ │ ┌ day of week (0-7, 0/7=Sun)
│ │ │ │ │
* * * * *
```

Optional sixth seconds field: **Reject MVP** (reduce footguns). Growth may add.

Reject: arbitrary script expressions, non-IANA zones, `TZ=` embedded in expression.

### 25.2 DST rules

| Scenario | Expected |
|----------|----------|
| Spring forward gap | Skip fires that do not exist in local time; advance to next valid |
| Fall back fold | Fire once per fire_bucket policy — **Select fire once** for duplicate local hour |
| Zone rename | Store IANA name; updates require explicit schedule patch |

### 25.3 fire_bucket canonicalization

```text
fire_bucket = cron.bucket(expr, tz, nominalFireInstantUtc)
// stable string, typically nominal UTC instant truncated to minute
```

Must be identical across leader failover and process languages (define in tests as golden vectors).

---

## 26. Tick Loop Pseudocode

```text
function tickLoop(nodeId):
  lease = leader.tryAcquire(nodeId)
  if !lease.acquired: sleep(jitter); return

  while leader.renew(nodeId, lease.fence):
    due = schedules.listDue(clock.now(), BATCH)
    for s in due:
      plan = catchUp.evaluate(s, clock.now())
      for bucket in plan.buckets:
        begin = runs.tryBeginFire(s.id, bucket)
        if begin == 'exists': continue
        key = `sched:${s.id}:fire:${bucket}`
        result = enqueue.execute(fromTemplate(s, key))
        recordRun(s, bucket, result)
      schedules.casAdvance(s, nextRun(s), plan.cursor)
      outbox.fired(...)
    sleep(TICK_INTERVAL + jitter)
```

---

## 27. Interaction with Delayed Promoter

| Mechanism | Owns time? | Creates schedule row? |
|-----------|------------|------------------------|
| Delayed enqueue `run_at` | Queue clock | No |
| Cron/one-shot | Scheduler | Yes |
| Workflow sleep (Growth) | Either delayed job or one-shot | Optional |

Invariant: both paths eventually call the same Jobs enqueue semantics so attempts/DLQ/dashboard remain unified.

---

## 28. Entitlements & Feature Flags

| Flag | Effect |
|------|--------|
| `JOBINN_FF_SCHEDULES` | Mount HTTP + allow tick for cron/once |
| Plan `schedules` entitlement | Growth metering |
| Always-on | Delayed promoter (queue-service) |

---

## 29. Threat Model (scheduler-specific)

| Threat | Mitigation |
|--------|------------|
| Pathological cron (`* * * * *` × 10k schedules) | Per-project schedule count caps; fire rate caps; validation warnings |
| TZ bomb | Allowlist IANA database |
| Leader monopoly starvation | Renew TTL short; multi-shard Growth |
| Enqueue amplification catch-up | `max_catch_up` hard cap |

---

## 30. SLA / Error Budget Notes

Tick lag SLO p99 ≤5s is **ops healthy** target, not a customer contractual SLA in MVP docs. Misses during incident should be visible via `schedule.fired` lag metrics and catch-up counts.

---

## 31. Worked Example

Nightly report at `0 0 * * *` in `America/New_York`:

1. Create schedule → `next_run_at` computed as next midnight Eastern in UTC.
2. Leader tick acquires due row.
3. `fire_bucket=2026-09-10T04:00:00Z` (example EST/EDT dependent — tests lock exact).
4. Enqueue `report.generate` with idempotency key `sched:{id}:fire:{bucket}`.
5. Advance `next_run_at` to following midnight.

---

## 32. Review Checklist (expanded)

- [x] Cron profile documented
- [x] DST rules explicit
- [x] fire_bucket golden vector requirement
- [x] Tick pseudocode present
- [x] Delayed vs cron interaction table
- [x] Threat model present
- [x] Worked example present


---

## 33. Schedule Aggregate Invariants

| Invariant | Enforcement |
|-----------|-------------|
| `next_run_at` null only when paused completed cancelled or once-fired terminal | Domain CAS |
| Cron schedules always have IANA timezone | Validator |
| One-shot schedules have `run_at` and empty cron | CHECK / domain |
| Soft-deleted schedules excluded from due scan | Query filter `deleted_at IS NULL` |
| Version column increments on definition changes affecting fire | Optimistic concurrency |

### 33.1 Definition mutation while due

If a user patches cron expression while a tick is mid-fire:

1. Tick loaded old row under row lock / version.
2. CAS advance fails if version changed — tick reloads.
3. New expression applies on next successful advance.

**Decision:** Mutations do not rewrite historical `schedule_runs`; history remains append-only.

---

## 34. Catch-Up Worked Scenarios

### Scenario A — skip after 6h outage

Schedule hourly. Down 6 hours. Policy `skip`.

- On recovery, set `next_run_at` to next future hour.
- Emit `catch_up` with skipped=6, enqueued=0.
- No backlog storm.

### Scenario B — fire_once

Same outage. Policy `fire_once`.

- Enqueue one job with bucket = latest missed hour.
- Advance cursor to next future.
- Useful for “reconcile nightly state” jobs that are not strictly hourly accounting.

### Scenario C — fire_all_capped max=3

Missed 10 buckets. Enqueue 3 with jittered `run_at` spread over 60s to avoid thundering herd. Remaining missed marked skipped in catch_up event.

---

## 35. Leader Lease Algorithm Detail

Table `scheduler_leader_leases` (P3-05) logical columns:

| Column | Meaning |
|--------|---------|
| `lock_name` | e.g. `global` or shard id |
| `holder_id` | node identity |
| `fence` | monotonic int |
| `lease_expires_at` | timestamptz |
| `updated_at` | |

Acquire:

```sql
UPDATE scheduler_leader_leases
SET holder_id=$node, fence=fence+1, lease_expires_at=now()+$ttl
WHERE lock_name=$name AND (lease_expires_at < now() OR holder_id=$node)
RETURNING fence;
```

Renew requires `holder_id` and `fence` match. Stale leader renew returns 0 rows → stop ticking.

**Tradeoff vs Redis lock:** Postgres lease survives Redis outages and matches SoR philosophy for “who may fire.”

---

## 36. Sharding Roadmap (Growth)

| Shard key | Strategy |
|-----------|----------|
| `hash(schedule_id) % N` | Each tick worker owns shard set |
| Lease per shard | `lock_name=shard-{i}` |
| Rebalance | Update N via config; transient double-fire suppressed by fire_bucket |

MVP remains single global lock.

---

## 37. Data Retention for schedule_runs

Align with P3-10: retain run history ≥ job history floor for correlated debugging. Soft-delete schedules keep runs until GC. Export/audit enterprise SKUs may lengthen retention.

---

## 38. Observability Runbook Snippets

| Symptom | Likely cause | Check |
|---------|--------------|-------|
| Fire lag high | Leader down / DB slow | leader lease row, tick logs |
| Duplicate jobs | Idempotency key mismatch | compare keys in jobs.idempotency_keys |
| Missed cron | paused / bad TZ / flag off | schedule status, FF |
| Catch-up storm | policy fire_all_capped too high | lower max_catch_up |

---

## 39. API ↔ Domain Field Map

| API | Domain / DB |
|-----|-------------|
| timezone | timezone |
| cronExpression | cron_expression |
| overlapPolicy | overlap_policy |
| catchUpPolicy | catch_up_policy |
| maxCatchUp | max_catch_up |
| nextRunAt | next_run_at |
| status | status / paused_at |

---

## 40. Security Review Notes

- Schedule payload templates may contain PII — same redaction as jobs.
- Prevent schedule create that targets another project queue by tenant join on queue resolve inside enqueue ACL.
- Internal tick must not expose admin HTTP to cancel leader.

---

## 41. Testing Demands for Implementers

Before enabling `JOBINN_FF_SCHEDULES` in staging:

1. Golden DST vectors green.
2. Leader kill test green.
3. Idempotent double tick green.
4. Load: 1k schedules due simultaneously with jitter — enqueue rate capped.

---

## 42. Final Scheduler Checklist Addendum

- [x] Catch-up scenarios A/B/C documented
- [x] Leader SQL sketch present
- [x] Sharding roadmap deferred cleanly
- [x] Retention cite P3-10
- [x] Runbook snippets present
- [x] Field map present

---

## Appendix — Architecture Continuity

### Appendix §1

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 1-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 1-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 1-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 1-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Testing strategy follows the pyramid in `JOBINN-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 1-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 1-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 1-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §8

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 1-8 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.
