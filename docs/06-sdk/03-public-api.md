# P7-03 — Public API Method Catalog

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-03` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`02-interfaces.md`](./02-interfaces.md), [`queue-service/api.md`](../04-backend/queue-service/api.md), [`worker-runtime/api.md`](../04-backend/worker-runtime/api.md), [`scheduler/api.md`](../04-backend/scheduler/api.md), [`JOBORC-P1-09`](../01-engineering/09-api-standards.md), [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md) |
| **Blocks** | [`08-examples.md`](./08-examples.md), Phase 12 SDK method implementations |
| **Rule** | **Documentation only.** Method catalog + option bags — not publishable source. |

---

## 1. Purpose

This document is the **normative method catalog** for JobOrc SDKs: every public method, its option bag, return type, HTTP binding, errors, and language notes. It turns language-agnostic ports ([`02-interfaces.md`](./02-interfaces.md)) into a checklist implementers can tick.

North-star:

```ts
// DOCUMENTATION ONLY
const handle = await jobs.enqueue("billing.charge", { orderId: "42" });
```

If a method is not listed here, it is not public MVP surface. Advanced escape hatches require Growth ADR.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| API-G1 | Complete catalog for jobs/queues/workers/schedules | Tables below |
| API-G2 | 1:1 HTTP mapping to P4 without shadow APIs | Cite paths |
| API-G3 | Option bags exhaustive for MVP | No undocumented knobs |
| API-G4 | Return types stable for semver | Versioning doc links |
| API-G5 | Node worker loop methods specified | claim/complete path |
| API-G6 | Idempotency & cursor behavior explicit per method | Headers/params |

---

## 3. Scope

### 3.1 In scope

Method catalog, options, returns, HTTP, status handling, Node WorkerManager API.

### 3.2 Out of scope

Retry numeric policy ([`05`](./05-retry-and-idempotency.md)), auth env ([`06`](./06-authentication.md)), full example narratives ([`08`](./08-examples.md)).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-PUB-01 | Catalog includes enqueue, get, list, cancel, replay | P0 |
| FR-PUB-02 | Catalog includes queues.create/list/get/update | P0 |
| FR-PUB-03 | Catalog includes workers claim/heartbeat/complete/fail/list + Manager | P0 Node |
| FR-PUB-04 | Catalog includes schedules.* with FF note | P1 |
| FR-PUB-05 | Every mutating create documents Idempotency-Key | P0 |
| FR-PUB-06 | Every list documents cursor + limit | P0 |
| FR-PUB-07 | No `queue.push` primary alias in MVP | P0 |

---

## 5. Architecture

```mermaid
flowchart LR
  subgraph SDK["Public SDK surface"]
    J[jobs.*]
    Q[queues.*]
    S[schedules.*]
    W[workers.* / worker]
  end
  subgraph HTTP["OpenAPI /v1"]
    J --> HJ[jobs]
    Q --> HQ[queues]
    S --> HS[schedules]
    W --> HW[worker + workers]
  end
```

**Decision ADR-P7-PUB-001 — Namespace layout `client.jobs` not `client.enqueue`**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Top-level `client.enqueue` | Shortest | Poor discoverability for get/list | Reject sole |
| B. **`client.jobs.enqueue` + other namespaces** | Matches glossary; scalable | One extra token | **Select** |
| C. Fluent `client.queue("x").enqueue` | Queue-centric | Violates job-centric PC-01 | Reject primary |

Factory:

```ts
// DOCUMENTATION ONLY
import { createJobOrc } from "@joborc/sdk";

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  baseUrl: "https://api.joborc.dev",
  projectId: "…",
});

