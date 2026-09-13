# Service Communication — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P2-04` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft complete — awaiting architecture review greens |
| **Owner** | Principal Software Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-system-architecture-overview.md`](./01-system-architecture-overview.md), [`02-control-plane.md`](./02-control-plane.md), [`03-data-plane.md`](./03-data-plane.md), `JOBORC-P1-04` outbox/EDA, `JOBORC-P1-09` API |
| **Blocks** | Phase 3 outbox/idempotency store shapes; Phase 4 relay implementation; Phase 8 bus ops |
| **Quality bar** | Stripe webhook reliability · Temporal signals · Cloudflare Queues pragmatism · Kafka-grade future ports |

---

## 1. Purpose

This document freezes **how JobOrc services communicate**: synchronous HTTPS/REST versus asynchronous integration events plus transactional outbox; the **MVP message fabric ADR**; resilience patterns (timeouts, retries, circuit breakers, idempotency); and replaceability via DI ports.

**MVP recommendation (selected below):** **Postgres transactional outbox** (+ optional `LISTEN/NOTIFY` wakeups) for durable cross-context facts, and **Redis** for lease/queue hot-path signaling — not Kafka/NATS day one.

This preserves PC-01 durability (`await jobs.enqueue(...)` ACK only after commit) and PC-07 isolation (no dual-write hope).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SC-G1 | No dual-write critical facts | Outbox used for job/billing/identity critical events |
| SC-G2 | Sync path clear for user/SDK latency | Enqueue stays request/response |
| SC-G3 | Async path clear for fan-out | Metrics, cache bust, dispatch signals |
| SC-G4 | Bus technology explicit with tradeoffs | ADR table; ports allow swap |
| SC-G5 | Resilience defaults documented | Timeouts/retries/CB/idempotency |
| SC-G6 | At-least-once + consumer idempotency assumed | Everywhere |

---

## 3. Scope

### 3.1 In scope

- Sync vs async decision matrix
- Integration event shape and versioning
- Outbox + relay design
- MVP bus ADR: Postgres LISTEN/NOTIFY + outbox poller vs Redis Streams vs NATS vs Kafka
- Redis role for hot path (coherent with P2-03)
- Circuit breakers, timeouts, retries, idempotency
- Internal vs public communication
- Sequence diagrams

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact outbox table DDL | Phase 3 |
| AsyncAPI full catalog freeze | Phase 4 |
| Multi-region bus routing | P2-15 |
| Service mesh (Istio) | Not MVP |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| SC-R01 | Critical state changes publish via transactional outbox | P0 |
| SC-R02 | Public clients use HTTPS `/v1` only | P0 |
| SC-R03 | Consumers are idempotent on event `id` / aggregate version | P0 |
| SC-R04 | Hot-path claim does not require Kafka | P0 |
| SC-R05 | Relay crashes safe (at-least-once publish) | P0 |
| SC-R06 | Timeouts on all egress calls (Stripe, email, OTel) | P0 |
| SC-R07 | `Idempotency-Key` honored on enqueue HTTP | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| SC-NFR01 | Outbox publish lag p99 | Seconds under normal; alert on backlog |
| SC-NFR02 | Enqueue not blocked on bus fan-out | ACK after PG commit only |
| SC-NFR03 | Replaceable `MessageBusPort` | Kafka/NATS later without domain change |
| SC-NFR04 | Trace propagation | W3C `traceparent` on HTTP; trace_id in events |

---

## 5. Architecture

### 5.1 Sync vs async matrix

| Interaction | Mode | Why |
|-------------|------|-----|
| SDK → enqueue | **Sync REST** | Developer awaits handle (PC-01) |
| Dashboard → list jobs | **Sync REST** | Interactive UX |
| API → EntitlementPort (in-process) | **Sync port** | Same deployable; later HTTP if split |
| Job enqueued → Redis ready | **Async** via outbox relay | Must not risk undurable ACK |
| Job enqueued → billing usage | **Async** event | Decouple commercial system |
| API key revoked → auth cache | **Async** event (+ sync revoke write) | Propagation |
| Worker → complete job | **Sync** to PG (worker local use case) | Strong state transition |
| API → Stripe | **Sync egress** with timeout/CB | External |
| Scheduler tick → ready | **Async internal** loop | Periodic |

### 5.2 ADR — MVP message fabric

#### Candidates

| Option | Summary |
|--------|---------|
| **A. Postgres outbox poller (+ optional LISTEN/NOTIFY)** | Relay polls `outbox` / wakes on NOTIFY; publishes to handlers or Redis |
| **B. Redis Streams as integration bus** | XADD from relay; consumer groups |
| **C. NATS JetStream** | Lightweight broker |
| **D. Kafka / MSK** | Log-based bus |
| **E. Dual-write to broker in request** | Publish inside handler without outbox |

#### Tradeoff table

| Option | Pros | Cons | MVP fit |
|--------|------|------|---------|
| A Outbox + PG notify/poll | Durability tied to SoR; minimal new infra; proven | Poll lag if mis-tuned; NOTIFY not cross-pool reliable alone | **Strong** |
| B Redis Streams bus | Fast; consumer groups | Redis as bus + queue blurs roles; retention/ops | **Partial** — use Redis for **hot path**, not sole durable bus |
| C NATS | Great DX; JetStream durable | New cluster; team skill | Defer |
| D Kafka | Scale/ecosystem | Cost/ops; overkill MVP | Defer; port later |
| E Dual-write | Simple code | Lost events on crash — **unacceptable** | **Reject** |

#### Selected architecture (coherent choice)

**Select: Postgres transactional outbox + poller (LISTEN/NOTIFY as optimization) for durable integration events; Redis for lease/queue hot-path signals and rate limits.**

Composition:

```text
Use case TX:
  write aggregate
  write outbox row (integration event)
