# Data Plane Architecture — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-03` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft complete — awaiting architecture review greens |
| **Owner** | Principal Software Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-system-architecture-overview.md`](./01-system-architecture-overview.md), [`02-control-plane.md`](./02-control-plane.md), Phase 0 **PC-01, PC-02, PC-05, PC-07**, `JOBINN-P1-04` Jobs/Queues/Workers |
| **Blocks** | Queue/scheduler/worker deep docs (P2-06…08); Phase 3 jobs stores; Phase 4 data APIs |
| **Quality bar** | Temporal task-queue rigor · Cloudflare durable execution empathy · Stripe API reliability · Supabase realtime pragmatism |

---

## 1. Purpose

This document specifies Jobinn’s **data plane**: the hot path that makes `await jobs.enqueue(...)` (PC-01) trustworthy — queueing, lease/visibility, worker execution, scheduler tick, retry engine, dead-letter queue (DLQ), rate limits, isolation from the control plane, and backpressure.

The data plane answers: **Is the job durable? Who may execute it now? What happens on failure?** It consumes control-plane decisions only through **ports/events**, never by sharing mutable control tables.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DP-G1 | Persist-before-ACK enqueue | Accepted jobs survive API crash |
| DP-G2 | At-least-once execution with lease safety | No permanent stuck-without-reclaim under worker death |
| DP-G3 | Retry + DLQ first-class | Dashboard shows attempts & terminal states |
| DP-G4 | Hot path latency isolated from dashboard | Claim not blocked by heavy list queries |
| DP-G5 | Backpressure protects Postgres/Redis | Fair 429/503 rather than meltdown |
| DP-G6 | Horizontal worker scale | Add replicas → higher throughput |

---

## 3. Scope

### 3.1 In scope

- Job lifecycle states (queued, running, succeeded, failed, retrying, cancelled if cheap)
- Queue abstraction and readiness signaling
- Lease / visibility timeout model
- Worker execution path (claim → heartbeat → complete/fail)
- Scheduler tick (deferred/retry wakeups; cron detail in P2-07)
- Retry engine (max attempts, exponential backoff + jitter)
- DLQ / terminal failed
- Rate limits (per project/org)
- Control plane isolation
- Backpressure strategies
- High-level stores for jobs/leases

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Deep fairness algorithms | P2-06 |
| Cron expression product UX | P2-07 / MVP SHOULD defer |
| Sandbox isolation of user code | P2-08 |
| Workflow DAGs | PC-05 / later |
| Physical schema | Phase 3 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| DP-R01 | Enqueue creates durable Job + outbox in one TX | P0 |
| DP-R02 | Support `Idempotency-Key` semantics on create | P0 |
| DP-R03 | Workers claim with exclusive lease + visibility timeout | P0 |
| DP-R04 | Heartbeats extend lease | P0 |
| DP-R05 | Complete/fail transitions enforce state machine | P0 |
| DP-R06 | Retryable failures schedule next attempt with backoff+jitter | P0 |
| DP-R07 | Exhausted attempts → terminal failed/DLQ state | P0 |
| DP-R08 | Manual retry from dashboard issues command | P0 |
| DP-R09 | Rate limit enqueue per project/org | P0 |
| DP-R10 | Tenant predicates on all reads/writes (PC-07) | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| DP-NFR01 | Enqueue durability | ≥99.9% accepted persisted before ACK (product) |
| DP-NFR02 | Claim hot path | Redis-primary; PG SoR |
| DP-NFR03 | Worker crash | Job becomes claimable after visibility timeout |
| DP-NFR04 | Observability | OTel spans enqueue, claim, execute, retry |
| DP-NFR05 | Validation | Fail-closed on payload/size/type |

---

## 5. Architecture

### 5.1 Data plane containers & packages

```mermaid
flowchart TB
  subgraph API["apps/api data adapters"]
    EnqHTTP[Enqueue / Query HTTP]
  end

  subgraph WRK["apps/worker"]
    Loop[Claim Loop]
    Exec[Executor]
    Relay[Outbox Relay]
    Tick[Scheduler Tick]
  end

  subgraph Dom["Domain packages"]
    Jobs[domain-jobs]
    Queues[domain-queues]
    Workers[domain-workers]
  end

  subgraph Stores
    PG[(Postgres SoR)]
    RD[(Redis leases/signals)]
  end

  EnqHTTP --> Jobs
  Loop --> Workers
  Loop --> Queues
  Exec --> Jobs
  Relay --> PG
  Relay --> RD
  Tick --> Jobs
  Jobs --> PG
  Workers --> RD