const { jobs, queues, schedules, workers } = joborc;
```

---

## 6. Folder Structure

Public methods live in resource modules (see architecture). Catalog ownership is this doc; OpenAPI remains SoT for wire.

---

## 7. Component Hierarchy

`createJobOrc` → namespaces → methods. WorkerManager is a sibling factory method `joborc.worker(config)`.

---

## 8. Data Flow

```text
Method call → option normalization → headers → HTTP → DTO → return type
```

Idempotency-Key: required on wire for enqueue (P4); SDK auto-generates if omitted.

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant Dev
  participant jobs
  participant API
  Dev->>jobs: enqueue / get / list / cancel / replay
  jobs->>API: /v1/projects/P/jobs...
  API-->>jobs: Job / page / Problem+JSON
  jobs-->>Dev: JobHandle / Job / CursorPage / throw
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

See [`02-interfaces.md`](./02-interfaces.md). This section catalogs **methods** only.

---

## 12. API Design — Method Catalog

### 12.1 `jobs.enqueue`

| Field | Value |
|-------|-------|
| **Signature** | `enqueue(jobType: string, payload: unknown, options?: EnqueueOptions): Promise<JobHandle>` |
| **HTTP** | `POST /v1/projects/{projectId}/jobs` |
| **Headers** | `Authorization`, `Idempotency-Key` (auto if omitted), `Content-Type`, `X-Request-Id`, `User-Agent` |
| **Body** | `{ queue?, jobType, payload, priority?, runAt?, delaySeconds?, maxAttempts?, timeoutSeconds? }` |
| **Success** | `201` → `JobHandle`; read `Idempotency-Replayed` if present |
| **Errors** | 400 validation, 401/403, 409 conflict (non-idempotent semantics), 429, 5xx |
| **Idempotent HTTP retry** | Yes when key present (always in default mode) |
| **Node** | MVP |
| **Python/Go/Rust** | Parity waves per index |

**EnqueueOptions** (repeat for implementers):

| Option | Type | Default | Notes |
|--------|------|---------|-------|
| `queue` | string | `"default"` | Queue name |
| `priority` | number | server | |
| `runAt` | string \| Date | — | XOR `delaySeconds` |
| `delaySeconds` | number | — | XOR `runAt` |
| `maxAttempts` | number | server | |
| `timeoutSeconds` | number | server | |
| `idempotencyKey` | string | auto UUID | Opt-out: see retry doc |
| `payloadSchemaVersion` | string | — | Optional hint |

**Returns `JobHandle`:** `id`, `projectId`, `queue`, `jobType`, `status`, `createdAt`, `idempotencyReplayed?`.

### 12.2 `jobs.get`

| Field | Value |
|-------|-------|
| **Signature** | `get(jobId: string): Promise<Job>` |
| **HTTP** | `GET /v1/projects/{projectId}/jobs/{jobId}` |
| **Success** | `200` Job including `payload` |
| **Errors** | 404 `JOBORC-JOB-NOT_FOUND`, 401/403 |
| **Retry** | Safe (GET) |

### 12.3 `jobs.list`

| Field | Value |
|-------|-------|
| **Signature** | `list(params?: ListJobsParams): Promise<CursorPage<JobSummary>>` |
| **HTTP** | `GET .../jobs?status&queue&jobType&cursor&limit` |
| **Success** | `200` `{ data, nextCursor? }` — **no payload** |
| **Errors** | 400, 401/403 |
| **Retry** | Safe |

**ListJobsParams:** `status?`, `queue?`, `jobType?`, `cursor?`, `limit?`.

### 12.4 `jobs.cancel`

| Field | Value |
|-------|-------|
| **Signature** | `cancel(jobId: string): Promise<Job>` |
| **HTTP** | `POST .../jobs/{jobId}/cancel` |
| **Success** | `200` Job |
| **Errors** | 404, 409 if terminal, 401/403 |
| **Idempotency-Key** | Not required by P4; do not invent unless API adds |
| **Retry** | Cautious — only if API documents idempotent cancel; default: **no auto POST retry** without key |

### 12.5 `jobs.replay`

| Field | Value |
|-------|-------|
| **Signature** | `replay(jobId: string, options?: ReplayOptions): Promise<Job>` |
| **HTTP** | `POST .../jobs/{jobId}/replay` body `{ resetAttempts?: boolean }` |
| **Success** | `200` Job queued |
| **Errors** | 404, 409 if not replayable, 401/403 |
| **Retry** | No auto POST retry by default |

**ReplayOptions:** `{ resetAttempts?: boolean }` default `false`.

### 12.6 `queues.create`

| Field | Value |
|-------|-------|
| **Signature** | `create(input: CreateQueueInput): Promise<Queue>` |
| **HTTP** | `POST .../queues` |
| **Idempotency** | Prefer supporting key if API adds; MVP follow OpenAPI |
| **Success** | `201` |
| **Errors** | 409 name exists, 400 |

### 12.7 `queues.list` / `queues.get` / `queues.update`

| Method | HTTP | Returns |
|--------|------|---------|
| `list({ cursor?, limit? })` | `GET .../queues` | `CursorPage<Queue>` |
| `get(queueName)` | `GET .../queues/{queueName}` | `Queue` |
| `update(queueName, patch)` | `PATCH .../queues/{queueName}` | `Queue` |

Patch fields: `concurrencyLimit`, `visibilityTimeoutSeconds`, `isPaused`, `rateLimitPerSecond`, `description`.

### 12.8 `workers.claim` / `heartbeat` / `complete` / `fail` / `list`

| Method | HTTP | Notes |
|--------|------|-------|
| `claim(ClaimRequest)` | `POST .../worker/claim` | Long-poll; `200` with possibly empty `jobs` |
| `heartbeat({ leaseToken })` | `POST .../worker/heartbeat` | 409 lease invalid |
| `complete({ jobId, leaseToken })` | `POST .../worker/complete` | |
| `fail({ jobId, leaseToken, errorCode, errorMessage, retryable? })` | `POST .../worker/fail` | Server sets retrying\|failed |
| `list()` | `GET .../workers` | Presence; best-effort |

**ClaimRequest defaults:** `limit=1`, `waitSeconds=0` (Manager should set wait > 0).

### 12.9 `joborc.worker(config)` — WorkerManager (Node MVP)

| Method | Behavior |
|--------|----------|
| `start()` | Begin claim loop |
| `stop({ timeoutMs? })` | Stop claiming; drain |
| `running` | boolean |

Config: `handlers`, `queues?`, `concurrency?`, `workerId?`, `apiKey?`, `claimWaitSeconds?`, `onError?`.

Handler map keys = `jobType` strings.

### 12.10 `schedules.*` (P1 / feature-flagged)

| Method | HTTP (P4 SCH) |
|--------|----------------|
| `create(input, { idempotencyKey? })` | `POST .../schedules` + Idempotency-Key |
| `get` / `list` / `update` | CRUD |
| `pause` / `resume` | control |
| `listRuns` | runs cursor page |

When disabled: map server `404` to typed error with guidance that schedules are unavailable — do not invent 501 locally.

### 12.11 Factory & config surface

```ts
createJobOrc(config: {
  apiKey: string;
  baseUrl: string;
  projectId: string;
  timeoutMs?: number;
  maxTransportRetries?: number;
  /** When true (default), enqueue generates Idempotency-Key if missing */
  autoIdempotencyKey?: boolean;
}): JobOrcClient
```

Env resolution documented in auth doc (`JOBORC_API_KEY`, optional `JOBORC_BASE_URL`, `JOBORC_PROJECT_ID`).

---

## 13. Events

**N/A.** Methods do not subscribe to platform events. Dashboard SSE is out of SDK scope.

Webhook: no public methods in MVP catalog.

---

## 14. Security

| Method class | Scope expectation |
|--------------|-------------------|
| enqueue, queues.write, schedules.write | write scopes |
| get/list | read scopes |
| worker.* | `worker:claim` family |
| Never | browser with privileged keys |

Do not put payloads in thrown error messages.

---

## 15. Performance

| Method | Guidance |
|--------|----------|
| enqueue | Hot path; minimal client work |
| list | Prefer filters; paginate |
| claim | One long-poll per slot strategy inside Manager |
| get | Use sparingly in tight loops |

---

## 16. Testing

| Catalog item | Test |
|--------------|------|
| Each method | Contract status codes against mock |
| enqueue | Idempotency-Key always sent when auto on |
| list | Cursor round-trip |
| WorkerManager | complete/fail wiring |

---

## 17. Future Expansion

| Method | Notes |
|--------|-------|
| `jobs.enqueueBatch` | P4 Growth |
| `deadLetter.list` / `redrive` | Growth |
| `jobs.attempts.list` | When API subresource lands |
| Top-level `enqueue` alias | Soft alias only if non-breaking; not primary docs |

---

## 18. Implementation Order

1. `createJobOrc` + `jobs.enqueue`  
2. `jobs.get` / `list`  
3. `cancel` / `replay`  
4. `queues.*`  
5. `workers.*` low-level  
6. `WorkerManager`  
7. `schedules.*`  

---

## 19. Review Checklist

- [x] All MVP methods tabulated with HTTP  
- [x] Option bags complete  
- [x] Return types named  
- [x] Idempotency & cursor called out  
- [x] WorkerManager specified for Node  
- [x] schedules FF behavior  
- [x] No shadow APIs  
- [x] Decisions + alternatives  
- [x] Mermaid present  
- [x] Database N/A  
- [x] Security scopes  
- [x] Documentation only  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-PUB-001 | `client.jobs.enqueue` namespace |
| (cite) P4 QS | 201 + Idempotency-Replayed |
| (cite) P4 WR | Nested `/worker/*` |

---

## 21. Traceability

P2-10 method map · P4 QS/WR/SCH · P1-09 pagination/idempotency · P7-02 ports.

<!-- P7-EXPANSION:03-public-api.md -->

---

## 22. Failure modes & edge cases (method catalog)

| Method | Edge case | Expected SDK behavior |
|--------|-----------|------------------------|
| `jobs.enqueue` | Omitted idempotency key | Auto-generate; always send header |
| `jobs.enqueue` | Both delay and runAt | Client validation error preferred |
| `jobs.enqueue` | 201 + Idempotency-Replayed | Success; set `idempotencyReplayed` |
| `jobs.enqueue` | 409 fingerprint mismatch | ConflictError; not retryable |
| `jobs.get` | Unknown id | NotFoundError |
| `jobs.list` | Empty page | `{ data: [], nextCursor: null/omit }` |
| `jobs.list` | Invalid cursor | ValidationError / 400 mapped |
| `jobs.cancel` | Already terminal | ConflictError 409 |
| `jobs.replay` | Not replayable | ConflictError |
| `queues.create` | Duplicate name | ConflictError |
| `queues.update` | Pause queue | Patch `isPaused: true` |
| `workers.claim` | Empty jobs after wait | Success empty array |
| `workers.heartbeat` | Expired lease | ConflictError |
| `workers.complete` | Double complete | Server-defined; map error |
| `schedules.*` | FF off | NotFound-style mapped error |
| `createJobOrc` | Missing projectId | Fail on create |

---

## 23. Anti-patterns / reject list (public surface)

1. Documenting `client.enqueue` as the primary path without `jobs.` namespace.  
2. Adding `jobs.push` alias in MVP docs as preferred.  
3. Inventing `jobs.search` with offset pages.  
4. Exposing `jobs.create` as synonym that diverges from enqueue options.  
5. Returning raw OpenAPI operation IDs as method names (`createProjectJob`).  
6. Making `Idempotency-Key` optional on the wire when auto mode is on.  
7. Auto-retrying `cancel`/`replay` POSTs by default.  
8. WorkerManager requiring users to call `complete` manually as the only path.

---

## 24. Observability per method class

| Method class | X-Request-Id | Idempotency-Key | Notes |
|--------------|--------------|-----------------|-------|
| enqueue / schedule create | Yes | Yes | Correlate support tickets |
| GET list/get | Yes | No | Safe retries |
| cancel/replay | Yes | No (MVP) | Log requestId on conflict |
| claim | Yes | No | Long-poll; avoid retry storms |
| complete/fail/heartbeat | Yes | No | Conservative transport retry |

Propagate `traceparent` when caller/AsyncLocalStorage provides it (Node Growth helper OK).

```mermaid
flowchart LR
  enqueue --> H1[Idempotency-Key + Request-Id]
  get --> H2[Request-Id]
  claim --> H3[Request-Id + long-poll]
  H1 --> API["/v1"]
  H2 --> API
  H3 --> API
```

---

## 25. Exhaustive P4 path map

| SDK method | Method | Path | Success |
|------------|--------|------|---------|
| `jobs.enqueue` | POST | `/v1/projects/{projectId}/jobs` | 201 |
| `jobs.get` | GET | `/v1/projects/{projectId}/jobs/{jobId}` | 200 |
| `jobs.list` | GET | `/v1/projects/{projectId}/jobs` | 200 |
| `jobs.cancel` | POST | `/v1/projects/{projectId}/jobs/{jobId}/cancel` | 200 |
| `jobs.replay` | POST | `/v1/projects/{projectId}/jobs/{jobId}/replay` | 200 |
| `queues.create` | POST | `/v1/projects/{projectId}/queues` | 201 |
| `queues.list` | GET | `/v1/projects/{projectId}/queues` | 200 |
| `queues.get` | GET | `/v1/projects/{projectId}/queues/{queueName}` | 200 |
| `queues.update` | PATCH | `/v1/projects/{projectId}/queues/{queueName}` | 200 |
| `workers.claim` | POST | `/v1/projects/{projectId}/worker/claim` | 200 |
| `workers.heartbeat` | POST | `/v1/projects/{projectId}/worker/heartbeat` | 200 |
| `workers.complete` | POST | `/v1/projects/{projectId}/worker/complete` | 200 |
| `workers.fail` | POST | `/v1/projects/{projectId}/worker/fail` | 200 |
| `workers.list` | GET | `/v1/projects/{projectId}/workers` | 200 |
| `schedules.create` | POST | `/v1/projects/{projectId}/schedules` | 201 |
| `schedules.get` | GET | `.../schedules/{id}` | 200 |
| `schedules.list` | GET | `.../schedules` | 200 |
| `schedules.update` | PATCH | `.../schedules/{id}` | 200 |
| `schedules.pause` | POST | `.../schedules/{id}/pause` | 200 |
| `schedules.resume` | POST | `.../schedules/{id}/resume` | 200 |
| `schedules.listRuns` | GET | `.../schedules/{id}/runs` | 200 |

Cite [`queue-service/api.md`](../04-backend/queue-service/api.md), [`worker-runtime/api.md`](../04-backend/worker-runtime/api.md), [`scheduler/api.md`](../04-backend/scheduler/api.md). Exact pause/resume paths follow OpenAPI if named differently — **OpenAPI wins**; this table is the semantic map.

---

## 26. Worked scenarios

### 26.1 Enqueue with business key then transport blip

1. App calls enqueue with `idempotencyKey: "order-42-charge"`.  
2. TCP timeout after server accepted.  
3. Transport retries same key.  
4. 201 with `Idempotency-Replayed` → same job id.  
5. App proceeds with handle.id.

### 26.2 List pagination loop

```ts
// DOCUMENTATION ONLY
let cursor: string | undefined;
do {
  const page = await jobs.list({ status: "failed", cursor, limit: 50 });
  for (const j of page.data) { /* ... */ }
  cursor = page.nextCursor ?? undefined;
} while (cursor);
```

### 26.3 WorkerManager maps handler throw

Handler throws → Manager `fail` → server may set `retrying`. SDK does not sleep for next attempt; claim loop continues for other jobs.

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| Why no `jobs.delete`? | Jobs are cancelled/replayed per product model; follow P4. |
| Can `limit` default be set client-side? | Optional; server max still applies. |
| Should `queues.get` take id or name? | Name per P4 path `{queueName}`. |
| Is `workers.list` required for Manager? | No — Manager uses claim. |
| Do schedules need Idempotency-Key? | Yes on create when API requires — mirror enqueue helper. |
| May we add TypeScript overloads for enqueue object form? | Growth optional; primary remains positional. |

---

## 28. Cross-language method naming

| Semantic | Node | Python | Go | Rust |
|----------|------|--------|----|------|
| enqueue | `jobs.enqueue` | `jobs.enqueue` | `Jobs.Enqueue` | `jobs().enqueue` |
| list | `jobs.list` | `jobs.list` | `Jobs.List` | `jobs().list` |
| worker start | `worker().start` | later | later | later |

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-PUB-01 | Every MVP method has HTTP row |
| V-PUB-02 | Enqueue documents Idempotency-Key |
| V-PUB-03 | Lists document cursor |
| V-PUB-04 | No offset pagination helpers |
| V-PUB-05 | cancel/replay default no POST transport retry |
| V-PUB-06 | Factory documents autoIdempotencyKey |

---

## 30. Additional ADRs

### ADR-P7-PUB-002 — JobHandle from enqueue even when body is full Job

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Return full Job always | One type | Couples to payload presence | Reject as promise |
| B. **Normalize to JobHandle guarantee; may include extra fields** | Stable DX | Slight type looseness | **Select** |

### ADR-P7-PUB-003 — claimWaitSeconds Manager default

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Default 0 (busy poll) | Simple | Wastes HTTP | Reject |
| B. **Default 20 (or API max-friendly)** | Efficient | Longer shutdown | **Select** — document |

---

## 31. Option bag deep reference

### EnqueueOptions validation matrix

| Field | Min | Max | Notes |
|-------|-----|-----|-------|
| `delaySeconds` | 0 | server max | Integer seconds |
| `priority` | server range | server range | Do not invent scale |
| `maxAttempts` | 1 | server max | |
| `timeoutSeconds` | 1 | server max | Handler timeout server-side |
| `idempotencyKey` | 1 char if set | API max length | High entropy if auto |
| `queue` | non-empty | name rules P4 | |

### ClaimRequest validation

| Field | Default | Notes |
|-------|---------|-------|
| `workerId` | required for raw claim; Manager auto-gens | Stable per process recommended |
| `queues` | all / default per API | |
| `limit` | 1 | Manager may use 1 per slot |
| `waitSeconds` | 0 raw; Manager >0 | Cap per WR API |

---

## 32. Security scopes cheat sheet

| Method | Typical scope family |
|--------|----------------------|
| enqueue, queues write | `jobs:write` / queue write |
| get, list | `jobs:read` |
| cancel, replay | write / admin subset |
| claim, complete, fail, heartbeat | `worker:claim` |
| schedules write | schedules write scope |

Exact scope strings owned by api-keys service — SDK docs cite families, not invent authorization logic.

---

## 33. Sequence — cancel conflict

```mermaid
sequenceDiagram
  participant App
  participant jobs
  participant API
  App->>jobs: cancel(id)
  jobs->>API: POST cancel
  API-->>jobs: 409 Problem+JSON
  jobs-->>App: throw ConflictError
