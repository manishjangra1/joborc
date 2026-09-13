# P7-10 — Node / TypeScript SDK (`@joborc/sdk`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-10` |
| **Phase** | 7 — SDK |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX |
| **Last updated** | 2026-09-09 |
| **Package** | `@joborc/sdk` (npm) |
| **Ship priority** | **First language** (ADR-SDK-002) |
| **Depends on** | [`README.md`](./README.md), [`01-sdk-architecture.md`](./01-sdk-architecture.md), [`02-interfaces.md`](./02-interfaces.md), [`03-public-api.md`](./03-public-api.md), [`04-error-handling.md`](./04-error-handling.md), [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md), [`06-authentication.md`](./06-authentication.md), [`07-versioning.md`](./07-versioning.md), [`08-examples.md`](./08-examples.md), [`09-testing.md`](./09-testing.md), [`14-parity-matrix.md`](./14-parity-matrix.md), [`../02-architecture/10-sdk-boundary.md`](../02-architecture/10-sdk-boundary.md) (`JOBORC-P2-10`), [`../04-backend/queue-service/api.md`](../04-backend/queue-service/api.md) (`JOBORC-P4-QS-API`), [`../04-backend/worker-runtime/api.md`](../04-backend/worker-runtime/api.md) (`JOBORC-P4-WR-API`), [`../04-backend/api-keys/api.md`](../04-backend/api-keys/api.md) (`JOBORC-P4-KEYS-API`), [`../04-backend/auth/api.md`](../04-backend/auth/api.md) (`JOBORC-P4-AUTH-API`), Phase 0 **PC-01**, [`../01-engineering/06-error-handling-standards.md`](../01-engineering/06-error-handling-standards.md) |
| **Blocks** | Phase 12 Node SDK implementation prompts; docs site examples |
| **Quality bar** | Stripe Node · Trigger.dev · undici-first · tree-shakeable ESM |
| **Constraint** | **Documentation only** — TypeScript fences are idiomatic contracts, not shippable source |

---

## 1. Purpose

Specify the **idiomatic Node.js / TypeScript** surface for JobOrc so Phase 12 implementers can publish `@joborc/sdk` without inventing HTTP clients, worker loops, error classes, or packaging choices.

This document is the language binding of the cross-cutting Phase 7 contracts ([`01`](./01-sdk-architecture.md)–[`09`](./09-testing.md)) and the architectural law in [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md). The north-star verb remains Phase 0 **PC-01**:

```ts
await jobs.enqueue("email.send", { to: "a@b.co" });
```

Everything else (auth injection, idempotency, transport retries, Problem+JSON mapping, WorkerManager claim loop) exists to make that call trustworthy against [`JOBORC-P4-QS-API`](../04-backend/queue-service/api.md) and [`JOBORC-P4-WR-API`](../04-backend/worker-runtime/api.md).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| N-G1 | PC-01 is the first example in README and types | `jobs.enqueue` leads every guide |
| N-G2 | One package for enqueue + worker (MVP) | `createJobOrc` + `client.worker(...)` from `@joborc/sdk` |
| N-G3 | Native ESM + first-class TypeScript | `"type": "module"`, `.d.ts` / `.d.mts` published |
| N-G4 | Tree-shakeable public surface | Subpath exports; no accidental `fs`/`net` in core enqueue path |
| N-G5 | Transport uses platform `fetch` / undici | No axios; keepalive + HTTP/2 where available |
| N-G6 | Errors switchable by `JOBORC-*` code | Align [`04-error-handling.md`](./04-error-handling.md) + P1-06 |
| N-G7 | WorkerManager is production-grade | Graceful SIGTERM, concurrency slots, lease heartbeat |
| N-G8 | Semver + User-Agent honesty | `joborc-sdk-node/x.y.z` per [`07-versioning.md`](./07-versioning.md) |

### 2.1 Non-goals

- Browser usage with project API keys (forbidden — P2-10 ADR-SDK-005).
- Embedding retry *job* policy engines (server owns RetryPolicyEngine).
- Importing `domain-*` / `application-*` packages.
- Generating the entire DX from OpenAPI alone without hand-written wrappers.

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| Packaging | npm `@joborc/sdk`, dual CJS/ESM only if forced by ecosystem; **prefer ESM-only** with Node 20+ LTS |
| Client factory | `createJobOrc(options)` |
| Jobs API | `enqueue`, `get`, `list`, `cancel`, `replay` |
| Queues API (thin) | `create`, `get`, `list`, `update` (pause helpers) |
| Worker | `WorkerManager` pull loop over claim/heartbeat/complete/fail |
| HTTP | undici/`fetch`, retries, idempotency helpers |
| Types | OpenAPI-generated DTOs + ergonomic generics |
| Errors | Typed hierarchy mapping Problem+JSON |
| Offline/dev | Mock transport hook (documented; CLI may inject) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Cross-language parity table | [`14-parity-matrix.md`](./14-parity-matrix.md) |
| Schedule / workflow sugar (Growth) | [`03-public-api.md`](./03-public-api.md) Later column |
| CLI packaging | Phase 8 |
| Dashboard session auth | P4 Auth — not used by SDK |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| N-FR-01 | `jobs.enqueue(jobType, payload, options?)` → `JobHandle` | P0 |
| N-FR-02 | Auto-generate `Idempotency-Key` when omitted; allow override / opt-out | P0 |
| N-FR-03 | Map `POST /v1/projects/{projectId}/jobs` 1:1 with P4-QS | P0 |
| N-FR-04 | `jobs.get` / `list` / `cancel` / `replay` | P0 |
| N-FR-05 | `client.worker(config)` returns `WorkerManager` | P0 |
| N-FR-06 | Handlers keyed by `jobType`; unknown type → fail with non-retryable code | P0 |
| N-FR-07 | Heartbeat while handler runs; respect `visibilityTimeoutSeconds` | P0 |
| N-FR-08 | Graceful `stop()`: stop claiming, drain in-flight, optional deadline | P0 |
| N-FR-09 | Inject `Authorization: Bearer`, `User-Agent`, `X-Request-Id`, optional `traceparent` | P0 |
| N-FR-10 | Throw typed errors with `.code`, `.status`, `.requestId` | P0 |
| N-FR-11 | `queues.*` thin CRUD matching P4-QS | P1 |
| N-FR-12 | Env convenience: `JOBORC_API_KEY`, `JOBORC_BASE_URL`, `JOBORC_PROJECT_ID` | P0 |

