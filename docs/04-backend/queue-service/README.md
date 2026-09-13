# Queue Service — Backend Specification

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-QS-00` |
| **Phase** | 4 — Backend Services |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Staff Backend / Data-plane lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-index.md`](../00-index.md), P2-03/P2-06/P2-04/P2-12, P3-04, P1-04/P1-06/P1-09, Phase 0 **PC-01, PC-02, PC-07** |
| **Blocks** | Phase 7 SDK `jobs.enqueue`; Phase 5/6 job UI; worker-runtime claim adapters; scheduler ACL enqueue |
| **Companions** | [`api.md`](./api.md), [`events.md`](./events.md), [`repositories.md`](./repositories.md), [`tests.md`](./tests.md) |
| **Quality bar** | Stripe idempotency · SQS visibility · Temporal durability · Clean Architecture |

---

## 1. Purpose

The **queue-service** is JobOrc’s primary data-plane bounded context for the product north-star:

```text
await jobs.enqueue(...)
```

It owns: named queues, durable job aggregates, idempotent enqueue, delayed/`run_at` readiness, priority, visibility leases (via Redis), acknowledgements, retries, dead-letter parking, cancel, and manual replay/redrive. It is the system that turns an accepted HTTP/SDK enqueue into a **persist-before-ACK** fact in Postgres (`JOBORC-P3-04`) and a **leasable** unit of work in Redis hot indexes (`JOBORC-P2-06`).

**Documentation only.** Controllers, use-cases, ports, and OpenAPI sketches are contracts for Phase 12. No application packages are created in this phase.

This service is the **Jobs + Queues** context composition: product lifecycle truth lives on `jobs.jobs`; dispatch/lease coordination lives behind `QueuePort` (Postgres SoR + Redis leases). Losing Redis must never lose an accepted job.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| QS-G1 | PC-01 enqueue durable before 201 | Single TX: job + idempotency + outbox |
| QS-G2 | Idempotent retries safe | Same key+body → same job; mismatch → `JOBORC-CONFLICT-IDEMPOTENCY` |
| QS-G3 | Lease-safe claim/ack/nack | Fence tokens; VT renew; stalled reclaim |
| QS-G4 | Observable lifecycle | States + attempts + DLQ + events |
| QS-G5 | Zero BL in controllers | Use-cases own orchestration |
| QS-G6 | Tenant isolation | Every op predicates `organization_id`+`project_id` |
| QS-G7 | Broker replaceability | Domain never imports Redis/SQS APIs |
| QS-G8 | Unblock SDK & dashboard | OpenAPI + events frozen |

---

## 3. Scope

### 3.1 In scope (MVP)

| Capability | Notes |
|------------|-------|
| Queue CRUD | Create/list/get/update/pause defaults per project |
| Enqueue | Payload inline XOR object; priority; delay/`run_at`; job_type |
| List/get jobs | Cursor pagination; filter status/queue/type |
| Cancel | Queued/retrying; best-effort running cancel flag |
| Replay / redrive | From failed/DLQ → queued with new attempt budget policy |
| Claim support ports | Used by worker-runtime (lease/ack/nack/heartbeat) |
| Outbox emission | `job.*` integration events |
| Retry policy engine | Placement in Jobs application (not worker) |
| DLQ | `dead_letter_jobs` + events |
| Metrics hooks | Depth, age, enqueue/claim/ack counters |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Worker process hosting / handler invoke | `worker-runtime` |
| Cron definitions | `scheduler` |
| Workflow step graph | `workflow-engine` (deferred) |
| AuthN key issuance | `api-keys` / `auth` |
| Dashboard SSE transport | Phase 5/6 over events |
| Kafka bus | Growth via `MessageBusPort` |

### 3.3 MVP vs Growth

