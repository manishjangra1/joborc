# P7-02 — SDK Interfaces (Language-Agnostic Ports)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P7-02` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-sdk-architecture.md`](./01-sdk-architecture.md), [`JOBINN-P2-10`](../02-architecture/10-sdk-boundary.md), [`queue-service/api.md`](../04-backend/queue-service/api.md), [`worker-runtime/api.md`](../04-backend/worker-runtime/api.md), [`scheduler/api.md`](../04-backend/scheduler/api.md), [`JOBINN-P1-02`](../01-engineering/02-naming-conventions.md), [`JOBINN-P1-06`](../01-engineering/06-error-handling-standards.md) |
| **Blocks** | [`03-public-api.md`](./03-public-api.md), multi-language wrapper design |
| **Rule** | **Documentation only.** Ports are contracts; TypeScript sketches are illustrative. |

---

## 1. Purpose

This document freezes **language-agnostic SDK ports**: `JobsClient`, `EnqueueOptions`, `JobHandle`, `WorkerHandler`, and related types that every Jobinn SDK must implement in spirit.

Ports exist so Node, Python, Go, and Rust stay on one semantic map while respecting idioms (Promises vs async/await vs `Result`, `enqueue` vs `Enqueue`). They are the DX translation of P4 OpenAPI DTOs — **not** a second schema language and **not** server domain models.

Canonical verb remains PC-01:

```text
await jobs.enqueue(name, payload, options?) → JobHandle
```

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| IF-G1 | One port set for jobs/queues/schedules/workers | Implementers map without invention |
| IF-G2 | EnqueueOptions cover delay, priority, queue, idempotency | Align with P4 EnqueueJobRequest |
| IF-G3 | JobHandle is enough to get/cancel/replay | Minimal but complete |
| IF-G4 | WorkerHandler + JobContext portable | Node MVP; others later |
| IF-G5 | CursorPage generic for all lists | P1-09 cursor standard |
| IF-G6 | Errors referenced as port outcomes | Cite error doc; no duplicate taxonomy |
| IF-G7 | No server domain types leak | No `Aggregate`, no Prisma models |

---

## 3. Scope

### 3.1 In scope

- Port definitions and field semantics  
- Mapping notes OpenAPI ↔ port  
- Idiomatic binding rules per language family  
- Validation expectations on the client (light) vs server (authoritative)  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact HTTP paths/status tables | [`03-public-api.md`](./03-public-api.md) / P4 |
| Transport retry algorithm | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) |
| Auth credential resolution | [`06-authentication.md`](./06-authentication.md) |
| Generated OpenAPI schema dump | contracts packages |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-IF-01 | `JobsClient.enqueue(jobType, payload, options?) → JobHandle` | P0 |
| FR-IF-02 | `EnqueueOptions` supports queue, priority, runAt XOR delaySeconds, maxAttempts, timeoutSeconds, idempotencyKey, metadata | P0 |
| FR-IF-03 | `JobHandle` includes at least `id`, `status`, `queue`, `jobType`, `createdAt` | P0 |
| FR-IF-04 | List ports return `CursorPage<T>` with opaque `nextCursor` | P0 |
| FR-IF-05 | `WorkerHandler` receives payload + `JobContext` with leaseToken opaque to user code where possible | P0 |
| FR-IF-06 | Cancel/replay ports exist on JobsClient | P0 |
| FR-IF-07 | Schedules ports marked feature-flag aware | P1 |
| FR-IF-08 | Client-side validation is advisory; server errors remain authoritative | P0 |

---

## 5. Architecture

Ports sit at the **resource layer**, above HTTP and below application code:

```mermaid
flowchart TB
  App[Customer application]
  Ports[SDK Ports — this doc]
  Map[DTO mapper]
  HTTP[HttpTransport]
  API["/v1 OpenAPI"]

  App --> Ports
  Ports --> Map
  Map --> HTTP
  HTTP --> API
```