### 4.2 Non-functional

| ID | Requirement | Priority |
|----|-------------|----------|
| N-NFR-01 | Node **20.x / 22.x** LTS supported at MVP | P0 |
| N-NFR-02 | Zero deps preferred for core; undici only if Node `<18` polyfill needed (MVP = 20+) | P0 |
| N-NFR-03 | Bundle size: enqueue-only import must not pull WorkerManager implementation if subpath used | P1 |
| N-NFR-04 | Default request timeout configurable (e.g. 30s); claim wait ≤ 25s per P4-WR | P0 |
| N-NFR-05 | Never log full API keys | P0 |
| N-NFR-06 | Publish provenance / npm trusted publishing (Phase 9 ops) | P1 |

---

## 5. Architecture

### 5.1 Layering (language binding of P7-01)

```mermaid
flowchart TB
  App[Customer Node app]
  Pub["@joborc/sdk public API"]
  Jobs[JobsClient]
  Queues[QueuesClient]
  WM[WorkerManager]
  HTTP[HttpTransport fetch/undici]
  Auth[AuthInjector]
  Idem[IdempotencyHelper]
  Err[ProblemJsonMapper]
  Types[OpenAPI types]

  App --> Pub
  Pub --> Jobs
  Pub --> Queues
  Pub --> WM
  Jobs --> HTTP
  Queues --> HTTP
  WM --> HTTP
  HTTP --> Auth
  HTTP --> Idem
  HTTP --> Err
  Jobs --> Types
```

### 5.2 Decision: HTTP client — fetch / undici (ADR-N-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Native `fetch` (Node 20+ undici)** | Zero dep; keepalive; AbortSignal; matches edge mental model | Older Node need polyfill | **Select for MVP** |
| B. axios | Familiar | Heavy; CJS baggage; duplicate retry stacks | Reject |
| C. got / ky | Nice DX | Extra dep; maintenance | Reject for core |
| D. node:http manual | Full control | Reinvent pooling, redirects | Reject |

**Rationale:** P2-10 requires thin transport. Node 20+ ships undici-backed `fetch`. Document that custom `fetch` injection is allowed for tests and corporate proxies.

```ts
// DOCUMENTATION ONLY — injectable transport
createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
  baseUrl: "https://api.joborc.dev",
  fetch: globalThis.fetch, // or undici.fetch
});
```

### 5.3 Decision: Async model (ADR-N-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Promise / async-await only** | Matches PC-01 `await`; Node native | Callbacks unused | **Select** |
| B. Dual callback + promise | Broad support | 2015 tax; doubles surface | Reject |
| C. Observable streams for claim | Fancy | Wrong metaphor for jobs | Reject |

Worker internals may use `AbortController` + `setTimeout` for heartbeats; public API stays Promise-based.

### 5.4 Decision: Packaging & exports (ADR-N-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Single package `@joborc/sdk` with subpaths** | One install (P2-10 SDK-G4) | Larger download if naive | **Select** |
| B. `@joborc/sdk` + `@joborc/worker` | Smaller enqueue | Two versions drift | Reject MVP |
| C. ESM + CJS dual | Max compat | Dual build hell | Prefer **ESM-only**; revisit if enterprise CJS demand |

**Proposed `package.json` exports (contract):**

```json
{
  "name": "@joborc/sdk",
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    },
    "./worker": {
      "types": "./dist/worker/index.d.ts",
      "import": "./dist/worker/index.js"
    },
    "./errors": {
      "types": "./dist/errors/index.d.ts",
      "import": "./dist/errors/index.js"
    }
  },
  "sideEffects": false,
  "engines": { "node": ">=20" }
}
```

Tree-shaking: mark `sideEffects: false`; keep WorkerManager in `./worker` subpath **and** re-export from root for DX convenience (document that enqueue-only apps should prefer deep imports if bundling for Lambda size).

### 5.5 Decision: Default idempotency (ADR-N-004)

