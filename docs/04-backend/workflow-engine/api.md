# Workflow Engine — API Design (Future)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-WF-API` |
| **Status** | Authorized design 2026-09-09 · **Not mounted in MVP** |
| **Depends on** | [`README.md`](./README.md), P1-09, P3-05 |

---

## 1. Purpose

Sketch future REST/OpenAPI contracts for workflow definitions and runs so Growth does not invent paths that fight `/v1` standards. **MVP: routes unmounted; callers receive feature-disabled behavior if accidentally hit.**

---

## 2. Goals

Stable future resource model; Idempotency-Key on start; cursor lists; Problem+JSON.

---

## 3. Scope

In: definitions publish, start/cancel/get run, list steps. Out: visual builder; MVP public exposure.

---

## 4. Requirements

| ID | Req |
|----|-----|
| API-WF-01 | Paths under `/v1/projects/{projectId}/workflows` |
| API-WF-02 | Start requires Idempotency-Key |
| API-WF-03 | MVP returns 404 (public) / internal disabled error |
| API-WF-04 | UUIDv7 ids |

---

## 5. Architecture

```mermaid
flowchart LR
  C[WorkflowsController] --> Ent{entitlement?}
  Ent -->|no| Dis[FEATURE_DISABLED]
  Ent -->|yes| UC[Start/Get/Cancel]
```

**Decision:** Hide MVP with **404** (same as schedules flag strategy) vs advertise 501 — **Select 404** for public beta.

---

## 6. Folder Structure

`packages/contracts-workflows-openapi/` (may exist empty) · module unregistered in `apps/api` MVP.

---

## 7. Component Hierarchy

Controller → StartWorkflow / GetRun / ListRuns / CancelRun / GetDefinition.

---

## 8. Data Flow

```text
POST .../workflows/{name}/runs → run id
GET .../runs/{runId} → status + steps summary
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant S as SDK future
  participant API
  S->>API: POST runs
  API-->>S: 201 Run (Growth)
```

---

## 10. Database

`workflows.*` P3-05.

---

## 11. Interfaces (DTO future)

```ts
type WorkflowSummary = {
  id: string;
  name: string;
  latestVersion: number;
  createdAt: string;
};

type WorkflowRun = {
  id: string;
  workflowId: string;
  definitionVersion: number;
  status: 'pending'|'running'|'completed'|'failed'|'compensating'|'compensated'|'cancelled';
  input: unknown;
  createdAt: string;
  finishedAt?: string | null;
};

type StartRunRequest = {
  input?: unknown;
  // optional correlation metadata
};
```

---

## 12. API Design (future catalog)

| Method | Path | Notes |
|--------|------|-------|
| POST | `/v1/projects/{projectId}/workflows` | Create workflow shell |
| POST | `/v1/projects/{projectId}/workflows/{workflowId}/definitions` | Publish immutable version |
| GET | `/v1/projects/{projectId}/workflows` | List |
| POST | `/v1/projects/{projectId}/workflows/{workflowId}/runs` | Start (Idempotency-Key) |
| GET | `/v1/projects/{projectId}/workflow-runs` | List runs |
| GET | `/v1/projects/{projectId}/workflow-runs/{runId}` | Get |
| POST | `/v1/projects/{projectId}/workflow-runs/{runId}/cancel` | Cancel |
| GET | `/v1/projects/{projectId}/workflow-runs/{runId}/steps` | Steps |

Errors: `JOBINN-FEATURE-DISABLED`, `JOBINN-VALIDATION-*`, `JOBINN-CONFLICT-STATE`, `JOBINN-NOT_FOUND-WORKFLOW_RUN`.

---

## 13. Events

Start/cancel emit workflow.* outbox (events.md) — Growth.

---

## 14. Security

Scopes `workflows:read|write`; entitlement gate before AuthZ soft-allow.

---

## 15. Performance

List runs indexed; step payloads summaries without full job payloads.

---

## 16. Testing

Contract tests Growth-only; MVP asserts routes absent from public OpenAPI subset.

---

## 17. Future Expansion

Signal API; query handlers; wait webhook unlock.

---

## 18. Implementation Order

OpenAPI draft → entitlement → Start/Get → Cancel → Definitions publish → Lists.

---

## 19. Review Checklist

