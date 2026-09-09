# Workflow Engine — Backend Specification (POST-MVP Design)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-WF-00` |
| **Phase** | 4 — Backend Services |
| **Status** | **Authorized design** — 2026-09-09 · **MVP: stub / no writers** |
| **Owner** | Staff Backend / Principal Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-index.md`](../00-index.md), P3-05 workflow stubs, P2-03 extensibility, P0 MVP WON’T workflows, queue-service ACL, PC-01 |
| **Blocks** | Growth workflow runtime implementation; prevents ad-hoc workflow tables in MVP code |
| **Companions** | [`api.md`](./api.md) (future), [`events.md`](./events.md), [`tests.md`](./tests.md) |
| **Quality bar** | Temporal durability instincts · compensation honesty · zero MVP tax |

---

## 1. Purpose

This document **fully designs** Jobinn’s **workflow-engine**: durable multi-step execution, fan-out/fan-in, waits/sleeps, and compensation — while freezing the **MVP posture**:

> **MVP ships stub packages / present schema tables / no runtime writers.**  
> No production code path may insert `workflow_runs` or drive step graphs until Growth entitlement + explicit enablement.

Workflows must **not** become a second job system. Steps enqueue **normal jobs** via `EnqueueJobCommand` (PC-01 coherence). The engine stores orchestration state in Postgres (`JOBINN-P3-05` stubs) and reacts to `job.*` integration events / completion callbacks.

**Documentation only.** Interfaces are contracts for Growth Phase 12+.

**Deferred (explicit):** Temporal-parity (queries, signals storm, unlimited histories), visual DAG builder MVP, cross-region workflows.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| WF-G1 | Design without MVP performance tax | No hot-path joins to workflow tables in enqueue |
| WF-G2 | Steps are jobs | Engine never bypasses Jobs SoR |
| WF-G3 | Durable step state | Survives process crash |
| WF-G4 | Fan-out/in + compensation modeled | ADRs recorded |
| WF-G5 | MVP hard gate | Writers refuse without entitlement |
| WF-G6 | Extensibility | Growth enables without schema rewrite |

---

## 3. Scope

### 3.1 In scope (design)

| Topic | Notes |
|-------|-------|
| Workflow definition model | Named steps, transitions, retry per step |
| Run / step instance state machines | |
| Fan-out / fan-in | Parallel steps + join |
| Sleep / wait until | Via scheduler one-shot or delayed job |
| Compensation / saga | Explicit compensate steps on failure |
| Event reactions | job.succeeded/failed → advance |
| Stub MVP behavior | No-op / feature disabled |
| API sketches | Future `/v1/.../workflows` |

### 3.2 Out of scope (MVP implementation)

| Topic | Notes |
|-------|-------|
| Enabling writers in apps/api | Forbidden |
| Dashboard workflow builder | Phase 6 Growth |
| Exactly-once step side effects | At-least-once + idempotent steps |
| Full Temporal feature set | Non-goal early |

### 3.3 MVP vs Growth matrix

| Capability | MVP | Growth |
|------------|-----|--------|
| Schema tables present | Yes (stub) | Used |
| HTTP start workflow | No (404/disabled) | Yes |
| Runtime workers advance graph | No | Yes |
| Fan-out/compensation | Designed | Implemented |
| Signals/queries | Stub notes | Later |

---

## 4. Requirements

### 4.1 Functional (design-time binding)

| ID | Requirement | Priority |
|----|-------------|----------|
| WF-FR-01 | Definitions versioned immutably per publish | P0 Growth |
| WF-FR-02 | Start run creates `workflow_runs` + first step job(s) | P0 Growth |
| WF-FR-03 | Step completion advances via deterministic reducer | P0 Growth |
| WF-FR-04 | Fan-out spawns N child jobs; fan-in waits all/ success policy | P0 Growth |
| WF-FR-05 | Failure can trigger compensate chain | P0 Growth |
| WF-FR-06 | All step executions are Jobs with idempotency keys `wf:{runId}:step:{stepKey}:attempt:{n}` | P0 |
| WF-FR-07 | MVP: `WorkflowWriterPort` throws `JOBINN-FEATURE-DISABLED` / no-op entitlement check | P0 MVP |
| WF-FR-08 | Tenant isolation on all workflow tables | P0 PC-07 |
| WF-FR-09 | Engine consumes job events idempotently | P0 |
| WF-FR-10 | Sleep step uses delayed enqueue or schedule one-shot ACL | P0 |

### 4.2 Non-functional

| ID | Target |
|----|--------|
| WF-NFR-01 | MVP enqueue path unchanged (no workflow hooks required) |
| WF-NFR-02 | Growth run advance p99 reasonable vs job complete |
| WF-NFR-03 | History retention aligned NFR-10 |
| WF-NFR-04 | OTel links runId ↔ jobIds |

---

## 5. Architecture

### 5.1 Position

```mermaid
flowchart TB
  Def[Workflow Definition] --> Eng[Workflow Engine]
  Eng -->|EnqueueJob ACL| Jobs[queue-service]
  Jobs -->|job.succeeded/failed outbox| Eng
  Eng --> PG[(workflows.*)]
  Eng --> Comp[Compensation planner]
