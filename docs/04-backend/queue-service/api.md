# Queue Service — API Design

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-QS-API` |
| **Phase** | 4 — Backend Services |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend |
| **Depends on** | [`README.md`](./README.md), `JOBINN-P1-09`, `JOBINN-P1-06`, `JOBINN-P3-04` |
| **Blocks** | Phase 7 SDK methods; OpenAPI freeze |

---

## 1. Purpose

Freeze REST/OpenAPI resource contracts for **queues** and **jobs** enqueue/list/get/cancel/replay (plus DLQ list). Controllers expose transport only; use-cases own behavior (`JOBINN-P1-09`).

---

## 2. Goals

| Goal | Signal |
|------|--------|
| Stable `/v1` for PC-01 | SDK maps 1:1 |
| Idempotent enqueue | Header semantics tested |
| Cursor list | No offset pages |
| Problem+JSON errors | `JOBINN-*` codes |

---

## 3. Scope

In: queue CRUD (thin), jobs write/read/cancel/replay, DLQ list. Out: worker claim APIs (`worker-runtime/api.md`), schedule APIs, workflow APIs.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| API-QS-01 | All paths under `/v1` |
| API-QS-02 | `Idempotency-Key` required on `POST .../jobs` |
| API-QS-03 | Project scoped path params; auth binds org/project |
| API-QS-04 | UUIDv7 resource ids |
| API-QS-05 | OpenAPI SoT; examples for happy + 409 idempotency |

---

## 5. Architecture (HTTP adapter)

```mermaid
flowchart LR
  Req[HTTP Request] --> Val[DTO Zod/OpenAPI validate]
  Val --> Auth[AuthN/AuthZ]
  Auth --> UC[Use Case]
  UC --> Pres[Presenter DTO]
  Pres --> Res[HTTP Response]
  UC --> Err[Map Domain → JOBINN-*]
  Err --> Res
```

**Decision:** Nested under `/v1/projects/{projectId}/...` vs global `/v1/jobs`.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Global jobs with project in body | Shorter | Easy to forget tenant | Reject |
| B. Project-nested resources | Tenant obvious; RBAC clear | Verbose paths | **Select** |

---

## 6. Folder Structure (OpenAPI artifacts — future)

```text
packages/contracts-jobs-openapi/
  openapi.yaml
  components/schemas/Job.yaml
  components/schemas/Queue.yaml
  paths/jobs.yaml
  paths/queues.yaml
```

---

## 7. Component Hierarchy

`JobsController` · `QueuesController` · `DeadLetterController` · shared `ErrorMiddleware` · `IdempotencyMiddleware` (header extract only).

---

## 8. Data Flow

```text
POST /jobs + Idempotency-Key
  → fingerprint = sha256(canonical JSON of enqueue fields)
  → EnqueueJob
  → 201 Job
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant S as SDK
  participant C as JobsController
  participant U as EnqueueJob

  S->>C: POST /v1/projects/P/jobs
  C->>C: validate + auth
  C->>U: command
  U-->>C: Job
  C-->>S: 201 application/json
```

---

## 10. Database

API returns fields from `jobs.jobs` / `jobs.queues` / `jobs.dead_letter_jobs` (P3-04). No API-only SoR tables.

---

## 11. Interfaces (DTO sketches)

### Queue

```ts
type Queue = {
  id: string; // UUIDv7
  projectId: string;
  name: string; // ^[a-z0-9]+(-[a-z0-9]+)*$
  description?: string | null;
  concurrencyLimit: number;
  defaultPriority: number;
  visibilityTimeoutSeconds: number;
  rateLimitPerSecond?: number | null;
  isPaused: boolean;
  createdAt: string;
  updatedAt: string;
};
```

### Job

```ts
type Job = {
  id: string;
  projectId: string;
  queue: string; // name
  queueId: string;
  jobType: string;
  status: 'queued'|'running'|'succeeded'|'failed'|'retrying'|'cancelled';
  priority: number;
  runAt: string;
  attemptCount: number;
  maxAttempts: number;
  payload: unknown; // omitted on list by default? include on get
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  startedAt?: string | null;
  finishedAt?: string | null;
  version: number;
};
```

### Enqueue request

```ts
type EnqueueJobRequest = {
  queue?: string; // default "default"
  jobType: string;
  payload: unknown;
  priority?: number;
  runAt?: string; // RFC3339
  delaySeconds?: number; // alt to runAt; server resolves
  maxAttempts?: number;
  timeoutSeconds?: number;
};
```

**Decision:** Allow `delaySeconds` XOR `runAt`.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only `runAt` | Precise | SDK less ergonomic | Reject sole |
| B. Only delay | Simple | Clock skew stories | Reject sole |
| C. Both; conflict → 400 | DX + precision | Slight complexity | **Select** |

---

## 12. API Design (resources)

### 12.1 Create queue

```http
POST /v1/projects/{projectId}/queues
Authorization: Bearer {key}
Content-Type: application/json