| Feature | MVP | Growth |
|---------|-----|--------|
| Named queues, priority, delay, DLQ | Yes | — |
| Pause/resume queue | Port ready; API optional | Full UX |
| Fairness budgets / weighted fair queueing | Simple per-tenant caps | Advanced |
| Replay bulk | Single-job replay | Bulk redrive API |
| Per-job cancel while running | Cooperative flag | Force interrupt |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| QS-FR-01 | Enqueue persists job before ACK | P0 | P2-03 DP-R01, PC-01 |
| QS-FR-02 | Honor `Idempotency-Key` unique per `project_id` | P0 | P1-09, P3-04 |
| QS-FR-03 | Support delay via `run_at` / `availableAt` | P0 | P2-06 |
| QS-FR-04 | Priority int; higher preferred within fairness | P0 | P2-06 |
| QS-FR-05 | Payload ≤256 KiB; inline ≤32 KiB else S3 | P0 | P2-12 |
| QS-FR-06 | States: queued, running, succeeded, failed, retrying, cancelled | P0 | P3-04 |
| QS-FR-07 | Optimistic concurrency via `version` CAS | P0 | P3-04 ADR-JQ-003 |
| QS-FR-08 | Lease/VT in Redis; Postgres lifecycle SoR | P0 | P2-06, P3-04 |
| QS-FR-09 | Ack success → succeeded + attempt finalize | P0 | P2-08 |
| QS-FR-10 | Nack/fail → retry policy or DLQ | P0 | P2-03 |
| QS-FR-11 | Cancel non-running; signal running | P0 | Product |
| QS-FR-12 | Replay from DLQ/failed | P0 | Product |
| QS-FR-13 | Emit outbox events on lifecycle transitions | P0 | P1-04 AR-R05 |
| QS-FR-14 | Tenant predicates on all reads/writes | P0 | PC-07 |
| QS-FR-15 | Auto-create default queue `default` on first enqueue if missing (configurable) | P1 | DX |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| QS-NFR-01 | Enqueue p99 (light) | Dominated by PG commit; no Redis durability wait |
| QS-NFR-02 | Claim lease p50 | ≤50ms Redis local per P2-06 |
| QS-NFR-03 | Horizontal scale | Stateless API; shared PG/Redis |
| QS-NFR-04 | Redis loss | Reconcile rebuilds ready set from PG |
| QS-NFR-05 | Observability | OTel spans enqueue/claim/ack; RED metrics |
| QS-NFR-06 | Error taxonomy | `JOBORC-*` Problem+JSON |

---

## 5. Architecture

### 5.1 Context position

```mermaid
flowchart LR
  SDK[SDK PC-01] --> CTL[HTTP Controllers]
  CTL --> UC[application-jobs]
  UC --> DOM[domain-jobs]
  UC --> JR[JobRepository]
  UC --> IR[IdempotencyRepository]
  UC --> QR[QueueRepository]
  UC --> QP[QueuePort]
  UC --> OB[Outbox in TX]
  JR --> PG[(jobs.* Postgres)]
  QP --> RD[(Redis leases)]
  QP --> PG
  SCH[scheduler ACL] --> UC
  WR[worker-runtime] --> QP
  WR --> UC
```

### 5.2 Decision ADR-QS-001 — Jobs aggregate owns lifecycle; QueuePort owns lease

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Queue messages as SoR; jobs as projection | Broker-native | Dashboard/history awkward; fights P3 | Reject |
| B. Jobs SoR only; SKIP LOCKED lease in PG only | Simple | Claim contention; VT harder | Fallback mode only |
| C. Jobs SoR + Redis lease/ready projection | Durable + fast | Dual-store discipline | **Select** (P2-06) |

**Tradeoff:** Must implement projector + reconciler so Redis never invents jobs.

### 5.3 Decision ADR-QS-002 — Retry policy in Jobs application, not worker

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Worker decides retry | Familiar Bull | Inconsistent; trust issues | Reject |
| B. Queue broker delay only | Simple | No product policy/metrics | Reject sole |
| C. Jobs policy engine on fail | Single authority; testable | Worker must report rich errors | **Select** (P2-08) |

### 5.4 Decision ADR-QS-003 — Default queue auto-provision

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Require explicit queue create | Explicit | Friction vs PC-01 | Reject for DX default |
| B. Implicit `default` on enqueue | Fast TTFV | Hidden resource | **Select** with audit event |
| C. Single queue per project forever | Simple | Product needs named queues | Reject |

### 5.5 State machine (normative, cite P3-04)

```mermaid
stateDiagram-v2
  [*] --> queued: enqueue
  queued --> running: claim
  running --> succeeded: complete
  running --> retrying: fail_retryable
  running --> failed: fail_terminal
  retrying --> queued: run_at_reached
  queued --> cancelled: cancel
  running --> cancelled: cancel_cooperative
  failed --> queued: replay
  succeeded --> [*]
  failed --> [*]
  cancelled --> [*]
```

Illegal transitions raise `JOBORC-CONFLICT-STATE`.

### 5.6 Enqueue transactional recipe