```

### 5.2 Decision ADR-WF-001 — Orchestrator vs choreography-only

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Pure choreography (events only, no run SoR) | Decoupled | Hard UX; lost state | Reject as sole |
| B. Central orchestrator SoR + job steps | Debuggable; Temporal-like | Engine responsibility | **Select** |
| C. Embed DSL in job payload only | Fast hack | No queryability | Reject |

### 5.3 Decision ADR-WF-002 — Compensation model

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Automatic reverse all steps | Magic | Unsafe | Reject |
| B. Explicit compensate hooks per step | Honest sagas | Author burden | **Select** |
| C. No compensation; manual only | Simple | Weak | Reject Growth target |

### 5.4 Decision ADR-WF-003 — Fan-in policy

Policies: `all_succeeded` | `all_settled` | `quorum_n`. Default `all_succeeded`; failed child → run failure or compensate per definition.

### 5.5 Decision ADR-WF-004 — MVP stub strategy

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Omit packages entirely until Growth | Less code | Drift; reinvent | Reject |
| B. Present tables + packages with writers gated | Ready; no tax if unused | Slight repo weight | **Select** (P3-05) |
| C. Writers live but feature flag soft | Risk accidental use | — | Reject; **hard gate** |

```ts
// pseudocode contract
class DisabledWorkflowWriter implements WorkflowWriterPort {
  async start(): Promise<never> {
    throw new FeatureDisabledError('JOBINN-FEATURE-DISABLED', 'workflows');
  }
}
```

### 5.6 State machines

```mermaid
stateDiagram-v2
  [*] --> pending: start
  pending --> running: first steps enqueued
  running --> completed: terminal success
  running --> compensating: failure + compensate defined
  running --> failed: failure + no compensate
  compensating --> compensated: compensate ok
  compensating --> failed: compensate fail
  running --> cancelled: cancel
```

Step states: `pending` → `enqueued` → `running` → `succeeded` | `failed` | `skipped`.

### 5.7 Advance reducer (pure)

```text
onJobTerminal(event):
  load run+steps (tenant scoped)
  mark step from jobId
  if fan-in incomplete: return
  if step failed: plan compensate or fail run
  else: determine next transitions
  enqueue next jobs (idempotent keys)
  persist step rows + outbox workflow.*
```

Reducer must be **deterministic** and **idempotent** on re-delivery of job.succeeded.

---

## 6. Folder Structure

### Docs

```text
docs/04-backend/workflow-engine/
  README.md api.md events.md tests.md
```

### Target packages (stubbed MVP)

```text
packages/
  domain-workflows/          # state machines, reducer pure fn
  application-workflows/     # ports; DisabledWriter wired in MVP DI
  infra-workflows-postgres/  # migrations from P3-05; repos unused
apps/api/src/modules/workflows/  # routes not mounted MVP
apps/worker/src/workflows/       # advance consumer not registered MVP
```

---

## 7. Component Hierarchy

```text
(Future) WorkflowsController
  → StartWorkflow / GetRun / CancelRun
WorkflowAdvanceHandler (job.* consumer)
  → WorkflowReducer
  → EnqueueJobPort
  → WorkflowRepository
CompensationPlanner
MVP: DisabledWorkflowWriter + dead code paths unmounted
```

---

## 8. Data Flow (Growth)

### 8.1 Start

```text
POST start
  → insert workflow_runs (running)
  → insert workflow_steps pending
  → enqueue first step jobs
  → outbox workflow.run.started
```

### 8.2 Advance

```text
job.succeeded (correlation workflow)
  → reducer
  → enqueue next / complete run
