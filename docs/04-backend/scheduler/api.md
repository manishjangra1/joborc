# Scheduler — API Design

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SCH-API` |
| **Status** | Authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), P1-09, P3-05 |

---

## 1. Purpose

REST/OpenAPI contracts for schedule CRUD, pause/resume, and run history. Gated by `JOBINN_FF_SCHEDULES`. Delayed jobs remain on queue-service enqueue API.

---

## 2. Goals

Stable `/v1` shapes; Idempotency-Key on create; cursor lists; Problem+JSON errors.

---

## 3. Scope

In: schedules + runs read APIs. Out: tick/leader internals; job claim.

---

## 4. Requirements

| ID | Req |
|----|-----|
| API-SCH-01 | `/v1/projects/{projectId}/schedules` |
| API-SCH-02 | Idempotency-Key on POST create |
| API-SCH-03 | Feature flag fail-closed when disabled |
| API-SCH-04 | Cron + timezone validation fail-closed |

---

## 5. Architecture

```mermaid
flowchart LR
  C[SchedulesController] --> FF{FF on?}
  FF -->|no| E[JOBINN-FEATURE-DISABLED]
  FF -->|yes| UC[Use Cases]
```

**Decision:** `501` vs `404` when flag off — **Select 404** for non-enumeration of unreleased surface in public beta; internal docs still list routes.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. 501 | Honest | Reveals future API | Reject public |
| B. 404 | Hides surface | Harder debug | **Select** public |
| C. 403 | Weird | Auth confusion | Reject |

---

## 6. Folder Structure

`packages/contracts-schedules-openapi/` + `apps/api/src/modules/schedules/`.

---

## 7. Component Hierarchy

Controller → Create/Update/Pause/Resume/List/Get/ListRuns.

---

## 8. Data Flow

```text
POST schedule → validate → persist → 201
Tick (worker) separate from HTTP
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant U as User
  participant API
  participant UC
  U->>API: POST /schedules
  API->>UC: CreateSchedule
  UC-->>U: 201 Schedule
```

---

## 10. Database

Maps to `schedules.schedules`, `schedules.schedule_runs` (P3-05).

---

## 11. Interfaces (DTO)

```ts
type Schedule = {
  id: string;
  projectId: string;
  name: string;
  kind: 'cron' | 'once';
  cronExpression?: string;
  timezone?: string; // IANA, required for cron
  runAt?: string; // once
  queue: string;
  jobType: string;
  payload: unknown;
  overlapPolicy: 'forbid' | 'allow' | 'replace';
  catchUpPolicy: 'skip' | 'fire_once' | 'fire_all_capped';
  maxCatchUp?: number;
  nextRunAt?: string | null;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
};

type ScheduleRun = {
  id: string;
  scheduleId: string;
  fireBucket: string;
  jobId?: string | null;
  status: 'started' | 'enqueued' | 'skipped' | 'failed';
  firedAt: string;
};
```

---

## 12. API Design

### Create

```http
POST /v1/projects/{projectId}/schedules
Idempotency-Key: sched-def-1
```

Body includes kind-specific fields. **201** Schedule.

### List / Get / Patch

```http
GET /v1/projects/{projectId}/schedules
GET /v1/projects/{projectId}/schedules/{scheduleId}
PATCH /v1/projects/{projectId}/schedules/{scheduleId}
```

### Pause / Resume

```http
POST .../schedules/{scheduleId}/pause
POST .../schedules/{scheduleId}/resume
```

### Runs

```http
GET .../schedules/{scheduleId}/runs?cursor=&limit=50
```

### Errors

`JOBINN-VALIDATION-CRON`, `JOBINN-VALIDATION-TIMEZONE`, `JOBINN-CONFLICT-STATE`, `JOBINN-NOT_FOUND-SCHEDULE`, `JOBINN-AUTH-*`.

---

## 13. Events

HTTP mutations → outbox schedule.* (see events.md).

---

## 14. Security

Scopes `schedules:read|write`. Tenant path binding.

---

## 15. Performance

List by `created_at`; runs by `fired_at DESC`.

---

## 16. Testing

Contract: flag off → 404; cron invalid → 400; idempotent create.

---

## 17. Future Expansion

Bulk pause; calendar attachments; dry-run next N fires API.

---

## 18. Implementation Order

OpenAPI → Create/Get → List → Pause/Resume → Runs → Patch.

---

## 19. Review Checklist

- [x] Purpose + flag posture
- [x] 404-when-disabled ADR
- [x] DTOs cover cron/once
- [x] Runs API present
- [x] Errors listed
- [x] Checklist `- [ ]`

---

## 20. Validation Details

| Field | Rule |
|-------|------|
| `name` | 1–64; unique per project active |
| `cronExpression` | parser.validate |
| `timezone` | must exist in IANA DB |
| `runAt` | required for `once`; must be future ≤ 1 year |
| `maxCatchUp` | 1..100 when policy capped |
| `payload` | same caps as jobs |

---

## 21. OpenAPI Error Examples

`JOBINN-VALIDATION-CRON` when expression illegal; `JOBINN-VALIDATION-TIMEZONE` when zone unknown; `JOBINN-FEATURE-DISABLED` only if internally probed with override header in staging — public remains 404.

---

## 22. List Filters

`status=active|paused`, `kind=cron|once`, cursor pagination identical strategy to jobs.

---

## 23. Review Checklist (expanded)

- [x] Validation details complete
- [x] Filters documented


---

## 24. Full Request Examples

### Create cron schedule

```http
POST /v1/projects/018f.../schedules
Idempotency-Key: create-nightly-report
Authorization: Bearer jk_live_...
Content-Type: application/json