**Decision ADR-P7-IF-001 — Ports as semantic contracts, not shared polyglot IDL**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Protobuf IDL shared by all SDKs | Strict | Wrong for JSON REST DX; extra toolchain | Reject |
| B. **Markdown + TS sketches as normative semantics** | Readable; matches repo docs | Soft typing across langs | **Select** |
| C. Only OpenAPI schemas as ports | Machine SoT | Poor PC-01 method shape | Reject sole |

**Tradeoff:** Language implementers translate types; CI parity matrix tests semantics not identical AST.

---

## 6. Folder Structure

Interfaces are specified here; code homes (Phase 12):

```text
# Node
src/resources/jobs.ts      # implements JobsClient
src/worker/handlers.ts     # WorkerHandler types
src/types/public.ts        # JobHandle, CursorPage re-exports

# Python
jobinn/jobs.py
jobinn/types.py

# Go
jobs/client.go
jobs/types.go
```

No separate `packages/sdk-interfaces` publish for MVP — avoids dual packages. Shared *semantic* doc is this file.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  JobinnClient --> JobsClient
  JobinnClient --> QueuesClient
  JobinnClient --> SchedulesClient
  JobinnClient --> WorkersClient
  JobinnClient --> WorkerManager
  JobsClient --> JobHandle
  JobsClient --> EnqueueOptions
  JobsClient --> ListJobsParams
  WorkerManager --> WorkerHandler
  WorkerManager --> JobContext
  QueuesClient --> Queue
  SchedulesClient --> Schedule
```

---

## 8. Data Flow

```text
enqueue(jobType, payload, options)
  → validate light (types, delay XOR runAt)
  → EnqueueOptions → EnqueueJobRequest
  → HTTP
  → Job → JobHandle

handler(payload, ctx)
  → user code
  → success → complete(leaseToken)
  → throw/reject → fail(leaseToken, mapped error)
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant App
  participant Jobs as JobsClient
  participant API

  App->>Jobs: enqueue(jobType, payload, opts)
  Jobs->>API: POST /jobs
  API-->>Jobs: Job
  Jobs-->>App: JobHandle

  App->>Jobs: get(handle.id)
  Jobs->>API: GET /jobs/{id}
  API-->>Jobs: Job
  Jobs-->>App: Job (full)
```

```mermaid
sequenceDiagram
  participant WM as WorkerManager
  participant H as WorkerHandler
  participant API

  WM->>API: claim
  API-->>WM: leased job + leaseToken
  WM->>H: handler(payload, ctx)
  alt ok
    H-->>WM: return
    WM->>API: complete
  else err
    H-->>WM: error
    WM->>API: fail(retryable?)
  end
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

All sketches are **DOCUMENTATION ONLY**. Field names use camelCase in TS; other languages apply local case conventions while preserving JSON wire names from OpenAPI.

### 11.1 Root client

```ts
interface JobinnClient {
  readonly jobs: JobsClient;
  readonly queues: QueuesClient;
  readonly schedules: SchedulesClient;
  readonly workers: WorkersClient; // thin API helpers
  worker(config: WorkerConfig): WorkerManager; // Node MVP runtime
}
```

**Decision ADR-P7-IF-002 — `workers` resource vs `worker()` factory**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only `worker()` manager | Simple | Hard to list presence without manager | Reject sole |
| B. Only REST helpers | Thin | Weak DX for handlers | Reject sole |
| C. **Both: `workers.*` REST + `worker()` Manager** | Complete | Two entry points | **Select** |

### 11.2 JobsClient

```ts
interface JobsClient {
  enqueue(
    jobType: string,
    payload: unknown,
    options?: EnqueueOptions
  ): Promise<JobHandle>;

  get(jobId: string): Promise<Job>;

  list(params?: ListJobsParams): Promise<CursorPage<JobSummary>>;

  cancel(jobId: string): Promise<Job>;

  replay(
    jobId: string,
    options?: ReplayOptions
  ): Promise<Job>;
}
```