commit

OutboxRelay:
  claim unpublished rows (FOR UPDATE SKIP LOCKED)
  dispatch:
    - always: handlers (metrics, cache invalidation) idempotent
    - data plane: MessageBusPort → Redis ready/signal adapter
  mark published / dead-letter outbox row after N fails
```

| Alternative packaging | Decision |
|-----------------------|----------|
| LISTEN/NOTIFY only without poller | **Reject** — missed notifies under pool disconnect |
| Poller only without NOTIFY | **Acceptable**; NOTIFY optional acceleration |
| Redis Streams as durable SoT for jobs | **Reject** — PG remains SoR |
| Kafka day 1 | **Reject**; implement `KafkaMessageBusAdapter` when scale demands |

**Rationale:** Matches Stripe-like outbox discipline, Temporal-like durable intent, Cloudflare-like pragmatic Redis hot path, without Kafka tax before product-market fit.

### 5.3 Logical communication diagram

```mermaid
flowchart TB
  SDK[SDK / CLI] -->|HTTPS /v1 sync| GW[Gateway]
  GW --> API[apps/api]
  API -->|TX| PG[(Postgres + outbox)]
  API -->|lease/rate| RD[(Redis)]
  Relay[Outbox Relay in worker] -->|poll/NOTIFY| PG
  Relay -->|signal ready| RD
  Relay -->|in-process handlers| H[Idempotent consumers]
  WRK[Worker] -->|claim| RD
  WRK -->|state| PG
  API -->|HTTPS timeout/CB| Stripe
  API -->|OTLP| OTel
```

---

## 6. Folder Structure

```text
packages/
  contracts-jobs/events/          # versioned event types
  contracts-identity/events/
  contracts-billing/events/
  application-*/ports/
    message-bus.ts
    outbox.ts
    http-egress.ts
  infra-outbox-postgres/
  infra-bus-redis/                # hot-path adapter
  infra-bus-kafka/                # future stub reserved in docs
  infra-resilience/               # timeout, retry, circuit breaker wrappers

apps/worker/src/relays/outbox-relay.ts
apps/api/src/...                  # sync HTTP only at edge of app
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  UC[Use Case] --> OB[(Outbox Port)]
  UC --> Repo[Repository]
  Relay[Outbox Relay] --> OB
  Relay --> Bus[MessageBusPort]
  Relay --> Cons[Event Handlers]
  Bus --> RedisAdapter
  Bus -.-> KafkaAdapter
  Egress[Stripe Client] --> CB[Circuit Breaker]
  CB --> TO[Timeout]
  TO --> Retry[Retry Policy]