Align [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) + P2-10 ADR-SDK-003:

- If `options.idempotencyKey` set → use it.
- Else if `options.disableIdempotencyKey === true` → omit header (HTTP retry of POST **disabled**).
- Else → generate UUIDv4/v7 string client-side.

P4 requires `Idempotency-Key` on enqueue ([`JOBORC-P4-QS-API`](../04-backend/queue-service/api.md) API-QS-02). Default-on satisfies PC-01 safety.

---

## 6. Folder Structure

Monorepo placement per [`JOBORC-P1-03`](../01-engineering/03-folder-structures.md) and P2-10:

```text
packages/sdk/
├── package.json                 # @joborc/sdk
├── tsconfig.json
├── tsup.config.ts               # or unbuild — Phase 12 choice
├── src/
│   ├── index.ts                 # public barrel
│   ├── client.ts                # createJobOrc
│   ├── jobs/
│   │   ├── client.ts
│   │   ├── enqueue.ts
│   │   ├── get.ts
│   │   ├── list.ts
│   │   ├── cancel.ts
│   │   └── replay.ts
│   ├── queues/
│   │   └── client.ts
│   ├── worker/
│   │   ├── index.ts             # @joborc/sdk/worker
│   │   ├── manager.ts
│   │   ├── handlers.ts
│   │   ├── heartbeat.ts
│   │   └── shutdown.ts
│   ├── http/
│   │   ├── transport.ts
│   │   ├── retries.ts
│   │   ├── headers.ts
│   │   └── idempotency.ts
│   ├── auth/
│   │   └── api-key.ts
│   ├── errors/
│   │   ├── index.ts
│   │   ├── hierarchy.ts
│   │   └── map-problem-json.ts
│   ├── types/                   # openapi-typescript output
│   └── version.ts               # USER_AGENT constant
└── tests/
    ├── unit/
    ├── contract/                # OpenAPI mock
    └── worker/
```

**Ban:** imports from `packages/domain-*`, `application-*`, `infra-*`, `apps/*`.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  createJobOrc --> JobOrcClient
  JobOrcClient --> JobsClient
  JobOrcClient --> QueuesClient
  JobOrcClient --> workerFactory[worker]
  workerFactory --> WorkerManager
  WorkerManager --> HandlerRegistry
  WorkerManager --> LeaseTracker
  JobOrcClient --> HttpTransport
  HttpTransport --> AuthInjector
  HttpTransport --> RetryPolicyHttp
  HttpTransport --> ErrorMapper
```

| Component | Responsibility |
|-----------|----------------|
| `createJobOrc` | Validate options; bind projectId; construct transport |
| `JobsClient` | PC-01 + job read/admin verbs |
| `QueuesClient` | Thin queue CRUD |
| `HttpTransport` | fetch, timeouts, retries, User-Agent |
| `WorkerManager` | Claim loop, concurrency semaphore, SIGTERM |
| `HandlerRegistry` | jobType → async handler |
| `ErrorMapper` | Problem+JSON → `JobOrcError` |

---

## 8. Data Flow

### 8.1 Enqueue (PC-01)

```text
app → jobs.enqueue(jobType, payload, opts)
  → ensure Idempotency-Key
  → POST /v1/projects/{projectId}/jobs
  → map 201 Job → JobHandle { id, status, queue, jobType, ... }
  → expose idempotencyReplayed from Idempotency-Replayed header
```

### 8.2 Worker loop

```text
start()
  → loop while running:
      acquire concurrency slots
      POST .../worker/claim { waitSeconds, limit, queues, workerId }
      for each job: spawn handler task
         heartbeat timer
         on success → complete(leaseToken)
         on throw → fail(leaseToken, code, message, retryable?)
  → stop(): abort wait, drain, clear timers
```

---

## 9. Sequence Diagrams

### 9.1 PC-01 enqueue with transport retry

```mermaid
sequenceDiagram
  participant App
  participant SDK as @joborc/sdk
  participant API as P4 Queue API

  App->>SDK: await jobs.enqueue("email.send", payload)
  SDK->>SDK: Idempotency-Key = uuid
  SDK->>API: POST /v1/projects/P/jobs
  API--xSDK: network timeout
  SDK->>API: POST same Key (retry)
  API-->>SDK: 201 Job + Idempotency-Replayed?
  SDK-->>App: JobHandle
```

### 9.2 Worker claim → complete

```mermaid
sequenceDiagram
  participant WM as WorkerManager
  participant API as P4 Worker API
  participant H as Handler

  WM->>API: POST claim waitSeconds=20
  API-->>WM: jobs[0] + leaseToken
  WM->>H: handler(payload, ctx)
  loop every heartbeatInterval
    WM->>API: POST heartbeat
  end
  H-->>WM: ok
  WM->>API: POST complete
```

### 9.3 Error mapping

```mermaid
sequenceDiagram
  participant App
  participant SDK
  participant API
  App->>SDK: enqueue
  API-->>SDK: 429 Problem+JSON JOBORC-RATE_LIMIT-PROJECT
  SDK-->>App: throw RateLimitError