```

### 5.2 Decision: Postgres SoR + Redis lease/queue hot path

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Postgres `SKIP LOCKED` only | One system | Contention; harder multi-worker scale | Reject as sole |
| B. Redis lists as SoR | Fast | Durability/risk; backup complexity | Reject |
| C. PG durable job + outbox; Redis for ready-set/lease/visibility | Durable ACK + fast claim | Dual-write discipline via outbox/relay | **Select** |
| D. SQS/cloud queue as primary | Managed | Weaker product control; dual abstraction | Defer adapter option |
| E. Kafka log as queue | Scale story | Ops heavy MVP | Defer |

**Rationale:** Temporal-like durability semantics with Cloudflare/edge-friendly low-latency claim; matches P2-01 and P2-04.

### 5.3 Isolation from control plane

| Allowed | Forbidden |
|---------|-----------|
| Call `EntitlementPort`, `ProjectConfigPort`, `FeatureFlagPort` | SQL join to billing/identity tables |
| Consume `api_key.revoked` / `entitlements.changed` | Synchronously write org rows |
| Snapshot config onto Job | Live-mutate job policy from control TX |

### 5.4 Job state machine (logical)

```mermaid
stateDiagram-v2
  [*] --> queued: enqueue
  queued --> running: claim
  running --> succeeded: complete
  running --> retrying: fail retryable
  running --> failed: fail terminal
  retrying --> queued: scheduler tick / delay fire
  queued --> cancelled: cancel
  running --> cancelled: cancel if supported
  failed --> queued: manual retry
  succeeded --> [*]
  failed --> [*]
  cancelled --> [*]
```

---

## 6. Folder Structure

```text
packages/
  domain-jobs/
  application-jobs/          # EnqueueJob, CompleteJob, FailJob, ManualRetry
  infra-jobs-postgres/
  infra-jobs-redis/          # ready set, delayed zset, leases
  domain-queues/
  application-queues/
  domain-workers/
  application-workers/       # Claim, Heartbeat
  contracts-jobs/

apps/api/src/data/
  jobs.controller.ts
  queues.controller.ts

apps/worker/src/
  claim-loop.ts
  executor.ts
  outbox-relay.ts
  scheduler-tick.ts
```

---

## 7. Component Hierarchy

| Component | Responsibility |
|-----------|----------------|
| `Job` aggregate | Lifecycle invariants, attempt count, policy snapshot |
| `QueueDefinition` | Concurrency, rate, naming |
| `Lease` | Ownership token + visibility deadline |
| `RetryEngine` | Strategy: exponential backoff + jitter |
| `DlqPolicy` | Terminal placement / reason codes |
| `RateLimiter` | Token bucket / sliding window via Redis |
| `OutboxRelay` | Publish enqueued → Redis signal |
| `SchedulerTick` | Move due delayed jobs to ready |

```mermaid
flowchart TB
  Enqueue[EnqueueJobHandler] --> JobAgg[Job Aggregate]
  Enqueue --> Outbox
  Relay[OutboxRelay] --> Ready[Redis Ready]
  Claim[ClaimHandler] --> Lease
  Claim --> JobAgg
  Exec[Executor] --> JobAgg
  Fail[FailHandler] --> Retry[RetryEngine]
  Retry --> Delayed[Redis Delayed / PG next_run]
  Tick[SchedulerTick] --> Ready
```

---

## 8. Data Flow

### 8.1 Hot path enqueue

```text
HTTP → validate (fail-closed) → auth principal → entitlement
  → resolve queue → Job.enqueue (domain)
  → TX: idempotency + job row + outbox
  → ACK
  → (async) relay → Redis ready/signal
```

### 8.2 Hot path claim

```text
Worker → BRPOP/claim script on Redis ready
  → write lease with visibility TTL
  → mark job running in PG (attempt++)
  → execute
  → complete/fail in PG
  → ack lease / schedule retry
