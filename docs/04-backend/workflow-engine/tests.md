# Workflow Engine — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-WF-TEST` |
| **Status** | Authorized design 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), P1-11 |

---

## 1. Purpose

Define test matrix emphasizing **pure reducer unit tests** (shippable anytime) and **hard gates** that MVP cannot write workflow rows or mount APIs. Growth integration tests remain planned.

---

## 2. Goals

Deterministic graph advancement tests without infra; entitlement/disabled writer tests; no regression that hooks enqueue→workflow.

---

## 3. Scope

Domain reducer + disabled writer. Out: full Growth e2e until enabled.

---

## 4. Requirements

| ID | Req |
|----|-----|
| T-WF-01 | Reducer pure tests for linear, fan-out, compensate |
| T-WF-02 | Disabled writer throws FEATURE_DISABLED |
| T-WF-03 | Enqueue integration smoke asserts no workflow table writes |
| T-WF-04 | Idempotent advance on duplicate job.succeeded |

---

## 5. Architecture

```mermaid
flowchart TB
  U[Unit reducer] --> G[Gate tests MVP]
  G --> I[Growth integration future]
```

**Decision:** Invest in pure reducer tests early — highest ROI before enabling writers.

---

## 6. Folder Structure

`domain-workflows/**/*.test.ts` (allowed MVP), `application-workflows/**/disabled-writer.test.ts`, Growth `*.int.test.ts` behind tag `@growth`.

---

## 7. Component Hierarchy

`InMemoryWorkflowRepository` for unit advance tests.

---

## 8. Data Flow

```text
given run state fixture → apply JobSucceeded → expect next enqueues commands
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant T as Test
  participant R as Reducer
  T->>R: job.succeeded stepA
  R-->>T: enqueue stepB command
  T->>R: duplicate job.succeeded stepA
  R-->>T: no new commands
```

---

## 10. Database

Growth: testcontainers on workflows schema. MVP: optional assert tables empty after enqueue suite.

---

## 11. Interfaces

N/A.

---

## 12. API Design tests

MVP public OpenAPI snapshot excludes workflow paths; Growth contract suite separate.

---

## 13. Events tests

Consumer ignores jobs without correlation; duplicate terminal events safe.

---

## 14. Security

Cross-tenant run get returns null; entitlement false blocks start.

---

## 15. Performance

Reducer handles fan-out N=100 plan in memory under 50ms unit budget (example).

---

## 16. Testing Matrix

### Unit — reducer

| ID | Case |
|----|------|
| U1 | Linear A→B→complete |
| U2 | Fan-out two children → join |
| U3 | Child fail → compensate order |
| U4 | Duplicate succeeded no double enqueue |
| U5 | Cancel mid-run marks cancelled |
| U6 | Quorum fan-in policy |

### MVP gates

| ID | Case |
|----|------|
| G1 | DisabledWorkflowWriter.start throws |
| G2 | DI composition uses Disabled writer |
| G3 | Enqueue job suite → workflow_runs count 0 |
| G4 | Routes not registered |

### Growth integration (planned)

| ID | Case |
|----|------|
| I1 | Start→job→advance→complete |
| I2 | Crash mid-advance recovers via event replay |
| I3 | DLQ step triggers compensate |

---

## 17. Future Expansion

Property-based random DAGs; chaos kill advance worker.

---

## 18. Implementation Order

Reducer units → disabled writer → MVP gate in CI → Growth tagged tests when enabled.

---

## 19. Review Checklist

- [x] Pure reducer priority stated
- [x] MVP gate tests mandatory
- [x] Idempotent advance covered
- [x] Growth tests clearly deferred/tagged
- [x] Checklist `- [ ]`

---

## 20. Fixture Graphs

Ship fixtures: `linear.json`, `fanout-join.json`, `compensate.json`, `sleep.json` for reducer tests.

---

## 21. Review Checklist (expanded)

- [x] Fixture graphs listed


---

## 22. Reducer Case Details

| ID | Graph | Event | Expect |
|----|-------|-------|--------|
| U7 | linear | fail A with compensate | enqueue compensate; status compensating |
| U8 | linear | succeed compensate | compensated |
| U9 | fan-out | one child fail quorum | per policy fail/continue |
| U10 | sleep | sleep job succeeded | enqueue next |
| U11 | cancel | cancel cmd | no further enqueues |

---

## 23. Gate Test Pseudocode

```text
test mvp_di_uses_disabled_writer:
  container = buildMvpContainer()
  writer = container.get(WorkflowWriterPort)
  assert type(writer) == DisabledWorkflowWriter
  assertThrows(FEATURE_DISABLED, writer.start(...))
```

```text
test enqueue_does_not_touch_workflows:
  enqueue 10 jobs
  assert query("select count(*) from workflows.workflow_runs") == 0
```

---

## 24. Growth Integration Outline

1. Publish definition fixture linear.
2. Start run.
3. Simulate worker complete step jobs via jobs API.
4. Relay job.succeeded to advance handler.
5. Assert run completed + events.

---

## 25. Property: No Enqueue Without Step Row

∀ enqueueCommands from reducer, ∃ step patch creating/linking job idempotency key.

---

## 26. Performance Unit

Fan-out 50 children plan generation < 50ms on reference laptop.

---

## 27. Contract

MVP bundle excludes paths containing `/workflows`.

---

## 28. Review Checklist (final)

- [x] Reducer cases detailed
- [x] Gate pseudocode present
- [x] Growth outline present
- [x] MVP OpenAPI exclusion asserted

---

## Appendix — Continuity

### Appendix §1

Testing strategy follows the pyramid in `JOBORC-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 13-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 13-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBORC-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 13-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBORC-P2-06`, `JOBORC-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBORC-P1-04` AR-R05, `JOBORC-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBORC-P1-09`); errors use Problem+JSON and `JOBORC-*` codes (`JOBORC-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBORC-P1-03`, `JOBORC-P1-05`). Local emphasis for this document: continuity item 13-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBORC-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBORC-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 13-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBORC-P2-13`). Local emphasis for this document: continuity item 13-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 13-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBORC-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