**Naming:** First positional arg is `jobType` (wire `jobType`), not vague `name` in normative ports — examples may still say “name” colloquially but OpenAPI field is `jobType` ([P4 QS](../04-backend/queue-service/api.md), P1-02). Public DX docs may show:

```ts
await jobs.enqueue("email.send", { to: "a@b.c" })
```

where `"email.send"` is `jobType`.

### 11.3 EnqueueOptions

```ts
interface EnqueueOptions {
  queue?: string;              // default "default"
  priority?: number;           // server default if omitted
  runAt?: string | Date;       // RFC3339 when string
  delaySeconds?: number;       // XOR runAt — conflict → client error or server 400
  maxAttempts?: number;
  timeoutSeconds?: number;
  idempotencyKey?: string;     // if omitted, SDK auto-generates (ADR-SDK-003)
  metadata?: Record<string, string>; // if supported by API growth; else reserved
  payloadSchemaVersion?: string; // optional hint
}
```

**Validation rules (client):**

| Rule | Behavior |
|------|----------|
| Both `runAt` and `delaySeconds` set | Prefer fail-fast `ValidationError` before HTTP; server also rejects |
| Empty `jobType` | Fail-fast |
| `idempotencyKey` empty string | Treat as omitted → auto-gen |
| Payload | JSON-serializable; size limits enforced server-side |

**Decision ADR-P7-IF-003 — Positional jobType + payload vs single object**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `enqueue({ jobType, payload, ... })` only | Extensible | Less PC-01 call-site beauty | Reject primary |
| B. **`enqueue(jobType, payload, options?)`** | Matches PC-01 / P2-10 | Options bag for the rest | **Select** |
| C. Overloads of both | Flexible | Ambiguity | Optional Growth; primary is B |

### 11.4 JobHandle vs Job vs JobSummary

```ts
interface JobHandle {
  id: string;          // UUIDv7
  projectId: string;
  queue: string;
  jobType: string;
  status: JobStatus;
  createdAt: string;   // RFC3339
  /** True when Idempotency-Replayed header set */
  idempotencyReplayed?: boolean;
}

type JobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "retrying"
  | "cancelled";

/** Full get() representation — includes payload */
interface Job extends JobHandle {
  queueId: string;
  priority: number;
  runAt: string;
  attemptCount: number;
  maxAttempts: number;
  payload: unknown;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  updatedAt: string;
  startedAt?: string | null;
  finishedAt?: string | null;
  version: number;
}

/** List representation — payload omitted */
type JobSummary = Omit<Job, "payload">;
```

**Decision ADR-P7-IF-004 — JobHandle distinct from Job**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Always return full Job from enqueue | One type | Heavier; may omit fields later | Reject |
| B. **Return JobHandle; get() for full** | Fast PC-01; clear | Extra get for payload | **Select** |
| C. Return only `id` string | Minimal | Weak DX | Reject |

Enqueue may populate JobHandle from 201 body (P4 returns Job) — SDK **may** include more fields on handle if present, but **must** guarantee JobHandle fields. Implementers should not promise payload on enqueue return.

### 11.5 List & cursor

```ts
interface ListJobsParams {
  status?: JobStatus;
  queue?: string;
  jobType?: string;
  cursor?: string;
  limit?: number; // server max applies
}

interface CursorPage<T> {
  data: T[];
  nextCursor?: string | null;
}

interface ReplayOptions {
  resetAttempts?: boolean; // default false per P4
}
```

### 11.6 QueuesClient

