# Queue Service — AI Coding Prompt Pack (PC-01 Critical Path)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P12-06` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Data-plane |
| **Last updated** | 2026-09-09 |
| **Depends on** | Packs 02–05; `/docs/04-backend/queue-service/**`; `/docs/03-database/04-queues-jobs-attempts-schema.md` (**P3-04**); `/docs/02-architecture/06-queue-layer.md` (**P2-06**); `/docs/02-architecture/03-data-plane.md`; `/docs/04-backend/00-index.md` INV-* |
| **Blocks** | Worker runtime, SDK `jobs.enqueue`, dashboard job APIs, scheduler ACL enqueue |
| **Module name (auth phrase)** | `queue-service` |
| **Global order** | **5 — queue** |
| **Criticality** | **CRITICAL — PC-01 path** |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until human says:** `Implement queue-service`

---

## 1. Purpose

This is the **critical path** prompt pack for JobOrc’s product north-star:

```ts
await jobs.enqueue(...)
```

The **queue-service** bounded context owns durable job aggregates, named queues, idempotent enqueue, delay/`run_at`, priority, Redis visibility leases via `QueuePort`, ack/nack, retries (policy authority), DLQ, cancel, replay, and transactional outbox `job.*` events.

**Persistence law (INV-01/02):** Accepted enqueue **201** implies **Postgres commit** of job (+ idempotency + outbox) in one TX. Redis is **never** sole durability. Losing Redis must not lose accepted jobs (reconcile rebuilds ready set).

**Documentation citations are SoT.** OpenAPI paths, repository methods, event names, and state machines come from Phase 4 companions — Phase 12 does not redesign them.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| QS-G1 | PC-01 enqueue durable before ACK | Single TX job+idempotency+outbox |
| QS-G2 | Idempotent retries safe | Same key+body → same job; mismatch → CONFLICT |
| QS-G3 | QueuePort lease semantics | Fence tokens; VT; reclaim |
| QS-G4 | Zero BL in controllers | Use-cases orchestrate |
| QS-G5 | Tenant isolation | org+project predicates |
| QS-G6 | Payload via BlobStore | Inline XOR object per storage pack |
| QS-G7 | Unblock worker + SDK | Frozen `/v1` jobs/queues APIs |

---

## 3. Doc Citations Table

| Topic | Path | Doc ID |
|-------|------|--------|
| **Queue service README (primary)** | `/docs/04-backend/queue-service/README.md` | JOBORC-P4-QS-00 |
| OpenAPI / HTTP | `/docs/04-backend/queue-service/api.md` | P4-QS-API |
| Events / outbox | `/docs/04-backend/queue-service/events.md` | P4-QS-EVT |
| Repository ports | `/docs/04-backend/queue-service/repositories.md` | P4-QS-REPO |
| Tests matrix | `/docs/04-backend/queue-service/tests.md` | P4-QS-TEST |
| **Queue layer architecture** | `/docs/02-architecture/06-queue-layer.md` | **JOBORC-P2-06** |
| Data plane | `/docs/02-architecture/03-data-plane.md` | P2-03 |
| Storage / payloads | `/docs/02-architecture/12-storage-architecture.md` | P2-12 |
| Service communication / outbox | `/docs/02-architecture/04-service-communication.md` | P2-04 |
| **Jobs schema** | `/docs/03-database/04-queues-jobs-attempts-schema.md` | **JOBORC-P3-04** |
| Phase 4 index / INV | `/docs/04-backend/00-index.md` | P4-00 |
| API / Idempotency-Key | `/docs/01-engineering/09-api-standards.md` | P1-09 |
| Architecture rules / outbox | `/docs/01-engineering/04-architecture-rules.md` | P1-04 AR-R05 |
| Errors | `/docs/01-engineering/06-error-handling-standards.md` | P1-06 |
| Testing | `/docs/01-engineering/11-testing-standards.md` | P1-11 |
| Folders | `/docs/01-engineering/03-folder-structures.md` | P1-03 |
| Auth keys for enqueue | `/docs/04-backend/api-keys/` | P4-KEYS |
| BlobStore | `/docs/04-backend/storage/` + pack 05 | P4-STORAGE |
| MVP / PC-01 | `/docs/00-product/10-mvp-scope.md`, `01-product-vision.md` | PC-01 |
| Universal rules | `/docs/12-prompts/01-universal-implementation-rules.md` | P12-01 |

