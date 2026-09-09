# Workflow Engine — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-WF-EVT` |
| **Status** | Authorized design 2026-09-09 · **MVP: no producers** |
| **Depends on** | [`README.md`](./README.md), Phase 4 envelope, P3-05 |

---

## 1. Purpose

Define integration events the workflow-engine will emit in Growth, and how it **consumes** `job.*` events. MVP emits nothing and registers no consumers.

---

## 2. Goals

Stable type names; idempotent advance; small payloads (ids + status).

---

## 3. Scope

workflow.* producers (Growth); job.* consumption contract. Out: heartbeat-like noise.

---

## 4. Requirements

| ID | Req |
|----|-----|
| EVT-WF-01 | Emit run lifecycle events in same TX as run CAS |
| EVT-WF-02 | Consume job.succeeded/failed filtered by workflow correlation |
| EVT-WF-03 | MVP: zero outbox workflow rows |

---

## 5. Architecture

```mermaid
flowchart LR
  JobsEvt[job.succeeded] --> Adv[AdvanceHandler]
  Adv --> WFOut[workflow.step.completed]
  Adv --> JobsEnq[Enqueue next]
```

**Decision:** Prefer consuming outbox/relay internally over dual HTTP callbacks — **Select event consumption** (P2-04). Optional sync complete hook as optimization later.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Worker calls workflow advance HTTP | Simple | Coupling; auth | Reject primary |
| B. Subscribe to job.* integration events | Decoupled durable | Lag | **Select** |
| C. PG trigger | Hidden | Untestable | Reject |

---

## 6. Folder Structure

`contracts-events/jobinn/workflows/*.json` (draft).

---

## 7. Component Hierarchy

AdvanceHandler → Reducer → OutboxWriter.

---

## 8. Data Flow

```text
job.succeeded → load step by jobId → CAS → maybe enqueue → workflow.step.completed + maybe run.completed
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant Rel as Relay
  participant Adv as AdvanceHandler
  participant PG
  Rel->>Adv: job.succeeded
  Adv->>PG: TX advance + outbox workflow.*
```

---

## 10. Database

Workflows outbox ownership per context (AR-R04) — not `jobs.outbox_messages` for workflow aggregates.

---

## 11. Interfaces

```ts
type JobTerminalEvent = {
  type: 'succeeded' | 'failed' | 'dead_lettered' | 'cancelled';
  jobId: string;
  organizationId: string;
  projectId: string;
  // correlation from job headers/payload snapshot
  workflowRunId?: string;
  workflowStepKey?: string;
};
```

---

## 12. API Design

N/A.

---

## 13. Events Catalog (Growth producers)

### `jobinn.workflows.workflow.run.started.v1`

```json
{
  "runId": "…",
  "workflowId": "…",
  "definitionVersion": 3,
  "startedAt": "…"
}
```

### `jobinn.workflows.workflow.run.completed.v1` / `failed.v1` / `cancelled.v1` / `compensating.v1` / `compensated.v1`

Include `runId`, timestamps, optional `errorCode`.

### `jobinn.workflows.workflow.step.enqueued.v1`

```json
{
  "runId": "…",
  "stepKey": "charge",
  "jobId": "…",
  "attempt": 1
}
```

### `jobinn.workflows.workflow.step.completed.v1` / `failed.v1`

```json
{
  "runId": "…",
  "stepKey": "charge",
  "jobId": "…",
  "status": "succeeded"
}
```

### Consumers (Growth)

| Event | Action |
|-------|--------|
| `jobinn.jobs.job.succeeded.v1` | Advance if correlated |
| `jobinn.jobs.job.failed.v1` | Advance / compensate |
| `jobinn.jobs.job.dead_lettered.v1` | Fail/compensate |
| `jobinn.jobs.job.cancelled.v1` | Cancel step/run policy |

---

## 14. Security

Filter tenant from envelope; ignore uncorrelated job events quickly; no PII in workflow events.

---

## 15. Performance

Handler must short-circuit non-workflow jobs (correlation absent) with O(1).

---

## 16. Testing

Idempotent double delivery; MVP asserts no workflow outbox producers registered.

---

## 17. Future Expansion

Signal events; external wait resolved events.

---

## 18. Implementation Order

Catalog freeze → consumer filter → run.started → step.* → terminal run events.

---

## 19. Review Checklist

- [x] MVP no producers stated
- [x] Consume job.* ADR
- [x] Catalog listed
- [x] AR-R04 outbox ownership
- [x] Checklist `- [ ]`

---

## 20. Filtering Pseudocode

```text
onJobEvent(evt):
  if !evt.data.workflowRunId && !lookupStepByJobId(evt.jobId):
    return // fast path majority jobs
  advance(evt)
```

Avoid joining every job event to workflows tables without index lookup by job_id on workflow_steps.

---

## 21. Review Checklist (expanded)

- [x] Fast-path filter documented


---

## 22. Full run.started Envelope

```json
{
  "id": "018f...",
  "type": "jobinn.workflows.workflow.run.started.v1",
  "source": "jobinn/workflow-engine",
  "time": "2026-09-09T10:00:00Z",
  "subject": "018f-run",
  "data": {
    "runId": "018f-run",
    "workflowId": "018f-wf",
    "definitionVersion": 3,
    "startedAt": "2026-09-09T10:00:00Z"
  },
  "jobinn": {
    "organizationId": "018f...",
    "projectId": "018f..."
  }
}
```

---

## 23. Step Event Pairing

Typical sequence for linear two-step:

1. `workflow.run.started`
2. `workflow.step.enqueued` (A)
3. (job.started/succeeded owned by jobs)
4. `workflow.step.completed` (A)
5. `workflow.step.enqueued` (B)
6. `workflow.step.completed` (B)
7. `workflow.run.completed`

---

## 24. MVP Producer Guarantee

Test suite asserts `handlers.registered` for workflow types is empty in MVP composition → zero risk of accidental emission.

---

## 25. Idempotent Advance & Events

Re-delivery of job.succeeded must not emit duplicate `step.completed` if CAS no-ops — either skip outbox or emit with same event natural key deduped by consumers via `(runId, stepKey, status)`.

**Select:** skip outbox on no-op CAS.

---

## 26. Security

Do not put workflow input payloads into every step event — reference runId; fetch under auth.

---

## 27. Metrics From Events

`runs_started`, `runs_completed`, `steps_enqueued`, `compensate_started`.

---

## 28. Schema Evolution

Additive fields on data; bump `.v2` for breaking.

---

## 29. Consumer: Dashboard Growth

SSE may subscribe to workflow.* for run detail live view.

---

## 30. Review Checklist (final)

- [x] Full envelope example
- [x] Sequence pairing listed
- [x] MVP producer guarantee
- [x] No-op CAS outbox decision

---

## Appendix — Continuity

### Appendix §1

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 12-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Testing strategy follows the pyramid in `JOBINN-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 12-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 12-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 12-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 12-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 12-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 12-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBINN-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