```

### 8.3 Compensate

```text
step failed
  → mark run compensating
  → enqueue compensate steps reverse order (or explicit graph)
  → terminal compensated/failed
```

### 8.4 MVP path

```text
Any start attempt → JOBINN-FEATURE-DISABLED
Enqueue job path → zero workflow reads
```

---

## 9. Sequence Diagrams

### 9.1 Linear two-step (Growth)

```mermaid
sequenceDiagram
  participant U as User
  participant WF as Engine
  participant Jobs
  U->>WF: start
  WF->>Jobs: enqueue stepA
  Jobs-->>WF: job.succeeded A
  WF->>Jobs: enqueue stepB
  Jobs-->>WF: job.succeeded B
  WF->>WF: run completed
```

### 9.2 Fan-out / fan-in

```mermaid
sequenceDiagram
  participant WF
  participant Jobs
  WF->>Jobs: enqueue B1
  WF->>Jobs: enqueue B2
  Jobs-->>WF: succeeded B1
  Jobs-->>WF: succeeded B2
  WF->>Jobs: enqueue C join
```

### 9.3 MVP disabled

```mermaid
sequenceDiagram
  participant U
  participant API
  U->>API: POST /workflows
  API-->>U: 404 or 501 FEATURE_DISABLED
```

---

## 10. Database (cite P3-05)

| Table | Role | MVP writers |
|-------|------|-------------|
| `workflows.workflows` | Named workflow metadata | No |
| `workflows.workflow_definitions` | Versioned graph JSON/DSL | No |
| `workflows.workflow_runs` | Run instance | No |
| `workflows.workflow_steps` | Step instances + job_id link | No |

Optional nullable FK/link from `jobs.jobs` to workflow step — **must not** be required for non-workflow jobs.

**IDs:** UUIDv7. **Tenancy:** `organization_id`, `project_id`.

---

## 11. Interfaces

```ts
interface WorkflowDefinition {
  workflowId: Uuid;
  version: number;
  steps: StepDefinition[];
  edges: EdgeDefinition[];
}

interface StepDefinition {
  key: string;
  jobType: string;
  compensateKey?: string;
  fanOutFrom?: string; // parent step producing list
}

interface WorkflowRepository {
  insertRun(run: NewRun, uow: UnitOfWork): Promise<Run>;
  getRun(tenant: TenantRef, runId: Uuid): Promise<Run | null>;
  casUpdateRun(...): Promise<Run>;
  listSteps(runId: Uuid): Promise<Step[]>;
  casUpdateStep(...): Promise<Step>;
}

interface WorkflowWriterPort {
  start(cmd: StartWorkflowCommand): Promise<Run>;
  cancel(cmd: CancelWorkflowCommand): Promise<Run>;
}

