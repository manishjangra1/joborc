# P2-06 — Queue Layer Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-06` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft for Principal Architect / Staff Backend sign-off |
| **Owner** | Principal Software Architect / Staff Backend |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../01-engineering/04-architecture-rules.md`](../01-engineering/04-architecture-rules.md), [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/05-dependency-rules.md`](../01-engineering/05-dependency-rules.md), [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-01, PC-02, PC-07** |
| **Blocks** | P2-07 Scheduler, P2-08 Worker Runtime, Phase 3 schema for queues/leases, Phase 4 queue services |
| **Related** | P2-03 Data Plane, P2-12 Storage, P2-13 Metrics |
| **Quality bar** | SQS/BullMQ mental models · Stripe durability posture · Clean Architecture ports |

---

## 1. Purpose

This document specifies Jobinn’s **queue layer**: the durable, multi-tenant abstraction that turns an accepted `await jobs.enqueue(...)` (**PC-01**) into a leasable unit of work with visibility timeout, priority, delay, per-queue rate limits, acknowledgements, negative acknowledgements, and dead-letter handling.

It freezes:

1. **Storage topology** for MVP and the migration path thereafter.  
2. **`QueuePort`** and related ports so Jobs / Workers / Schedules never embed broker APIs.  
3. **Logical multi-tenant partitioning**, metrics, failure modes, and replaceability.

**Documentation only** — no application code. Phase 3 owns physical DDL; Phase 4 owns adapters.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| QL-G1 | Durable enqueue ACK only after SoR persist | Matches MVP NFR-02 (RPO ≈ 0 for accepted enqueues) |
| QL-G2 | Fast, fair claim under multi-tenant load | Claim freshness NFR-04; no cross-tenant starvation |
| QL-G3 | Complete queue semantics behind one port | Enqueue, lease, ack/nack, VT, priority, delayed, rate limit, DLQ |
| QL-G4 | Broker swappable without domain rewrite | `QueuePort` + infra packages per Phase 1 |
| QL-G5 | Observable queue health | Depth, age, lease expiry, DLQ rate per tenant/queue |
| QL-G6 | Preserve PC-01 coherence | Developers never configure brokers; they enqueue jobs |

---

## 3. Scope

### 3.1 In scope

| Topic | Notes |
|-------|-------|
| Queue abstraction & semantics | Lease model, VT, priority, delay, RL, DLQ |
| Storage decision + ADR | Postgres SoR + Redis hot path (**selected**) |
| `QueuePort` / related ports | Application-layer contracts |
| Logical tenant partitioning | Keys, fairness, isolation |
| Metrics & events | Product + SRE |
| Interaction with Jobs context | Routing attributes; job aggregate remains SoR for lifecycle |
| Migration path | Redis Streams / SQS / dedicated broker later |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Physical Postgres/Redis schemas | Phase 3 |
| Scheduler tick / cron | P2-07 |
| Worker heartbeat protocol details | P2-08 |
| Dashboard UI | P2-09 / Phase 6 |
| Exact k8s topology | P2-14 |
| Multi-region queue replication | P2-15 |

### 3.3 Product alignment note (MVP vs design-for)

Phase 0 MVP **MUST** include named queues, delayed enqueue, priority field, DLQ, per-queue concurrency, stalled detection. Cron/recurring schedules are deferred in MVP scope but **delayed jobs** are in-scope and share the same queue clock. This doc designs the full queue semantics; Implementation Order stages ship.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| QL-FR-01 | `enqueue` accepts tenant, queue, jobId, availableAt, priority, payloadRef, attempt, headers | P0 |
| QL-FR-02 | `lease` returns up to N messages exclusive to a worker/lease token until VT expires | P0 |
| QL-FR-03 | `ack` removes message from ready/inflight on success | P0 |
| QL-FR-04 | `nack` with requeue / delay / DLQ disposition | P0 |
| QL-FR-05 | Visibility timeout (VT) renew / extend API for long jobs | P0 |
| QL-FR-06 | Priority: higher priority preferred within tenant fairness budget | P0 |
| QL-FR-07 | Delayed: message not leasable before `availableAt` | P0 |
| QL-FR-08 | Per-queue rate limit (token bucket / leaky) configurable | P0 |
| QL-FR-09 | DLQ destination after max attempts or poison classification | P0 |
| QL-FR-10 | Pause / resume queue (Growth; port stub MVP) | P1 |
| QL-FR-11 | Tenant-scoped operations only; no cross-tenant lease | P0 (PC-07) |
| QL-FR-12 | Idempotent enqueue coordination with Jobs idempotency key (job already exists → no duplicate queue row) | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| QL-NFR-01 | Enqueue path durable before API ACK | Sync Postgres commit (or equivalent SoR) |
| QL-NFR-02 | Hot lease p50 under light load | ≤ 50 ms Redis/local; end-to-end claim freshness per MVP |
| QL-NFR-03 | Horizontal scale of API + claim workers | Stateless claimers; shared Redis/Postgres |
| QL-NFR-04 | Redis loss | Jobs remain recoverable from Postgres; rehydrate hot indexes |
| QL-NFR-05 | Postgres primary loss | Fail closed for enqueue; restore from replicas per SRE runbook |
| QL-NFR-06 | Observability | OTEL traces on enqueue/lease/ack; RED metrics |

---

## 5. Architecture

### 5.1 Role in the platform

```mermaid
flowchart LR
  SDK["SDK PC-01<br/>jobs.enqueue"] --> API[API / Jobs UC]
  API --> JobAgg[(Job Aggregate<br/>Postgres SoR)]
  API --> Outbox[Transactional Outbox]
  Outbox --> QRelay[Queue Projector / Relay]
  QRelay --> QPort[QueuePort]
  QPort --> PGQ[(Postgres queue tables)]
  QPort --> RD[(Redis hot lease indexes)]
  Worker[Worker Runtime] --> QPort
  Worker --> JobAgg
```

**Invariant:** The **Job** aggregate in the Jobs context is the product system of record for lifecycle, attempts, and payload metadata. The queue layer is the **dispatch index** + **lease coordinator**. Losing Redis must never lose an accepted job.

### 5.2 Decision: Storage topology (ADR-QL-001)

| Alternative | Description | Pros | Cons | Decision |
|-------------|-------------|------|------|----------|
| **A. Redis Streams as primary** | XADD / XREADGROUP as SoR | Excellent claim UX; familiar to BullMQ migrants | Durability/trust weaker vs Postgres promise; dashboard joins painful; payload/history awkward; Redis AOF still not product SoR | **Reject for MVP primary** |
| **B. Postgres-only queue** | `SKIP LOCKED` lease | Simple ops; one store | Claim hot path contends with dashboard writes; VT/rate-limit harder; scale ceiling earlier | Reject as sole long-term; acceptable fallback mode |
| **C. Postgres SoR + Redis hot leasing** | Persist message + job in PG; project ready-set into Redis; lease via Redis; ack updates both | Matches “persist then ACK”; fast claim; rebuildable indexes; Phase 1 outbox-friendly | Dual-store complexity; consistency engineering | **Select for MVP** |
| **D. SQS/Rabbit as primary day 1** | Managed broker | Ops offload | Multi-tenant fairness/priority/DLQ product semantics leak; COGS; hard local DX | Reject for MVP; allow later adapter |
| **E. Kafka log as queue** | Partitioned log | Throughput | Wrong abstraction for lease/VT/job product | Reject |

**Selected: C — Postgres is system of record; Redis is hot leasing / ready-index / rate-limit counters.**

**Rationale (binding):**

1. Phase 0 durability decision: *Persist then ACK*; Redis-only and dual-write-async explicitly rejected.  
2. Phase 1: transactional outbox + Job aggregate live in Postgres.  
3. Phase 1 testing standards already name `LeaseStore` Redis/Postgres adapters.  
4. Product needs dashboard truth, attempt history, DLQ inspection — Postgres-shaped.  
5. Claim path needs sub-100ms leasing under concurrency — Redis-shaped.

**Tradeoff accepted:** Engineers must implement **projection + reconcile** so Redis never invents jobs that Postgres does not own.

### 5.3 Consistency model

| Operation | Consistency rule |
|-----------|------------------|
| Enqueue ACK to client | After Postgres TX commit containing Job + outbox (and optionally queue_message row same TX) |
| Redis ready-set insert | **At-least-once** via outbox relay / projector; idempotent by `jobId` |
| Lease | Redis atomic (Lua / WATCH / Redlock-free script): pop eligible → set inflight + VT |
| Ack | Validate lease token → remove inflight → mark Job attempt complete (Jobs UC) → tombstone queue message |
| Nack / requeue | Update attempt + next `availableAt` in Postgres; re-project to Redis |
| Redis empty but PG has ready | Reconciler scans `status=ready AND available_at<=now` and rehydrates |
| Redis has orphan | Lease/ack checks Postgres; drops orphans |

```mermaid
stateDiagram-v2
  [*] --> Scheduled: enqueue delayed
  [*] --> Ready: enqueue immediate
  Scheduled --> Ready: availableAt reached
  Ready --> Inflight: lease
  Inflight --> Ready: nack requeue / VT expiry
  Inflight --> Completed: ack success
  Inflight --> DelayedRetry: nack retry-delay
  DelayedRetry --> Ready: delay elapsed
  Inflight --> DeadLetter: max attempts / poison
  Ready --> DeadLetter: admin / policy
  DeadLetter --> Ready: manual redrive
```

### 5.4 Semantic definitions

| Term | Definition |
|------|------------|
| **Message** | Queue dispatch unit keyed by `jobId` (+ `attempt` for requeues). Payload body lives in Jobs payload store/ref — queue stores refs + headers only. |
| **Lease** | Exclusive right to process a message until `visibilityDeadline`, proven by `leaseToken`. |
| **Visibility timeout (VT)** | Duration after lease during which other workers cannot claim; expiry returns message to Ready (at-least-once). |
| **Ack** | Successful completion of leased work; message leaves Ready/Inflight permanently (job may still retain history). |
| **Nack** | Explicit failure disposition: requeue now, delay, or DLQ. |
| **Priority** | Integer (MVP: 0 default; higher = sooner). Applied **within** tenant fairness window. |
| **Delayed** | `availableAt > now`; not leasable. |
| **Rate limit (per queue)** | Max lease/start rate for a queue key; excess remain Ready. |
| **DLQ** | Logical dead-letter queue per project (or per source queue mapping); terminal until redrive. |

### 5.5 Multi-tenant partitioning (logical)

**Decision: ADR-QL-002 — Logical partitions by `organizationId` / `projectId` / `queueName`; physical shared Redis DB + Postgres schema with mandatory tenant predicates.**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Redis DB per tenant | Strong isolation | Ops explosion; connection limits | Reject MVP |
| Redis Cluster hash tag per org | Scale | Complexity early | Design-for Growth |
| Key prefix + shared cluster | Simple; fair enough | Noisy neighbor risk | **Select MVP** |
| Dedicated Redis per enterprise | Compliance | Cost | Enterprise later |

**Key layout (logical):**

```text
jobinn:{env}:q:{organizationId}:{projectId}:{queueName}:ready     # ZSET score = priorityBucket|availableAt|seq
jobinn:{env}:q:{organizationId}:{projectId}:{queueName}:inflight  # HASH/ZSET by jobId → lease meta
jobinn:{env}:q:{organizationId}:{projectId}:{queueName}:delayed   # ZSET score = availableAt
jobinn:{env}:rl:{organizationId}:{projectId}:{queueName}          # rate-limit bucket
jobinn:{env}:fair:{organizationId}:{projectId}                    # optional fairness token bucket
```

**Fairness:** Claimers rotate across active queues with a per-project concurrency budget (Workers context + Billing entitlements). Never claim “global highest priority” across orgs.

**Isolation rules (PC-07):**

- Every port method requires `TenantScope { organizationId, projectId }`.  
- Redis keys always include tenant segments.  
- Postgres RLS or application-enforced `WHERE organization_id = $1` (Phase 3 decides RLS).  
- Metrics labels include tenant ids carefully (cardinality policy in P2-13).

### 5.6 Interaction with Jobs context (Partnership)

Per Phase 1 architecture rules: Jobs ↔ Queues are a **Partnership**; shared contracts OK; no shared mutable tables owned by both.

| Concern | Owner |
|---------|-------|
| Job identity, status, attempts, payload | Jobs |
| Queue definition (name, concurrency, RL, VT default, DLQ mapping) | Queues |
| Ready/inflight dispatch index | Queues (via QueuePort) |
| Retry policy evaluation | Jobs application policy → produces next `availableAt` + disposition → Queues |
| Lease assignment to worker | Workers + Queues |

Enqueue orchestration (Phase 1 sequence preserved):

1. Identity authorizes.  
2. Billing entitlements port.  
3. Jobs creates Job aggregate.  
4. Queues resolves routing (default queue, priority, VT defaults).  
5. Same TX: persist Job + outbox `jobinn.jobs.job.enqueued.v1` (+ optional `queue_messages` row).  
6. Relay projects into Redis hot index.  
7. API returns `jobId` to SDK (**PC-01** complete from client view).

---

## 6. Folder Structure

Aligned to Phase 1 monorepo (`JOBINN-P1-03`):

```text
packages/
├── domain-queues/
│   └── src/
│       ├── queue-definition.ts
│       ├── queue-name.ts
│       ├── priority.ts
│       ├── visibility-timeout.ts
│       ├── rate-limit-policy.ts
│       ├── dead-letter-policy.ts
│       └── events/
├── application-queues/
│   └── src/
│       ├── ports/
│       │   ├── queue-port.ts              # normative
│       │   ├── queue-definition-repository.ts
│       │   └── rate-limiter-port.ts
│       ├── commands/
│       │   ├── enqueue-message-handler.ts
│       │   ├── lease-messages-handler.ts
│       │   ├── ack-message-handler.ts
│       │   ├── nack-message-handler.ts
│       │   └── extend-visibility-handler.ts
│       ├── policies/
│       │   ├── fairness-policy.ts
│       │   └── poison-message-policy.ts
│       └── queries/
│           ├── get-queue-depth-query.ts
│           └── list-dlq-messages-query.ts
├── infra-queues-postgres/                 # SoR messages + definitions
├── infra-queues-redis/                    # hot lease / ZSET / RL
├── contracts-queues/                      # wire DTOs + integration events
apps/
├── api/                                   # thin HTTP → application-queues / jobs
└── worker/                                # platform claimers / projectors / reconcilers
```

Replaceability: swap `infra-queues-redis` for `infra-queues-streams` or `infra-queues-sqs` without changing `domain-queues` or Jobs domain.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  subgraph Domain["domain-queues"]
    QD[QueueDefinition Aggregate]
    Pri[Priority VO]
    VT[VisibilityTimeout VO]
    RL[RateLimitPolicy VO]
    DLQ[DeadLetterPolicy VO]
  end

  subgraph App["application-queues"]
    QP[QueuePort]
    RLP[RateLimiterPort]
    UC[Command Handlers]
    Fair[FairnessPolicy]
    Poison[PoisonMessagePolicy]
  end

  subgraph Infra["Infrastructure"]
    PG[(Postgres SoR)]
    Redis[(Redis Hot)]
    OTEL[OTEL Metrics]
  end

  UC --> QD
  UC --> QP
  UC --> RLP
  UC --> Fair
  QP --> PG
  QP --> Redis
  UC --> OTEL
```

| Component | Responsibility |
|-----------|----------------|
| `QueueDefinition` | Name, defaults (VT, concurrency, RL, DLQ target), pause flag |
| `QueuePort` | Message lifecycle ops |
| `RateLimiterPort` | Per-queue / per-tenant acquire |
| Projector / Relay | Outbox → Redis |
| Reconciler | PG ↔ Redis heal |
| Delayed Promoter | Moves delayed → ready when due (may share scheduler clock — P2-07) |

---

## 8. Data Flow

### 8.1 Enqueue (immediate)

```mermaid
sequenceDiagram
  participant SDK as SDK jobs.enqueue
  participant API as API Adapter
  participant Jobs as EnqueueJobHandler
  participant PG as Postgres
  participant OB as Outbox
  participant Rel as Queue Projector
  participant RD as Redis Ready ZSET

  SDK->>API: POST /v1/jobs (+ Idempotency-Key)
  API->>Jobs: EnqueueJobCommand
  Jobs->>PG: BEGIN Job + queue_message + outbox
  PG-->>Jobs: COMMIT
  Jobs-->>API: jobId
  API-->>SDK: 201 { id }
  Rel->>OB: claim outbox batch
  Rel->>RD: ZADD ready (idempotent jobId)
  Rel->>OB: mark published
```

### 8.2 Lease → Ack

```mermaid
sequenceDiagram
  participant W as Worker / Claimer
  participant QP as QueuePort
  participant RD as Redis
  participant PG as Postgres
  participant Jobs as Jobs UC

  W->>QP: lease(scope, queue, max, workerId, vt)
  QP->>RD: Lua: fair pick + move to inflight
  RD-->>QP: messages + leaseTokens
  QP-->>W: LeasedMessage[]
  Note over W: execute handler (P2-08)
  W->>Jobs: completeAttempt(jobId, leaseToken, result)
  Jobs->>QP: ack(scope, jobId, leaseToken)
  QP->>RD: remove inflight if token matches
  QP->>PG: mark message acked / tombstone
```

### 8.3 Visibility timeout expiry

```mermaid
sequenceDiagram
  participant Sweeper as VT Sweeper
  participant RD as Redis Inflight
  participant PG as Postgres
  participant Metrics as Metrics

  Sweeper->>RD: ZRANGEBYSCORE inflight by deadline
  loop expired
    Sweeper->>RD: move to ready (increment deliveryCount)
    Sweeper->>PG: record reclaim event
    Sweeper->>Metrics: queue_lease_expired_total
  end
```

### 8.4 DLQ path

Worker or retry policy decides terminal failure → Jobs marks failed → `QueuePort.nack(..., disposition: deadLetter)` → message removed from ready/inflight → inserted into DLQ store (Postgres) + optional Redis DLQ index for ops tools → emit `jobinn.queues.message.dead_lettered.v1`.

---

## 9. Sequence Diagrams

### 9.1 Delayed enqueue

```mermaid
sequenceDiagram
  participant SDK
  participant Jobs
  participant PG
  participant Prom as Delayed Promoter
  participant RD as Redis

  SDK->>Jobs: enqueue({ runAt })
  Jobs->>PG: Job status=scheduled, availableAt=runAt
  Note over Prom: tick or ZSET poll
  Prom->>PG: select due messages
  Prom->>RD: ZADD ready
  Prom->>PG: status=ready
```

### 9.2 Poison message

```mermaid
sequenceDiagram
  participant W as Worker
  participant Pol as PoisonPolicy
  participant QP as QueuePort
  participant DLQ as DLQ Store

  W->>Pol: classify(error, deliveryCount, payloadMeta)
  alt poison or max attempts
    Pol->>QP: nack(deadLetter)
    QP->>DLQ: insert
  else retryable
    Pol->>QP: nack(requeue, nextAvailableAt)
  end
```

---

## 10. Mermaid — Component & Deploy View

```mermaid
flowchart TB
  subgraph ControlPlane["Control Plane (API)"]
    EnqAPI[Enqueue / Admin Queue APIs]
  end

  subgraph DataPlane["Data Plane"]
    ClaimAPI[Claim / Ack / Heartbeat APIs]
    Projector[Outbox Projector]
    Reconciler[Queue Reconciler]
    VTSweep[VT Sweeper]
    DelayProm[Delayed Promoter]
  end

  subgraph Stores["Stores"]
    PG[(Postgres SoR)]
    RD[(Redis Hot)]
  end

  EnqAPI --> PG
  Projector --> PG
  Projector --> RD
  ClaimAPI --> RD
  ClaimAPI --> PG
  Reconciler --> PG
  Reconciler --> RD
  VTSweep --> RD
  DelayProm --> PG
  DelayProm --> RD
```

MVP may colocated Projector/Reconciler/VTSweep/DelayProm inside `apps/worker` platform process; package boundaries remain.

---

## 11. Database (Logical Stores)

> Physical ERD → Phase 3. Logical stores only.

| Store | Engine | Contents | Retention |
|-------|--------|----------|-----------|
| `jobs` | Postgres | Job aggregate SoR | Product retention (≥7d MVP) |
| `queue_definitions` | Postgres | Queue config per project | Until deleted |
| `queue_messages` | Postgres | Dispatch row: jobId, state, availableAt, priority, deliveryCount, lease meta snapshot | Align job retention |
| `queue_dlq_messages` | Postgres | Dead letters + reason + payload ref | Longer optional |
| `outbox_messages` | Postgres | Integration events | Until published + grace |
| Ready / Inflight / Delayed indexes | Redis | Hot sets only | Ephemeral; rebuildable |
| Rate-limit buckets | Redis | Counters / tokens | TTL-bound |
| Idempotency keys | Postgres | Enqueue dedupe | Per API standards window |

**No cross-context FK** from Queues into Identity tables; store org/project IDs as values.

---

## 12. Interfaces

### 12.1 Normative `QueuePort` (documentation sketch)

```ts
// DOCUMENTATION ONLY — not implementation
export interface TenantScope {
  organizationId: string;
  projectId: string;
}

export type NackDisposition =
  | { type: "requeue"; availableAt?: Date }
  | { type: "deadLetter"; reasonCode: string; detail?: string };

export interface EnqueueMessageInput {
  scope: TenantScope;
  queueName: string;
  jobId: string;
  attempt: number;
  availableAt: Date;
  priority: number; // higher = sooner
  payloadRef: string;
  headers?: Record<string, string>;
  idempotencyKey?: string; // usually job-level already applied
}

export interface LeaseRequest {
  scope: TenantScope;
  queueName: string;
  workerId: string;
  maxMessages: number;
  visibilityTimeoutSeconds: number;
}

export interface LeasedMessage {
  jobId: string;
  attempt: number;
  queueName: string;
  leaseToken: string;
  visibilityDeadline: Date;
  priority: number;
  payloadRef: string;
  deliveryCount: number;
  headers: Record<string, string>;
}

export interface QueuePort {
  enqueue(input: EnqueueMessageInput): Promise<void>;
  lease(req: LeaseRequest): Promise<LeasedMessage[]>;
  ack(scope: TenantScope, jobId: string, leaseToken: string): Promise<void>;
  nack(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    disposition: NackDisposition
  ): Promise<void>;
  extendVisibility(
    scope: TenantScope,
    jobId: string,
    leaseToken: string,
    visibilityTimeoutSeconds: number
  ): Promise<{ visibilityDeadline: Date }>;
  /** Admin / Growth */
  pause?(scope: TenantScope, queueName: string): Promise<void>;
  resume?(scope: TenantScope, queueName: string): Promise<void>;
  redriveDlq?(
    scope: TenantScope,
    dlqMessageId: string,
    targetQueueName: string
  ): Promise<void>;
}
```

### 12.2 Related ports

| Port | Purpose |
|------|---------|
| `QueueDefinitionRepository` | CRUD queue config |
| `RateLimiterPort` | `tryAcquire(scope, queueName, cost)` |
| `QueueMetricsPort` | Emit depth/age (or use OTEL directly in infra) |
| `ClockPort` | Testable time (Phase 1) |

### 12.3 DI / replaceability

Composition root wires:

- `PostgresQueuePort` decorating / coordinating `RedisLeaseStore` **or**  
- Single facade `HybridQueuePort` implementing `QueuePort`.

Domain never imports `ioredis` / `pg`.

---

## 13. API Design

Public HTTP remains Jobs-centric (**PC-01**). Queue admin is secondary.

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/v1/jobs` | Enqueue (creates job + queue message) |
| `GET` | `/v1/queues` | List queue definitions + depths |
| `POST` | `/v1/queues` | Create named queue |
| `PATCH` | `/v1/queues/{name}` | Update VT/RL/concurrency/pause |
| `GET` | `/v1/queues/{name}/stats` | Depth, inflight, delayed, DLQ count |
| `GET` | `/v1/queues/{name}/dlq` | List DLQ (cursor pagination) |
| `POST` | `/v1/queues/{name}/dlq/{id}/redrive` | Redrive |
| `POST` | `/v1/workers/claims` | Lease batch (worker auth) — may live under `/v1/jobs:claim` |

Follow Phase 1 API standards: Problem+JSON, `Idempotency-Key` on create job, cursor pagination, rate-limit headers, `X-Request-Id`, OpenAPI SoT.

**Internal-only:** projector health, reconciler triggers — not public.

---

## 14. Events

| Event type | When | Consumers |
|------------|------|-----------|
| `jobinn.jobs.job.enqueued.v1` | Job accepted | Queue projector, Obs, Billing |
| `jobinn.queues.message.ready.v1` | Entered ready (optional) | Metrics |
| `jobinn.queues.message.leased.v1` | Lease granted | Obs |
| `jobinn.queues.message.acked.v1` | Ack | Obs |
| `jobinn.queues.message.nacked.v1` | Nack | Obs, Alerts |
| `jobinn.queues.message.dead_lettered.v1` | DLQ | Alerts, Dashboard projections |
| `jobinn.queues.message.reclaimed.v1` | VT expiry reclaim | Obs, reliability |
| `jobinn.queues.queue.paused.v1` | Pause | Workers |

All critical publishes via **transactional outbox** (Phase 1 AR-R05).

---

## 15. Security

| Concern | Control |
|---------|---------|
| Tenant isolation | Scope required; key prefixes; query predicates |
| Worker auth | Project-scoped worker keys / tokens (prefer separate from enqueue keys — metrics note) |
| Lease token | Unguessable; bound to jobId+attempt+worker; single use for ack/nack |
| Payload | Queue stores refs only; encrypt payload at rest in Jobs store |
| Admin pause/redrive | RBAC Owner/Member (+ future roles) |
| Redis | Auth, TLS in transit, no public exposure |
| Abuse | Per-tenant enqueue RL + per-queue lease RL |

PC-07: no cross-tenant depth APIs; enumerate only within authz project.

---

## 16. Performance

| Path | Strategy |
|------|----------|
| Enqueue | Single PG TX; async project to Redis (client does not wait for Redis) |
| Lease | Redis Lua O(log N); batch lease; avoid PG on hot path except sampling |
| Ack | Redis first (token check) then async/sync PG finalize — **prefer sync PG for attempt integrity** within Jobs UC TX |
| Depth metrics | Cached counters + periodic PG truth |
| Hot partitions | Shard Redis by hash tag `{organizationId}` when Growth requires |
| Backpressure | Lease returns empty when RL exhausted; workers backoff with jitter |

**SLOs (architecture budgets):** enqueue ACK dominated by PG; lease Redis p99 ≤ 20–50 ms regional; reconciler lag alert > 30s.

---

## 17. Testing

| Layer | What |
|-------|------|
| Domain | Priority compare, VT math, DLQ policy pure tests |
| Application | Fake `QueuePort`; fairness policy unit tests |
| Integration | Testcontainers Postgres + Redis; lease exclusivity; VT expiry; crash between PG commit and Redis project; reconciler heal |
| Contract | OpenAPI for queue admin + claim |
| Chaos | Kill Redis mid-inflight; verify no job loss; duplicate outbox publish idempotent |
| Multi-tenant | Property test: lease never returns foreign tenant jobId |
| Perf | Claim throughput bench per Phase 9 |

Phase 1 testing standards: adapters touching Postgres/Redis **must** have integration tests.

---

## 18. Future Expansion

| Expansion | How port survives |
|-----------|-------------------|
| Redis Streams primary hot path | New infra adapter; still project from PG SoR or dual-write carefully |
| SQS / PubSub per enterprise | `QueuePort` → SQS; PG remains job SoR |
| Weighted fair queueing | FairnessPolicy swap |
| Priority lanes | Multiple ZSETs per QoS class |
| Pause/drain | Already stubbed on port |
| Multi-region | Partition by region in keys; P2-15 |
| Exactly-once claim | Not promised; lease fencing tokens + idempotent handlers |

### Migration path (binding narrative)

```text
MVP:     HybridQueuePort (Postgres SoR + Redis ZSET lease)
Growth:  Add Streams or sharded Redis; optional SKIP LOCKED fallback mode
Ent:     Customer-region brokers behind QueuePort; still Jobs SoR in Jobinn PG (or BYO later RFC)
```

**Never** migrate by making Redis the only copy of accepted jobs without an RFC that revises Phase 0 durability.

---

## 19. Implementation Order

1. **Ports + fakes** in `application-queues` / `application-jobs` (Phase 12).  
2. **Postgres** `queue_messages` + definitions + outbox.  
3. **Enqueue path** same TX as Job; API ACK.  
4. **Redis projector** idempotent ready ZSET.  
5. **Lease Lua + ack/nack + VT sweeper**.  
6. **Delayed promoter** (shared clock with scheduler later).  
7. **Rate limiter** per queue.  
8. **DLQ + redrive API**.  
9. **Reconciler + runbooks**.  
10. **Admin stats APIs** for dashboard.  
11. Growth: pause/drain, Streams adapter spike.

---

## 20. Review Checklist

- [x] ADR-QL-001 (Postgres SoR + Redis hot) accepted; Redis-primary rejected for MVP  
- [x] ADR-QL-002 logical tenant partitioning accepted  
- [x] `QueuePort` covers enqueue, lease, ack, nack, extend VT, DLQ dispositions  
- [x] Priority, delayed, per-queue rate limit specified  
- [x] Outbox projection + reconciler failure modes documented  
- [x] PC-01 enqueue path cites Phase 1 sequence (Identity → Billing → Job → Queue)  
- [x] PC-07 tenant isolation on keys and APIs  
- [x] Mermaid: architecture, states, enqueue, lease, VT, DLQ  
- [x] Logical stores listed; physical deferred to Phase 3  
- [x] Metrics events listed for P2-13  
- [x] Migration path to Streams/SQS does not abandon Job SoR  
- [x] No application code in this phase  
- [x] Implementation order staged for MVP vs Growth  
- [x] Cross-links to P2-07 / P2-08 consistent with lease model  

---

## 21. Decisions Summary (quick index)

| ADR | Decision |
|-----|----------|
| ADR-QL-001 | **Postgres system of record + Redis hot leasing** |
| ADR-QL-002 | **Shared Redis/PG with logical tenant key partitioning** |
| ADR-QL-003 | **At-least-once delivery; idempotent consumers** (no exactly-once queue claim) |
| ADR-QL-004 | **Queue as dispatch index; Jobs aggregate owns lifecycle** |
| ADR-QL-005 | **Public DX remains `jobs.enqueue`; queue admin secondary** |

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Enqueue-centric DX; queue invisible to happy path |
| PC-02 | Queues, priority, rate limits pillars |
| PC-07 | Multi-tenant isolation |
| Phase 0 MVP | Persist-then-ACK; DLQ; delayed; priority; lease |
| Phase 1 AR | Outbox; Queues context; Partnership with Jobs |
| Phase 1 FS | `infra-jobs-redis` / queue adapter packages |
| Phase 1 API | `/v1` resources, idempotency, Problem+JSON |