```text
BEGIN
  resolve/create queue (tenant-scoped)
  INSERT idempotency_keys ON CONFLICT
    → if fingerprint match: return existing job (no new outbox)
    → if mismatch: ROLLBACK → JOBORC-CONFLICT-IDEMPOTENCY
  INSERT jobs (UUIDv7, status=queued, run_at, priority, payload…)
  INSERT outbox_messages type=joborc.jobs.job.enqueued.v1
COMMIT
→ HTTP 201
```

Projection to Redis is **after** commit via outbox relay (never dual-write in request without outbox).

### 5.7 Claim / ack recipe (invoked by worker-runtime)

```text
lease:
  Redis: pop ready eligible (tenant, queue, run_at<=now, fairness)
  set lease key + fence token + VT
  PG: CAS status queued|retrying → running; insert job_attempts; bump version
  outbox job.started (same TX as PG update)

ack success:
  validate lease fence
  PG: CAS → succeeded; finalize attempt; clear lock fields; outbox job.succeeded
  Redis: drop inflight/lease

nack / fail:
  validate lease fence
  policy → retrying (set run_at backoff) OR failed+dead_letter_jobs
  outbox job.failed / job.dead_lettered
  Redis: drop lease; delayed ZADD if retry
```

---

## 6. Folder Structure

### 6.1 Docs

```text
docs/04-backend/queue-service/
  README.md
  api.md
  events.md
  repositories.md
  tests.md
```

### 6.2 Target packages (Phase 12; cite P1-03)

```text
packages/
  domain-jobs/
    src/
      aggregates/job.ts
      aggregates/queue.ts
      services/retry-policy.ts
      errors/
      events/           # domain events (in-process)
  application-jobs/
    src/
      commands/enqueue-job.ts
      commands/cancel-job.ts
      commands/replay-job.ts
      commands/complete-job.ts
      commands/fail-job.ts
      queries/get-job.ts
      queries/list-jobs.ts
      ports/
  infra-jobs-postgres/
    src/repositories/
    migrations/         # from P3-04 specs
  infra-queue-redis/
    src/lease-store.ts
    src/ready-index.ts
  contracts-jobs-openapi/
apps/api/src/modules/jobs/
  controllers/          # zero BL
  dto/
  presenters/
apps/worker/src/
  relays/outbox-relay.ts
  promoters/delayed-promoter.ts
  reconcilers/ready-reconciler.ts
```

**Decision ADR-QS-004 — jobs HTTP in `apps/api`, relays in `apps/worker`**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Separate `queue-service` deployable | Isolation | Ops tax MVP | Reject MVP |
| B. Compose into api+worker apps | Matches P2/P4 index | Shared process noisy neighbor | **Select** |

---

## 7. Component Hierarchy

```text
Interface adapters
├── JobsController / QueuesController
├── WorkerClaimFacade (delegates to application; see worker-runtime)
└── OutboxRelay / DelayedPromoter / ReadyReconciler

Application
├── EnqueueJob / CancelJob / ReplayJob
├── CompleteJob / FailJob / ExtendLease (heartbeat)
├── CreateQueue / UpdateQueue / ListQueues
├── GetJob / ListJobs
└── RetryPolicyService (domain or app policy)

Domain
├── Job aggregate (status, version, attempts budget)
├── Queue aggregate (concurrency, VT defaults, RL)
└── Domain errors → mapped to JOBORC-*

Ports
├── JobRepository
├── QueueRepository
├── IdempotencyRepository
├── QueuePort / LeaseStore
├── PayloadStore (S3)
├── Clock / IdGenerator (UUIDv7)
└── UnitOfWork / Outbox
```

---

## 8. Data Flow

### 8.1 Enqueue

```text
Client
  → validate DTO (fail-closed)
  → authZ project scope
  → EnqueueJob
  → payload size/class → inline | object put
  → TX persist
  → 201 { id, status: queued }
  → async: outbox → Redis ZADD ready|delayed
```

### 8.2 Execute loop (collaboration)

```text
Worker claim → lease → handler
  → complete → succeeded
  → fail → policy → retrying (delayed) | dead_letter
Reconciler: PG queued with run_at<=now missing in Redis → reproject
Lease expiry: Redis TTL → reconciler marks reclaimable → requeue
```

### 8.3 Cancel / replay

```text
Cancel: if queued/retrying → cancelled + remove from Redis + outbox
        if running → set cancel_requested hint (optional column/Growth); worker checks
Replay: from failed/DLQ → new queued state, reset attempt window per policy, outbox enqueued
```

