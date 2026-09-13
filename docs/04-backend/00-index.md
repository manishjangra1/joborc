# Phase 4 — Backend Services (Index)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-00` |
| **Phase** | 4 — Backend Services |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Staff Backend Engineer / Principal Architect |
| **Last updated** | 2026-09-09 |
| **Quality bar** | Stripe service rigor · Temporal durability · Trigger.dev DX · Clean Architecture law |
| **Depends on** | Phase 0 Product; Phase 1 Engineering (`JOBORC-P1-*`); Phase 2 Architecture (`JOBORC-P2-*`); Phase 3 Database (`JOBORC-P3-*`) — **Complete / Approved** |
| **Blocks** | Phase 5 Frontend / Phase 6 Dashboard data contracts; Phase 7 SDK freeze (`await jobs.enqueue`); Phase 8 DevOps deployables; Phase 12 implementation prompts |

---

## 1. Purpose

Phase 4 establishes the **service specification truth** for JobOrc: one complete engineering pack per backend bounded context so implementers never invent OpenAPI paths, repository ports, outbox event names, retry authority, or Clean Architecture layering.

This index answers:

1. **Which** of the thirteen catalogued services are MVP versus deferred.
2. **How** cross-service collaboration works (sync `/v1` HTTPS + transactional outbox integration events; Redis leases/ready indexes — never Redis as SoR).
3. **What** Wave A (this authorization) delivers: `queue-service`, `scheduler`, `worker-runtime`, `workflow-engine` (POST-MVP designed; MVP stub).
4. **When** Phase 5/7 may consume contracts (exit criteria below).

**Documentation-only constraint:** Interfaces, OpenAPI sketches, repository ports, and Mermaid sequences are **contracts**, not application packages. No TypeScript services, no runnable migrations, no Docker compose as SoT. Phase 12 scaffolds code from these specs.

Without Phase 4, Phase 7 invents SDK verbs that fight PC-01; Phase 5 invents BFF shapes that fight P3 columns; workers invent claim semantics that fight P2-06/P2-08. Phase 4 is the anti-fragmentation layer for **service behavior**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G4-1 | Catalog all 13 services with MVP/deferred posture | Table below authoritative; README folders match |
| G4-2 | Freeze Wave A data-plane service packs | queue / scheduler / worker-runtime / workflow-engine complete |
| G4-3 | Preserve Phase 1–3 law without reinterpretation | Every pack cites CA, `JOBORC-*`, OpenAPI `/v1`, Idempotency-Key, UUIDv7, `organization_id`/`project_id`, P3 tables |
| G4-4 | Unify event bus conventions | Envelope + naming + outbox drain rules identical across services |
| G4-5 | Zero business logic in controllers | Controllers → use-cases → domain; DI ports only |
| G4-6 | Unblock Phase 5/7 with frozen public contracts for Wave A | Exit checklist green for Wave A; control-plane packs tracked separately |
| G4-7 | Workflow engine fully designed without MVP tax | Stub/no writers in MVP; Growth enables without rewrite |

---

## 3. Scope

### 3.1 In scope (Phase 4 overall)

| Area | Deliverable | Path |
|------|-------------|------|
| Phase index | This document | `00-index.md` |
| Gate summary | Short status | [`README.md`](./README.md) |
| Queue service | Enqueue, list, cancel, replay, queue CRUD, DLQ | `queue-service/` |
| Scheduler | Cron/one-shot/delayed clock; fire → enqueue ACL | `scheduler/` |
| Worker runtime | Pull claim/heartbeat/complete; HTTP delivery | `worker-runtime/` |
| Workflow engine | Durable steps, fan-out, compensation (POST-MVP) | `workflow-engine/` |
| Auth | AuthN sessions/tokens | `auth/` |
| Organizations | Orgs, members, invitations, projects | `organizations/` |
| API keys | Key lifecycle, scopes, rotation | `api-keys/` |
| Secrets | Secret storage & injection | `secrets/` |
| Billing | Plans, metering, invoices | `billing/` |
| Notifications | Alerts, webhooks, email | `notifications/` |
| Metrics | Aggregation, export | `metrics/` |
| Search | Job/log search | `search/` |
| Storage | Payloads, artifacts, retention | `storage/` |

### 3.2 This authorization pack (Wave A — 2026-09-09)