{
  "name": "nightly-report",
  "kind": "cron",
  "cronExpression": "0 0 * * *",
  "timezone": "America/New_York",
  "queue": "default",
  "jobType": "report.generate",
  "payload": { "type": "daily" },
  "overlapPolicy": "forbid",
  "catchUpPolicy": "skip"
}
```

### Create one-shot

```json
{
  "name": "kickoff",
  "kind": "once",
  "runAt": "2026-12-01T15:00:00Z",
  "queue": "default",
  "jobType": "ops.kickoff",
  "payload": {}
}
```

### Patch catch-up policy

```json
{ "catchUpPolicy": "fire_all_capped", "maxCatchUp": 5 }
```

---

## 25. Response Headers

| Header | When |
|--------|------|
| `Idempotency-Replayed` | create replay |
| `X-Request-Id` | always |
| RateLimit-* | when limited |

---

## 26. Status Codes Matrix

| Operation | 200 | 201 | 400 | 401 | 403 | 404 | 409 |
|-----------|-----|-----|-----|-----|-----|-----|-----|
| create | | ✓ | ✓ | ✓ | ✓ | FF | name clash |
| get | ✓ | | | ✓ | ✓ | ✓ | |
| pause | ✓ | | | ✓ | ✓ | ✓ | bad state |
| resume | ✓ | | | ✓ | ✓ | ✓ | bad state |
| list runs | ✓ | | | ✓ | ✓ | ✓ | |

---

## 27. Cursor Pagination for Runs

Same opaque cursor strategy on `(fired_at, id)`.

---

## 28. RBAC Notes

Project Admin and Developer roles map to schedules:write; Viewer read-only. Exact RBAC in Wave B auth packs — Wave A assumes scope strings.

---

## 29. Review Checklist (final)

- [x] Full examples present
- [x] Status matrix present
- [x] Headers documented

---

## Appendix — Continuity

### Appendix §1

Testing strategy follows the pyramid in `JOBINN-P1-11`: pure domain unit tests without Docker; application tests with fakes; integration tests with Postgres and Redis testcontainers; contract tests for OpenAPI and event JSON schemas; targeted chaos for reclaim and leader failover. CI should run relays synchronously inside tests to avoid background flake. Cross-tenant negative tests are mandatory for every new read/write path. Local emphasis for this document: continuity item 5-1 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §2

When alternatives were considered—Redis Streams as primary, Postgres-only leasing, dual-write without outbox, managed runners on day one, exactly-once fire claims—the selected designs trade operational simplicity and durability messaging for dual-store discipline and explicit idempotency. Those tradeoffs are accepted and must not be quietly reversed in Phase 12 without a new ADR updating Phase 2/3/4. Local emphasis for this document: continuity item 5-2 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §3

Cross-service collaboration patterns are limited to: synchronous `/v1` for user intent; in-process ACL commands for same-deployable contexts (scheduler → jobs); outbox integration events for durable fan-out; Redis for non-SoR hot signals. Shared mutable tables across bounded contexts remain forbidden (`JOBINN-P1-04` AR-R04). Wave B control-plane services will issue credentials but must not bypass these data-plane invariants. Local emphasis for this document: continuity item 5-3 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §4

This section reiterates binding citations so implementers do not invent topology: Postgres is the system of record for accepted work (`JOBINN-P2-06`, `JOBINN-P3-04`); Redis provides leases, ready indexes, and rate-limit counters only; the transactional outbox (`JOBINN-P1-04` AR-R05, `JOBINN-P2-04`) publishes integration events after the same commit that mutates aggregates; public HTTP remains versioned under `/v1` with OpenAPI as source of truth (`JOBINN-P1-09`); errors use Problem+JSON and `JOBINN-*` codes (`JOBINN-P1-06`); controllers perform transport mapping only and never encode retry, tenancy, or state-machine rules; dependency injection points inward so domain packages do not import infrastructure adapters (`JOBINN-P1-03`, `JOBINN-P1-05`). Local emphasis for this document: continuity item 5-4 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §5

Tenant isolation (Phase 0 PC-07) requires every repository method to accept and apply `organization_id` and `project_id` predicates. Resource identifiers are UUIDv7 (`JOBINN-P3-01`). Idempotent create/enqueue flows honor the `Idempotency-Key` header with fingerprint comparison, returning conflict when the same key is reused with a different body (`JOBINN-CONFLICT-IDEMPOTENCY`). The product north-star remains `await jobs.enqueue(...)` (PC-01); scheduler and workflow designs must enqueue through Jobs application ports rather than writing queue broker rows directly. Local emphasis for this document: continuity item 5-5 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.

### Appendix §6

Operational honesty demands at-least-once delivery language: lease expiry can redeliver work; schedule ticks can retry; outbox relays can redeliver events. Exactly-once side effects are a customer handler responsibility aided by deterministic idempotency keys. Observability uses OpenTelemetry traces linking enqueue to claim to completion, with metrics for depth, lag, reclaim, and DLQ rates as specified in Phase 2 monitoring docs (`JOBINN-P2-13`). Local emphasis for this document: continuity item 5-6 ensures reading order and review checklists remain actionable for Staff Backend reviewers authorizing Phase 5/7 consumption.