```ts
interface QueuesClient {
  create(input: CreateQueueInput): Promise<Queue>;
  list(params?: { cursor?: string; limit?: number }): Promise<CursorPage<Queue>>;
  get(queueName: string): Promise<Queue>;
  update(queueName: string, patch: UpdateQueueInput): Promise<Queue>;
}

interface Queue {
  id: string;
  projectId: string;
  name: string;
  description?: string | null;
  concurrencyLimit: number;
  defaultPriority: number;
  visibilityTimeoutSeconds: number;
  rateLimitPerSecond?: number | null;
  isPaused: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CreateQueueInput {
  name: string;
  description?: string;
  concurrencyLimit?: number;
  visibilityTimeoutSeconds?: number;
  defaultPriority?: number;
  rateLimitPerSecond?: number;
}

interface UpdateQueueInput {
  description?: string | null;
  concurrencyLimit?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
  isPaused?: boolean;
}
```

### 11.7 SchedulesClient

```ts
interface SchedulesClient {
  create(input: CreateScheduleInput, opts?: { idempotencyKey?: string }): Promise<Schedule>;
  get(scheduleId: string): Promise<Schedule>;
  list(params?: { cursor?: string; limit?: number }): Promise<CursorPage<Schedule>>;
  update(scheduleId: string, patch: UpdateScheduleInput): Promise<Schedule>;
  pause(scheduleId: string): Promise<Schedule>;
  resume(scheduleId: string): Promise<Schedule>;
  listRuns(scheduleId: string, params?: { cursor?: string; limit?: number }): Promise<CursorPage<ScheduleRun>>;
}
```

Schedule field shapes follow P4 scheduler API; when feature flag off, methods throw mapped `NotFound`/`FeatureDisabled` per server policy (P4: public 404).

### 11.8 WorkersClient + WorkerHandler ports

```ts
interface WorkersClient {
  list(): Promise<WorkerPresence[]>; // GET /workers — best-effort
  claim(input: ClaimRequest): Promise<ClaimResponse>;
  heartbeat(input: { leaseToken: string }): Promise<{ ok: true; expiresAt: string }>;
  complete(input: { jobId: string; leaseToken: string }): Promise<{ id: string; status: "succeeded" }>;
  fail(input: {
    jobId: string;
    leaseToken: string;
    errorCode: string;
    errorMessage: string;
    retryable?: boolean;
  }): Promise<{ id: string; status: "retrying" | "failed" }>;
}

interface ClaimRequest {
  workerId: string;
  queues?: string[];
  limit?: number;
  waitSeconds?: number;
}

interface ClaimResponse {
  jobs: ClaimedJob[];
}

interface ClaimedJob {
  id: string;
  queue: string;
  jobType: string;
  attemptNumber: number;
  payload: unknown;
  priority: number;
  leaseToken: string;
  visibilityTimeoutSeconds: number;
  traceparent?: string;
}

interface WorkerConfig {
  workerId?: string;          // auto-gen if omitted
  queues?: string[];
  concurrency?: number;       // default 1
  handlers: Record<string, WorkerHandler>;
  apiKey?: string;            // override
  claimWaitSeconds?: number;
  onError?: (err: unknown, job?: ClaimedJob) => void;
}

type WorkerHandler = (
  payload: unknown,
  ctx: JobContext
) => Promise<void | unknown>;

interface JobContext {
  jobId: string;
  queue: string;
  jobType: string;
  attemptNumber: number;
  leaseToken: string;         // available but prefer not requiring user to pass back
  signal?: AbortSignal;       // cancellation / shutdown
  heartbeat: () => Promise<void>;
  traceparent?: string;
}

interface WorkerManager {
  start(): Promise<void>;
  stop(opts?: { timeoutMs?: number }): Promise<void>;
  readonly running: boolean;
}
```

**Decision ADR-P7-IF-005 — Handler does not receive raw complete/fail**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Handler must call complete | Explicit | Easy to forget; leaks lease protocol | Reject |
| B. **Manager completes on resolve; fails on throw** | PC-01-like worker DX | Less control | **Select** default |
| C. Return `{ retryable: false }` object | Fine-grained | Complex | Optional convention Growth |

Users needing custom fail codes may throw typed `JobinnWorkerError` with `code` / `retryable` (error doc).

### 11.9 Language binding rules