{
  "name": "emails",
  "concurrencyLimit": 20,
  "visibilityTimeoutSeconds": 60,
  "defaultPriority": 0,
  "rateLimitPerSecond": 100
}
```

**201** `Queue` · **409** name exists · **400** validation

### 12.2 List queues

```http
GET /v1/projects/{projectId}/queues?cursor=&limit=50
```

**200** `{ data: Queue[], nextCursor?: string }`

### 12.3 Get / patch queue

```http
GET /v1/projects/{projectId}/queues/{queueName}
PATCH /v1/projects/{projectId}/queues/{queueName}
```

Patch may set `concurrencyLimit`, `visibilityTimeoutSeconds`, `isPaused`, `rateLimitPerSecond`, `description`.

### 12.4 Enqueue job (PC-01)

```http
POST /v1/projects/{projectId}/jobs
Idempotency-Key: order-42-charge
Authorization: Bearer {key}
Content-Type: application/json

{
  "queue": "default",
  "jobType": "billing.charge",
  "payload": { "orderId": "42" },
  "priority": 10,
  "delaySeconds": 0,
  "maxAttempts": 5
}
```

| Status | Meaning |
|--------|---------|
| 201 | Created (or idempotent replay of original create) |
| 200 | Optional: idempotent hit returning existing (Stripe-like); **Select 201 always on success including idempotent** for simpler SDK — document `Idempotency-Replayed: true` header on replay |

**Decision ADR-API-QS-001 — idempotent success status**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. 200 on replay, 201 on create | HTTP purist | SDK branches | Reject |
| B. Always 201 + `Idempotency-Replayed` header | Simple client | Slightly impure | **Select** |

### 12.5 List jobs

```http
GET /v1/projects/{projectId}/jobs?status=queued&queue=default&jobType=billing.charge&cursor=&limit=50
```

Sort: `created_at DESC, id DESC`. Cursor opaque. Payload **excluded** from list (NFR); use get for payload.

### 12.6 Get job

```http
GET /v1/projects/{projectId}/jobs/{jobId}
```

Includes payload (inline resolved or signed URL for object — Growth may prefer always inline fetch via storage port).

### 12.7 Cancel

```http
POST /v1/projects/{projectId}/jobs/{jobId}/cancel
```

**200** updated Job · **409** if terminal succeeded/failed already cancelled · **404**

### 12.8 Replay

```http
POST /v1/projects/{projectId}/jobs/{jobId}/replay
Content-Type: application/json