| Service | Status in pack | Notes |
|---------|----------------|-------|
| `queue-service` | **Full MVP spec** | Primary PC-01 surface |
| `scheduler` | **Full design; MVP ships delayed clock + gated cron** | Matches P0/P2-07/P3-05 |
| `worker-runtime` | **Full MVP spec** | Pull + optional HTTP delivery |
| `workflow-engine` | **Full POST-MVP design; MVP stub/no writers** | Cite deferred; no runtime writers |

Control-plane and support services (`auth` … `storage`) remain folder stubs until a subsequent Phase 4 authorization wave. Their **names and MVP posture** are frozen in §5 so Wave A does not invent competing ownership.

### 3.3 Explicitly out of scope

| Topic | Owning phase | Why deferred |
|-------|--------------|--------------|
| Dashboard pixels / design system | Phases 5–6 | Consumes `/v1` only |
| Public SDK method freeze | Phase 7 | Needs this OpenAPI |
| Runnable app packages / migrations | Phase 12 / 8 | Docs are SoT |
| Kafka/NATS as day-1 bus | Growth | Port exists; P2-04 selected outbox |
| Managed runners / sandboxes | Growth | P2-08 phased hosting |
| Multi-region active-active | P2-15 + Phase 8 | Single-region MVP |

### 3.4 Relationship to `README.md`

[`README.md`](./README.md) remains a short gate summary. **This index (`00-index.md`) is authoritative** for catalog, MVP posture, event conventions, reading order, and exit criteria.

---

## 4. Requirements

### 4.1 Functional requirements (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P4-01 | Every service README includes Purpose, Goals, Scope, Requirements, Architecture, Folder Structure, Component Hierarchy, Data Flow, Sequence + Mermaid, Database (cite P3), Interfaces, API Design, Events, Security, Performance, Testing, Future Expansion, Implementation Order, Review Checklist with `- [ ]` | P0 |
| FR-P4-02 | Every major decision includes alternatives, tradeoffs, selected rationale | P0 |
| FR-P4-03 | Cite Phase 2: Postgres SoR + Redis leases/ready/rate limits; transactional outbox; pull workers; PC-01 `await jobs.enqueue` | P0 |
| FR-P4-04 | Cite Phase 3: UUIDv7; `organization_id`/`project_id`; `jobs.queues`/`jobs.jobs`/`job_attempts`/`outbox_messages`/`idempotency_keys`/`dead_letter_jobs`; schedules/workflows stubs | P0 |
| FR-P4-05 | Cite Phase 1: Clean Architecture; `JOBORC-*` errors; OpenAPI SoT `/v1`; Idempotency-Key; zero BL in controllers; DI inward | P0 |
| FR-P4-06 | Controllers map HTTP ↔ DTO only; use-cases own orchestration; domain owns invariants | P0 |
| FR-P4-07 | Cross-service durable facts use outbox integration events — never dual-write Redis+PG without outbox discipline | P0 |
| FR-P4-08 | Wave A packs complete before Phase 5/7 freeze for data-plane DX | P0 |

### 4.2 Non-functional requirements (documentation quality)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P4-01 | Depth | Staff Backend; implementable without inventing routes or ports |
| NFR-P4-02 | Length | README ~4,000–7,000 words; companions ~1,500–3,000 |
| NFR-P4-03 | Traceability | Document IDs `JOBORC-P4-*` |
| NFR-P4-04 | Consistency | Product name **JobOrc**; PC-01 north-star |
| NFR-P4-05 | Spec vs code | Pseudocode/interfaces only |

---

## 5. Architecture (Phase 4 service constitution)

### 5.1 Thirteen-service catalog — MVP vs deferred