```

### 8.3 Backpressure points

| Point | Signal | Response |
|-------|--------|----------|
| Edge/gateway | Global RPS | 429 |
| Enqueue API | Per-project Redis tokens | 429 `JOBINN-RATE-*` |
| Postgres | Pool saturation | 503 + Retry-After |
| Redis | Memory high | Shed new signals; alert; slow enqueue |
| Worker | Concurrency full | Stop claiming; natural backlog |

---

## 9. Sequence Diagrams

### 9.1 Lease reclaim after worker death

```mermaid
sequenceDiagram
  participant W1 as Worker A
  participant RD as Redis Lease
  participant W2 as Worker B
  participant PG as Postgres

  W1->>RD: claim job J lease T=30s
  W1->>PG: running
  W1--xW1: crash
  Note over RD: visibility expires
  W2->>RD: reclaim J
  W2->>PG: new attempt running
  W2->>PG: complete
```

### 9.2 Retry with backoff

```mermaid
sequenceDiagram
  participant W as Worker
  participant RE as RetryEngine
  participant PG as Postgres
  participant DZ as Delayed Set
  participant Tick as SchedulerTick
  participant Ready as Ready Set

  W->>RE: failure retryable attempt=2 max=5
  RE->>RE: delay = expBackoff + jitter
  RE->>PG: status=retrying next_run_at
  RE->>DZ: score=next_run_at
  Tick->>DZ: poll due
  Tick->>Ready: push job id
  Tick->>PG: status=queued
```

### 9.3 DLQ / terminal fail

```mermaid
sequenceDiagram
  participant W as Worker
  participant Job as Job Aggregate
  participant PG as Postgres
  participant Obs as Observability

  W->>Job: fail(attempt=max)
  Job-->>W: transition failed/DLQ
  W->>PG: persist terminal + error code
  W->>Obs: emit job.failed
```

---

## 10. Mermaid Diagrams

### 10.1 Isolation boundary

```mermaid
flowchart LR
  subgraph Control
    Ent[EntitlementPort]
    Cfg[ProjectConfigPort]
  end
  subgraph Data
    EJ[Enqueue]
    CL[Claim]
  end
  Ent -.->|sync decision| EJ
  Cfg -.->|snapshot defaults| EJ
  EJ -.->|events usage| Control
```

### 10.2 Rate limit + enqueue

```mermaid
sequenceDiagram
  participant API
  participant RL as RateLimiter
  participant EJ as Enqueue

  API->>RL: take(projectId, 1)
  alt allowed
    RL-->>API: ok
    API->>EJ: execute
  else limited
    RL-->>API: deny
    API-->>API: 429 + headers
  end
```

---

## 11. Database (high-level stores)

| Store | Role |
|-------|------|
| Postgres Jobs OLTP | Job aggregate, attempts summary, idempotency keys, outbox, optional next_run_at index |
| Redis Ready | Fast claim structures (list/stream per queue partition) |
| Redis Delayed | Sorted set by due time |
| Redis Lease | leaseId → jobId, workerId, deadline |
| Redis Rate | counters / token buckets |
| Object storage | Large payload by reference (optional) |

**Rebuild rule:** If Redis wiped, rebuild ready/delayed from Postgres `queued`/`retrying` where `next_run_at <= now()`. Accepted jobs never solely in Redis.

---

## 12. Interfaces

```ts
interface JobRepository {
  save(job: Job, meta: { outbox?: OutboxMessage; idempotency?: IdempotencyRecord }): Promise<void>;
  get(tenant: TenantRef, jobId: JobId): Promise<Job | null>;
}

interface QueuePort {
  signalReady(ref: QueueRef, jobId: JobId): Promise<void>;
  claim(ref: QueueRef, worker: WorkerRef, opts: { visibilityMs: number }): Promise<ClaimedJob | null>;
}

interface LeasePort {
  heartbeat(leaseId: LeaseId, extendMs: number): Promise<void>;
  complete(leaseId: LeaseId): Promise<void>;
  abandon(leaseId: LeaseId): Promise<void>;
}

interface RetryEngine {
  next(input: { attempt: number; policy: RetryPolicy; now: Date; error: JobError }): RetryDecision;
}

type RetryDecision =
  | { action: 'retry'; delayMs: number; nextAttempt: number }
  | { action: 'dead_letter'; reason: string };