```

---

## 10. Mermaid Diagrams

### 10.1 Tree-shaking / module graph intent

```mermaid
flowchart LR
  EnqOnly[import from @joborc/sdk] --> Jobs
  WorkerDeep[import from @joborc/sdk/worker] --> WM
  Jobs -.->|must not require| WM
```

### 10.2 Auth contexts (cite P7-06 + P4 Keys)

```mermaid
flowchart TB
  JK[jk_ project API key] --> Enqueue
  JW[jw_ worker key preferred] --> Claim
  Session[Dashboard session] -.->|forbidden in SDK| X[Browser]
```

---

## 11. Database

**N/A.** SDK holds no durable store. Idempotency and job SoR live in Postgres per Phase 3 / P4. Dev mock transport may keep in-memory maps — never persist secrets.

---

## 12. Interfaces

Canonical TypeScript contracts (must stay aligned with [`02-interfaces.md`](./02-interfaces.md) and [`03-public-api.md`](./03-public-api.md)):

```ts
// DOCUMENTATION ONLY — public surface sketch

export interface JobOrcClientOptions {
  apiKey: string;
  projectId: string;
  baseUrl?: string; // default https://api.joborc.dev
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
  userAgentSuffix?: string;
  defaultQueue?: string;
  /** When true, omit auto Idempotency-Key (discouraged). */
  disableDefaultIdempotencyKey?: boolean;
  maxHttpRetries?: number; // transport only
}

export interface JobOrcClient {
  jobs: JobsClient;
  queues: QueuesClient;
  worker(config: WorkerConfig): WorkerManager;
}

export interface EnqueueOptions {
  queue?: string;
  priority?: number;
  runAt?: Date | string;
  delaySeconds?: number;
  maxAttempts?: number;
  timeoutSeconds?: number;
  idempotencyKey?: string;
  disableIdempotencyKey?: boolean;
  metadata?: Record<string, string>;
  payloadSchemaVersion?: string;
}

export interface JobHandle {
  id: string;
  projectId: string;
  queue: string;
  jobType: string;
  status: JobStatus;
  priority: number;
  runAt: string;
  attemptCount: number;
  maxAttempts: number;
  createdAt: string;
  idempotencyReplayed?: boolean;
}

export type JobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "retrying"
  | "cancelled";

export interface JobsClient {
  enqueue<TPayload = unknown>(
    jobType: string,
    payload: TPayload,
    options?: EnqueueOptions
  ): Promise<JobHandle>;

  get(jobId: string): Promise<Job>;
  list(params?: ListJobsParams): Promise<CursorPage<JobSummary>>;
  cancel(jobId: string): Promise<Job>;
  replay(jobId: string, body?: { resetAttempts?: boolean }): Promise<Job>;
}

export interface ListJobsParams {
  status?: JobStatus;
  queue?: string;
  jobType?: string;
  cursor?: string;
  limit?: number;
}

export interface CursorPage<T> {
  data: T[];
  nextCursor?: string;
}

export interface QueuesClient {
  create(input: CreateQueueInput): Promise<Queue>;
  get(queueName: string): Promise<Queue>;
  list(params?: { cursor?: string; limit?: number }): Promise<CursorPage<Queue>>;
  update(queueName: string, patch: PatchQueueInput): Promise<Queue>;
}

export type JobHandler<TPayload = unknown, TResult = unknown> = (
  payload: TPayload,
  ctx: JobContext
) => Promise<TResult | void>;

export interface JobContext {
  jobId: string;
  queue: string;
  jobType: string;
  attemptNumber: number;
  leaseToken: string;
  visibilityTimeoutSeconds: number;
  signal: AbortSignal;
  traceparent?: string;
  log: (msg: string, fields?: Record<string, unknown>) => void;
}

export interface WorkerConfig {
  queues?: string[];
  concurrency?: number; // default 1
  handlers: Record<string, JobHandler>;
  apiKey?: string; // override; prefer worker-scoped key
  workerId?: string; // default host:pid:ulid
  claimLimit?: number; // default min(concurrency, 32)
  waitSeconds?: number; // default 20, max 25
  heartbeatIntervalMs?: number;
  onError?: (err: unknown, job?: ClaimedJob) => void;
}

export interface WorkerManager {
  start(): Promise<void>;
  stop(opts?: { drainTimeoutMs?: number }): Promise<void>;
  readonly running: boolean;
}

export declare function createJobOrc(
  options: JobOrcClientOptions
): JobOrcClient;
```

### 12.1 Error hierarchy (cite P7-04 + P1-06)

```ts
// DOCUMENTATION ONLY
export class JobOrcError extends Error {
  readonly code: string; // JOBORC-*
  readonly status?: number;
  readonly requestId?: string;
  readonly retryable: boolean;
  readonly details?: unknown;
}