| # | Folder | Bounded context | Plane | MVP posture | Primary P3 cite | Primary P2 cite |
|---|--------|-----------------|-------|-------------|-----------------|-----------------|
| 1 | `queue-service` | Jobs + Queues | Data | **MVP MUST** | P3-04 | P2-06 |
| 2 | `scheduler` | Schedules | Data | **MVP: delayed clock MUST; cron/one-shot Next (DDL ready)** | P3-05 | P2-07 |
| 3 | `worker-runtime` | Workers | Data | **MVP MUST** (pull + optional HTTP) | P3-04 leases note | P2-08 |
| 4 | `workflow-engine` | Workflows | Data | **POST-MVP**; MVP stub/no writers | P3-05 stubs | P2-03 extensibility |
| 5 | `auth` | Identity AuthN | Control | **MVP MUST** (pack later wave) | P3-03 | P2-02 |
| 6 | `organizations` | Identity Orgs | Control | **MVP MUST** | P3-03 | P2-02 |
| 7 | `api-keys` | Identity Keys | Control | **MVP MUST** | P3-03 | P2-02 |
| 8 | `secrets` | Secrets | Control | **SHOULD / Growth** (stubs MVP) | P3 stubs | P2-12 |
| 9 | `billing` | Billing | Control | **SHOULD stubs MVP; writers Growth** | P3-07 | P2-02 |
| 10 | `notifications` | Notifications | Support | **SHOULD** webhooks Next; email Growth | P3-08 | P2-04 |
| 11 | `metrics` | Observability product | Support | **MVP MUST** (thin aggregate/export) | P3-06 | P2-13 |
| 12 | `search` | Search | Support | **Deferred Growth** | projections | P2-09 |
| 13 | `storage` | Blobs | Support | **MVP MUST** (inline XOR S3 port) | P2-12 / P3-04 payload | P2-12 |

**Decision ADR-P4-001 — modular monorepo packages, not 13 deployables day 1**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. 13 Kubernetes services day 1 | Clean deploy isolation | Ops tax; latency; premature | Reject |
| B. One god `apps/api` with no package boundaries | Fast | Boundary erosion; untestable | Reject |
| C. Context packages (`domain-*`, `application-*`, `infra-*`) composed into few deployables (`apps/api`, `apps/worker`) | Matches P1-03 / P2-01 | Requires ESLint boundary discipline | **Select** |

**Rationale:** Phase 2 locked modular monorepo. Phase 4 “services” are **bounded-context specs** mapped to packages; process topology remains `api` + `worker` (+ dashboard/cli) until scale forces splits.

### 5.2 Deployable composition (MVP)

```mermaid
flowchart TB
  subgraph Edge["Edge / Gateway"]
    GW[API Gateway P2-05]
  end

  subgraph Apps["MVP Deployables"]
    API["apps/api<br/>control + data HTTP"]
    WRK["apps/worker<br/>outbox relay + delayed promoter<br/>+ HTTP delivery + scheduler tick"]
  end

  subgraph Packs["Wave A Context Packs"]
    QS[queue-service]
    SCH[scheduler]
    WRT[worker-runtime]
    WF[workflow-engine stub]
  end

  subgraph Stores["Stores"]
    PG[(Postgres SoR)]
    RD[(Redis leases/ready)]
    S3[(S3 payloads)]
  end

  GW --> API
  API --> QS
  API --> SCH
  API --> WRT
  API --> WF
  WRK --> QS
  WRK --> SCH
  WRK --> WRT
  QS --> PG
  QS --> RD
  QS --> S3
  SCH --> PG
  WRT --> PG
  WRT --> RD
```

### 5.3 Cross-service event bus conventions (binding)

All durable cross-context facts follow Phase 2 P2-04 and Phase 1 AR-R05:

1. **Write path:** Mutate SoR aggregate + insert `outbox_messages` in **one Postgres transaction**.
2. **Drain path:** Outbox poller (`SKIP LOCKED`) + optional `LISTEN/NOTIFY` wakeup.
3. **Delivery:** At-least-once to in-process handlers and/or Redis projectors; consumers **idempotent**.
4. **Replaceability:** `MessageBusPort` may later target Kafka/NATS without domain rewrite.

#### 5.3.1 Envelope (integration event)

```text
{
  "id": "<UUIDv7>",                    // outbox row id
  "type": "joborc.<context>.<entity>.<verb>.v1",
  "specversion": "1.0",                // CloudEvents-aligned fields
  "source": "joborc/<service>",
  "time": "<RFC3339>",
  "subject": "<aggregateId>",
  "datacontenttype": "application/json",
  "data": { ... },                     // typed payload
  "joborc": {
    "organizationId": "<UUIDv7>",
    "projectId": "<UUIDv7>",
    "traceparent": "<w3c>",
    "causationId": "<optional>",
    "correlationId": "<optional>"
  }
}
```

#### 5.3.2 Naming