---

## 9. Sequence Diagrams

### 9.1 Idempotent enqueue conflict

```mermaid
sequenceDiagram
  participant C as Client
  participant API
  participant UC as EnqueueJob
  participant PG

  C->>API: POST jobs Key=K body=A
  API->>UC: enqueue
  UC->>PG: insert idempotency+job
  PG-->>UC: ok
  UC-->>C: 201 job-1

  C->>API: POST jobs Key=K body=B
  API->>UC: enqueue
  UC->>PG: conflict fingerprint
  UC-->>C: 409 JOBORC-CONFLICT-IDEMPOTENCY
```

### 9.2 Fail → retry → succeed

```mermaid
sequenceDiagram
  participant W as Worker
  participant UC as Fail/Complete
  participant Pol as RetryPolicy
  participant PG
  participant RD as Redis

  W->>UC: FailJob(lease, error)
  UC->>Pol: classify
  Pol-->>UC: retry in 30s
  UC->>PG: status=retrying run_at=+30s attempt failed
  UC->>RD: delayed ZADD
  Note over RD: promoter moves to ready
  W->>UC: CompleteJob
  UC->>PG: succeeded
```

### 9.3 Outbox → ready projection

```mermaid
sequenceDiagram
  participant Rel as OutboxRelay
  participant PG
  participant H as EnqueuedHandler
  participant RD

  Rel->>PG: claim outbox SKIP LOCKED
  Rel->>H: job.enqueued
  H->>RD: ZADD ready or delayed by run_at
  Rel->>PG: published_at=now()
```

---

## 10. Database (cite P3-04)

Normative tables (no new SoR inventing):

| Table | Role |
|-------|------|
| `jobs.queues` | Named queue config: concurrency, VT, RL, pause |
| `jobs.jobs` | Aggregate + payload columns + `version` + `run_at` + status |
| `jobs.job_attempts` | Per-claim execution history |
| `jobs.dead_letter_jobs` | Terminal park metadata |
| `jobs.idempotency_keys` | `(project_id, key)` unique → `job_id` + fingerprint |
| `jobs.outbox_messages` | Integration events same-TX |

**IDs:** UUIDv7 (`JOBORC-P3-01`). **Tenancy:** `organization_id`, `project_id` on all rows. **Leases:** Redis only (no MVP `job_leases` table).

Redis key patterns (logical; cite P3-01 / P2-06):

```text
joborc:{projectId}:q:{queueId}:ready     ZSET score=priority/time
joborc:{projectId}:q:{queueId}:delayed   ZSET score=run_at_ms
joborc:{projectId}:lease:{jobId}         HASH token, worker, vt_exp, fence
joborc:{projectId}:q:{queueId}:inflight  SET/ZSET
joborc:{projectId}:rl:{queueId}          token bucket
```

---

## 11. Interfaces

See [`repositories.md`](./repositories.md) for field maps. Core ports (pseudocode contracts):

```ts
// contracts — not runnable app code
interface EnqueueJobCommand {
  organizationId: UuidV7;
  projectId: UuidV7;
  queueName?: string; // default "default"
  jobType: string;
  payload: unknown;
  priority?: number;
  runAt?: Instant;
  maxAttempts?: number;
  timeoutSeconds?: number;
  idempotencyKey: string;
  idempotencyFingerprint: string; // hash(canonical body)
  traceparent?: string;
}

interface JobRepository {
  insert(job: JobNew, uow: UnitOfWork): Promise<Job>;
  get(tenant: TenantRef, jobId: UuidV7): Promise<Job | null>;
  list(tenant: TenantRef, query: JobListQuery): Promise<CursorPage<Job>>;
  casTransition(tenant: TenantRef, jobId: UuidV7, expectedVersion: number, next: JobPatch): Promise<Job>;
}

interface QueuePort {
  projectReady(job: JobReadyProjection): Promise<void>;
  lease(req: LeaseRequest): Promise<LeasedJob[]>;
  ack(lease: LeaseRef): Promise<void>;
  nack(lease: LeaseRef, disposition: NackDisposition): Promise<void>;
  extend(lease: LeaseRef, vtSeconds: number): Promise<void>;
  remove(tenant: TenantRef, jobId: UuidV7): Promise<void>;
}
```

Controllers only: parse → authorize → call use-case → map result/error to HTTP.