export class ValidationError extends JobOrcError {}
export class AuthenticationError extends JobOrcError {}
export class AuthorizationError extends JobOrcError {}
export class NotFoundError extends JobOrcError {}
export class ConflictError extends JobOrcError {}
export class RateLimitError extends JobOrcError {
  readonly retryAfterSeconds?: number;
}
export class UnavailableError extends JobOrcError {}
export class InternalError extends JobOrcError {}
```

---

## 13. API Design (HTTP consumption)

SDK is not a server. It **consumes** OpenAPI `/v1` resources.

| SDK method | HTTP | Spec |
|------------|------|------|
| `jobs.enqueue` | `POST /v1/projects/{projectId}/jobs` | P4-QS §12.4 |
| `jobs.get` | `GET .../jobs/{jobId}` | P4-QS §12.6 |
| `jobs.list` | `GET .../jobs?...` | P4-QS §12.5 |
| `jobs.cancel` | `POST .../jobs/{jobId}/cancel` | P4-QS §12.7 |
| `jobs.replay` | `POST .../jobs/{jobId}/replay` | P4-QS §12.8 |
| `queues.*` | `/queues` CRUD | P4-QS §12.1–12.3 |
| claim/HB/complete/fail | `/worker/*` | P4-WR §12 |

### 13.1 Headers

| Header | Rule |
|--------|------|
| `Authorization` | `Bearer ${apiKey}` — [`06-authentication.md`](./06-authentication.md), P4-KEYS |
| `Idempotency-Key` | Required on enqueue; see ADR-N-004 |
| `Content-Type` | `application/json` |
| `Accept` | `application/json` |
| `User-Agent` | `joborc-sdk-node/{version}` (+ optional suffix) |
| `X-Request-Id` | Generate UUIDv4 if caller omits |
| `traceparent` | Optional W3C propagation from `JobContext` / caller |

### 13.2 Body mapping for enqueue

```ts
// DOCUMENTATION ONLY
{
  queue: options.queue ?? defaultQueue ?? "default",
  jobType, // first arg — NOT "name" on wire (P4 uses jobType)
  payload,
  priority: options.priority,
  runAt: options.runAt instanceof Date ? options.runAt.toISOString() : options.runAt,
  delaySeconds: options.delaySeconds,
  maxAttempts: options.maxAttempts,
  timeoutSeconds: options.timeoutSeconds,
}
```

**DX note:** Public method keeps PC-01 readability (`enqueue(jobType, payload)`); wire field is `jobType` per P4. Do not invent a second `name` field on the wire.

### 13.3 Full public surface examples

#### Create client + PC-01 enqueue

```ts
import { createJobOrc } from "@joborc/sdk";

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_API_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const job = await joborc.jobs.enqueue(
  "email.send",
  { to: "user@example.com", template: "welcome" },
  {
    queue: "emails",
    delaySeconds: 10,
    idempotencyKey: "welcome-user-42",
  }
);

console.log(job.id, job.status);
```

#### Get / list / cancel / replay

```ts
const full = await joborc.jobs.get(job.id);
const page = await joborc.jobs.list({ status: "failed", limit: 50 });
await joborc.jobs.cancel(job.id);
await joborc.jobs.replay(job.id, { resetAttempts: false });
```

#### Queues

```ts
await joborc.queues.create({
  name: "emails",
  concurrencyLimit: 20,
  visibilityTimeoutSeconds: 60,
});
await joborc.queues.update("emails", { isPaused: true });
```

#### WorkerManager

```ts
import { createJobOrc } from "@joborc/sdk";
// or: import { ... } from "@joborc/sdk/worker";

const joborc = createJobOrc({
  apiKey: process.env.JOBORC_WORKER_KEY!,
  projectId: process.env.JOBORC_PROJECT_ID!,
});

const worker = joborc.worker({
  queues: ["default", "emails"],
  concurrency: 5,
  handlers: {
    "email.send": async (payload, ctx) => {
      await sendEmail(payload as { to: string });
      ctx.log("sent", { jobId: ctx.jobId });
    },
  },
});

await worker.start();

process.on("SIGTERM", () => {
  void worker.stop({ drainTimeoutMs: 30_000 });
});
```

#### Error handling

```ts
import { RateLimitError, ConflictError } from "@joborc/sdk/errors";

try {
  await joborc.jobs.enqueue("billing.charge", { orderId: "42" });
} catch (err) {
  if (err instanceof RateLimitError) {
    // respect err.retryAfterSeconds — transport may already have waited
  }
  if (err instanceof ConflictError && err.code === "JOBORC-CONFLICT-IDEMPOTENCY") {
    // same key, different body — fix caller
  }
  throw err;
}
```

### 13.4 Client-side validation rules

The SDK performs **advisory** validation before HTTP calls; the server remains authoritative per [`02-interfaces.md`](./02-interfaces.md) FR-IF-08 and [`03-public-api.md`](./03-public-api.md). Validation failures throw `ValidationError` with code `JOBORC-VALIDATION-CLIENT` (client-local prefix documented in [`04-error-handling.md`](./04-error-handling.md)) so callers distinguish pre-flight mistakes from API 422 responses.

| Field / rule | Client check | Server SoT |
|--------------|--------------|------------|
| `jobType` | Non-empty string; max 256 chars; `[a-z0-9._-]+` pattern advisory | P4-QS rejects invalid types |
| `payload` | JSON-serializable; reject `undefined` top-level keys in objects | 413 / 422 if schema enforced |
| `runAt` XOR `delaySeconds` | Mutually exclusive; throw if both set | P4 returns 422 |
| `priority` | Integer in documented range (e.g. 0–100) if provided | Server clamps or rejects |
| `queue` | Non-empty if set; no path traversal characters | Server validates existence |
| `idempotencyKey` | Non-empty if provided; max 128 chars | P4 idempotency store |
| `projectId` (config) | Required at client construction; UUID format advisory | 404 if wrong |

**Payload schema versioning:** When `payloadSchemaVersion` is set, include in JSON body per OpenAPI. The SDK does not embed JSON Schema validators in MVP; Growth may add optional `@joborc/sdk/validate` subpath. Typed generics (`enqueue<MyPayload>`) are compile-time only unless paired with runtime validators.

**Empty payload:** Allow `{}` or omit when job type permits; do not send `null` payload unless OpenAPI explicitly allows — prefer `{}` for object-shaped payloads.

### 13.5 Offline and development mode

Per [`01-sdk-architecture.md`](./01-sdk-architecture.md) and [`09-testing.md`](./09-testing.md), the SDK supports a **mock transport** for local development without hitting production APIs.

| Mode | Trigger | Behavior |
|------|---------|----------|
| **Live** | Default when `baseUrl` points to JobOrc API | Real HTTPS |
| **Mock transport** | `createJobOrc({ transport: mockTransport })` or CLI `--offline` injection | In-memory job store; no network |
| **Record/replay** | Test-only fixture loader | Deterministic integration tests |

Mock transport contract (documentation only):

```ts
// DOCUMENTATION ONLY
export interface MockTransportOptions {
  /** Seed for deterministic job IDs in tests */
  seed?: string;
  /** Simulate 429 / 503 for retry tests */
  injectFailures?: Array<{ afterRequest: number; status: number; code: string }>;
}