```

---

## 13. API Design (boundary)

| Endpoint family | Semantics |
|-----------------|-----------|
| `POST .../jobs` | Enqueue; `Idempotency-Key`; returns job |
| `GET .../jobs` | Cursor list; filters status/time |
| `GET .../jobs/{id}` | Detail + attempts |
| `POST .../jobs/{id}/retry` | Manual retry command |
| `POST .../jobs/{id}/cancel` | If MVP cost allows |
| Worker protocol | claim/heartbeat/complete/fail — versioned; may be HTTP internal or SDK worker runtime |

OpenAPI SoT; errors `JOBINN-*`; cursor pagination (`JOBINN-P1-09`).

---

## 14. Events

| Event | Emitter | Purpose |
|-------|---------|---------|
| `job.enqueued.v1` | Jobs | Signal + metrics + usage |
| `job.running.v1` | Workers/Jobs | Optional observability |
| `job.completed.v1` | Jobs | Metrics/usage |
| `job.retry_scheduled.v1` | Jobs | Delay path |
| `job.failed.v1` | Jobs | DLQ UI/alerts |
| `job.cancelled.v1` | Jobs | UI |

Critical path uses outbox. High-cardinality per-heartbeat events are **metrics**, not integration events.

---

## 15. Security

- Tenant scope on every repository method.
- Payload size limits from ProjectConfig; reject oversize fail-closed.
- Worker authentication: project-scoped worker keys or same API keys with `jobs:run` scope — decide Phase 4; architecture requires authenticated workers.
- Prevent cross-queue claim across projects.
- Redact payloads in logs by default; allowlist fields.
- Rate limits as DoS protection (PC-07 adjacent).

---

## 16. Performance

| Path | Technique |
|------|-----------|
| Enqueue | Single TX; avoid dashboard joins; connection pool |
| Claim | Redis Lua/atomic ops; partition queues by project hash if needed |
| Heartbeat | Redis only; batch PG updates if needed |
| List jobs | CQRS read indexes; never `SKIP LOCKED` on UI path |
| Relay | Batch outbox; LISTEN/NOTIFY wake optional (P2-04) |

**Latency budget owners:** Enqueue → API+PG; Claim → Worker+Redis; UI → read models.

---

## 17. Testing

| Scenario | Expectation |
|----------|-------------|
| Duplicate Idempotency-Key | Same jobId |
| Worker kill mid-job | Reclaim after visibility |
| Max attempts | Terminal failed |
| Manual retry | New attempt from failed |
| Entitlement deny | No job row |
| Redis flush | Rebuild restores ready jobs |
| Burst enqueue | 429 not 5xx storm |

Property tests on retry backoff monotonicity with jitter bounds.

---

## 18. Future Expansion

| Feature | Hook |
|---------|------|
| Priority lanes | QueuePort partition keys |
| Cron schedules | SchedulerTick + Schedules context |
| Workflows | Step enqueue via Jobs |
| Exactly-once opt-in | Dedup store — not default |
| Customer-hosted runners | Same claim protocol |
| Multi-region | Shard by region; no global Redis (P2-15) |

---

## 19. Implementation Order

1. Job aggregate + Postgres repository + idempotency + outbox.
2. Outbox relay → Redis ready.
3. Claim/lease/heartbeat/complete.
4. Fail + RetryEngine + delayed set + tick.
5. DLQ terminal + manual retry.
6. Rate limiter on enqueue.
7. Query handlers for dashboard.
8. Deepen in P2-06/07/08.

---

## 20. Review Checklist

- [x] Purpose centered on PC-01 durability
- [x] Goals include lease safety and backpressure
- [x] Scope defers deep fairness/cron product
- [x] Requirements cover idempotency, retry, DLQ, tenancy
- [x] Postgres+Redis ADR recorded with alternatives
- [x] Control isolation table explicit
- [x] State machine diagram present
- [x] Folder structure maps packages/apps
- [x] Component hierarchy complete
- [x] Data flow + backpressure points listed
- [x] Sequences for reclaim, retry, DLQ present
- [x] Mermaid isolation/rate diagrams present
- [x] Stores high-level with rebuild rule
- [x] Interfaces for Queue/Lease/Retry sketched
- [x] API boundary listed
- [x] Events vs metrics distinction clear
- [x] Security tenant + worker auth noted
- [x] Performance budgets owned
- [x] Testing includes Redis flush rebuild
- [x] Future expansion respects PC-05
- [x] Implementation order incremental

---

## 21. Deep Dive — Visibility timeouts

Visibility timeout (lease) is the core correctness tool for at-least-once systems (SQS-class). Choosing timeout:

- Too short → duplicate execution under slow handlers.
- Too long → slow reclaim after crash.

Architecture: default visibility from ProjectConfig; heartbeats required for long jobs; max job duration enforced. Executor must heartbeat at ≤ ⅓ visibility interval.

### 21.1 Why not claim directly from Postgres in MVP primary path

`FOR UPDATE SKIP LOCKED` is excellent and may remain a **fallback rebuild path** or small-tenant mode. Under high multi-tenant claim rates, Redis ready-sets reduce lock chatter on the jobs table, protecting enqueue writers — critical for PC-01 p99.

### 21.2 Retry jitter

Exponential backoff without jitter causes thundering herds after shared outages. RetryEngine **must** add calibrated jitter; tests assert distribution bounds.

### 21.3 DLQ product meaning

DLQ is a **terminal state + filterable view**, not necessarily a separate broker queue in MVP. Operators manual-retry into `queued`. Physical DLQ stream optional later.

### 21.4 Cancellation

If cheap: cooperative cancel flag checked between heartbeats. If not MVP: document WON'T. Architecture reserves `cancelled` state.

### 21.5 Scheduler tick vs push delay

Delayed retries can use Redis ZSET + tick **or** Redis key TTL. Decision detail in P2-04/P2-07; data plane requires a **DueJobPort** so implementation can swap.

### 21.6 Backpressure ethics

When shedding load, prefer explicit `429/503` with `Retry-After` and rate-limit headers (`JOBINN-P1-09`) over dropping accepted work. Never ACK enqueue without durability.

---



---

## 22. Failure Modes & Degraded Modes

| Failure | User-visible effect | Correctness | Operator action |
|---------|---------------------|-------------|-----------------|
| Redis down | Claim stalls; enqueue still ACKs | Jobs safe in PG | Failover Redis; rebuild ready set |
| Postgres primary down | Enqueue 503 | No false ACK | Failover; pause workers optional |
| Outbox relay stopped | Growing backlog; workers idle | Jobs durable | Restart relay; check lag alert |
| Worker fleet zero | Backlog grows | Safe | Autoscale / page |
| Poison job payload | Repeated fail → DLQ | Contained | Inspect DLQ; fix handler |
| Clock jump forward | Premature delayed fires | Possible early retry | NTP; clamp delays |
| Clock jump backward | Delayed retries late | Safe but slow | NTP |

### 22.1 Degraded mode flags (config)

| Flag | Behavior |
|------|----------|
| `enqueue_read_only_reject` | Shed enqueue with 503 |
| `workers_paused` | Stop claim loops |
| `relay_paused` | Hold outbox (danger: lag) |
| `rebuild_redis_from_pg` | Maintenance job |

Never enable “ACK without persist.”

---

## 23. Concurrency & Fairness (preview for P2-06)

MVP fairness goal: **per-project isolation sufficient to prevent noisy neighbor collapse**, not perfect weighted fair queuing.

| Approach | Pros | Cons | MVP |
|----------|------|------|-----|
| Global single ready list | Simple | Noisy neighbor | Reject |
| Ready list per project/queue | Isolation | More Redis keys | **Select** |
| Strict WF2 fairness | Great multi-tenant | Complex | Growth |

Rate limits + per-project ready structures provide first-order fairness.

---

## 24. Payload Handling

| Mode | When | Tradeoff |
|------|------|----------|
| Inline JSON in PG | Small payloads default | Simple reads |
| Object storage ref | Over threshold | Extra hop; cheaper PG |

`PayloadRef` value object in domain; size threshold from ProjectConfig. Validation fail-closed on oversize and on disallowed content types.

Encryption at rest: disk/volume default MVP; field-level optional Growth (PC-07 roadmap).

---

## 25. Worker Authentication Options

| Option | Pros | Cons | Decision |
|--------|------|------|----------|
| Same project API keys with `jobs:run` | Few concepts | Powerful keys | **Acceptable MVP** |
| Distinct worker tokens | Least privilege | More UX | **Preferred when cheap** |
| mTLS worker mesh | Strong | Ops heavy | Enterprise |

Architecture requires **authenticated** claim; anonymous workers forbidden.

---

## 26. Metrics That Prove PC-01

| Metric | Why |
|--------|-----|
| `jobs.enqueue.accept.count` | Throughput |
| `jobs.enqueue.persist_latency` | ACK trust |
| `jobs.claim.latency` | Hot path |
| `jobs.lease.reclaim.count` | Crash health |
| `jobs.retry.scheduled.count` | Resilience |
| `jobs.dlq.count` | Terminal pain |
| `queue.ready.depth` | Backlog SLO |
| `outbox.lag_seconds` | Dispatch health |

These feed Phase 0 success metrics instrumentation (`JOBINN-P0-14`) without inventing a second vocabulary.

---

## 27. Selective CQRS in the Data Plane

| Write path | Read path |
|------------|-----------|
| Job aggregate transitions | Dashboard list projections |
| Attempt entities | Attempt timeline query |
| Idempotency table | Not user-visible |

**Rule:** Claim path never scans dashboard projections. List path never takes claim locks.

---

## 28. Extended Sequence — Manual Retry

```mermaid
sequenceDiagram
  participant Admin as Dashboard
  participant API as Data API
  participant Job as Job Aggregate
  participant PG as Postgres
  participant OB as Outbox
  participant RD as Redis

  Admin->>API: POST /jobs/{id}/retry
  API->>Job: manualRetry() from failed
  Job-->>API: queued + new attempt slot
  API->>PG: TX save + outbox
  API-->>Admin: 202 Job
  Note over OB,RD: relay signals ready as enqueue