| Rule | Example |
|------|---------|
| Prefix | `joborc.` |
| Context | `jobs` \| `queues` \| `schedules` \| `workers` \| `workflows` \| `identity` \| … |
| Entity.verb | `job.enqueued`, `schedule.fired`, `worker.claimed` |
| Version suffix | `.v1` (bump on breaking `data` shape) |

#### 5.3.3 Domain vs integration

| Kind | Scope | Persistence |
|------|-------|-------------|
| Domain event | In-process within context | Optional; not required in outbox |
| Integration event | Cross-context / projectors | **Must** outbox if durability required |

#### 5.3.4 Consumer rules

| Rule | Detail |
|------|--------|
| Idempotency | Prefer natural keys (`jobId`, `fire_bucket`) or store `processed_event_ids` |
| Ordering | Best-effort per `aggregate_id`; no global order promise MVP |
| Poison | After N drain failures → outbox dead-letter metric; do not HOL-block unrelated aggregates |
| Tenant | Always filter `organization_id` + `project_id` from envelope; never trust body alone |

**Decision ADR-P4-002 — shared envelope library, per-context schemas**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Ad-hoc JSON per service | Fast | Drift; SDK nightmare | Reject |
| B. Single mega-schema | Uniform | Coupling | Reject |
| C. Shared envelope + versioned per-type `data` schemas in `contracts-*` | Stable; evolvable | Slight ceremony | **Select** |

### 5.4 Sync collaboration rules

| Pattern | When | Example |
|---------|------|---------|
| HTTPS `/v1` | User/SDK/CLI intent | `POST /v1/projects/{id}/jobs` |
| In-process ACL / application port | Same deployable, cross-context command | Schedules → `EnqueueJobCommand` |
| Outbox event | Durable fan-out / projectors | `job.enqueued` → Redis ready index |
| Redis | Leases, ready ZSET, rate limits | Never sole ACK durability |

**Forbidden:** Fire-and-forget publish without outbox for accepted enqueue; shared mutable tables across contexts (AR-R04); controllers calling Redis directly for business decisions.

### 5.5 Clean Architecture + DI (Phase 1 binding)

```text
HTTP Controller (zero BL)
  → Application Use Case (orchestration, idempotency, entitlements ports)
    → Domain Aggregate / Domain Service (invariants)
    → Ports (JobRepository, QueuePort, Clock, IdempotencyRepository, Outbox)
      → Infra adapters (Postgres, Redis, S3)
```

Errors map to Problem+JSON with `JOBORC-*` codes (`JOBORC-P1-06`). Validation fail-closed (`JOBORC-P1-08`). OpenAPI is SoT (`JOBORC-P1-09`).

---

## 6. Folder Structure (Phase 4 docs)

```text
docs/04-backend/
  README.md                 # gate summary
  00-index.md               # this file — authority
  queue-service/
    README.md               # full service spec
    api.md
    events.md
    repositories.md
    tests.md
  scheduler/
    README.md
    api.md
    events.md
    tests.md
  worker-runtime/
    README.md
    api.md
    events.md
    tests.md
  workflow-engine/
    README.md               # POST-MVP design; MVP stub
    api.md                  # future
    events.md
    tests.md
  auth/ … storage/          # later authorization waves
```

Target **code** layout (Phase 12; cite `JOBORC-P1-03`):

```text
packages/
  domain-jobs/ application-jobs/ infra-jobs-postgres/ infra-queue-redis/
  domain-schedules/ application-schedules/ infra-schedules-postgres/
  domain-workers/ application-workers/
  domain-workflows/ application-workflows/   # stubbed MVP
  contracts-events/
apps/
  api/          # composition root HTTP
  worker/       # relays, promoters, delivery, scheduler tick
```

---

## 7. Component Hierarchy (documentation)

```text
JOBORC-P4-00 (index)
├── Wave A
│   ├── queue-service (JOBORC-P4-QS-*)
│   ├── scheduler (JOBORC-P4-SCH-*)
│   ├── worker-runtime (JOBORC-P4-WR-*)
│   └── workflow-engine (JOBORC-P4-WF-*)
└── Later waves
    ├── auth, organizations, api-keys
    ├── secrets, billing, notifications
    └── metrics, search, storage
```

---

## 8. Data Flow (platform north-star)

