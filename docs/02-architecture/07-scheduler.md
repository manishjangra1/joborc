# P2-07 — Scheduler Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-07` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft for Principal Architect / Staff Backend sign-off |
| **Owner** | Principal Software Architect / Staff Backend |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`06-queue-layer.md`](./06-queue-layer.md), [`../01-engineering/04-architecture-rules.md`](../01-engineering/04-architecture-rules.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-01, PC-02** |
| **Blocks** | Phase 3 schedule schemas, Phase 4 schedule service, dashboard schedules UI |
| **Related** | P2-08 Worker Runtime, P2-03 Data Plane, domain-schedules |
| **Quality bar** | croner/quartz correctness · timezone honesty · catch-up policies without thundering herds |

---

## 1. Purpose

This document specifies Jobinn’s **scheduler**: the component that turns **time** into durable jobs via **PC-01** `await jobs.enqueue(...)` (or the equivalent application command), without embedding broker logic.

It covers:

- Cron, one-shot, and delayed triggers  
- Leader election vs sharded schedulers  
- Catch-up after downtime  
- Calendar timezones  
- Interaction with the queue layer ([`06-queue-layer.md`](./06-queue-layer.md))  
- **Exactly-once schedule fire vs at-least-once + idempotency** (decision)

**Product note:** Phase 0 MVP scope defers full cron UI/product ship in one cut-line, while the feature matrix and Phase 1 Schedules context treat schedules as first-class soon after core loop. This architecture is **binding for design**; Implementation Order stages MVP delayed-jobs clock first, then cron/one-shot product surface.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SCH-G1 | Time triggers create the same Job lifecycle as manual enqueue | Schedules are an ACL into Jobs, not a parallel runtime |
| SCH-G2 | Correct timezone + DST behavior | Documented IANA TZ; no silent local-server TZ |
| SCH-G3 | Survive scheduler downtime with explicit catch-up policy | No silent permanent miss without policy |
| SCH-G4 | Horizontally scalable tick | No single-node forever assumption |
| SCH-G5 | Prevent duplicate storms | Idempotent fire keys + enqueue idempotency |
| SCH-G6 | Preserve PC-01 | Users think “schedule this job type”; not “manage Quartz clusters” |

---

## 3. Scope

### 3.1 In scope

| Topic | Notes |
|-------|-------|
| Trigger kinds | Cron, one-shot (`runAt`), delayed enqueue (shared clock) |
| Schedule aggregate | Definition, next run, concurrency policy |
| Leader / shard model | ADR |
| Catch-up / misfire policies | Skip, fire-once, fire-all-capped |
| Timezone | IANA |
| Fire → enqueue path | Via Jobs application API / ACL |
| Overlap policies | Forbid / allow / replace |
| Metrics & failure modes | |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Calendar blackouts / business calendars | Growth / Enterprise |
| Workflow sleep/wait orchestration | Workflows context |
| Customer BYO cron (K8s CronJob as product) | Non-goal |
| Physical schema | Phase 3 |
| Full dashboard screens | Phase 6 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| SCH-FR-01 | Support cron expressions with IANA timezone | P0 (product Next; arch P0) |
| SCH-FR-02 | Support one-shot `runAt` (UTC instant) | P0 |
| SCH-FR-03 | Support delayed job `availableAt` via queue delayed promoter (shared clock) | P0 MVP |
| SCH-FR-04 | Persist schedule definitions per project | P0 |
| SCH-FR-05 | Compute and store `nextFireAt` durably | P0 |
| SCH-FR-06 | On fire: enqueue job with deterministic idempotency key | P0 |
| SCH-FR-07 | Concurrency policy: `forbid` \| `allow` \| `replace` | P0 |
| SCH-FR-08 | Catch-up policy configurable per schedule | P0 |
| SCH-FR-09 | Pause / resume schedule | P1 |
| SCH-FR-10 | Emit `jobinn.schedules.schedule.fired.v1` | P0 |
| SCH-FR-11 | Tenant-scoped; no cross-project fire | P0 PC-07 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| SCH-NFR-01 | Tick lag under healthy ops | p99 fire delay ≤ 5s from nominal (single region) |
| SCH-NFR-02 | Scheduler process crash | Fires resume ≤ 30s after new leader/shard healthy |
| SCH-NFR-03 | Clock source | NTP-synced; monotonic for intervals; wall clock for calendars |
| SCH-NFR-04 | Thundering herd control | Jitter + per-tenant fire rate caps |
| SCH-NFR-05 | Observability | Fire success/fail, lag histogram, catch-up counts |

---

## 5. Architecture

### 5.1 Position in context map

Phase 1: **Schedules → Jobs via ACL** (not direct queue writes from schedule domain).

```mermaid
flowchart LR
  UI[Dashboard / API] --> SchedApp[application-schedules]
  SchedApp --> SchedDom[domain-schedules]
  SchedTick[Scheduler Runtime] --> SchedApp
  SchedApp -->|EnqueueJobCommand ACL| JobsApp[application-jobs]
  JobsApp --> QueuePort[QueuePort]
  JobsApp --> PG[(Postgres)]
```

**Invariant:** Scheduler never calls Redis lease APIs. It only creates jobs the same way SDK does (application command), preserving retry/DLQ/dashboard semantics.

### 5.2 Trigger taxonomy

| Kind | Input | Behavior |
|------|-------|----------|
| **Delayed job** | `jobs.enqueue({ runAt })` or `delay` | No Schedule aggregate required; Jobs + queue `availableAt` |
| **One-shot schedule** | Explicit Schedule with `runAt` once | Schedule row; fire once; terminal |
| **Cron schedule** | Cron expr + TZ + overlap/catch-up | Recurring; updates `nextFireAt` |

**Decision: ADR-SCH-001 — Delayed enqueue uses Queue Layer delayed state; cron/one-shot use Schedules context.**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| All delays as Schedules | One system | Overhead for simple delay; couples Jobs to Schedules | Reject |
| All time in queue only | Simple MVP | Cron/overlap/catch-up poor fit | Reject for cron |
| Split: delay in queue; cron in Schedules | Clear | Two clocks to operate | **Select** (shared `ClockPort`) |

### 5.3 Decision: Leadership model (ADR-SCH-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Single leader (Postgres advisory lock / lease)** | Simple correctness | Scale ceiling; failover gap | **Select MVP** |
| **B. Sharded by `hash(scheduleId) % N`** | Horizontal scale | Rebalancing; more ops | **Select Growth path** |
| **C. Every node evaluates all (idempotent fire)** | No leader | Wasted work; DB contention | Reject primary |
| **D. Cloud scheduler (EventBridge / Cloud Scheduler)** | Managed | Multi-cloud lock-in; local DX weak | Reject core; optional sink later |

**MVP:** One active **Schedule Leader** among `apps/worker` (or `apps/scheduler`) replicas using a **Postgres lease row** (`scheduler_leader` with `holder`, `expires_at`, fencing token).

**Growth:** Partition schedules into shards; each shard has its own leader lease key `scheduler_leader:{shardId}`.

```mermaid
sequenceDiagram
  participant N1 as Scheduler Node A
  participant N2 as Scheduler Node B
  participant PG as Postgres Lease

  N1->>PG: UPSERT lease IF expires_at < now RETURNING fencing_token
  PG-->>N1: acquired token=42
  N2->>PG: try acquire
  PG-->>N2: not acquired
  loop heartbeat
    N1->>PG: extend lease WHERE token=42
  end
  Note over N1: crash
  N2->>PG: acquire after expiry token=43
```

### 5.4 Decision: Exactly-once fire vs at-least-once (ADR-SCH-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Exactly-once fire globally | Marketing | Impossible across crash/network without distributed TX myths | **Reject as promise** |
| **At-least-once fire + idempotent enqueue** | Honest; achievable | Handlers must be idempotent | **Select** |
| Effectively-once with transactional outbox + idempotency key | Best practical | Still ≥1 under replay before dedupe | **Select implementation pattern** |

**Binding product language:** Jobinn does **not** guarantee exactly-once schedule execution. It guarantees:

1. A schedule fire attempt is recorded durably (`ScheduleRun` / fire log).  
2. Enqueue uses idempotency key:  
   `sched:{scheduleId}:fire:{fireBucket}`  
   where `fireBucket` is the nominal fire instant (UTC truncated to schedule resolution).  
3. Duplicate fire attempts collapse at Jobs idempotency store (Phase 1 API standards).  
4. Customer handlers remain responsible for **side-effect idempotency** (same as all jobs).

```mermaid
sequenceDiagram
  participant L as Schedule Leader
  participant PG as Postgres
  participant Jobs as EnqueueJobHandler
  participant Idem as Idempotency Store

  L->>PG: claim due schedules FOR UPDATE SKIP LOCKED
  L->>PG: insert ScheduleRun(fireBucket) ON CONFLICT DO NOTHING
  alt inserted
    L->>Jobs: EnqueueJob + Idempotency-Key=sched:...:fireBucket
    Jobs->>Idem: begin or replay
    Jobs-->>L: jobId
    L->>PG: mark ScheduleRun=enqueued, compute nextFireAt
  else conflict
    L-->>L: skip (already fired bucket)
  end
```

### 5.5 Catch-up / misfire policies (ADR-SCH-004)

| Policy | Behavior | When to use |
|--------|----------|-------------|
| `skip` | Jump `nextFireAt` to next future; drop misses | High-freq metrics scrapes |
| `fire_once` | Enqueue **one** job for the latest missed bucket; then advance | Most crons (default) |
| `fire_all_capped` | Enqueue up to `maxCatchUp` missed buckets with jitter | Backfills; dangerous without cap |

**Default: `fire_once`.** Cap global catch-up rate per tenant to protect queue layer.

### 5.6 Overlap / concurrency policies

| Policy | Behavior |
|--------|----------|
| `forbid` | Skip fire if previous run still non-terminal |
| `allow` | Always enqueue (parallel runs) |
| `replace` | Cancel/coop-cancel previous + enqueue new (Growth; cancel primitive required) |

MVP: implement `forbid` + `allow`; stub `replace` until cancel maturity.

### 5.7 Timezone & calendar

- Store cron in **IANA TZ** (e.g. `America/Los_Angeles`).  
- Persist `nextFireAt` as **UTC timestamptz**.  
- Use a maintained TZ database (OS/`tzdata` image pin).  
- DST: fire on local civil time per cron semantics; document “skipped/ambiguous hour” behavior (standard croner/Quartz-like: skip non-existent; pick earlier or configured for ambiguous).  
- **Forbidden:** using server local TZ as default. Default product TZ = `UTC` if unspecified.

### 5.8 Interaction with queue layer

| Concern | Owner |
|---------|-------|
| Delayed job readiness | Queue Delayed Promoter (P2-06) |
| Cron/one-shot | Scheduler Leader |
| Shared | `ClockPort`, metrics, tenant RL |

After enqueue, messages follow normal **QueuePort** lease/ack/DLQ. Scheduler does not track worker execution beyond optional “last run jobId” on Schedule for UI.

---

## 6. Folder Structure

```text
packages/
├── domain-schedules/
│   └── src/
│       ├── schedule.ts                 # aggregate
│       ├── cron-expression.ts
│       ├── schedule-id.ts
│       ├── catch-up-policy.ts
│       ├── overlap-policy.ts
│       ├── schedule-run.ts
│       └── events/
├── application-schedules/
│   └── src/
│       ├── ports/
│       │   ├── schedule-repository.ts
│       │   ├── schedule-run-repository.ts
│       │   ├── leader-election-port.ts
│       │   └── job-enqueue-port.ts     # ACL to Jobs (not QueuePort)
│       ├── commands/
│       │   ├── create-schedule-handler.ts
│       │   ├── update-schedule-handler.ts
│       │   ├── pause-schedule-handler.ts
│       │   └── fire-due-schedules-handler.ts
│       └── policies/
│           ├── catch-up-evaluator.ts
│           └── overlap-guard.ts
├── infra-schedules-postgres/
└── contracts-schedules/

apps/
├── api/          # CRUD /v1/schedules
└── worker/       # scheduler leader loop (or apps/scheduler later)
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  API[Schedule HTTP Controllers] --> UC[Schedule Use Cases]
  Loop[Scheduler Tick Loop] --> FireUC[FireDueSchedules]
  FireUC --> Leader[LeaderElectionPort]
  FireUC --> Repo[ScheduleRepository]
  FireUC --> Overlap[OverlapGuard]
  FireUC --> Catch[CatchUpEvaluator]
  FireUC --> Enq[JobEnqueuePort]
  Enq --> Jobs[application-jobs]
  Jobs --> Q[QueuePort]
```

| Component | Role |
|-----------|------|
| `Schedule` | Definition + nextFireAt + policies |
| `ScheduleRun` | Durable fire attempt per fireBucket |
| `LeaderElectionPort` | Exclusive tick right |
| `JobEnqueuePort` | ACL → Jobs (maps to EnqueueJobCommand) |
| `CronParser` | Next-fire computation (infra or domain service with pure lib) |

---

## 8. Data Flow

### 8.1 Create cron schedule

```mermaid
sequenceDiagram
  participant Dev as Dashboard/SDK
  participant API
  participant UC as CreateSchedule
  participant PG
  participant Jobs as validation of job type

  Dev->>API: POST /v1/schedules
  API->>UC: CreateScheduleCommand
  UC->>UC: validate cron + TZ + policies
  UC->>PG: insert Schedule, nextFireAt
  UC-->>API: scheduleId
```

### 8.2 Fire path (happy)

Leader selects due rows → evaluate overlap → insert ScheduleRun → JobEnqueuePort with idempotency key → update nextFireAt → outbox `schedule.fired`.

### 8.3 Downtime catch-up

```mermaid
flowchart TD
  A[Leader up] --> B{Missed buckets?}
  B -->|no| C[Normal fire]
  B -->|yes| D{Policy}
  D -->|skip| E[Advance nextFireAt to future]
  D -->|fire_once| F[Enqueue latest bucket only]
  D -->|fire_all_capped| G[Enqueue up to maxCatchUp with jitter]
  F --> H[QueuePort via Jobs]
  G --> H
  E --> I[Emit catch_up metric]
  F --> I
  G --> I
```

---

## 9. Sequence Diagrams

### 9.1 Overlap `forbid`

```mermaid
sequenceDiagram
  participant L as Leader
  participant PG
  participant Enq as JobEnqueuePort

  L->>PG: load schedule + last run job status
  alt last run still active
    L->>PG: skip fire; metric overlap_skipped
  else clear
    L->>Enq: enqueue
  end
```

### 9.2 Duplicate leader (fencing)

```mermaid
sequenceDiagram
  participant Stale as Stale Leader
  participant PG
  participant Fresh as New Leader

  Fresh->>PG: acquire token=43
  Stale->>PG: fire with token=42
  PG-->>Stale: reject (fencing)
  Fresh->>PG: fire with token=43 OK
```

---

## 10. Mermaid — Deployment

```mermaid
flowchart TB
  subgraph Replicas["worker / scheduler replicas"]
    W1[Replica 1]
    W2[Replica 2]
    W3[Replica 3]
  end
  PG[(Postgres<br/>schedules + leader lease)]
  JobsAPI[Jobs Enqueue UC]
  Q[(Queue Hot Redis + PG)]

  W1 -->|try lease| PG
  W2 -->|try lease| PG
  W3 -->|try lease| PG
  W1 -->|leader ticks| JobsAPI
  JobsAPI --> Q
```

---

## 11. Database (Logical Stores)

| Store | Engine | Contents |
|-------|--------|----------|
| `schedules` | Postgres | Definition, cron, tz, policies, nextFireAt, paused, tenant ids |
| `schedule_runs` | Postgres | fireBucket, status, jobId, fencingToken, error |
| `scheduler_leader` / shard leases | Postgres | holder, expires, token, shardId |
| Idempotency | Postgres (Jobs) | `sched:{id}:fire:{bucket}` |
| Outbox | Postgres | `schedule.fired` etc. |

Redis is **not** required for schedule SoR. Optional Redis for leader is rejected for MVP (Postgres lease simpler with Jobs TX).

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
export interface JobEnqueuePort {
  enqueue(cmd: {
    scope: { organizationId: string; projectId: string };
    jobType: string;
    payload: unknown;
    idempotencyKey: string;
    priority?: number;
    queueName?: string;
    metadata?: { scheduleId: string; fireBucket: string };
  }): Promise<{ jobId: string; replayed: boolean }>;
}

export interface LeaderElectionPort {
  tryAcquire(shardId: string, holderId: string, ttlSeconds: number): Promise<
    | { acquired: true; fencingToken: number }
    | { acquired: false }
  >;
  renew(shardId: string, holderId: string, fencingToken: number, ttlSeconds: number): Promise<boolean>;
  release(shardId: string, holderId: string, fencingToken: number): Promise<void>;
}

export interface FireDueSchedulesHandler {
  execute(input: { shardId: string; now: Date; fencingToken: number; batchSize: number }): Promise<FireStats>;
}
```

---

## 13. API Design

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/v1/schedules` | Create cron/one-shot |
| `GET` | `/v1/schedules` | List cursor |
| `GET` | `/v1/schedules/{id}` | Detail + last runs |
| `PATCH` | `/v1/schedules/{id}` | Update expr/policies |
| `POST` | `/v1/schedules/{id}/pause` | |
| `POST` | `/v1/schedules/{id}/resume` | |
| `POST` | `/v1/schedules/{id}/trigger` | Manual fire (new fireBucket=`manual:{uuid}`) |
| `GET` | `/v1/schedules/{id}/runs` | ScheduleRun history |

SDK may later expose `jobs.schedule(...)` sugar → same API. Delayed jobs remain on `POST /v1/jobs` with `runAt`.

---

## 14. Events

| Event | Producer | Consumers |
|-------|----------|-----------|
| `jobinn.schedules.schedule.created.v1` | Schedules | Obs |
| `jobinn.schedules.schedule.fired.v1` | Schedules | Obs, Audits |
| `jobinn.schedules.schedule.fire_skipped.v1` | Schedules | Obs (overlap/catch-up skip) |
| `jobinn.schedules.schedule.paused.v1` | Schedules | Dashboard |
| `jobinn.jobs.job.enqueued.v1` | Jobs | Queue projector (unchanged) |

---

## 15. Security

- CRUD requires project RBAC.  
- Manual trigger is privileged (same as enqueue).  
- Cron expression size limits; reject pathological steps that imply >N fires/hour.  
- Tenant fire rate limit to prevent self-DoS into queue.  
- No expression evaluation sandbox needing code exec — **data-only cron**, job type must already be registered.

---

## 16. Performance

- Batch `SKIP LOCKED` claim of due schedules.  
- Tick interval 1s MVP (configurable).  
- Index `(shard_id, next_fire_at) WHERE NOT paused`.  
- Catch-up capped; enqueue with small jitter.  
- Separate pool from API OLTP if needed (Growth).

---

## 17. Testing

| Test | Assert |
|------|--------|
| Unit | Cron next-fire across DST samples |
| Unit | Catch-up policy matrix |
| Unit | Idempotency key stability for fireBucket |
| Integration | Two leaders; only fencing token writes |
| Integration | Kill leader mid-fire; no duplicate jobs (idempotency) |
| Integration | Downtime 1h with `fire_once` vs `skip` |
| Load | 10k schedules due same second → jittered enqueue, queue survives |

---

## 18. Future Expansion

- Sharded leaders (ADR-SCH-002 Growth).  
- Calendar blackouts.  
- `replace` overlap with cooperative cancel.  
- Multi-region active/passive scheduler (P2-15).  
- Schedule-as-code sync from CLI (`jobs deploy`).  
- Workflow timers reuse ScheduleRun patterns.

---

## 19. Implementation Order

1. Shared `ClockPort` + delayed promoter (P2-06) — **MVP**.  
2. `JobEnqueuePort` ACL + idempotency keys for delayed already via jobs.  
3. Schedule schema + CRUD API.  
4. Postgres leader election.  
5. Fire loop with `allow`/`forbid` + `fire_once`/`skip`.  
6. ScheduleRun history + events.  
7. Dashboard list (Phase 6).  
8. Shard leaders + `fire_all_capped` + `replace`.  

---

## 20. Review Checklist

- [x] ADR-SCH-001 delay vs cron ownership accepted  
- [x] ADR-SCH-002 MVP leader election + Growth sharding documented  
- [x] ADR-SCH-003 at-least-once + idempotency (not exactly-once) accepted  
- [x] ADR-SCH-004 catch-up defaults (`fire_once`) accepted  
- [x] IANA timezone rules specified  
- [x] Schedules enqueue only via Jobs ACL (not QueuePort direct)  
- [x] PC-01 preserved (scheduled work becomes normal jobs)  
- [x] Overlap policies defined  
- [x] Mermaid diagrams present  
- [x] Logical stores listed  
- [x] APIs listed under `/v1/schedules`  
- [x] Implementation order separates delayed MVP vs cron product  
- [x] No application code in this doc  

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-SCH-001 | Delayed → Queue; Cron/one-shot → Schedules |
| ADR-SCH-002 | Postgres leader lease MVP; shard later |
| ADR-SCH-003 | At-least-once fire + idempotent enqueue |
| ADR-SCH-004 | Default catch-up `fire_once` |
| ADR-SCH-005 | Default TZ UTC; IANA required for non-UTC |

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Schedule fires call same enqueue metaphor |
| PC-02 | Scheduling pillar |
| Phase 1 AR | Schedules ACL → Jobs; `schedule.fired` event |
| P2-06 | Delayed promoter; QueuePort after enqueue |
| Phase 0 MVP | Delayed MUST; cron deferred in cut-line but design-for |