export function createMockTransport(opts?: MockTransportOptions): FetchLike;
```

**Rules:**

- Mock transport must implement the same header semantics (Idempotency-Key dedupe in memory).
- Never default mock mode in production builds — explicit opt-in only.
- CI unit tests use mock; contract tests use OpenAPI Prism; staging integration uses real API with test project keys.
- `JOBORC_BASE_URL=http://localhost:8787` for local stack; document TLS skip only via `allowInsecureHttp: true` on localhost.

**CLI coupling (Phase 8):** `joborc dev worker` may inject mock transport when `--offline` is passed. SDK documents the hook; CLI owns UX.

### 13.6 Observability

Observability is **opt-in** per P2-10 §14 and [`01-sdk-architecture.md`](./01-sdk-architecture.md) FR-ARCH-07.

| Signal | MVP | Growth |
|--------|-----|--------|
| `User-Agent` | Always `joborc-sdk-node/{semver}` | Same |
| `X-Request-Id` | UUIDv4 per request if caller omits | Same |
| `traceparent` | Pass-through from caller config or `JobContext` | W3C full support |
| Structured debug logs | `JOBORC_DEBUG=1` enables redacted request/response metadata | OpenTelemetry HTTP spans |
| Metrics | None in SDK | Optional `@joborc/sdk/telemetry` |

**Redaction rules:** Log lines must never include full `Authorization`, API key substrings, or complete payloads containing PII when debug is on — log job IDs and codes only. Implementers cite [`06-authentication.md`](./06-authentication.md).

**WorkerManager hooks (Growth):** Optional `onJobStart`, `onJobComplete`, `onJobFail` callbacks for local metrics — not required for MVP parity. Prefer application-level wrapping of handlers for MVP.

**Correlation:** When enqueue runs inside an HTTP handler, accept optional `traceparent` in `EnqueueOptions` (Growth) or client-level default from async local storage pattern documented in [`08-examples.md`](./08-examples.md).

### 13.7 Failure modes and recovery