---

## 12. API Design

Public resources (detail in [`api.md`](./api.md)):

| Method | Path | Use-case |
|--------|------|----------|
| POST | `/v1/projects/{projectId}/queues` | CreateQueue |
| GET | `/v1/projects/{projectId}/queues` | ListQueues |
| GET | `/v1/projects/{projectId}/queues/{queueName}` | GetQueue |
| PATCH | `/v1/projects/{projectId}/queues/{queueName}` | UpdateQueue |
| POST | `/v1/projects/{projectId}/jobs` | EnqueueJob |
| GET | `/v1/projects/{projectId}/jobs` | ListJobs |
| GET | `/v1/projects/{projectId}/jobs/{jobId}` | GetJob |
| POST | `/v1/projects/{projectId}/jobs/{jobId}/cancel` | CancelJob |
| POST | `/v1/projects/{projectId}/jobs/{jobId}/replay` | ReplayJob |
| GET | `/v1/projects/{projectId}/dead-letter-jobs` | ListDLQ |

Worker claim/complete live under worker-runtime OpenAPI but call into these use-cases/ports.

Errors: `JOBORC-VALIDATION-*`, `JOBORC-AUTH-*`, `JOBORC-CONFLICT-*`, `JOBORC-JOB-PAYLOAD_TOO_LARGE`, `JOBORC-UNAVAILABLE-DATASTORE`, `JOBORC-NOT_FOUND-JOB`.

---

## 13. Events

Producer of (see [`events.md`](./events.md)):

- `joborc.jobs.job.enqueued.v1`
- `joborc.jobs.job.started.v1`
- `joborc.jobs.job.succeeded.v1`
- `joborc.jobs.job.failed.v1`
- `joborc.jobs.job.dead_lettered.v1`
- `joborc.jobs.job.cancelled.v1`
- `joborc.jobs.job.replayed.v1`
- `joborc.queues.queue.created.v1` / `updated.v1` / `paused.v1`

Consumers: Redis projector, metrics, notifications, dashboard SSE bridge.

---

## 14. Security

| Control | Detail |
|---------|--------|
| AuthN | API key or session; project binding |
| AuthZ | Scope `jobs:write` / `jobs:read` / `queues:admin` |
| Isolation | Repository enforces tenant; no cross-project get by id alone |
| Payload | Size limits; content-type JSON; virus scanning Growth |
| PII | Logs store ids + redacted error snippets; not full payload |
| Idempotency key | Length 1–256; charset restricted |
| Cancel/replay | Write scopes; audit via outbox |

---

## 15. Performance

| Technique | Purpose |
|-----------|---------|
| UUIDv7 | Locality on PK inserts |
| Hot indexes (P3-09) | `project_id+status+run_at`, list by `created_at` |
| Redis ready ZSET | Fast claim |
| Outbox `SKIP LOCKED` | Parallel relays |
| Payload threshold | Avoid fat rows |
| Fairness token | Prevent noisy neighbor starvation |
| Reconcile batching | Bound Redis rebuild cost |

Backpressure: if outbox lag critical, still accept enqueue until PG unhealthy; alert SRE. Optional Growth: shed non-critical list queries first.

---

## 16. Testing

Matrix in [`tests.md`](./tests.md). Minimum:

- Unit: Job state machine, retry backoff, fingerprint compare
- Integration: enqueue TX + idempotency; claim CAS; DLQ insert
- Contract: OpenAPI examples; event payload fixtures
- Chaos: kill Redis mid-flight → reconcile restores; double complete with stale fence → reject

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Pause/resume + drain | Growth API |
| Bulk redrive | DLQ tools |
| Per-tenant fairness weights | Entitlements |
| Postgres-only degraded mode | Feature flag when Redis down (slow claims) |
| Job search | Hand off to `search` service projections |
| Workflow child jobs | Link metadata without workflow writers MVP |

---

## 18. Implementation Order

1. Domain Job/Queue + errors.
2. Postgres repositories + migrations from P3-04.
3. Enqueue + Idempotency + Outbox.
4. HTTP controllers OpenAPI.
5. Outbox relay → Redis projector.
6. Lease/ack/nack + CAS transitions.
7. Delayed promoter + reconciler.
8. Cancel + replay + DLQ list.
9. Metrics + OTel.
10. Hardening: fairness, pause, load tests.

---

## 19. Review Checklist