```text
SDK: await jobs.enqueue(...)     # PC-01
  → Gateway auth + rate limit
  → queue-service EnqueueJob use-case
  → TX: jobs + idempotency_keys + outbox_messages
  → ACK job id (UUIDv7)
  → outbox relay projects Redis ready/delayed
  → worker-runtime claim (lease + VT)
  → handler execute
  → complete / fail → attempts + retry policy → requeue or DLQ
```

Scheduler path (when enabled): tick → `schedule_runs` fire_bucket → ACL enqueue with deterministic Idempotency-Key → same job lifecycle.

Workflow path (Growth): step complete → engine decides next enqueue(s); MVP has **no writers**.

---

## 9. Sequence Diagrams

### 9.1 Enqueue (happy path)

```mermaid
sequenceDiagram
  participant SDK
  participant API as apps/api
  participant QS as queue-service UC
  participant PG as Postgres
  participant Relay as outbox relay
  participant RD as Redis

  SDK->>API: POST /v1/.../jobs + Idempotency-Key
  API->>QS: EnqueueJobCommand
  QS->>PG: BEGIN insert job+idempotency+outbox
  PG-->>QS: COMMIT
  QS-->>API: JobAccepted
  API-->>SDK: 201 { id }
  Relay->>PG: SKIP LOCKED outbox
  Relay->>RD: ZADD ready/delayed
  Relay->>PG: mark published
```

### 9.2 Claim → complete

```mermaid
sequenceDiagram
  participant W as Customer worker
  participant API as apps/api
  participant WR as worker-runtime UC
  participant QS as QueuePort
  participant PG as Postgres
  participant RD as Redis

  W->>API: POST /v1/.../worker/claim
  API->>WR: ClaimJobsCommand
  WR->>QS: lease N
  QS->>RD: claim + fence token
  QS->>PG: status=running + attempt insert
  WR-->>W: jobs + lease tokens
  W->>API: POST complete
  API->>WR: CompleteJobCommand
  WR->>QS: ack
  QS->>PG: status=succeeded + attempt finalize + outbox
  QS->>RD: drop inflight
```

### 9.3 Phase documentation dependency

```mermaid
flowchart LR
  P0[Phase 0 PC-01] --> P1[Phase 1 CA/API]
  P1 --> P2[Phase 2 planes]
  P2 --> P3[Phase 3 schema]
  P3 --> P4[Phase 4 services]
  P4 --> P5[Phase 5/6 UI]
  P4 --> P7[Phase 7 SDK]
```

---

## 10. Database (cite Phase 3 — no new SoR tables in index)

Wave A services map to:

| Service | Tables / stores |
|---------|-----------------|
| queue-service | `jobs.queues`, `jobs.jobs`, `jobs.job_attempts`, `jobs.dead_letter_jobs`, `jobs.idempotency_keys`, `jobs.outbox_messages`; Redis lease/ready; S3 payload refs |
| scheduler | `schedules.schedules`, `schedules.schedule_runs`, `schedules.scheduler_leader_leases` (P3-05); enqueue into Jobs |
| worker-runtime | Uses Jobs + Redis leases; optional worker presence keys (non-SoR) |
| workflow-engine | Stub: `workflows.*` tables present; **no MVP writers** |

IDs: **UUIDv7**. Tenancy: **`organization_id` + `project_id`** on all tenant rows (PC-07).

---

## 11. Interfaces (cross-cutting ports)

| Port | Owner | Purpose |
|------|-------|---------|
| `JobRepository` | queue-service | Job aggregate persistence |
| `QueueRepository` | queue-service | Queue config CRUD |
| `IdempotencyRepository` | queue-service | Key → job mapping |
| `OutboxPublisher` / insert-in-TX | all writers | Durable events |
| `QueuePort` | queue-service infra | Lease/ack/nack/ready projection |
| `EnqueueJobCommand` ACL | jobs application | Used by scheduler/workflows |
| `Clock` / `ScheduleRepository` | scheduler | Due scan + fire |
| `LeaseStore` | worker-runtime + queue | Redis VT |
| `WorkflowRepository` | workflow-engine | Growth only |

---

## 12. API Design (cross-cutting)

| Rule | Cite |
|------|------|
| Public REST under `/v1` | P1-09 |
| OpenAPI SoT; CI drift fails | P1-09 |
| Cursor pagination | P1-09 |
| `Idempotency-Key` on create/enqueue | P1-09 |
| Problem+JSON + `JOBORC-*` | P1-06 |
| Auth: API keys (SDK/worker) + session (dashboard) | P2-02 / P2-05 |
| Resource IDs UUIDv7 opaque strings | P3-01 |