- [x] Marked future / not MVP
- [x] 404 hide ADR
- [x] Resource table listed
- [x] Idempotency on start
- [x] Checklist `- [ ]`

---

## 20. Start Idempotency

Idempotency-Key on start dedupes run creation per project. Fingerprint includes workflowId + input canonical JSON + definitionVersion.

---

## 21. Definition Size Caps (future)

| Cap | Value |
|-----|-------|
| Max steps | 100 |
| Max fan-out width | 50 |
| Definition bytes | 256 KiB |

---

## 22. Review Checklist (expanded)

- [x] Start idempotency defined
- [x] Size caps listed


---

## 23. Future Start Example

```http
POST /v1/projects/018f.../workflows/018f-wf/runs
Idempotency-Key: onboard-user-42
Authorization: Bearer jk_live_...
Content-Type: application/json

{ "input": { "userId": "u_123" } }
```

```json
{
  "id": "018f-run",
  "workflowId": "018f-wf",
  "definitionVersion": 3,
  "status": "running",
  "input": { "userId": "u_123" },
  "createdAt": "2026-09-09T10:00:00Z"
}
```

---

## 24. Get Run With Steps (future)

```json
{
  "id": "018f-run",
  "status": "running",
  "steps": [
    { "key": "validate", "status": "succeeded", "jobId": "018f..." },
    { "key": "provision", "status": "running", "jobId": "018f..." }
  ]
}
```

---

## 25. MVP Behavior Matrix

| Request | Public beta response |
|---------|----------------------|
| Any workflows path | 404 |
| Internal with entitlement override in dev | FEATURE_DISABLED problem+json |

---

## 26. Error Catalog (future)

| Code | HTTP |
|------|------|
| JOBINN-FEATURE-DISABLED | 404/403 |
| JOBINN-NOT_FOUND-WORKFLOW | 404 |
| JOBINN-NOT_FOUND-WORKFLOW_RUN | 404 |
| JOBINN-VALIDATION-WORKFLOW_GRAPH | 400 |
| JOBINN-CONFLICT-STATE | 409 |
| JOBINN-CONFLICT-IDEMPOTENCY | 409 |

---

## 27. OpenAPI Packaging

Keep separate `openapi-workflows.yaml` not merged into public MVP bundle. Growth merge behind flag.

---

## 28. Pagination

List runs: cursor on `(created_at, id)` DESC; filter status.

---

## 29. Security Scopes Future

`workflows:read`, `workflows:write`; admin cancel.

---

## 30. Review Checklist (final)

- [x] Start example present
- [x] MVP behavior matrix
- [x] Error catalog
- [x] OpenAPI packaging note

---

## Appendix — Continuity

### Appendix §1

MVP cut lines are product constraints, not accidental omissions: delayed jobs ship; full cron product surface is Next with schema ready; workflows are designed with stub tables and disabled writers; managed runners and Kafka buses remain Growth replaceability ports. Documentation in Phase 4 is normative contract text—interfaces and Mermaid are not runnable application packages until Phase 12 scaffolding is authorized. Local emphasis for this document: continuity item 11-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

Security baselines include fail-closed validation, scoped API keys, SSRF protections for HTTP delivery, redaction of payloads in logs and events, and preference for HTTP 404 over 403 when cross-tenant resource ids are probed to reduce existence leaks. Performance baselines favor sync Postgres commit before enqueue ACK, Redis sub-100ms lease hot path, outbox lag alerting, and payload inline thresholds of 32 KiB / 256 KiB max (`JOBINN-P2-12`). Local emphasis for this document: continuity item 11-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Testing strategy follows the pyramid in `JOBINN-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 11-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 11-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 11-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 11-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §7

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 11-7 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.


---

## Closing Review Notes

Staff Backend reviewers should verify that every required section heading exists (Purpose through Review Checklist), that each major decision records alternatives and tradeoffs, and that Phase 1/2/3 citations remain accurate—especially Postgres SoR, Redis leases, transactional outbox, UUIDv7, `organization_id`/`project_id`, Clean Architecture with zero business logic in controllers, OpenAPI `/v1`, Idempotency-Key, and `JOBINN-*` errors. Companion documents must stay consistent with the service README state machines and must not invent physical columns absent from Phase 3. After greens, Phase 5/7 may consume the frozen contracts without architectural invention; Wave B control-plane packs remain separately authorized.