- [x] Purpose cites PC-01 and persist-before-ACK
- [x] Goals include idempotency and tenant isolation
- [x] Scope excludes worker hosting / workflows
- [x] Requirements map to P2/P3
- [x] ADR storage topology selected with tradeoffs
- [x] ADR retry authority selected
- [x] Folder structure matches Clean Architecture
- [x] Component hierarchy shows zero BL controllers
- [x] Data flow includes outbox projection
- [x] Sequences: enqueue, idempotency conflict, retry, outbox
- [x] Database cites only P3-04 tables + Redis non-SoR
- [x] Interfaces defined as ports
- [x] API table complete; details in api.md
- [x] Events listed; details in events.md
- [x] Security scopes + PC-07
- [x] Performance + reconcile story
- [x] Testing points to tests.md
- [x] Future expansion listed
- [x] Implementation order staged
- [x] Checklist uses `- [ ]`

---

## 20. Responsibilities Summary (quick card)

| Owns | Does not own |
|------|--------------|
| Job lifecycle SoR | Customer handler code |
| Queue config | Cron expressions |
| Idempotent enqueue | Session login |
| Lease ports | Managed runner VMs |
| DLQ + replay | Billing invoices |
| Outbox job events | Kafka cluster ops |

---

## 21. Error Mapping (selected)

| Condition | Code | HTTP |
|-----------|------|------|
| Invalid body | `JOBORC-VALIDATION-PAYLOAD` | 400 |
| Bad idempotency key | `JOBORC-VALIDATION-IDEMPOTENCY_KEY` | 400 |
| Unauthenticated | `JOBORC-AUTH-UNAUTHENTICATED` | 401 |
| Forbidden project | `JOBORC-AUTH-FORBIDDEN` | 403 |
| Job missing | `JOBORC-NOT_FOUND-JOB` | 404 |
| Idempotency mismatch | `JOBORC-CONFLICT-IDEMPOTENCY` | 409 |
| Illegal state | `JOBORC-CONFLICT-STATE` | 409 |
| Payload too large | `JOBORC-JOB-PAYLOAD_TOO_LARGE` | 413 |
| PG down | `JOBORC-UNAVAILABLE-DATASTORE` | 503 |

---

## 22. Collaboration Contracts

| Partner | Contract |
|---------|----------|
| worker-runtime | Claim/heartbeat/complete call `QueuePort` + Complete/Fail use-cases |
| scheduler | `EnqueueJobCommand` ACL with key `sched:{scheduleId}:fire:{fireBucket}` |
| workflow-engine | Future child enqueue; MVP no callers |
| metrics | Subscribe to job events |
| storage | PayloadStore put/get for object mode |
| api-keys | Validates key → tenant + scopes before controller proceeds |

---

## 23. Observability Spec

| Signal | Labels |
|--------|--------|
| `joborc_jobs_enqueued_total` | project, queue, job_type |
| `joborc_jobs_claimed_total` | project, queue |
| `joborc_jobs_succeeded_total` / `failed_total` | project, queue |
| `joborc_jobs_dead_lettered_total` | project, queue |
| `joborc_queue_depth` | project, queue, state=ready\|delayed\|inflight |
| `joborc_queue_oldest_age_seconds` | project, queue |
| `joborc_outbox_lag_seconds` | context=jobs |
| Traces | `job.enqueue`, `job.claim`, `job.complete`, `outbox.publish` |

Log fields: `request_id`, `organization_id`, `project_id`, `job_id`, `queue_id`, `lease_fence`, `error_code` — never raw payload.

---

## 24. Retry Policy Defaults (MVP)

| Parameter | Default | Notes |
|-----------|---------|-------|
| `max_attempts` | 5 | Snapshot on job at enqueue |
| Backoff | Exponential + jitter | e.g. 1s, 2s, 4s, 8s, 16s capped |
| Retryable | Timeouts, 5xx-like handler codes, `JOBORC-JOB-HANDLER_THROW` unclassified cautious | |
| Non-retryable | Validation handler errors, explicit permanent fail | → DLQ sooner |
| Poison | Same job exceeds attempt budget | `dead_letter_jobs` |

Policy is pure function over attempt history + error classification — unit-tested without Redis.

---

## 25. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial authorized queue-service README |

---

## 26. Operational Semantics Deep Dive

### 26.1 Visibility timeout & heartbeat relationship