| Language | Async | Errors | Case |
|----------|-------|--------|------|
| TypeScript | `Promise` | throw subclasses | camelCase methods |
| Python | sync + `AsyncClient` twin (W2) | exceptions | snake_case methods (`enqueue` stays) |
| Go | context + `(*Client)` | `error` values | Exported `Enqueue` |
| Rust | async traits | `Result<T, E>` | snake_case |

Semantic names (`enqueue`, `job_type` wire) must not become `push`, `submitTask`, or `publishMessage` as primary.

---

## 12. API Design

Ports map to P4 as follows (normative):

| Port method | HTTP |
|-------------|------|
| `jobs.enqueue` | `POST /v1/projects/{projectId}/jobs` |
| `jobs.get` | `GET /v1/projects/{projectId}/jobs/{jobId}` |
| `jobs.list` | `GET /v1/projects/{projectId}/jobs` |
| `jobs.cancel` | `POST /v1/projects/{projectId}/jobs/{jobId}/cancel` |
| `jobs.replay` | `POST /v1/projects/{projectId}/jobs/{jobId}/replay` |
| `queues.*` | `/queues` CRUD |
| `schedules.*` | `/schedules` |
| `workers.claim/complete/...` | `/worker/*` |
| `workers.list` | `GET /workers` |

`projectId` comes from client config, not every method (cleaner DX). **Decision:** config-scoped project vs per-call override — MVP config-only; Growth optional override on options bags.

---

## 13. Events

**N/A.** Handlers are not event subscribers to platform bus. Future webhook client verify helpers are separate ports.

---

## 14. Security

| Port concern | Rule |
|--------------|------|
| `JobContext.leaseToken` | Treat as secret capability; never log |
| Payload in errors | Do not attach full payload to thrown errors by default |
| `metadata` | No secrets in metadata |
| WorkerPresence | Non-authoritative; do not use for authz |

---

## 15. Performance

| Port | Note |
|------|------|
| `list` | No payload — cheaper |
| `get` | Includes payload — call intentionally |
| `claim` | Long-poll; handler concurrency limits in-flight HTTP |
| `enqueue` | Single POST; batch later |

---

## 16. Testing

| Test | Assert |
|------|--------|
| Contract | Port fields serialize to OpenAPI schemas |
| Unit | delay XOR runAt client validation |
| Worker | resolve → complete; throw → fail |
| Parity | Matrix checklist per language binding |

---

## 17. Future Expansion

| Port | Wave |
|------|------|
| `jobs.enqueueBatch` | Growth |
| `jobs.workflow.*` | Growth |
| Async iterators `listAll` | Growth |
| Typed payload generics `enqueue<T>` | Node MVP encouraged |
| `DeadLetterClient` | Growth |

---

## 18. Implementation Order

1. JobHandle, JobStatus, CursorPage  
2. EnqueueOptions + JobsClient.enqueue/get/list  
3. cancel/replay  
4. QueuesClient  
5. WorkersClient claim/complete  
6. WorkerHandler + WorkerManager  
7. SchedulesClient  
8. Language binding guides (examples doc)  

---

## 19. Review Checklist

- [x] JobsClient enqueue signature matches PC-01 spirit  
- [x] jobType naming aligned with OpenAPI / P1-02  
- [x] EnqueueOptions XOR delay/runAt documented  
- [x] JobHandle vs Job vs JobSummary distinguished  
- [x] CursorPage opaque cursor  
- [x] WorkerHandler Manager auto complete/fail decided  
- [x] workers REST + worker() factory both specified  
- [x] Schedules FF behavior noted  
- [x] Language binding table present  
- [x] Decisions include alternatives  
- [x] Mermaid diagrams present  
- [x] Database N/A  
- [x] Security for leaseToken  
- [x] No domain model leakage  
- [x] Documentation only  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-IF-001 | Semantic ports in docs, not polyglot IDL |
| ADR-P7-IF-002 | `workers.*` + `worker()` Manager |
| ADR-P7-IF-003 | Positional `enqueue(jobType, payload, options?)` |
| ADR-P7-IF-004 | JobHandle from enqueue; Job from get |
| ADR-P7-IF-005 | Manager owns complete/fail lifecycle |