---

## 4. Architecture Snapshot (cite, don’t invent)

```mermaid
flowchart LR
  SDK[SDK PC-01] --> CTL[HTTP Controllers]
  CTL --> UC[application-jobs]
  UC --> DOM[domain-jobs]
  UC --> JR[JobRepository]
  UC --> IR[IdempotencyRepository]
  UC --> QR[QueueRepository]
  UC --> QP[QueuePort]
  UC --> PR[PayloadRouter]
  UC --> OB[Outbox in TX]
  JR --> PG[(jobs.* Postgres)]
  QP --> RD[(Redis leases/ready)]
  PR --> BS[BlobStore]
```

**ADR-QS-001:** Jobs aggregate owns lifecycle; `QueuePort` owns lease. Domain never imports Redis/SQS SDKs.

**States (P3-04):** queued, running, succeeded, failed, retrying, cancelled — transitions only as documented.

**Retry authority:** Jobs application policy engine — **not** worker inventing backoff.

---

## 5. Ordered Prompt Blocks

**Session:** Universal preamble → human `Implement queue-service` → stages in order.

### Prompt 1 — Architecture

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Architecture
CRITICAL: This module implements PC-01 await jobs.enqueue(...). Do not redefine DX.

Auth phrase required: Implement queue-service

Read fully before planning:
1. /docs/04-backend/queue-service/README.md
2. /docs/02-architecture/06-queue-layer.md
3. /docs/03-database/04-queues-jobs-attempts-schema.md
4. /docs/04-backend/00-index.md §23 INV-01..10 and anti-patterns
5. /docs/04-backend/queue-service/api.md (route list)
6. /docs/04-backend/storage/README.md (PayloadRouter consumption)

Deliver Architecture Plan covering:
- Package map: domain-jobs, application-jobs, infra-jobs-postgres, infra-jobs-redis (QueuePort), contracts-jobs
- Enqueue TX boundaries: job + idempotency_keys + outbox_messages (+ blob put-before-TX per storage ADR)
- Redis role: leases/ready/rate-limit ONLY
- How worker-runtime will call QueuePort without duplicating Jobs SoR
- Explicit non-goals: scheduler cron, workflow writers, Kafka bus

If P2-06 and P4-QS disagree on any semantic, STOP → RFC. Do not pick a side silently.
Do not write code in this stage.
```

### Prompt 2 — Folder Structure

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Folder Structure

Create/extend tree EXACTLY per /docs/04-backend/queue-service/README.md § Folder Structure and P1-03:
packages/domain-jobs/
packages/application-jobs/commands|queries|ports|policies/
packages/infra-jobs-postgres/
packages/infra-jobs-redis/ (or name in docs)
packages/contracts-jobs/
apps/api/src/routes/v1/ jobs + queues controllers thin
apps/worker hooks for outbox relay + delayed promoter + reconcile (skeletons OK until later stages)

No packages/domain-core dump. No second queue model.
```

### Prompt 3 — Interfaces

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Interfaces

From repositories.md + README Interfaces + P2-06 QueuePort:
Define EXACT ports:
- JobRepository
- QueueRepository
- IdempotencyRepository
- Outbox (insert in TX)
- QueuePort (lease/ack/nack/ready/heartbeat as specified)
- PayloadRouter / BlobStore (from storage pack)
- Clock, IdGenerator (UUIDv7), Authz context

Commands/Queries: EnqueueJobCommand, GetJob, ListJobs, CancelJob, ReplayJob, Queue CRUD — names from docs.
DTOs/OpenAPI types in contracts-jobs matching api.md field names (jobType, runAt, delaySeconds XOR, priority, maxAttempts, metadata, Idempotency-Key header).