Visibility timeout (VT) is the maximum time a job may remain `running` without heartbeat extension before the platform considers the lease expired and eligible for reclaim. Defaults come from `jobs.queues.visibility_timeout_seconds` (P3-04) and may be overridden per job in Growth.

Normative relationship (cite P2-08):

```text
visibilityTimeoutSeconds >= 3 * heartbeatIntervalSeconds
heartbeatIntervalSeconds default = 10
⇒ VT default should be >= 30 (matches schema default)
```

Workers that cannot heartbeat (frozen event loop) will lose the lease; another worker may receive the job (**at-least-once**). Handlers must be idempotent with respect to business side effects.

### 26.2 Fairness algorithm (MVP)

MVP fairness is intentionally simple:

1. Per-project claim loops round-robin across requested queues.
2. Within a queue, Redis ZSET ordering uses score = `priority * LARGE_CONSTANT - available_at_ms` (or equivalent) so higher priority wins among ready jobs.
3. Optional token bucket per queue (`rate_limit_per_second`) refuses lease when empty.
4. Global per-project in-flight cap from entitlements (stub: high default).

**Rejected for MVP:** weighted fair queueing across tenants on a shared Redis cluster shard — track for Growth multi-tenant densification.

### 26.3 Reconcile algorithm

```text
every RECONCILE_INTERVAL:
  select jobs where status in ('queued','retrying')
    and run_at <= now()
    and not deleted
    limit BATCH
  for each job:
    if redis missing membership in ready|delayed|inflight:
      project according to run_at
  select jobs where status='running' and lock_fenced_at older than grace:
    check redis lease; if missing → reclaim path
```

Reconcile is **correctness**, not the happy path. Metrics: `joborc_reconcile_reprojected_total`, `joborc_reconcile_reclaimed_total`.

### 26.4 Payload handling

| Size | Storage | Enqueue behavior |
|------|---------|------------------|
| ≤ 32 KiB | `payload_storage=inline`, `payload_inline` jsonb | Sync in TX |
| 32 KiB < size ≤ 256 KiB | `object` + S3 put then TX with `payload_ref` | Put object first with pending key; on TX fail GC later |
| > 256 KiB | Reject | `JOBORC-JOB-PAYLOAD_TOO_LARGE` |

**Decision:** Object put before TX (order A) vs TX with ref placeholder then put (order B).

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. S3 then TX | Job row always has readable object | Orphan objects need GC | **Select** |
| B. TX then S3 | No orphan if careful | Claim may race missing object | Reject |

Orphan GC: lifecycle rule + periodic sweeper on `payload_ref` prefixes without job rows.

### 26.5 Cancel semantics detail

| Current status | Cancel effect |
|----------------|---------------|
| queued | → cancelled; remove Redis; outbox cancelled |
| retrying | → cancelled; remove delayed; outbox |
| running | Cooperative: set cancel hint if column exists; else 409 with message to wait/reclaim; Growth force |
| succeeded/failed/cancelled | 409 `JOBORC-CONFLICT-STATE` |

### 26.6 Replay semantics detail

Replay from `failed` (with or without `dead_letter_jobs` row):

1. AuthZ `jobs:write`.
2. CAS status → `queued`, set `run_at=now()`, clear lock fields, optionally reset `attempt_count` if `resetAttempts=true` (default false preserves budget honesty).
3. Soft-delete or mark DLQ row redriven.
4. Outbox `job.replayed` + projector treats as enqueue.

---

## 27. Use-Case Catalog (normative names)

| Use-case | Command/Query | Side effects |
|----------|---------------|--------------|
| `EnqueueJob` | Command | job insert, idempotency, outbox |
| `GetJob` | Query | read |
| `ListJobs` | Query | read cursor |
| `CancelJob` | Command | status, redis remove, outbox |
| `ReplayJob` | Command | status, DLQ, outbox |
| `CreateQueue` | Command | queues insert, outbox |
| `UpdateQueue` | Command | queues update |
| `ListQueues` / `GetQueue` | Query | read |
| `CompleteJob` | Command | success transition, ack |
| `FailJob` | Command | retry/DLQ, nack |
| `ExtendLease` | Command | redis VT |
| `ClaimJobs` | Command | façade often in workers pack |

---

## 28. Pseudocode: EnqueueJob