---

## 21. Traceability

| Source | Mapping |
|--------|---------|
| P2-10 interfaces sketch | Expanded here |
| P4 Job / EnqueueJobRequest / Claim* | Field parity |
| P1-02 | enqueue verb; Job noun |
| P1-06 | Error throws from ports |
| P1-09 | Cursor pages |

<!-- P7-EXPANSION:02-interfaces.md -->


---

## 22. Failure modes & edge cases (ports)

| Edge case | Port behavior |
|-----------|---------------|
| `runAt` and `delaySeconds` both set | Client `ValidationError` preferred; server 400 backup |
| Empty `jobType` | Fail-fast before HTTP |
| `idempotencyKey: ""` | Treat as omitted → auto-gen |
| Non-JSON-serializable payload (TS BigInt, functions) | Fail-fast serialization error |
| `list` with huge `limit` | Send through; server clamps |
| Schedule methods when FF off | Mapped NotFound / FeatureDisabled per server |
| Handler throws string | Coerce to WorkerError path with default retryable |
| `JobContext.leaseToken` logged by user | Document as secret; SDK redacts if it logs |
| Cursor replayed after expiry | Server error → typed; no client cursor math |
| `replay` on succeeded job | Server 409 → ConflictError |

---

## 23. Anti-patterns for port design

- Exposing Prisma `Job` entity as `JobHandle`.  
- Requiring callers to pass `projectId` on every method (MVP: config-scoped).  
- Making `complete`/`fail` mandatory in user handlers.  
- Renaming wire `jobType` to `name` in the normative port (colloquial docs OK).  
- Using offset pages in `CursorPage`.  
- Returning only `string` job id from enqueue as the sole type.

---

## 24. Observability fields on ports

| Port / type | Correlation field |
|-------------|-------------------|
| `JobContext.traceparent` | Propagate into handler tracing |
| `ClaimedJob.traceparent` | From claim response when present |
| Errors from ports | Always include `requestId` when server sent |
| `JobHandle` | No requestId required (success path); optional Growth |

---

## 25. Expanded P4 field mapping

| Port field | OpenAPI / wire | Notes |
|------------|----------------|-------|
| `EnqueueOptions.queue` | `queue` | default `default` |
| `EnqueueOptions.delaySeconds` | `delaySeconds` | XOR `runAt` |
| `EnqueueOptions.runAt` | `runAt` | RFC3339 |
| `EnqueueOptions.maxAttempts` | `maxAttempts` | server default if omit |
| `JobHandle.id` | `id` | UUIDv7 |
| `Job.status` | `status` | enum string |
| `CursorPage.nextCursor` | `nextCursor` | opaque |
| `ClaimedJob.leaseToken` | `leaseToken` | secret capability |
| `fail.retryable` | `retryable` | server interprets |

---

## 26. Worked scenario — typed enqueue in TypeScript

```ts
// DOCUMENTATION ONLY
type EmailPayload = { to: string; template: string };
await jobs.enqueue<EmailPayload>("email.send", { to: "a@b.c", template: "welcome" });
```

Generics are encouraged on Node; wire remains `unknown`/JSON. Other languages use typed dicts/structs at the wrapper boundary without changing HTTP.

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| Is `metadata` required MVP? | Reserved; only send if OpenAPI supports. |
| Why JobHandle without payload? | PC-01 speed; payload via `get`. |
| Can Go use `Enqueue(ctx, req struct)`? | Idiomatic OK if semantic fields match; examples may show options struct. |
| Must Python snake_case `job_type` in Python API? | Method arg `job_type` or positional str; JSON wire still `jobType` per OpenAPI. |
| Is `WorkersClient.list` authoritative for autoscaling? | No — best-effort presence. |