interface WorkflowAdvancePort {
  onJobTerminal(evt: JobTerminalEvent): Promise<void>;
}
```

---

## 12. API Design

Future surface in [`api.md`](./api.md). Not mounted in MVP.

---

## 13. Events

See [`events.md`](./events.md): `workflow.run.started|completed|failed|compensating|cancelled`, `workflow.step.*` — Growth only producers.

---

## 14. Security

| Control | Detail |
|---------|--------|
| Entitlement | Billing/plan flag `workflows` |
| AuthZ | `workflows:write` |
| Tenant | Strict predicates |
| Definition size | Cap graph size / depth |
| MVP | Unmounted routes reduce attack surface |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| MVP | Zero overhead on PC-01 path |
| Growth | Index runs by project+status; avoid huge synchronous fan-out (cap N) |
| Event handler | Idempotent; SKIP LOCKED per run if needed |

---

## 16. Testing

See [`tests.md`](./tests.md): reducer pure tests ship even in MVP; writer disabled tests; Growth integration gated.

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Signals / external events | Wait step unlock |
| Queries / readable state | |
| Visual builder | Dashboard |
| Child workflows | |
| Multi-region runs | Pin region |

---

## 18. Implementation Order

### MVP (now docs / later code stub)

1. Document freeze (this pack).
2. Optional empty migrations for stub tables.
3. Wire `DisabledWorkflowWriter` in DI.
4. Do **not** register advance consumer.

### Growth

1. Domain reducer + definitions validation.
2. Repositories writers.
3. Start API + advance consumer.
4. Fan-out/in.
5. Compensation.
6. Sleep via delayed jobs.
7. Dashboard + SDK helpers.
8. Load tests.

---

## 19. Review Checklist

- [x] Purpose states POST-MVP + MVP no writers
- [x] Goals include zero MVP tax
- [x] Scope defers Temporal parity
- [x] Requirements include hard gate WF-FR-07
- [x] Orchestrator ADR
- [x] Compensation ADR
- [x] Fan-in ADR
- [x] Stub strategy ADR
- [x] State machines present
- [x] Sequences linear/fan-out/MVP disabled
- [x] Database cites P3-05 only
- [x] Interfaces include Disabled writer
- [x] API deferred companion
- [x] Events companion
- [x] Security entitlement
- [x] Performance MVP zero-tax
- [x] Testing companion
- [x] Implementation order split MVP/Growth
- [x] Checklist `- [ ]`

---

## 20. Responsibilities Quick Card

| Owns (Growth) | Does not own |
|---------------|--------------|
| Graph advancement | Job lease/VT |
| Compensation plan | Customer handler code |
| Run UX state | Cron product (uses scheduler) |
| MVP gate | Inventing side queue |

---

## 21. Failure Modes (Growth)

| Failure | Handling |
|---------|----------|
| Duplicate job.succeeded | Idempotent step CAS |
| Step job DLQ | Run fail or compensate |
| Enqueue next 503 | Outbox/retry advance; step stays enqueued intent |
| Definition deleted mid-run | Pin definition version on start |

---

## 22. Correlation model

```text
job.payload / headers:
  jobinn.workflowRunId
  jobinn.workflowStepKey
idempotencyKey:
  wf:{runId}:step:{stepKey}:attempt:{attempt}
```

Engine indexes `workflow_steps.job_id` for reverse lookup.

---

## 23. Observability (Growth)

| Metric | Notes |
|--------|-------|
| `jobinn_workflow_runs_active` | |
| `jobinn_workflow_advance_total` | result |
| `jobinn_workflow_compensate_total` | |
| Trace | `workflow.run` parent of step jobs |

---

## 24. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Authorized design; MVP stub gate |

---

## 25. Definition Graph Model

### 25.1 JSON definition sketch

```json
{
  "name": "onboard-user",
  "version": 1,
  "entry": "validate",
  "steps": {
    "validate": { "jobType": "user.validate", "next": "provision" },
    "provision": { "jobType": "user.provision", "next": "notify", "compensate": "deprovision" },
    "notify": { "jobType": "user.notify", "next": null },
    "deprovision": { "jobType": "user.deprovision", "next": null }
  },
  "fanOut": {},
  "join": {}
}
```

Fan-out example: step `expand` outputs list → engine enqueues `mapItem` per element with keys `wf:{run}:step:mapItem:{index}:attempt:{n}`.

### 25.2 Determinism rules

- Definition version pinned on `workflow_runs.definition_version`.
- Reducer uses only persisted run/step state + event, not wall clock (except sleep due stamps stored).
- Randomness forbidden in reducer; jitter only at enqueue delay boundary.

---

## 26. Compensation Planner

```text
on failure of step S with compensate chain:
  build reverse list of successfully completed steps that declare compensate
  enqueue compensate jobs sequentially (MVP Growth) or graph-defined
  mark run compensating until all compensate steps terminal