Do not invent fields like “queueUrl” or “brokerMessageId” as public API.
```

### Prompt 4 — Entities

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Entities

Implement Job aggregate, Queue config aggregate, Attempt, DeadLetter, IdempotencyRecord per P3-04 + domain section of P4-QS.
Enforce:
- state machine transitions
- version CAS (optimistic concurrency)
- tenant fields immutable after create
- payload size validation via config thresholds
- priority int semantics as documented

Domain errors map to JOBORC-* codes cited in docs.
No Redis types in domain.
```

### Prompt 5 — Repositories

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Repositories

Postgres adapters for jobs.*, idempotency_keys, outbox_messages, dead_letter_jobs, queues.
EVERY read/write predicates organization_id + project_id.
CAS updates use version.
Idempotency: unique (project_id, key); replay returns same job; body mismatch → JOBORC-CONFLICT-IDEMPOTENCY (exact code from docs).

Redis QueuePort adapter: VT leases, fence tokens, ready index — per P2-06 / P4. Include reconcile path reading PG as SoR.
Fallback SKIP LOCKED only if docs mark as fallback mode — do not make it default MVP hot path.
```

### Prompt 6 — Services

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Services / use-cases

Implement EnqueueJob (PC-01 server path):
1. AuthZ scopes (jobs:write) from principal — do not invent scopes
2. Validate DTO (runAt XOR delaySeconds)
3. PayloadRouter → inline or BlobStore.put then pointer
4. BEGIN TX: insert job, idempotency, outbox job.enqueued; COMMIT
5. Project to Redis ready/delayed AFTER commit (or via outbox consumer — follow P4 events.md; do not dual-write without outbox discipline)
6. Return 201 + job handle; honor idempotent replay headers if specified

Also: List/Get/Cancel/Replay, Queue create/list/get/update/pause per api.md MVP.
Retry policy engine on fail/nack paths.
DLQ parking + events.
Auto-create default queue if QS-FR-15 and config enabled.

Delayed promoter + outbox relay run in apps/worker — implement per README Implementation Order / events.md.
```

### Prompt 7 — Controllers

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Controllers

Map /docs/04-backend/queue-service/api.md routes under /v1/projects/{projectId}/... EXACT paths and status codes.
Controllers:
- parse/validate
- call use-case
- map errors to Problem+JSON
ZERO business rules (no retry decisions, no Redis calls, no SQL).

Require API key middleware from identity pack. Cross-tenant job id → 404 prefer over 403 per P4 anti-patterns.
Idempotency-Key required/behavior per P1-09 + QS docs.
```

### Prompt 8 — Tests

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Tests

Execute /docs/04-backend/queue-service/tests.md + P1-11:
- Unit: state machine, idempotency policy, retry policy
- Integration: Postgres testcontainers enqueue TX; Redis lease claim/ack
- Property: idempotent enqueue storm
- Chaos notes: kill after PG commit before Redis project — job still recoverable
- Tenant isolation negatives
- Payload over max rejected
- Controller smoke: no BL (architectural lint if available)

Skipping tests forbidden. PC-01 path must have an end-to-end API test: authenticated enqueue → get job.
```

### Prompt 9 — Implementation

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Implementation

Wire composition roots apps/api + apps/worker.
Config: DB, Redis, blob thresholds, default queue name, VT defaults, rate limits — all env/schema. NO hardcoded URLs/limits in source.
Feature flags: pause API optional, fairness advanced OFF.
Ensure SDK contract compatibility notes in contracts-jobs (field names stable for Phase 7).
Preserve await jobs.enqueue semantics: server accepts jobType + payload + options as api.md.
```

### Prompt 10 — Review

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Review

Walk P4-QS README Review Checklist + this pack checklist.
Verify INV-01..05, INV-10.
Verify no Redis-as-SoR.
Verify event names match events.md catalog.
Verify OpenAPI paths match api.md byte-for-byte on path templates.
```

