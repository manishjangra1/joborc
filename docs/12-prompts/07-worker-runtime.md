# Worker Runtime — AI Coding Prompt Pack

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-07` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Data-plane |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`06-queue-service.md`](./06-queue-service.md) (QueuePort + Jobs SoR); `/docs/04-backend/worker-runtime/**`; `/docs/02-architecture/08-worker-runtime.md` (**JOBINN-P2-08**); `/docs/02-architecture/06-queue-layer.md`; `/docs/03-database/04-queues-jobs-attempts-schema.md` (attempts / leases note) |
| **Blocks** | Phase 7 worker SDK; HTTP delivery; north-star e2e claim→complete |
| **Module name (auth phrase)** | `worker-runtime` |
| **Global order** | **6 — worker** |

---

## Gate (binding)

> Implement strictly per cited `/docs/...` paths; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until human says:** `Implement worker-runtime`

---

## 1. Purpose

Prompt pack for **worker-runtime**: how execution fleets **claim** work, **heartbeat** (extend visibility timeout), respect **concurrency**, **complete/fail** with lease fences, shut down gracefully, and optionally receive **HTTP delivery**.

**MVP hosting (P2-08 ADR-WR-001):**

1. Customer-hosted **pull workers** (SDK/CLI poll claim APIs).
2. Optional **HTTP delivery** (signed POST to customer URL).
3. Managed runners — **later**; same protocol where possible.

**Critical authority split:**

| Concern | Owner |
|---------|-------|
| Job lifecycle SoR / retry policy | **queue-service** (Jobs application) |
| Lease VT / fence / claim coordination | **QueuePort** (shared) + worker use-cases |
| Handler invoke / process concurrency | Worker runtime + future SDK |
| Inventing a second job system | **Forbidden** — breaks PC-01 |

Workers execute what enqueue created. At-least-once honesty: duplicates possible after reclaim.

Completes the MVP north-star journey after identity + enqueue:

`enqueue → claim → execute → complete/fail → retry/DLQ`

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| WR-G1 | Claim→execute→complete loop | E2E with queue pack |
| WR-G2 | Heartbeat extends VT | VT ≥ 3× heartbeat (config) |
| WR-G3 | Complete/fail require lease+fence | INV-07 |
| WR-G4 | Graceful shutdown | Stop claim; drain; no silent ack loss |
| WR-G5 | Concurrency limits | Process + queue/plan limits |
| WR-G6 | Project-scoped worker credentials | `jw_` keys per P4-KEYS if cited |
| WR-G7 | Retry decisions not in worker controllers | Jobs policy |

---

## 3. Doc Citations Table

| Topic | Path | Doc ID |
|-------|------|--------|
| **Worker runtime README** | `/docs/04-backend/worker-runtime/README.md` | JOBINN-P4-WR-00 |
| Worker HTTP API | `/docs/04-backend/worker-runtime/api.md` | P4-WR-API |
| Worker events | `/docs/04-backend/worker-runtime/events.md` | P4-WR-EVT |
| Worker tests | `/docs/04-backend/worker-runtime/tests.md` | P4-WR-TEST |
| **Worker architecture** | `/docs/02-architecture/08-worker-runtime.md` | **JOBINN-P2-08** |
| Queue layer / leases | `/docs/02-architecture/06-queue-layer.md` | P2-06 |
| Queue service claim ports | `/docs/04-backend/queue-service/README.md`, `repositories.md` | P4-QS |
| Jobs schema / attempts | `/docs/03-database/04-queues-jobs-attempts-schema.md` | P3-04 |
| Phase 4 INV / auth matrix | `/docs/04-backend/00-index.md` §23, §25 | P4-00 |
| API keys worker scope | `/docs/04-backend/api-keys/` | P4-KEYS |
| API standards / HMAC delivery | `/docs/01-engineering/09-api-standards.md` | P1-09 |
| Security | `/docs/01-engineering/10-security-standards.md` | P1-10 |
| Testing | `/docs/01-engineering/11-testing-standards.md` | P1-11 |
| Folders | `/docs/01-engineering/03-folder-structures.md` | P1-03 |
| MVP journey | `/docs/00-product/10-mvp-scope.md` | P0-10 |
| SDK worker note (cite only) | `/docs/06-sdk/` | P7 — do not implement SDK here |
| Universal rules | `/docs/12-prompts/01-universal-implementation-rules.md` | P12-01 |

---

## 4. Architecture Snapshot

```mermaid
flowchart TB
  Start[Worker start] --> Reg[Optional register/presence]
  Reg --> Claim[Claim up to slots]
  Claim --> Exec[Execute handlers concurrent]
  Exec --> HB[Heartbeat loop]
  Exec --> Done{Success?}
  Done -->|yes| Comp[Complete + fence]
  Done -->|no| Fail[Fail/Nack + retryable flag]
  Comp --> Claim
  Fail --> Claim
  Sig[SIGTERM] --> Drain[Stop claim + drain]
  Drain --> Exit
```

**ADR highlights (follow docs, don’t reinvent):**

- Long-poll claim wait ≤25s default (gateway-safe).
- Opaque signed lease token `{jobId, fence, workerId, exp}` — workers treat opaque.
- HTTP delivery: POST with retries + VT while delivering — not fire-and-forget.
- Heartbeat default 10s; VT ≥ 3× — **config values**, not hardcoded in domain.

---

## 5. Ordered Prompt Blocks

### Prompt 1 — Architecture

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Architecture
Auth phrase: Implement worker-runtime

Prerequisite: queue-service Enqueue + QueuePort available.

Read:
- /docs/04-backend/worker-runtime/README.md
- /docs/02-architecture/08-worker-runtime.md
- /docs/04-backend/queue-service/README.md (claim support ports)
- /docs/04-backend/worker-runtime/api.md
- /docs/04-backend/00-index.md INV-07

Architecture Plan must state:
1. Pull worker MVP + optional HTTP delivery scope
2. Retry authority remains in queue-service Jobs policy — worker only reports outcomes
3. Package map: domain-workers / application-workers / infra adapters; reuse QueuePort from jobs infra
4. apps/api hosts claim/heartbeat/complete routes; apps/worker hosts HTTP delivery + stalled reclaim
5. PC-01 coherence: no alternate job aggregate

Conflict between P2-08 and P4-WR → RFC.
No code this stage.
```

### Prompt 2 — Folder Structure

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Folder Structure

Per worker-runtime README Folder Structure + P1-03:
- packages/domain-workers
- packages/application-workers (ClaimJobs, Heartbeat, CompleteJob, FailJob, RegisterPresence, HttpDeliver)
- apps/api routes for /v1/.../worker/* EXACTLY as api.md
- apps/worker: delivery loop + reclaim reconciler
- Do not put handler decorator SDK here (Phase 7)

Reuse infra-jobs-redis QueuePort — do not fork a second lease store.
```

### Prompt 3 — Interfaces

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Interfaces

Extract from api.md + README Interfaces:
- ClaimRequest/Response (batch ≤ N, waitSeconds ≤ 25)
- HeartbeatRequest with leaseToken
- CompleteRequest / FailRequest (retryable flag)
- LeaseToken opaque type
- WorkerPresence port if cited
- HttpDeliverySigner / verifier per P1-09 HMAC rules

Command names must match docs. Do not invent WebSocket claim in MVP.
```

### Prompt 4 — Entities

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Entities

Domain concepts: WorkerIdentity, Lease (fence monotonic), InFlightSlot, DeliveryAttempt.
Job aggregate mutations go through Jobs use-cases / QueuePort — workers do not bypass CAS.
At-least-once: document duplicate execution possibility after VT expiry.
```

### Prompt 5 — Repositories

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Repositories

- Use JobRepository + QueuePort from queue-service packages
- job_attempts append on start/complete/fail per P3-04
- Presence keys in Redis non-SoR if P4-WR specifies
- All ops project-scoped; worker key cannot claim cross-project

Stalled reclaim: on VT expiry, reclaim per docs; emit events if events.md requires.
```

### Prompt 6 — Services

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Services

Implement use-cases:
1. ClaimJobs — auth worker principal; long-poll; grant leases; transition job to running with CAS; record attempt start
2. Heartbeat — extend VT iff fence matches
3. CompleteJob — fence match → succeeded; outbox job.succeeded; ack lease
4. FailJob — fence match → retry policy via Jobs OR DLQ; outbox accordingly
5. GracefulShutdown protocol hooks (server-side cancel claim acceptance for workerId if cited)
6. HttpDeliveryWorker — signed POST; interpret response codes per api/README; hold VT during delivery
7. StalledReclaim reconciler

Poison → DLQ via QueuePort/Jobs — not ad-hoc delete.
Cancel cooperative check if WR-FR-12 / docs specify.
OTel: link spans via traceparent from enqueue.
```

### Prompt 7 — Controllers

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Controllers

Thin controllers for worker-runtime/api.md:
POST claim, heartbeat, complete, fail (and register if present).
Zero BL: no retry math, no Redis direct, no “if attempts > 3” in controller.
Auth: worker API key scopes from P4-KEYS / auth matrix.
Problem+JSON errors. Invalid/expired lease → documented status/code.
```

### Prompt 8 — Tests

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Tests

Per /docs/04-backend/worker-runtime/tests.md:
- Unit: fence mismatch rejects complete
- Integration: enqueue (queue pack) → claim → heartbeat → complete
- Fail retryable → retrying + later reclaim/claim
- VT expiry → reclaim → second delivery (at-least-once)
- Concurrency slot enforcement
- Shutdown drain behavior
- HTTP delivery signature validation positives/negatives
- Cross-project claim denied

North-star e2e test required. Skipping forbidden.
```

### Prompt 9 — Implementation

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Implementation

Wire DI: api routes + worker reclaim/delivery.
Config: heartbeat interval, VT multiplier, claim waitSeconds max, drain timeout 30–120s, delivery retries — all config schema.
No hardcoded URLs for customer endpoints — stored per subscription/config docs if present; else RFC.
Feature-flag HTTP delivery if docs mark optional.
Do not implement Phase 7 SDK WorkerManager here — only server APIs + platform delivery worker.
```

### Prompt 10 — Review

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Review

Verify INV-07 lease fences; WR README checklist; P2-08 hosting model; retry authority not moved into worker controllers; PC-01 job aggregate unchanged.
Confirm api.md path templates exact.
```

### Prompt 11 — Refactor

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Refactor

Share lease validation helpers; ensure queue-service and worker-runtime do not duplicate retry policy. Extract delivery signer. Do not collapse into a single “worker.js” god file.
```

---

## 6. North-Star E2E Acceptance

| Step | Action | Expect |
|------|--------|--------|
| 1 | Create project API key + worker key | identity pack |
| 2 | Enqueue job | queue-service 201 |
| 3 | Worker claim | leaseToken returned; status running |
| 4 | Heartbeat | VT extended |
| 5 | Complete | succeeded; attempt finalized |
| 6 | Enqueue + fail retryable | retrying then reclaimed/claimable |
| 7 | Exhaust attempts | DLQ per queue policy |
| 8 | SIGTERM mid-flight | drain/nack per docs; no false success ack |

---

## 7. Acceptance / Definition of Done

- [x] Claim / heartbeat / complete / fail APIs per api.md
- [x] Lease fence enforced (INV-07)
- [x] Retry decisions delegated to Jobs policy
- [x] Graceful shutdown protocol implemented as cited
- [x] Optional HTTP delivery behind flag with signatures
- [x] Stalled reclaim works
- [x] Project-scoped worker auth
- [x] Tests green including enqueue→complete e2e
- [x] No hardcoded VT/heartbeat/URLs
- [x] No business logic in controllers
- [x] No Phase 7 SDK implementation sneaked in
- [x] Human said `Implement worker-runtime`

---

## 8. Review Checklist

- [x] Cited P4-WR + **P2-08** + P3-04 + queue-service ports
- [x] PC-01 coherence (same job aggregate)
- [x] Long-poll ≤25s / opaque lease token per ADRs
- [x] At-least-once honesty documented in tests
- [x] events.md names exact if emitting
- [x] Auth matrix worker key scopes respected
- [x] Gate line on every stage prompt
- [x] Pipeline complete Architecture→Refactor
- [x] Explicit hold until `Implement worker-runtime`
- [x] Downstream SDK/CLI packs not started prematurely

---

## 9. Traceability Matrix (worker)

| Req ID | Concern | Doc path | Stage |
|--------|---------|----------|-------|
| P2-08 | Hosting model ADR-WR-001 | `/docs/02-architecture/08-worker-runtime.md` | Architecture |
| P4-WR-* | api/events/tests | `/docs/04-backend/worker-runtime/*` | All |
| INV-07 | Lease fence complete/fail | P4 INV / P2-08 | Services |
| P2-06 | QueuePort leases | `/docs/02-architecture/06-queue-layer.md` | Repositories |
| P4-QS | Jobs SoR + retry policy | `/docs/04-backend/queue-service/` | Services |
| P3-04 | job_attempts | `/docs/03-database/04-queues-jobs-attempts-schema.md` | Repositories |
| P4-KEYS | Worker key scopes | `/docs/04-backend/api-keys/` | Controllers |
| P1-09 | HMAC delivery | `/docs/01-engineering/09-api-standards.md` | Services |
| PC-01 | Same job aggregate | `/docs/00-product/01-product-vision.md` | Architecture |
| P0-10 | enqueue→claim→complete | `/docs/00-product/10-mvp-scope.md` | Tests |

---

## 10. Failure Modes & Gap→RFC (worker)

| Failure mode | Example | Action | Forbidden |
|--------------|---------|--------|-----------|
| Retry math in worker controller | `if attempts>3` | Delegate Jobs policy | Local backoff invent |
| Second job aggregate | Worker-owned job table | PC-01 break | Parallel model |
| Complete without fence | Ack by jobId only | INV-07 fail | Trust client |
| Hardcoded VT/heartbeat | `10000` ms literals | Config (VT≥3× HB) | Magic numbers |
| Fire-and-forget HTTP delivery | No VT hold | Cite P2-08 | Drop and pray |
| WebSocket claim MVP | Invent WS | Out of scope | “Better DX” |
| SDK WorkerManager here | Phase 7 code | Defer pack 12 / SDK docs | Scope creep |
| Cross-project claim | Key escapes project | Fail closed | Shared fleets hack |
| False success on SIGTERM | Ack during drain | Drain/nack per docs | Hide duplicates |
| Fork lease store | New Redis key schema | Reuse QueuePort | Duplicate leases |

**Worked RFC:** claim waitSeconds > 25 vs gateway timeout.

```markdown
# RFC-JOBINN-20260909-claim-long-poll-cap
## Problem
Implementer wants 60s long-poll; P2-08 ADR caps ≤25s gateway-safe.
## Docs consulted
/docs/02-architecture/08-worker-runtime.md
/docs/04-backend/worker-runtime/api.md
/docs/02-architecture/05-api-gateway.md
## Options
A) Enforce max 25s in validation  B) Amend ADR + gateway idle timeouts first  C) Short poll only
## Recommendation
A until docs change; config max ≤25.
## Impact on PC-01
None — claim is post-enqueue.
```

---

## 11. Session Runbook (worker-runtime)

1. Prerequisite: [`06-queue-service.md`](./06-queue-service.md) Enqueue + QueuePort green.
2. Say: `Implement worker-runtime`.
3. Architecture: pull MVP + optional HTTP delivery; retry authority stays in Jobs.
4. Reuse infra QueuePort — do not fork leases.
5. Services: Claim/Heartbeat/Complete/Fail/Reclaim/(HttpDelivery).
6. Controllers thin per api.md; worker key auth.
7. Tests: north-star enqueue→claim→heartbeat→complete; VT expiry at-least-once; fence mismatch.
8. Do not implement Node SDK WorkerManager (pack [`12`](./12-node-sdk.md)).
9. Unblocks scheduler delayed path collaboration ([`08`](./08-scheduler.md)).

**Dense Prompt — Tests (expanded):**

```text
GATE: Implement strictly per cited /docs/... paths; if a gap exists, stop and open an RFC — do not invent.

Module: worker-runtime
Stage: Tests
Auth: Implement worker-runtime

Cite /docs/04-backend/worker-runtime/tests.md, /docs/01-engineering/11-testing-standards.md,
/docs/04-backend/queue-service/tests.md (enqueue fixture).

Acceptance criteria:
- [x] Unit: fence mismatch rejects complete/fail
- [x] Integration: enqueue → claim → heartbeat → complete
- [x] Fail retryable → Jobs policy retrying + reclaim/claim
- [x] VT expiry → second delivery (at-least-once honesty)
- [x] Concurrency slots enforced
- [x] Shutdown drain: no false success ack
- [x] HTTP delivery signature +/- if feature in scope
- [x] Cross-project claim denied
- [x] No skipped tests
- [x] No hardcoded VT/heartbeat asserts without config injection
- [x] Controllers under test contain zero retry business rules
```

---

## 12. Cross-Links

| Related | Path | Why |
|---------|------|-----|
| Queue | [`06-queue-service.md`](./06-queue-service.md) | SoR + QueuePort + retry |
| Identity | [`04-auth-organizations-api-keys.md`](./04-auth-organizations-api-keys.md) | Worker keys |
| Storage | [`05-storage-blobstore.md`](./05-storage-blobstore.md) | Payload hydrate |
| Scheduler | [`08-scheduler.md`](./08-scheduler.md) | Delayed promoter collab |
| SDK | [`12-node-sdk.md`](./12-node-sdk.md) | Pull worker client later |
| CLI | [`13-cli.md`](./13-cli.md) if present | Worker commands later |
| Dashboard | [`11-dashboard-pages.md`](./11-dashboard-pages.md) | Workers page observe |
| Universal / Index | [`01`](./01-universal-implementation-rules.md), [`00`](./00-index.md) | INV-07 + order 6 |

---

## Explicit hold

**Do not implement until human says:** `Implement worker-runtime`