Canonical enqueue (PC-01):

```http
POST /v1/projects/{projectId}/jobs
Idempotency-Key: {client-key}
Authorization: Bearer {api_key}
```

Exact schemas live in `queue-service/api.md`. Worker claim APIs live in `worker-runtime/api.md` (may share host).

---

## 13. Events (catalog seed)

| Type | Producer | Primary consumers |
|------|----------|-------------------|
| `joborc.jobs.job.enqueued.v1` | queue-service | Redis projector, metrics, notifications |
| `joborc.jobs.job.started.v1` | queue/worker | metrics, dashboard SSE |
| `joborc.jobs.job.succeeded.v1` | queue/worker | metrics, webhooks |
| `joborc.jobs.job.failed.v1` | queue/worker | DLQ UX, alerts |
| `joborc.jobs.job.dead_lettered.v1` | queue-service | DLQ, notifications |
| `joborc.jobs.job.cancelled.v1` | queue-service | workers (cancel hint) |
| `joborc.schedules.schedule.fired.v1` | scheduler | metrics |
| `joborc.workers.lease.expired.v1` | worker/queue reconcile | metrics, reclaim |
| `joborc.workflows.*` | workflow-engine | **Growth only** |

Full payloads: per-service `events.md`.

---

## 14. Security

| Control | Requirement |
|---------|-------------|
| Tenant isolation | Every query predicates `organization_id` + `project_id` (PC-07) |
| AuthZ | API key scopes / RBAC before use-case |
| Secrets | Never log payloads wholesale; redact in errors |
| Worker keys | Project-scoped; cannot claim cross-project |
| HTTP delivery | HMAC signature per P1-09 |
| Fail closed | Unknown fields / invalid DTOs → 400 |

---

## 15. Performance

| Path | Target (cite MVP NFRs) |
|------|------------------------|
| Enqueue ACK | After Postgres commit; RPO≈0 for accepted |
| Claim freshness | Per MVP NFR-04; Redis lease hot path |
| Outbox lag | Alert on sustained lag; reconcile rebuilds Redis |
| Scheduler tick lag | p99 ≤ 5s when enabled (P2-07) |
| Payload | Inline ≤32 KiB; max 256 KiB (P2-12) |

---

## 16. Testing (phase-level)

| Layer | Expectation |
|-------|-------------|
| Unit | Domain + use-cases with fake ports |
| Integration | Postgres testcontainers + Redis for lease paths |
| Contract | OpenAPI + event schema fixtures |
| Property / chaos | Idempotency, lease reclaim, outbox poison |

Per-service matrices in `*/tests.md`. Cite `JOBORC-P1-11`.

---

## 17. Future Expansion

| Expansion | Gate |
|-----------|------|
| Control-plane service packs | Authorize Phase 4 Wave B |
| Kafka/NATS bus adapter | MessageBusPort + load |
| Workflow writers | Entitlement + Growth |
| Managed runners | P2-08 Growth |
| Multi-region | P2-15 |
| Search service | Projection maturity |

---

## 18. Implementation Order

### 18.1 Documentation (this phase)

1. **This index** — catalog + conventions.
2. **queue-service** pack (README → api → events → repositories → tests).
3. **worker-runtime** pack (depends on queue claim semantics).
4. **scheduler** pack (ACL into enqueue).
5. **workflow-engine** pack (design + stub gates).
6. Later: control-plane packs (`auth` → `organizations` → `api-keys` → …).

### 18.2 Code (Phase 12 — informational)

1. Contracts + domain-jobs.
2. Postgres adapters + outbox relay.
3. Redis QueuePort.
4. HTTP enqueue/list/get/cancel.
5. Worker claim/heartbeat/complete.
6. Delayed promoter.
7. Scheduler behind feature flag.
8. Workflow packages stubbed / no-op.

---

## 19. Reading Order

1. This file (`00-index.md`).
2. [`queue-service/README.md`](./queue-service/README.md) → `api.md` → `events.md` → `repositories.md` → `tests.md`.
3. [`worker-runtime/README.md`](./worker-runtime/README.md) → companions.
4. [`scheduler/README.md`](./scheduler/README.md) → companions.
5. [`workflow-engine/README.md`](./workflow-engine/README.md) → companions (note deferred writers).
6. Phase 1 API/errors refresher if implementing HTTP.
7. Phase 3 P3-04 / P3-05 when implementing adapters.