```

---

## 29. Extended Review Checklist

- [x] Redis rebuild procedure documented for ops
- [x] Degraded mode flags accepted
- [x] Per-project ready list fairness accepted
- [x] Payload inline vs ref threshold reserved for Phase 3
- [x] Worker auth option chosen before Phase 4 freeze
- [x] CQRS claim-vs-list isolation accepted
- [x] Manual retry sequence approved
- [x] Metrics list mapped to P0-14



---

## 30. Lease Implementation Contract (normative for adapters)

```text
claim(queueRef, workerRef, visibilityMs):
  atomically:
    pop ready jobId OR return null
    set lease[leaseId] = {jobId, workerId, deadline=now+visibilityMs}
    return ClaimedJob

heartbeat(leaseId, extendMs):
  if lease missing or not owner → error JOBINN-WORKER-LEASE
  else deadline = now+extendMs

complete(leaseId):
  delete lease; ensure job terminal success in PG first-or-same orchestration

on visibility expiry:
  if job still running in PG → push jobId back to ready (reclaim)
```

Adapters must preserve ownership checks. Lua scripts or equivalent atomicity required on Redis.

### 30.1 Dual-write hazard between Redis claim and PG running

**Order:**

1. Prefer: PG transition to `running` inside a short TX **before** exposing side effects; Redis lease already held.
2. If PG write fails after Redis claim → release/abandon lease; do not execute handler.
3. If execute succeeds but PG complete fails → retry complete idempotently; visibility reclaim may redeliver — handler idempotency required.

This is the Temporal/SQS honesty model.

---

## 31. Rate Limit Algorithms

| Algorithm | Use |
|-----------|-----|
| Token bucket | Enqueue burst allowance |
| Sliding window | Abuse detection companion |
| Concurrency cap | Max running per project |

Config: `enqueue_rpm`, `burst`, `max_in_flight`. All DI/config; domain receives `RateLimitDecision`.

Deny code: `JOBINN-RATE-PROJECT` vs `JOBINN-RATE-ORG` distinct for DX.

---

## 32. Scheduler Tick Responsibilities (boundary with P2-07)

Even if cron product is deferred, **retry wakeups** need ticks:

| Tick job | Interval order |
|----------|----------------|
| Move due delayed → ready | sub-second–few seconds |
| Reclaim expired leases | few seconds |
| Outbox relay (may be separate loop) | sub-second |
| Rebuild sweep (optional) | minutes |

Ticks are **roles** inside `apps/worker`, not necessarily separate deployables MVP.

**End of JOBINN-P2-03**