| Failure | SDK behavior | Caller action |
|---------|--------------|---------------|
| Network timeout | Transport retry if POST had Idempotency-Key ([`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md)) | None if idempotent |
| 429 Rate limit | Throw `RateLimitError`; optional single wait from `Retry-After` | Backoff and retry enqueue |
| 409 Idempotency conflict | Throw `ConflictError` `JOBORC-CONFLICT-IDEMPOTENCY` | Fix payload or use new key |
| 401 / 403 | `AuthenticationError` / `AuthorizationError`; no retry | Rotate key / fix scopes |
| 503 Unavailable | Transport retry with jitter | Circuit-break at app layer |
| Malformed JSON response | `InternalError` client-side parse failure | Report SDK bug |
| Worker: unknown jobType | Fail job non-retryable via P4-WR fail endpoint | Register handler |
| Worker: handler timeout | Fail with retryable if attempts remain | Tune `timeoutSeconds` |
| Worker: lease lost on heartbeat 409 | Stop handler; do not complete | Idempotent handler design |
| Worker: SIGTERM mid-handler | `AbortSignal` aborted; attempt fail or complete per drain policy | Graceful shutdown |

**Drain policy on `stop()`:** Document that in-flight jobs receive `ctx.signal` abort; handler should respect abort and call cleanup. If handler completes after abort, complete/fail race is resolved server-side by lease token validity — SDK must not double-complete.

**Partial claim batch:** When claim returns N jobs and concurrency < N, SDK queues excess for next slot acquisition without dropping leases — align with [`../04-backend/worker-runtime/api.md`](../04-backend/worker-runtime/api.md).

### 13.8 Versioning and upgrade guidance

Per [`07-versioning.md`](./07-versioning.md):

| Topic | Policy |
|-------|--------|
| npm semver | `@joborc/sdk` follows semver; breaking DX → major bump |
| OpenAPI pin | Generated types tagged with `openapiSha` in package `_meta` (Growth) |
| Node engine | Major bump may raise `engines.node` floor |
| Deprecations | `@deprecated` JSDoc + runtime `process.emitWarning` one release before removal |
| User-Agent | Always includes package version for support correlation |

**Upgrade checklist for consumers:**

1. Read CHANGELOG for breaking changes to `EnqueueOptions` or error codes.
2. Regenerate any local OpenAPI types if copying generated DTOs.
3. Run contract tests against staging API version pinned in CI.
4. Verify WorkerManager shutdown behavior if upgrading across worker API changes.

**OpenAPI drift detection:** CI job compares generated types diff against committed snapshot; fail on unexpected field removal. Hand-written wrappers insulate most users from raw DTO churn.

### 13.9 OpenAPI codegen integration

Hybrid approach per [`01-sdk-architecture.md`](./01-sdk-architecture.md) ADR-P7-CODEGEN:

```text
packages/contracts-openapi/openapi.yaml  (SoT)
  → openapi-typescript → src/types/openapi.d.ts
  → hand-written JobsClient wraps types → public DX
```

| Layer | Generated | Hand-written |
|-------|-----------|--------------|
| Request/response DTOs | Yes | — |
| `jobs.enqueue(jobType, payload)` shape | — | Yes (PC-01) |
| Error mapping | — | Yes |
| WorkerManager | — | Yes |
| Idempotency defaults | — | Yes |

**Tooling options (Phase 12):** `openapi-typescript`, `@hey-api/openapi-ts`, or custom generator — document choice in implementation PR. Generated files live in `src/types/` and are **not** re-exported as primary public API except stable aliases (`Job`, `Queue`).

**Do not** expose raw generated operation IDs like `postV1ProjectsProjectIdJobs` on the public surface — wrap behind `JobsClient`.

### 13.10 Worker edge cases

| Edge case | Expected behavior |
|-----------|-------------------|
| Handler throws non-Error | Wrap as fail with `JOBORC-WORKER-HANDLER-ERROR` |
| Handler returns after `ctx.signal.aborted` | Ignore return; fail with lease lost if heartbeat failed |
| Concurrency = 0 | Invalid config at `worker()` construction |
| Empty `handlers` map | Warn; all jobs fail fast non-retryable |
| Duplicate jobType keys in handlers | Last wins; warn in dev |
| Claim returns empty array | Continue loop (long-poll normal) |
| `waitSeconds` > 25 | Client clamps to 25 per P4-WR |
| Multiple workers same `workerId` | Document undefined competition — generate unique IDs |
| Process exit without `stop()` | Document risk of lease timeout retries — always register SIGTERM |

**Heartbeat interval:** Default `visibilityTimeoutSeconds / 3` capped between 5s and 30s unless overridden. Missed heartbeat → server requeues job → at-least-once delivery — handlers must be idempotent.

### 13.11 Environment and configuration reference

| Variable | Required | Default | Notes |
|----------|----------|---------|-------|
| `JOBORC_API_KEY` | Yes* | — | `jk_` or `jw_` prefix |
| `JOBORC_PROJECT_ID` | Yes* | — | UUID |
| `JOBORC_BASE_URL` | No | `https://api.joborc.dev` | Override for staging |
| `JOBORC_DEBUG` | No | off | Redacted debug logs |
| `JOBORC_MAX_HTTP_RETRIES` | No | `3` | Transport only |

\* Required unless passed explicitly to `createJobOrc`. Precedence: explicit options > env > error.

### 13.12 Comparison baseline (Node reference)

Node `@joborc/sdk` is the **reference implementation** for semantic parity ([`14-parity-matrix.md`](./14-parity-matrix.md)). Other languages mirror:

- Method semantics in [`03-public-api.md`](./03-public-api.md)
- Header names and idempotency defaults in [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md)
- Error codes in [`04-error-handling.md`](./04-error-handling.md)

Node-specific advantages at MVP: single-package WorkerManager, ESM tree-shaking, zero-dep fetch. Document deltas in parity matrix rather than duplicating full API tables per language.

---

## 14. Events

SDK does **not** publish platform outbox events. Server emits `job.enqueued` etc. (P4 queue events). Optional client telemetry is **off by default** (P2-10 §14; privacy review for Growth).

WorkerManager may emit **local** EventEmitter-style hooks (`on("job:start")`) as a Later convenience — not required for MVP parity.

---

## 15. Security

| Rule | Detail |
|------|--------|
| Server-side keys only | Never ship `jk_`/`jw_` to browsers or public repos |
| Redaction | Debug loggers must mask `Authorization` and key material |
| TLS | Require HTTPS except `localhost` / explicit `allowInsecureHttp` for local |
| Key separation | Document enqueue vs worker keys ([`06-authentication.md`](./06-authentication.md), P4-KEYS) |
| Supply chain | Lockfile; npm provenance; no postinstall scripts |
| Scopes | Expect `jobs:write` / `jobs:read` / `worker:claim` as enforced server-side |

Auth sessions from [`JOBORC-P4-AUTH-API`](../04-backend/auth/api.md) are **out of scope** for this package.

---

## 16. Performance

| Topic | Guidance |
|-------|----------|
| Connection reuse | Rely on undici agent / fetch keepalive |
| Claim long-poll | `waitSeconds` ≤ 25; client timeout > wait + skew |
| Concurrency | Semaphore in WorkerManager; do not over-claim |
| Payload size | Fail fast client-side if known limit exceeded (optional); server authoritative 413 |
| Cold start | Keep dependency graph tiny for Lambda/containers |
| Tree-shaking | Prefer `@joborc/sdk` named exports; avoid side-effect imports |

---

## 17. Testing

Cite [`09-testing.md`](./09-testing.md):

| Layer | Focus |
|-------|-------|
| Unit | Idempotency header defaults; error mapper; enqueue body XOR `runAt`/`delaySeconds` |
| Contract | Prism/mock against OpenAPI for QS + WR |
| Integration | Record/replay HTTP fixtures |
| Worker | Fake claim server; assert heartbeat cadence; SIGTERM drain |
| Matrix | Node 20 + 22 CI |

Do not hit production APIs in unit tests.

---

## 18. Future Expansion

| Item | Wave |
|------|------|
| `jobs.schedules.*` sugar | Growth — after P4 scheduler public |
| `jobs.workflows.*` | Later — after writers enabled |
| Batch enqueue | Growth — when `POST /jobs/batch` exists |
| Binary / gRPC transport behind same facade | Later |
| Official Deno / Bun support statement | After CI matrix proves |
| Split `@joborc/worker` package | Only if size metrics demand |

---

## 19. Implementation Order

1. OpenAPI types generation into `src/types`.
2. `HttpTransport` + header/auth + Problem+JSON mapper ([`04`](./04-error-handling.md), [`06`](./06-authentication.md)).
3. Transport retry policy ([`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md)).
4. `jobs.enqueue` / `get` / `list` (PC-01 first).
5. `cancel` / `replay` + `queues.*`.
6. `WorkerManager` claim loop + heartbeat + shutdown ([`P2-08`](../02-architecture/08-worker-runtime.md)).
7. Subpath exports + tree-shake audit.
8. Examples synced to [`08-examples.md`](./08-examples.md).
9. Publish pipeline + semver ([`07-versioning.md`](./07-versioning.md)).

---

## 20. Review Checklist

- [x] Purpose cites PC-01, P2-10, P4 QS/WR, and Phase 7 docs 01–09
- [x] Goals include Node-first ship and tree-shaking
- [x] Scope excludes browser API keys and server domain imports
- [x] Requirements cover enqueue parity + WorkerManager P0
- [x] ADR-N-001 fetch/undici selected with alternatives table
- [x] ADR-N-002 Promise/async-only model documented
- [x] ADR-N-003 packaging / ESM / subpath exports decided
- [x] ADR-N-004 default idempotency key behavior matches P4 + P7-05
- [x] Folder structure bans domain/application imports
- [x] Component hierarchy includes transport, jobs, worker
- [x] Data flow for enqueue and worker documented
- [x] Sequence diagrams for enqueue retry, worker, errors
- [x] Mermaid architecture + auth context diagrams present
- [x] Database marked N/A
- [x] Interfaces specify full public TypeScript surface
- [x] API mapping table cites P4 paths
- [x] Full examples: enqueue, get/list, queues, worker, errors
- [x] Events: no platform outbox from SDK
- [x] Security: key handling, TLS, redaction
- [x] Performance: long-poll, keepalive, tree-shaking
- [x] Testing strategy cites P7-09
- [x] Future expansion does not break PC-01
- [x] Implementation order starts with transport + enqueue
- [x] Documentation only — no Phase 12 implementation code claimed as shipped
- [x] Parity row for Node marked complete in [`14-parity-matrix.md`](./14-parity-matrix.md)

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-N-001 | Native `fetch` / undici; injectable `fetch` |
| ADR-N-002 | async/await only |
| ADR-N-003 | Single `@joborc/sdk` + subpaths; ESM-first; Node ≥20 |
| ADR-N-004 | Auto `Idempotency-Key` by default |
| ADR-N-005 | WorkerManager in same package; optional `./worker` entry |
| ADR-N-006 | Wire field `jobType`; DX arg still first positional string |

---

## 22. Traceability

| Source | How used |
|--------|----------|
| PC-01 | Canonical `jobs.enqueue` examples |
| P2-10 | Boundary, Node-first, forbidden imports |
| P2-08 | Worker lease / shutdown semantics |
| P4-QS-API | Enqueue/list/get/cancel/replay/queues |
| P4-WR-API | Claim/heartbeat/complete/fail |
| P4-KEYS / P4-AUTH | Auth model citations; session not used |
| P1-06 | Error code taxonomy |
| P7-01…09 | Architecture, interfaces, API, errors, retry, auth, versioning, examples, tests |
| P7-14 | Cross-language parity |

**End of JOBORC-P7-10**