---

## 20. Exit Criteria (Wave A)

- [x] All Wave A documents include required sections + review checklists
- [x] Decisions include alternatives + tradeoffs
- [x] Event envelope + naming conventions frozen
- [x] queue-service OpenAPI resources cover enqueue/list/get/cancel/replay + queues
- [x] worker-runtime claim/heartbeat/complete contracts frozen
- [x] scheduler fire → enqueue idempotency key format frozen
- [x] workflow-engine MVP stub/no-writers explicitly gated
- [x] P3 table citations accurate (no invented SoR columns)
- [x] Phase 5/7 may consume Wave A `/v1` job + worker contracts without invention
- [x] Parent updates [`README.md`](./README.md) status when checklists green

**Wave A authorized 2026-09-09.** Control-plane packs require a separate authorization to start.

---

## 21. Review Checklist

- [x] Purpose states documentation-only + citations to P1/P2/P3
- [x] Goals include unblock Phase 5/7
- [x] Thirteen services catalogued with MVP posture
- [x] Wave A vs later waves unambiguous
- [x] Event bus conventions include envelope, naming, consumer rules
- [x] ADR monorepo composition recorded
- [x] ADR shared envelope recorded
- [x] Data flow covers PC-01 north-star
- [x] Mermaid sequences present
- [x] Database section cites P3 only
- [x] Security tenant isolation explicit
- [x] Implementation order separates docs vs code
- [x] Reading order listed
- [x] Exit criteria use `- [ ]`
- [x] Blocks Phase 5/7 stated in header

---

## 22. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Authorized Wave A index + conventions |

---

## 23. Cross-Service Invariants (normative)

These invariants are binding for every Phase 4 service pack and for Phase 12 scaffolding. Violations are architecture bugs, not style nits.

| ID | Invariant | Rationale |
|----|-----------|-----------|
| INV-01 | Accepted enqueue ACK implies Postgres commit of job row | P2 persist-before-ACK; PC-01 trust |
| INV-02 | Redis never sole durability for accepted work | P2-06 / P2-12 |
| INV-03 | Cross-context durable facts use transactional outbox | P1 AR-R05 / P2-04 |
| INV-04 | Controllers contain zero business rules | P1-09 / Clean Architecture |
| INV-05 | Every tenant row mutation predicates `organization_id` + `project_id` | PC-07 |
| INV-06 | Public resource ids are UUIDv7 | P3-01 |
| INV-07 | Worker complete/fail requires lease fence match | P2-08 |
| INV-08 | Scheduler fires only via Jobs ACL enqueue | P2-07 |
| INV-09 | Workflow writers disabled in MVP composition root | P0 MVP WON’T / P3-05 |
| INV-10 | Problem+JSON errors use `JOBORC-*` codes | P1-06 |

### 23.1 Anti-patterns (explicit reject)

| Anti-pattern | Why rejected |
|--------------|--------------|
| Dual-write Redis + Postgres in one request without outbox | Lies on Redis failure after PG success or vice versa |
| Shared mutable tables across identity and jobs schemas | AR-R04 violation |
| SDK talking to Redis/Postgres directly | Breaks tenancy, versioning, audit |
| Claiming jobs by scanning `jobs` with `SKIP LOCKED` as sole MVP hot path without Redis option | Conflicts with selected topology (fallback only) |
| Workflow engine writing queue rows bypassing Jobs use-cases | Second job system |
| Returning 403 with existence proof on cross-tenant job id | Prefer 404 |

---

## 24. Event Bus Operational Conventions

### 24.1 Outbox drain SLOs (MVP)

| Signal | Target | Action |
|--------|--------|--------|
| Outbox lag p99 | ≤ 2s under healthy load | Scale relay replicas |
| Outbox lag sustained > 30s | Alert page-able | Check PG/relay |
| Poison row attempts | ≥ 10 | Quarantine metric; do not block other aggregates |
| Publish success rate | ≥ 99.9% of committed outbox | Error budget |

### 24.2 Naming registry process

1. New integration event type proposed in service `events.md`.
2. Added to `contracts-events` with JSON Schema.
3. Index §13 catalog updated in same PR as OpenAPI if HTTP-coupled.
4. Consumers listed; at least one idempotency note.
5. Version bump rules: additive fields OK in `.v1`; removals/renames require `.v2`.