```

| Component | Role |
|-----------|------|
| `OutboxPort` | Append message in caller’s TX |
| `OutboxRelay` | Publish with claiming |
| `MessageBusPort` | Transport abstraction |
| `EventHandler` | Idempotent consumer |
| `ResiliencePipeline` | timeout → retry → CB for egress |
| `IdempotencyStore` | HTTP Idempotency-Key |

---

## 8. Data Flow

### 8.1 Outbox lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending: insert in TX
  pending --> publishing: relay claim
  publishing --> published: success
  publishing --> pending: retryable fail
  publishing --> poisoned: max attempts
  published --> [*]
  poisoned --> [*]
```

### 8.2 Sync enqueue vs async dispatch

```text
Client latency budget includes: gateway + auth + validation + entitlement + PG TX
Client latency budget EXCLUDES: Redis signal, metrics fan-out, Stripe usage, email
```

---

## 9. Sequence Diagrams

### 9.1 Outbox + Redis signal (canonical)

```mermaid
sequenceDiagram
  participant UC as EnqueueJobHandler
  participant PG as Postgres
  participant Rel as OutboxRelay
  participant Bus as MessageBusPort
  participant RD as Redis
  participant W as Worker

  UC->>PG: BEGIN write job + outbox
  UC->>PG: COMMIT
  UC-->>UC: return jobId to HTTP
  Rel->>PG: SKIP LOCKED claim outbox
  Rel->>Bus: publish job.enqueued
  Bus->>RD: signal ready(queue, jobId)
  Rel->>PG: mark published
  W->>RD: claim lease
```

### 9.2 Egress with circuit breaker (Stripe)

```mermaid
sequenceDiagram
  participant Bill as Billing UC
  participant CB as CircuitBreaker
  participant Stripe

  Bill->>CB: createCustomerPortal
  alt circuit closed
    CB->>Stripe: HTTPS timeout=3s
    Stripe-->>CB: 200
    CB-->>Bill: ok
  else circuit open
    CB-->>Bill: JOBORC-UPSTREAM-UNAVAILABLE
  end
```

### 9.3 Idempotent consumer

```mermaid
sequenceDiagram
  participant Rel as Relay
  participant H as UsageHandler
  participant Store as HandlerIdempotency

  Rel->>H: event id=E1
  H->>Store: seen(E1)?
  alt no
    H->>H: apply
    H->>Store: record(E1)
  else yes
    H-->>Rel: ack no-op
  end
```

---

## 10. Mermaid Diagrams

### 10.1 Sync vs async boundary

```mermaid
flowchart LR
  subgraph Sync["Request thread"]
    HTTP[HTTP] --> Auth --> Val --> Ent --> TX[PG TX]
  end
  subgraph Async["Background"]
    Relay --> Handlers
    Relay --> Redis
    Tick --> Redis
  end
  TX --> Relay
```

### 10.2 Future Kafka swap

```mermaid
flowchart LR
  Relay --> Port[MessageBusPort]
  Port --> R[RedisAdapter MVP]
  Port --> K[KafkaAdapter Future]
```

---

## 11. Database (high-level stores)

| Store | Communication role |
|-------|--------------------|
| Postgres `outbox` | Durable pending integration events |
| Postgres aggregates | Source of truth |
| Redis | Hot-path signals, leases, rate — **not** long-term event archive |
| Optional event archive | Later analytics — not MVP SoT |

Phase 3 defines outbox columns (id, type, payload, headers, created_at, published_at, attempts). Architecture requires **unique event id** and **ordering key** (`aggregateId`).

---

## 12. Interfaces