{ "resetAttempts": false }
```

Allowed from `failed` (and DLQ). Sets `queued`, new `run_at=now`, optional attempt reset policy. Emits `job.replayed` + effectively enqueued projection.

### 12.9 List dead-letter jobs

```http
GET /v1/projects/{projectId}/dead-letter-jobs?cursor=&limit=50
```

Returns DLQ rows joined with job summary fields.

---

## 13. Events

HTTP APIs do not publish directly; use-cases write outbox. See [`events.md`](./events.md).

---

## 14. Security

| Header / concern | Rule |
|------------------|------|
| `Authorization` | API key `Bearer` or session cookie (dashboard) |
| Scopes | `jobs:write` for POST; `jobs:read` for GET; `queues:write` for queue mutate |
| Rate limit headers | Per P1-09 on constrained responses |
| Request id | `X-Request-Id` echoed |

---

## 15. Performance

| Endpoint | Notes |
|----------|-------|
| Enqueue | Optimize TX; avoid S3 when ≤32KiB |
| List | Index `(project_id, created_at DESC)`; no payload |
| Get | Single PK + tenant predicate |

---

## 16. Testing

Contract tests: OpenAPI status codes; idempotency header cases; cursor stability. See [`tests.md`](./tests.md).

---

## 17. Future Expansion

| API | When |
|-----|------|
| `POST /jobs/batch` | Growth |
| `POST /dead-letter-jobs/redrive` bulk | Growth |
| Job attempt subresource `.../attempts` | Next |
| SSE subscribe | Dashboard Phase 6 |

---

## 18. Implementation Order

1. OpenAPI skeletons + Job/Queue schemas.
2. Enqueue + Get.
3. List + Cancel + Replay.
4. Queues CRUD.
5. DLQ list.
6. Contract tests in CI.

---

## 19. Review Checklist

- [x] Purpose limited to REST contracts
- [x] Goals cite PC-01 / idempotency
- [x] Scope excludes worker claim
- [x] Requirements `/v1` + Idempotency-Key
- [x] Nested project path ADR recorded
- [x] delaySeconds XOR runAt ADR
- [x] Idempotent 201 + header ADR
- [x] Resource table complete
- [x] Error codes cited
- [x] Security scopes listed
- [x] Checklist present

---

## 20. OpenAPI fragment (informative)

```yaml
paths:
  /v1/projects/{projectId}/jobs:
    post:
      operationId: enqueueJob
      parameters:
        - in: header
          name: Idempotency-Key
          required: true
          schema: { type: string, minLength: 1, maxLength: 256 }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/EnqueueJobRequest'
      responses:
        '201':
          description: Job accepted
          headers:
            Idempotency-Replayed:
              schema: { type: boolean }
        '409':
          description: Idempotency conflict
```

---

## 21. Field-Level Validation Rules

| Field | Rule |
|-------|------|
| `jobType` | 1–128 chars; `^[a-zA-Z][a-zA-Z0-9._-]*$` |
| `queue` name | P3-04 regex kebab |
| `priority` | int -1000..1000 MVP |
| `delaySeconds` | 0..30 days max |
| `runAt` | RFC3339; not > 1 year future MVP |
| `maxAttempts` | 1..100 |
| `timeoutSeconds` | 1..86400 |
| `payload` | JSON value; serialized size caps |
| `Idempotency-Key` | 1–256; printable ASCII preferred |

Canonical fingerprint fields (ordered): `queue`, `jobType`, `payload`, `priority`, `runAt` resolved, `maxAttempts`, `timeoutSeconds`. Headers not included unless documented.

---

## 22. Pagination Cursor Format

Opaque cursor = base64url(`{"c":"<created_at>","i":"<jobId>"}`). Server verifies tenant and applies:

```sql
WHERE project_id=$p AND (created_at, id) < ($c, $i)
ORDER BY created_at DESC, id DESC
LIMIT n
```

Invalid cursor → 400 `JOBINN-VALIDATION-CURSOR`.

---

## 23. Example Error Bodies

```json
{
  "type": "https://jobinn.dev/errors/conflict-idempotency",
  "title": "Idempotency conflict",
  "status": 409,
  "code": "JOBINN-CONFLICT-IDEMPOTENCY",
  "detail": "Idempotency-Key reused with a different request fingerprint",
  "requestId": "018f..."
}
```

---

## 24. SDK Mapping Hints (Phase 7)

| SDK | HTTP |
|-----|------|
| `jobs.enqueue(type, payload, opts)` | POST `/jobs` |
| `jobs.get(id)` | GET `/jobs/{id}` |
| `jobs.list(filter)` | GET `/jobs` |
| `jobs.cancel(id)` | POST `/jobs/{id}/cancel` |
| `jobs.replay(id)` | POST `/jobs/{id}/replay` |
| `queues.create` | POST `/queues` |

---

## 25. Review Checklist (expanded)

- [x] Validation rules table complete
- [x] Cursor format specified
- [x] Example Problem+JSON present
- [x] SDK mapping hints present