### 24.3 Correlation headers

| Header / field | Purpose |
|----------------|---------|
| `traceparent` | W3C trace continuum enqueue→worker |
| `joborc.correlationId` | Product correlation (order id, etc.) optional |
| `joborc.causationId` | Event that caused this event |
| `Idempotency-Key` | HTTP only; mapped into idempotency_keys |

---

## 25. AuthN/AuthZ Collaboration Matrix

| Caller | Credential | Typical scopes | Services touched |
|--------|------------|----------------|------------------|
| Node SDK enqueue | Project API key | `jobs:write` | queue-service |
| Dashboard session | Cookie session | RBAC role | queue + later control plane |
| Customer worker | Project API key | `worker:claim` | worker-runtime |
| Scheduler tick | Internal workload identity | N/A (in-process ACL) | scheduler → jobs |
| HTTP delivery | Platform → customer HMAC | N/A outbound | worker-runtime |
| Metrics scraper | Internal | scrape only | metrics |

Control-plane packs (Wave B) own issuance of API keys and sessions; Wave A assumes validated `TenantPrincipal` injected by gateway/middleware.

---

## 26. Failure Domain Map

```mermaid
flowchart TB
  subgraph FD1["Failure domain: API"]
    API[apps/api]
  end
  subgraph FD2["Failure domain: Worker relays"]
    WRK[apps/worker]
  end
  subgraph FD3["Failure domain: Postgres"]
    PG[(Primary)]
  end
  subgraph FD4["Failure domain: Redis"]
    RD[(Redis)]
  end
  subgraph FD5["Failure domain: Object storage"]
    S3[(S3)]
  end
  API --> PG
  API --> RD
  API --> S3
  WRK --> PG
  WRK --> RD
```

| Domain down | User-visible effect | Durability |
|-------------|---------------------|------------|
| API | Enqueue/claim fail 503 | Prior jobs safe in PG |
| Worker relays | Lag in ready projection / delayed promote | Jobs durable; claims starve until recover |
| Postgres | Fail closed enqueue | Restore from backups/replicas |
| Redis | Degraded claim; reconcile from PG | No accepted job loss |
| S3 | Large payload enqueue fail; small inline OK | Inline jobs unaffected |

---

## 27. Phase 5 / 7 Consumption Contracts

Phase 5/6 dashboard **must** consume:

- Job list/get/cancel/replay OpenAPI from queue-service
- Worker presence GET (optional)
- SSE/event bridge fed by job.* types (not ad-hoc SQL)

Phase 7 SDK **must** implement:

```text
await jobs.enqueue(jobType, payload, options?)
```

as thin client over `POST /v1/projects/{projectId}/jobs` with Idempotency-Key generation helpers. Worker SDK poll loop must use worker-runtime claim/heartbeat/complete — not invent Redis BRPOP.

---

## 28. Glossary (Phase 4)

| Term | Meaning |
|------|---------|
| Lease | Time-bounded exclusive claim on a job in Redis |
| Fence | Monotonic token generation preventing stale completes |
| Fire bucket | Canonical schedule tick identity |
| Ready index | Redis structure of claimable jobs |
| Projector | Outbox consumer that updates Redis from PG facts |
| ACL enqueue | In-process command into Jobs application from another context |
| Stub/no writers | Schema/packages exist; mutations refused |

---

## 29. Open Questions Deferred (tracked, not blocking Wave A)

| Question | Owner | Notes |
|----------|-------|-------|
| Exact OpenAPI package CI wiring | Phase 8/12 | Spec shapes frozen |
| Whether schedules outbox shares physical table with jobs | P3-08 follow-up | AR-R04 must hold logically |
| Delivery URL allowlist UX | Product Growth | SSRF rules frozen |
| Workflow DSL JSON vs code-first SDK | Phase 7 Growth | Engine model frozen |

---

## 30. Wave A Sign-off Notes

Authorized 2026-09-09 for documentation authorship of:

1. `00-index.md` (this file)
2. `queue-service/*`
3. `scheduler/*`
4. `worker-runtime/*`
5. `workflow-engine/*` (design + MVP stub gate)

Parent checklist greens remain `- [ ]` until review pass. Wave B control-plane packs are **not** authorized by this document alone.