```ts
interface OutboxMessage {
  id: string;                 // ULID/UUIDv7
  type: string;               // joborc.jobs.job.enqueued.v1
  aggregateType: string;
  aggregateId: string;
  occurredAt: string;         // ISO
  payload: unknown;           // versioned schema
  headers: {
    traceparent?: string;
    organizationId: string;
    projectId?: string;
    contentType: 'application/json';
  };
}

interface OutboxPort {
  append(tx: Tx, message: OutboxMessage): Promise<void>;
}

interface MessageBusPort {
  publish(message: OutboxMessage): Promise<void>;
  // MVP Redis adapter interprets known types → queue signals
}

interface EventHandler {
  type: string;
  handle(message: OutboxMessage): Promise<void>; // idempotent
}

interface ResilienceOptions {
  timeoutMs: number;
  maxRetries: number;
  backoff: 'exp_jitter';
  circuitBreaker: { failureRate: number; openMs: number };
}
```

---

## 13. API Design (boundary)

Public communication remains REST `/v1` (OpenAPI SoT). This doc does **not** introduce public WebSocket bus for MVP.

Internal worker protocol may be HTTP under `/v1` or private routes — still versioned; still Problem+JSON for errors.

Webhooks outbound (customer) follow `JOBORC-P1-09` signature rules when introduced; publish via outbox too.

---

## 14. Events

### 14.1 Naming & versioning

```text
joborc.<context>.<entity>.<verb>.vN
```

Breaking payload changes → `vN+1` with dual-publish window policy (Phase 4).

### 14.2 Delivery semantics

| Guarantee | Stance |
|-----------|--------|
| Producer → outbox | Exactly once per TX commit |
| Outbox → bus/handlers | At least once |
| Handlers | Idempotent |
| Ordering | Per `aggregateId` best-effort |

### 14.3 Domain vs integration

Domain events stay in-process unless mapped to integration in application layer (`JOBORC-P1-04`).

---

## 15. Security

| Topic | Rule |
|-------|------|
| Event payloads | Minimize PII; prefer refs over raw secrets |
| Redis | AUTH + TLS in cloud; network private |
| Postgres | Private network; least privilege roles |
| Egress | No unconstrained SSRF; allowlisted Stripe/email hosts |
| Auth between api/worker | Private network; optional mTLS later |
| Tenant | Events always carry organizationId; consumers re-check |

---

## 16. Performance

| Knob | Guidance |
|------|----------|
| Outbox batch size | Tunable; start 50–200 |
| Poll interval | 100–500ms + NOTIFY |
| Redis publish | Pipelined |
| Handler concurrency | Bounded; per-type limits |
| Poison messages | Isolate; alert; do not block queue forever |

Enqueue p99 must remain independent of handler slowness — **architectural invariant**.

---

## 17. Testing

| Test | Purpose |
|------|---------|
| Crash after commit before publish | Relay eventually delivers |
| Crash after publish before mark | Duplicate delivery → idempotent handler |
| NOTIFY loss | Poller still drains |
| Circuit open on Stripe | Billing path fails closed/ gracefully as designed |
| Idempotency-Key replay | Same resource |
| Bus adapter swap test | Contract tests against `MessageBusPort` fake |

---

## 18. Future Expansion

| Expansion | Approach |
|-----------|----------|
| Kafka | New adapter; relay dual-write period optional |
| NATS | Adapter |
| CDC (Debezium) | Alternative outbox drain — Phase later |
| Customer webhooks | Outbox → signed HTTP egress pipeline |
| Multi-region | Region-local outbox; no cross-region Redis |

---

## 19. Implementation Order

1. `OutboxPort` + Postgres adapter + mark published.
2. Relay loop with `SKIP LOCKED`.
3. Redis `MessageBusPort` adapter for `job.enqueued`.
4. Idempotent handlers (auth cache, metrics).
5. Optional LISTEN/NOTIFY wakeup.
6. Resilience wrappers for Stripe/email.
7. Metrics on outbox lag.
8. Reserve Kafka adapter interface tests.

---

## 20. Review Checklist

- [x] Purpose covers sync/async + MVP bus ADR
- [x] Goals include no dual-write
- [x] Scope excludes mesh/DDL
- [x] Requirements mandate outbox + idempotent consumers
- [x] ADR table compares PG/Redis/NATS/Kafka/dual-write
- [x] Selected: outbox + Redis hot path recorded
- [x] Folder structure includes ports/adapters
- [x] Component hierarchy includes resilience
- [x] Data flow state machine for outbox
- [x] Sequences for relay, CB, idempotent consumer
- [x] Mermaid future Kafka swap present
- [x] Database high-level outbox role only
- [x] Interfaces pseudocode complete
- [x] API boundary remains `/v1` REST
- [x] Events naming/versioning defined
- [x] Security tenant + PII minimization
- [x] Performance invariant: handlers off request path
- [x] Testing covers duplicate delivery
- [x] Future expansion ports clear
- [x] Implementation order incremental
- [x] Phase 0/1 citations present