### Prompt 11 — Refactor

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Refactor

Remove duplication between claim support ports and enqueue. Extract mappers. Do not “simplify” by merging domain-jobs into application. Do not move retry policy into controllers or Redis Lua as hidden business rules without cite.
```

---

## 6. PC-01 Acceptance Scenarios

| # | Scenario | Expect |
|---|----------|--------|
| 1 | Enqueue with project API key | 201; row in `jobs.jobs`; outbox row |
| 2 | Replay same Idempotency-Key + body | Same job id; not duplicate |
| 3 | Same key different body | Conflict error code from docs |
| 4 | Redis flush after enqueue | Job still in PG; reconcile restores readiness |
| 5 | Payload 40KiB | Externalized via BlobStore; PC-01 API unchanged |
| 6 | Cross-tenant get | 404/fail-closed |

---

## 7. Acceptance / Definition of Done

- [x] Enqueue persists before ACK (INV-01)
- [x] Idempotency per project key
- [x] QueuePort Redis leases + PG SoR
- [x] Outbox events on lifecycle transitions
- [x] Cancel / replay / list / get / queue CRUD per MVP api.md
- [x] PayloadRouter integrated; max size enforced via config
- [x] Controllers thin
- [x] Tests green including PC-01 API path
- [x] No hardcoded secrets/URLs/limits
- [x] No dual-write without outbox
- [x] Human said `Implement queue-service`

---

## 8. Review Checklist

- [x] Cited P4-QS + **P3-04** + **P2-06** in plan and PR
- [x] PC-01 explicitly preserved
- [x] INV-01..03, INV-04, INV-05 verified
- [x] api.md routes implemented without extras
- [x] events.md names exact
- [x] repositories.md ports exact
- [x] tests.md matrix covered
- [x] Storage put-then-PG respected
- [x] Worker claim ports ready for pack 07
- [x] Gate line on every prompt
- [x] Explicit hold until `Implement queue-service`

---

## 9. Traceability Matrix (queue / PC-01)

| Req ID | Concern | Doc path | Stage |
|--------|---------|----------|-------|
| PC-01 | `await jobs.enqueue(...)` | `/docs/00-product/01-product-vision.md` | Architecture/Services |
| INV-01 | PG commit before ACK | `/docs/04-backend/00-index.md` §23 | Services |
| INV-02 | Redis not SoR | `/docs/02-architecture/06-queue-layer.md` | Architecture |
| INV-03 | Outbox same TX | P1-04 AR-R05 / P4 | Services |
| INV-04 | Thin controllers | P1-04 | Controllers |
| P4-QS-* | api/events/repos/tests | `/docs/04-backend/queue-service/*` | All |
| P2-06 | QueuePort leases | `/docs/02-architecture/06-queue-layer.md` | Interfaces/Repos |
| P3-04 | jobs.* state machine | `/docs/03-database/04-queues-jobs-attempts-schema.md` | Entities |
| P2-12 / pack 05 | PayloadRouter | storage docs | Services |
| P1-09 | Idempotency-Key | `/docs/01-engineering/09-api-standards.md` | Controllers |
| P4-KEYS | jobs:write principal | `/docs/04-backend/api-keys/` | Services |
| INV-09 | No workflow writers | P4 index | Architecture |

---

## 10. Failure Modes & Gap→RFC (queue)

| Failure mode | Example | Action | Forbidden |
|--------------|---------|--------|-----------|
| Redis-first enqueue | ACK after Redis only | INV-01 fail | Speed path |
| Dual-write sans outbox | PG + Redis in parallel | Outbox discipline | “Eventually consistent” |
| Second job model | `brokerMessageId` public | RFC vs api.md | Leak Redis ids |
| Retry in controller | Backoff in HTTP | Jobs policy | Convenience |
| SKIP LOCKED default | Replace Redis leases | Only if docs mark fallback | Silent default swap |
| Invented route | `/v1/jobs/bulk-purge` | RFC | Admin creep |
| Hardcoded VT/limits | Literals in source | Config schema | Magic numbers |
| Skip idempotency | Optional key always | P1-09 + QS docs | “Simpler MVP” |
| Cross-tenant 403 | Existence leak | Prefer 404 | Verbose 403 |
| Payload threshold hardcode | Domain 32768 | Config via storage | Duplicate checks |

**Worked RFC:** P2-06 vs P4-QS lease field name conflict.

```markdown
# RFC-JOBORC-20260909-lease-token-field-name
## Problem
P2-06 prose uses “fence”; api.md uses “leaseToken” opaque blob.
## Docs consulted
/docs/02-architecture/06-queue-layer.md
/docs/04-backend/queue-service/api.md
/docs/04-backend/queue-service/repositories.md
## Options
A) Public API leaseToken; internal fence integer  B) Rename api.md  C) Expose fence numerically
## Recommendation
A — preserve opaque token; do not invent second header.
## Impact on PC-01
Enqueue DX unchanged; worker pack consumes token.
```

---

## 11. Session Runbook (queue-service)

1. Prerequisites: packs 02–05 DoD (keys, BlobStore, jobs DDL).
2. Say: `Implement queue-service` (PC-01 critical).
3. Architecture plan must include TX boundary + Redis role + non-goals (scheduler/workflows).
4. Interfaces from repositories.md + QueuePort — **exact** names.
5. Services: EnqueueJob path with put-then-PG, idempotency, outbox.
6. Controllers: api.md paths only; thin mapping.
7. Tests: include PC-01 API e2e + Redis flush recoverability note/test.
8. Review INV-01..05; hand off to [`07-worker-runtime.md`](./07-worker-runtime.md).

**Dense Prompt — Services Enqueue (expanded):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: queue-service
Stage: Services / use-cases
CRITICAL: PC-01 server path for await jobs.enqueue(...). Do not redefine DX.
Auth: Implement queue-service

Cite /docs/04-backend/queue-service/README.md, api.md, events.md, repositories.md,
/docs/02-architecture/06-queue-layer.md, /docs/03-database/04-queues-jobs-attempts-schema.md,
/docs/04-backend/storage/README.md.

Acceptance criteria:
- [x] AuthZ jobs:write from principal — no invented scopes
- [x] Validate runAt XOR delaySeconds per docs
- [x] PayloadRouter → inline or BlobStore.put then pointer
- [x] Single TX: job + idempotency_keys + outbox; COMMIT before ACK (INV-01)
- [x] Redis project after commit / via outbox consumer — no dual-write sans outbox
- [x] Idempotent replay + body mismatch conflict codes exact
- [x] Retry policy authority in Jobs — not worker controllers
- [x] Event names exact events.md
- [x] Thresholds/VT/rate limits from config — no hardcoded secrets/URLs/limits
- [x] Controllers remain zero-BL (enforced next stage)
- [x] Tests will cover PC-01 e2e — do not skip
- [x] Workflow writers absent (INV-09)
```

---

## 12. Cross-Links

| Related | Path | Why |
|---------|------|-----|
| Identity | [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | API key AuthN |
| Storage | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | PayloadRouter |
| Worker | [`07-worker-runtime.md`](./07-worker-runtime.md) | Claim/complete |
| Scheduler | [`08-scheduler.md`](./08-scheduler.md) | ACL enqueue only |
| SDK | [`12-node-sdk.md`](./12-node-sdk.md) | Client PC-01 |
| Dashboard | [`11-dashboard-pages.md`](./11-dashboard-pages.md) | Observe jobs |
| Metrics | [`09-billing-notifications-metrics.md`](./09-billing-notifications-metrics.md) | Usage later |
| Universal / Index | [`01`](./01-universal-implementation-rules.md), [`00`](./00-index.md) | INV + order |

---

## Explicit hold

**Do not implement until human says:** `Implement queue-service`