---

## 28. Cross-language binding checklist

| Port element | Must preserve |
|--------------|---------------|
| Verb enqueue | Semantic name (case per language) |
| Positional jobType + payload | Primary overload |
| Cursor opacity | Never parse cursor client-side |
| Manager auto complete/fail | Node MVP; others when WorkerManager ships |
| Error code string | `JOBINN-*` preserved |

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-IF-01 | XOR delay/runAt documented + tested |
| V-IF-02 | JobHandle fields minimum set guaranteed |
| V-IF-03 | CursorPage shape stable |
| V-IF-04 | No domain Aggregate types |
| V-IF-05 | leaseToken treated as secret in docs |

---

## 30. Additional ADR — Config-scoped projectId

**Decision ADR-P7-IF-006 — projectId on client config only (MVP)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Every method takes projectId | Explicit multi-project | Noisy PC-01 | Reject MVP |
| B. **Config-scoped projectId** | Clean DX | Multi-project needs multiple clients | **Select** |
| C. Async context var project | Magic | Hard to reason | Reject |

Growth may add per-call override on options bags without removing config default.

---

## 31. Mermaid — options normalization

```mermaid
flowchart TD
  A[enqueue args] --> B{jobType empty?}
  B -->|yes| E[ValidationError]
  B -->|no| C{delay and runAt?}
  C -->|both| E
  C -->|ok| D[ensure Idempotency-Key]
  D --> F[map DTO]
  F --> G[HTTP POST]
```

<!-- P7-EXPANSION2:02-interfaces.md -->

---

## 32. Rejected port shapes (explicit)

| Rejected shape | Why |
|----------------|-----|
| `enqueueJob(request: EnqueueJobRequest)` as only API | Weak PC-01; leaks DTO |
| `submit(task)` | Naming violation |
| `Page<T>{ items, page, total }` | Offset model forbidden |
| `HandlerContext.db` | Server concern leak |
| `JobsClient.retry(jobId)` local | Confuses with server attempts |
| Shared protobuf `Job` message as SDK port | Wrong transport era for MVP |

---

## 33. Cursor pagination rules (normative)

1. `nextCursor` is opaque — base64 or server token; do not decode.  
2. Absence / null / omitted means no further pages.  
3. Passing cursor from a different filter set is undefined — server may error.  
4. SDK must not invent `totalCount` if API omits it.  
5. Auto-iterator helpers are Growth; must still use cursor under the hood.

---

## 34. Worker port edge matrix

| Handler result | Manager action | Server effect |
|----------------|----------------|---------------|
| resolve | `complete` | succeeded |
| throw WorkerError retryable true | `fail` retryable | likely retrying |
| throw WorkerError retryable false | `fail` non-retryable | likely failed |
| throw Error | `fail` default retryable true | bounded by maxAttempts |
| hang until lease expiry | no complete | server reclaims |

---

## 35. Worked scenario — cancel then replay

```text
jobs.cancel(id) → status cancelled
jobs.replay(id) → may 409 if not replayable from cancelled
→ developer checks P4 replay eligibility rules
→ ports do not invent local state machine beyond HTTP
```

---

## 36. Cross-language EnqueueOptions naming

| Field semantic | TS | Python | Go | Rust |
|----------------|----|--------|----|------|
| delay | `delaySeconds` | `delay_seconds` | `DelaySeconds` | `delay_seconds` |
| run at | `runAt` | `run_at` | `RunAt` | `run_at` |
| idempotency | `idempotencyKey` | `idempotency_key` | `IdempotencyKey` | `idempotency_key` |

Wire JSON remains camelCase per OpenAPI / P1-09.

---

## 37. Additional FAQ

| Q | A |
|---|---|
| Are dates `Date` or string? | Both accepted in TS options; serialize RFC3339. |
| Is `priority` ordering defined in SDK? | No — server semantics. |
| Can `list` return payload optionally? | Not MVP — JobSummary omits payload. |