```text
function EnqueueJob(cmd, principal):
  assert principal.projectId == cmd.projectId
  validate(cmd) // fail-closed
  if payloadBytes > MAX: throw PayloadTooLarge
  fingerprint = sha256(canonical(cmd.enqueueFields))

  storage = classify(payloadBytes)
  if storage == object:
    ref = payloadStore.put(cmd.payload)

  return uow.transaction:
    idem = idempotency.tryInsert(key, fingerprint)
    if idem.exists && idem.fingerprint == fingerprint:
      return jobs.get(idem.jobId) // replay
    if idem.exists && idem.fingerprint != fingerprint:
      throw ConflictIdempotency

    queue = queues.getByName(cmd.queueName ?? 'default')
      ?? queues.insert(defaultQueue(cmd))

    job = jobs.insert(NewJob(...))
    outbox.append(jobEnqueued(job))
    return job
```

Controllers only bind HTTP → `EnqueueJob` → HTTP status map.

---

## 29. Metrics & Alerting Catalog (expanded)

| Alert | Expr (conceptual) | Severity |
|-------|-------------------|----------|
| Enqueue error rate | 5xx / total > 1% 5m | page |
| Outbox lag | histogram p99 > 30s | page |
| Queue oldest age | age > SLO per plan | ticket |
| DLQ rate spike | increase > 5x baseline | ticket |
| Reconcile reclaim spike | reclaim > threshold | ticket |
| Redis unavailable | probe fail | page (degraded mode) |

Dashboards: per-project depth, platform-wide RED for enqueue/claim/complete.

---

## 30. Dependency Injection Wiring (composition root sketch)

```text
apps/api main:
  container.bind(JobRepository).to(PgJobRepository)
  container.bind(QueueRepository).to(PgQueueRepository)
  container.bind(IdempotencyRepository).to(PgIdempotencyRepository)
  container.bind(QueuePort).to(RedisQueueAdapter)
  container.bind(PayloadStore).to(S3PayloadStore)
  container.bind(EnqueueJob).toSelf()
  // controllers resolve use-cases only

apps/worker main:
  same repos + QueuePort
  register OutboxRelay, DelayedPromoter, ReadyReconciler
```

ESLint boundary rules (P1-05) forbid `domain-jobs` importing `infra-*`.

---

## 31. Migration & Expand/Contract Notes

When evolving job status enum:

1. Expand CHECK constraint / accept new status in readers.
2. Deploy writers.
3. Contract old statuses after drain.

Never rename `jobs.jobs` columns without expand/contract (P3-11). Phase 4 adapters must tolerate unknown future columns only if using explicit selects (prefer explicit column lists).

---

## 32. Edge Cases Register

| Case | Expected behavior |
|------|-------------------|
| Enqueue with unknown queue name | Auto-create if enabled else 404 `JOBORC-NOT_FOUND-QUEUE` |
| Enqueue while queue paused | Accept job queued but do not project to ready until resume (**Select accept**) |
| Claim on paused queue | Skip paused queues |
| Complete after cancel cooperative | If already cancelled terminal, 409 |
| Clock jump backward | run_at still wall clock; monitor skew |
| Duplicate outbox delivery | Projector idempotent by jobId+desired membership |
| Payload JSON depth bomb | Validator caps depth/keys |
| Unicode idempotency key | Allow within length; normalize NFC |

**Decision ADR-QS-005 — enqueue to paused queue**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Reject enqueue when paused | Clear | Breaks producers | Reject |
| B. Accept but hold in delayed/held set | Smooth | Need held state | **Select** held=not ready until resume |
| C. Accept and still run | Pause meaningless | Reject |

---

## 33. Comparison to External Mental Models

| Concept | SQS | BullMQ | JobOrc |
|---------|-----|--------|--------|
| Durability | SQS store | Redis often | Postgres SoR |
| Visibility | VT | lock/stall | Redis VT + PG status |
| DLQ | Redrive | failed set | dead_letter_jobs |
| Idempotency | Limited | jobId | Idempotency-Key first-class |
| Multi-tenant SaaS | DIY | DIY | organization_id/project_id |

JobOrc deliberately feels like “jobs product” not “broker bare metal.”

---

## 34. Review Checklist (expanded)

- [x] Operational VT/heartbeat relationship documented
- [x] Fairness MVP described
- [x] Reconcile algorithm documented
- [x] Payload size table matches P2-12
- [x] Cancel/replay matrices complete
- [x] Use-case catalog named
- [x] Enqueue pseudocode zero-BL compatible
- [x] Alerts catalog present
- [x] DI wiring sketch present
- [x] Paused queue ADR recorded
- [x] Edge cases register present