---

## 21. Deep Dive — Why LISTEN/NOTIFY is an optimization, not a bus

Postgres `NOTIFY` is process wake-up, not a durable log. Under connection storms or poolers (PgBouncer transaction pooling), notifications can be missed or mis-associated. Therefore:

1. **Poller is source of correctness.**
2. NOTIFY only reduces mean lag.
3. Redis is not fed directly from the request thread.

This is the difference between “demo realtime” and Stripe/Temporal-grade reliability.

### 21.1 Circuit breakers vs job retries

Circuit breakers protect **JobOrc egress** to third parties. Job **handler** retries are data-plane RetryEngine concerns. Do not open a CB that drops customer jobs silently.

### 21.2 Timeout policy defaults (config-driven)

| Egress | timeoutMs start | retries |
|--------|-----------------|---------|
| Stripe | 3000–5000 | 2 exp jitter |
| Email | 3000 | 2 |
| OTLP | 1000 | 0–1 (never block enqueue) |
| Object storage | 5000 | 2 |

All configurable; never hardcoded in domain.

### 21.3 Idempotency layers

1. **HTTP Idempotency-Key** — create job once.
2. **Outbox event id** — publish once logically (mark published).
3. **Handler idempotency store** — apply once.
4. **Job handler guidance** — customer side effects.

Architecture documents all four so Phase 7 SDK can explain them.

### 21.4 In-process vs network ports

MVP `EntitlementPort` is in-process. Communication doc still treats it as a **port** so splitting control-api later becomes HTTP with the same resilience wrappers.

### 21.5 Backpressure propagation

If Redis signal fails repeatedly, outbox rows remain pending → lag metric → autoscale relay / alert. Enqueue continues until PG itself is unhealthy — then fail 503. Prefer explicit failure to lying ACK.

---



---

## 22. Detailed ADR Addendum — Redis Streams vs Lists for Hot Path

Within the selected “Redis hot path,” claim structure still needs a sub-decision:

| Structure | Pros | Cons | MVP lean |
|-----------|------|------|----------|
| Lists `LPUSH/BRPOP` | Simple; low latency | Weaker consumer-group semantics | **OK for single consumer pattern per worker loop** |
| Streams `XADD/XREADGROUP` | Consumer groups; replay | Complexity; retention mgmt | **Preferred if multiple relay/worker coordination needs ACK** |
| Sorted sets delayed + lists ready | Natural delays | Two structures | **Select for delayed retries** |

**Decision lean:** Delayed ZSET + per-queue ready list/stream behind `QueuePort`. Exact Redis commands are adapter details; domain sees ports only. P2-06 freezes command-level design.

---

## 23. Outbox Poison Message Policy

| Stage | Action |
|-------|--------|
| Attempt 1–N retryable | Exponential backoff on relay |
| Exceed max | Mark `poisoned`; alert; continue other rows |
| Replay | Ops tool re-queues poisoned → pending after fix |

Poisoned outbox must **not** block the head-of-line for unrelated aggregates. Claiming uses `SKIP LOCKED` unordered batches with optional aggregate affinity later.

---

## 24. Cross-Context Sync Calls (rare)

Allowed sync cross-context only via **ports in-process** in MVP. If split to network later:

| Rule | Value |
|------|-------|
| Timeout | Hard required |
| Retry | Only idempotent GETs by default |
| CB | Required |
| Auth | Service identity |
| Payload | contracts-* DTOs only |

Enqueue path may sync-call EntitlementPort; it must not sync-call Billing Stripe.

---

## 25. Correlation & Causation

| Field | Source |
|-------|--------|
| `traceparent` | Incoming HTTP or generated |
| `request_id` | Gateway/app |
| `event.id` | Outbox ULID |
| `causation_id` | Optional parent event id |
| `correlation_id` | Often request_id or jobId |