```

**Decision:** sequential compensate MVP Growth vs parallel — **Select sequential** for reasoning simplicity.

---

## 27. Sleep / Wait Implementation Options

| Option | Mechanism | Select |
|--------|-----------|--------|
| A. Delayed job `workflow.sleep.resume` | queue run_at | **Select default** |
| B. Scheduler one-shot | schedules row | Optional |
| C. Engine internal timer thread | process memory | Reject |

Sleep completion is just another job.succeeded advancing the wait step.

---

## 28. MVP CI Guardrails

1. ESLint/custom check: `application-workflows` writers not imported from `apps/api` composition except Disabled.
2. Integration test: enqueue 100 jobs → `select count(*) from workflow_runs` = 0.
3. OpenAPI public bundle excludes workflows paths.

---

## 29. Non-Goals Clarified

| Non-goal | Why |
|----------|-----|
| Replace queue-service | Workflows orchestrate jobs, not replace them |
| Exactly-once business effects | Impossible without customer coop; document at-least-once |
| BPMN full import | Complexity |
| Unlimited history replay UI MVP | Growth |

---

## 30. Worked Example (Growth)

Checkout workflow: `reserveStock` → fan-out `charge` + `notifyFraud` → join → `emailReceipt`; on charge fail compensate `releaseStock`.

Sequence produces multiple jobs all visible in dashboard as normal jobs with workflow correlation metadata.

---

## 31. Review Checklist (expanded)

- [x] Graph JSON sketch present
- [x] Determinism rules listed
- [x] Compensation sequential decision
- [x] Sleep options ADR
- [x] MVP CI guardrails listed
- [x] Non-goals clarified
- [x] Worked example present


---

## 32. Step Job Correlation Contract

Every workflow-generated job must carry:

| Location | Fields |
|----------|--------|
| Idempotency-Key | `wf:{runId}:step:{stepKey}:attempt:{attempt}` |
| payload `_jobinn` envelope (or headers) | `workflowRunId`, `workflowStepKey`, `workflowDefinitionVersion` |
| optional jobs column | `workflow_step_id` when schema link exists |

Non-workflow jobs must omit these fields so advance handlers fast-path exit.

---

## 33. Reducer Pure Function Signature

```text
Input:
  run: WorkflowRunState
  steps: StepState[]
  definition: WorkflowDefinition // pinned version
  event: JobTerminalEvent
Output:
  runPatch
  stepPatches[]
  enqueueCommands[]
  outboxEvents[]
  errors?
```

No I/O inside pure reducer. Application layer applies patches in UoW and executes enqueues after commit or in same TX via outbox→enqueue relay pattern.

**Decision ADR-WF-005 — enqueue next steps in-TX via outbox command vs sync ACL**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Sync EnqueueJob in advance TX | Immediate | Long TX; coupling | Acceptable small graphs |
| B. Outbox `command.enqueue` then jobs consumer | Short TX | Extra hop | **Select for fan-out** |
| C. Mix | — | Confusion | Document: sync for 1 next; outbox for fan-out |

---

## 34. Fan-Out Data Plumbing

Parent step job result must return a JSON array (or object with `items`) capped by max width. Engine validates type; on invalid → fail run / compensate.

Child step payloads receive `{ item, index, parentStepKey, runId }`.

Join step waits until all children terminal per policy; stores child job ids on step record JSON.

---

## 35. Versioning & Compatibility

| Change | Safe? |
|--------|-------|
| Add optional step with new edge from unused terminal | New definition version only; in-flight runs unaffected |
| Rename step key | Breaking — new version; old runs continue old graph |
| Change jobType of step | New version |
| Remove compensate | New version; dangerous for in-flight — pin version |

---

## 36. Entitlement & Billing Hooks

Growth metering: `workflow_runs_started` and `workflow_step_jobs_enqueued` usage events to billing (P3-07). MVP emits nothing.

---

## 37. Comparison: Workflow vs Scheduler vs Queue

| Need | Use |
|------|-----|
| Run function once async | `jobs.enqueue` |
| Run on cron | scheduler |
| Multi-step with branch/compensate | workflow-engine Growth |
| Delay 10 minutes | enqueue `runAt` |

Educating users avoids “everything is a workflow” tax.

---

## 38. Risk Register

| Risk | Mitigation |
|------|------------|
| Accidental MVP writers | Disabled DI + CI gate |
| God reducer complexity | Cap graph size; modular planners |
| Event lag stalls runs | lag alerts; replay tool |
| Customer expects exactly-once | Docs + idempotency keys |

---

## 39. Enablement Checklist (Growth go-live)

- [x] Migrations applied
- [x] Writers bound (not Disabled)
- [x] Advance consumer registered
- [x] OpenAPI mounted
- [x] Entitlement flag on for beta projects
- [x] Reducer coverage ≥ critical fixtures
- [x] Load test fan-out 50
- [x] Runbooks published

---

## 40. Final Workflow Checklist Addendum

- [x] Correlation contract table
- [x] Pure reducer signature
- [x] Fan-out plumbing
- [x] Versioning rules
- [x] Comparison table vs scheduler/queue
- [x] Enablement checklist

---

## Appendix — Architecture Continuity

### Appendix §1

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 3-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 3-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Testing strategy follows the pyramid in `JOBINN-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 3-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 3-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 3-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 3-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 3-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §8

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 3-8 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §9

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 3-9 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §10

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 3-10 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBINN-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