```

---

## 34. Future methods gate

Any new public method requires: port update (02), catalog row (03), parity matrix cell (14), example or FAQ note (08), and versioning classification (07). No silent additions in Phase 12 prompts.

<!-- P7-EXP-03-public-api.md-1 -->

---

## 35. Error expectations quick table (by method)

| Method | Common codes | retryable HTTP? |
|--------|--------------|-----------------|
| enqueue | VALIDATION, AUTH, RATE_LIMIT, INTERNAL | per class; key enables POST retry |
| get | NOT_FOUND, AUTH | GET safe |
| list | VALIDATION, AUTH | GET safe |
| cancel | NOT_FOUND, CONFLICT | no default POST retry |
| replay | NOT_FOUND, CONFLICT | no default POST retry |
| claim | AUTH, RATE_LIMIT, UNAVAILABLE | special long-poll rules |
| complete/fail | CONFLICT lease | conservative |
| schedules.create | NOT_FOUND if FF off | with key when sent |

Full mapping: [`04-error-handling.md`](./04-error-handling.md).

---

## 36. Header checklist (normative sketch)

Every request:

```text
Authorization: Bearer <key>
User-Agent: joborc-sdk-node/x.y.z
X-Request-Id: <uuid>
Accept: application/json
```

Enqueue/create additionally:

```text
Idempotency-Key: <key>
Content-Type: application/json
```

Optional:

```text
traceparent: 00-...
```

---

## 37. Parity wave notes for catalog consumers

Node MVP must implement §12.1–12.9 before schedules if FF gated. Python W2 prioritizes enqueue/get/list/cancel/replay + errors/auth before WorkerManager. Go/Rust W3 match Python enqueue-first unless product prioritizes workers. See [`14-parity-matrix.md`](./14-parity-matrix.md).

---

## 38. Review additives

- [x] Path map matches OpenAPI at pin time  
- [x] Header checklist reviewed with P1-09  
- [x] ADR-P7-PUB-002/003 accepted  
- [x] No shadow methods in examples contradicting catalog

<!-- P7-EXP-03-public-api.md-2 -->

---

## 39. Cursor & idempotency alignment reminders

- Cursor lists never use `page` / `offset` query params in the SDK.  
- Enqueue always pairs with Idempotency-Key in default mode (P1-09 + P4).  
- `Idempotency-Replayed` is informational success metadata on JobHandle.  
- Public catalog is the allowlist: if absent here, it is not MVP public DX.

These rules bind Phase 12 prompts and language bindings 10–13.

<!-- P7-EXP-03-public-api.md-3 -->

---

## 40. Implementer walkthrough — adding a new method later

1. Confirm OpenAPI path exists in P4.  
2. Add port in [`02-interfaces.md`](./02-interfaces.md).  
3. Add catalog row here with headers/errors/retry.  
4. Update parity matrix [`14`](./14-parity-matrix.md).  
5. Classify semver impact in [`07`](./07-versioning.md).  
6. Add example sketch in [`08`](./08-examples.md).  
7. Add contract tests in [`09`](./09-testing.md).  

No method ships in code before this documentation path completes.

<!-- P7-EXP-03-public-api.md-4 -->

---

## 41. Catalog completeness statement

This catalog is the MVP allowlist for public DX methods. Language bindings may omit WorkerManager until their wave, but must not invent alternate primary verbs. Cursor pagination and Idempotency-Key behavior are mandatory wherever methods exist. Reviewers should tick each §12 row against OpenAPI at the pinned contracts version before Phase 12 code generation.