Workers continue traces from job headers stamped at enqueue when present.

---

## 26. Load Shedding Matrix

| Layer | Mechanism |
|-------|-----------|
| Edge | IP RL |
| App enqueue | Project RL |
| Outbox | Max in-flight publishes |
| Redis | maxmemory policy **not** `allkeys-lru` for lease keys — prefer volatile or dedicated instance |
| Worker | concurrency cap |

Misconfigured Redis eviction that drops leases causes duplicate execution — document as P0 config hazard.

---

## 27. Comparison Anchors

| System | Lesson applied |
|--------|----------------|
| Stripe | Webhook at-least-once + idempotent receivers |
| Temporal | Durable intent before side effects |
| Cloudflare Queues | Pragmatic managed buffering inspiration (we own Redis adapter) |
| Kafka ecosystems | Port shape ready; ops deferred |

---

## 28. Extended Review Checklist

- [x] Redis structure lean (ZSET+list/stream) accepted
- [x] Poison outbox policy accepted
- [x] Sync port networkization rules accepted
- [x] Correlation field list accepted
- [x] Redis eviction hazard called out in runbooks
- [x] Load shedding matrix approved



---

## 29. Event Payload Size & Schema Evolution

| Rule | Detail |
|------|--------|
| Prefer IDs over blobs | `jobId`, `projectId`, `errorCode` |
| Max event payload | Configurable; large job payloads stay in Job store/object ref |
| Additive fields | Allowed on same `vN` if consumers ignore unknown |
| Renames/removals | New `vN+1`; dual publish window |
| Consumer registry | Phase 4 lists handlers per type |

### 29.1 Example integration event (contract sketch)

```json
{
  "id": "01J…",
  "type": "joborc.jobs.job.enqueued.v1",
  "aggregateType": "job",
  "aggregateId": "job_…",
  "occurredAt": "2026-09-09T10:00:00.000Z",
  "headers": {
    "organizationId": "org_…",
    "projectId": "proj_…",
    "traceparent": "00-…"
  },
  "payload": {
    "queueName": "default",
    "jobType": "email.send",
    "idempotencyKey": "…",
    "entitlementVersion": 42
  }
}
```

No raw email body in the event.

---

## 30. Relay Deployment Options

| Option | Pros | Cons | MVP |
|--------|------|------|-----|
| Relay inside `apps/worker` | One deployable | Competes with execute CPU | **Select** with separate concurrency pools |
| Dedicated `apps/relay` | Isolation | More ops | Growth |
| Serverless cron drain | Simple | Cold starts; dual-write risks | Reject as primary |

Thread/pool isolation: relay and claim loops must not share a single-threaded event queue that starves either.

---

## 31. Testing Matrix Expanded

| Scenario | Layer |
|----------|-------|
| LISTEN delivered | Integration |
| LISTEN missed, poll recovers | Integration |
| Handler throws | Relay retries; not mark published |
| Handler succeeds, mark published fails | Duplicate → idempotent |
| Kafka adapter fake | Unit contract |
| Trace header propagation enqueue→event→worker | E2E |



---

## 32. Naming Alignment with JOBORC-* Errors on Async Paths

Async handlers should map failures to stable codes when surfacing to ops UI:

| Situation | Code sketch |
|-----------|-------------|
| Handler idempotency store down | `JOBORC-INFRA-IDEMPOTENCY` |
| Bus publish timeout | `JOBORC-INFRA-BUS` |
| Poison outbox | `JOBORC-OUTBOX-POISON` |

Public SDK does not see relay errors directly; enqueue already succeeded. Support dashboards may.

---

## 33. Summary Decision Box (copy for RFCs)

> **MVP communication:** Synchronous HTTPS `/v1` for user/SDK intent; transactional Postgres outbox (+ poller, optional LISTEN/NOTIFY) for durable integration events; Redis adapters for queue ready/lease/rate hot path; Kafka/NATS deferred behind `MessageBusPort`. All egress wrapped with timeout/retry/circuit breaker. At-least-once + idempotent consumers everywhere.

**End of JOBORC-P2-04**
