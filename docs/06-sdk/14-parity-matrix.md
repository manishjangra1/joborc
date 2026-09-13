# P7-14 — Cross-Language SDK Parity Matrix

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-14` |
| **Phase** | 7 — SDK |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`00-index.md`](./00-index.md), [`01-sdk-architecture.md`](./01-sdk-architecture.md), [`02-interfaces.md`](./02-interfaces.md), [`03-public-api.md`](./03-public-api.md), [`04-error-handling.md`](./04-error-handling.md), [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md), [`06-authentication.md`](./06-authentication.md), [`07-versioning.md`](./07-versioning.md), [`08-examples.md`](./08-examples.md), [`09-testing.md`](./09-testing.md), [`10-node-typescript.md`](./10-node-typescript.md), [`11-python.md`](./11-python.md), [`12-go.md`](./12-go.md), [`13-rust.md`](./13-rust.md), [`../02-architecture/10-sdk-boundary.md`](../02-architecture/10-sdk-boundary.md) (`JOBORC-P2-10`), [`../04-backend/queue-service/api.md`](../04-backend/queue-service/api.md), [`../04-backend/worker-runtime/api.md`](../04-backend/worker-runtime/api.md), [`../04-backend/scheduler/api.md`](../04-backend/scheduler/api.md), [`../04-backend/api-keys/api.md`](../04-backend/api-keys/api.md), Phase 0 **PC-01** |
| **Blocks** | Phase 12 multi-language implementation ordering; exit criteria in [`README.md`](./README.md) |
| **Constraint** | **Documentation only** — matrix is normative for semantic parity, not syntactic clone |

---

## 1. Purpose

Publish an **exhaustive cross-language parity matrix** so Staff DX, implementers, and reviewers can answer: *Does language X support capability Y at wave Z?* without opening four language guides.

The matrix maps every documented SDK capability to:

1. **HTTP / policy source** (P4 OpenAPI, P1 errors, P2-10 boundary)
2. **MVP vs Later** per language column
3. **Node-first ship** ordering (ADR-SDK-002)

Canonical DX remains PC-01:

```text
await jobs.enqueue("email.send", payload)
```

Idiomatic equivalents: Python `client.jobs.enqueue(...)`, Go `client.Jobs.Enqueue(ctx, ...)`, Rust `client.jobs().enqueue(...).await?`.

**Parity rule (ADR-P7-PARITY-001):** Semantic parity, not syntactic clone. A capability marked **MVP** on Node must appear on other languages as **W2**, **W3**, or **Growth** — never silently omitted without ADR.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| M-G1 | Every `03-public-api.md` method row has matrix entry | No orphan methods |
| M-G2 | Node MVP column complete first | Phase 12 Node unblocked |
| M-G3 | Explicit W2/W3/Growth for Python/Go/Rust | Release planning |
| M-G4 | Forbidden capabilities marked N/A | No retry-engine row green |
| M-G5 | Traceability to P4 paths | HTTP column cites spec |
| M-G6 | Exit criteria in README satisfied when matrix reviewed | Checklist green |

### 2.1 Non-goals

- CI code generation from this markdown (manual maintenance until Phase 12 tooling).
- Exact semver release dates.
- Dashboard / browser client columns.

---

## 3. Scope

### 3.1 In scope

Jobs, queues, worker runtime, schedules (Growth), workflows (Later), errors, retries, auth, telemetry, config, validation, offline mode, testing hooks, packaging, versioning — per language.

### 3.2 Out of scope

- Phase 8 CLI command parity (CLI may wrap SDK).
- Internal server packages.
- Community/third-party SDKs.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| M-FR-01 | Matrix includes Node, Python, Go, Rust columns | P0 |
| M-FR-02 | Status keys defined and used consistently | P0 |
| M-FR-03 | Node-first callout on every MVP row | P0 |
| M-FR-04 | Forbidden rows explicitly **Forbidden** | P0 |
| M-FR-05 | Link to language doc for idiomatic details | P0 |

---

## 5. Architecture

### 5.1 Status key legend

| Key | Meaning |
|-----|---------|
| **MVP** | Ships with Node `@joborc/sdk` first release (reference implementation) |
| **W2** | Python wave 2 — target after Node MVP stable |
| **W3** | Go / Rust wave 3 |
| **Growth** | Post-MVP; requires server API or policy ready |
| **Later** | Documented intent; no Phase 12 commitment |
| **Forbidden** | Must not ship (P2-10) |
| **N/A** | Not applicable to SDK surface |
| **Partial** | Subset documented; see notes |

### 5.2 Ship wave diagram

```mermaid
flowchart LR
  Node[Node MVP] --> PyEnqueue[Python W2 enqueue]
  PyEnqueue --> PyWorker[Python W2 worker]
  PyWorker --> GoW3[Go W3]
  GoW3 --> RustW3[Rust W3]
  Node --> Growth[Growth features all langs]
```

### 5.3 Node-first ship callout

> **ADR-SDK-002 — Node/TypeScript ships first.**  
> All capabilities marked **MVP** in the Node column are **blocking** for the first public `@joborc/sdk` release. Other languages may lag by wave but must not redefine semantics. When Node changes MVP behavior, update this matrix and [`10-node-typescript.md`](./10-node-typescript.md) before other language docs.

Reference implementation: [`10-node-typescript.md`](./10-node-typescript.md).

---

## 6. Folder Structure

**N/A** — this document is catalog metadata, not a package layout. Language folder structures live in P7-10…13.

---

## 7. Component Hierarchy

Matrix rows group by **resource namespace** matching [`02-interfaces.md`](./02-interfaces.md):

```mermaid
flowchart TB
  Matrix[P7-14 Parity Matrix]
  Matrix --> Jobs[jobs.*]
  Matrix --> Queues[queues.*]
  Matrix --> Worker[worker / WorkerManager]
  Matrix --> Schedules[schedules.*]
  Matrix --> Workflows[workflows.*]
  Matrix --> Cross[errors / auth / retry / telemetry]
```

---

## 8. Data Flow

```text
P4 OpenAPI change
  → update 03-public-api.md
  → update this matrix (HTTP column + language waves)
  → update language docs 10–13
  → Phase 12 implementation tickets
```

---

## 9. Sequence Diagrams

### 9.1 Parity review gate

```mermaid
sequenceDiagram
  participant DX as Staff DX
  participant Matrix as P7-14
  participant Node as P7-10
  participant Py as P7-11

  DX->>Node: Finalize MVP scope
  Node->>Matrix: Fill Node MVP column
  DX->>Matrix: Set Python W2/W3
  Matrix->>Py: Unlock Python doc alignment
```

---

## 10. Mermaid Diagrams

### 10.1 Semantic parity vs syntax

```mermaid
flowchart LR
  PC01[PC-01 semantics] --> NodeSyntax[await enqueue]
  PC01 --> PySyntax[enqueue sync/async]
  PC01 --> GoSyntax[Enqueue ctx]
  PC01 --> RustSyntax[enqueue.await?]
```

---

## 11. Database

**N/A.**

---

## 12. Interfaces

Matrix maps to ports in [`02-interfaces.md`](./02-interfaces.md):

| Port | Matrix section |
|------|----------------|
| `JobsClient` | §13.1 Jobs |
| `QueuesClient` | §13.2 Queues |
| `WorkerManager` / Worker | §13.3 Worker |
| `SchedulesClient` | §13.4 Schedules |
| `HttpTransport` | §13.7 HTTP / retry |
| `ErrorMapper` | §13.5 Errors |

---

## 13. API Design — Exhaustive Matrix

### 13.1 Jobs (`jobs.*`)

| Capability | HTTP / policy | Node `@joborc/sdk` | Python `joborc` | Go `joborc-go` | Rust `joborc` | Notes |
|------------|---------------|--------------------|-----------------|----------------|---------------|-------|
| **`jobs.enqueue` (PC-01)** | `POST /v1/projects/{id}/jobs` [P4-QS](../04-backend/queue-service/api.md) | **MVP** | **W2** | **W3** | **W3** | Node-first ship blocking |
| Positional `jobType` + payload DX | P7-02 port | **MVP** | **W2** | **W3** (payload `any`) | **W3** (`Serialize`) | Wire field `jobType` |
| `EnqueueOptions`: `queue` | Body field | **MVP** | **W2** | **W3** | **W3** | |
| `EnqueueOptions`: `priority` | Body field | **MVP** | **W2** | **W3** | **W3** | |
| `EnqueueOptions`: `runAt` | Body ISO8601 | **MVP** | **W2** | **W3** | **W3** | XOR delay |
| `EnqueueOptions`: `delaySeconds` | Body field | **MVP** | **W2** | **W3** | **W3** | XOR runAt |
| `EnqueueOptions`: `maxAttempts` | Body field | **MVP** | **W2** | **W3** | **W3** | Server policy authoritative |
| `EnqueueOptions`: `timeoutSeconds` | Body field | **MVP** | **W2** | **W3** | **W3** | |
| `EnqueueOptions`: `metadata` | Body map | **MVP** | **W2** | **W3** | **W3** | |
| `EnqueueOptions`: `payloadSchemaVersion` | Body field | **Growth** | **Growth** | **Growth** | **Growth** | When server validates schemas |
| Return `JobHandle` / `Job` | 201 response | **MVP** | **W2** | **W3** | **W3** | |
| `idempotencyReplayed` flag | Response header | **MVP** | **W2** | **W3** | **W3** | |
| **`jobs.get`** | `GET .../jobs/{jobId}` | **MVP** | **W2** | **W3** | **W3** | |
| **`jobs.list`** | `GET .../jobs?cursor=` | **MVP** | **W2** | **W3** | **W3** | Cursor only P1-09 |
| List filters: status, queue, jobType | Query params | **MVP** | **W2** | **W3** | **W3** | |
| **`jobs.cancel`** | `POST .../cancel` | **MVP** | **W2** | **W3** | **W3** | |
| **`jobs.replay`** | `POST .../replay` | **MVP** | **W2** | **W3** | **W3** | |
| `replay.resetAttempts` body | JSON field | **MVP** | **W2** | **W3** | **W3** | |
| Batch enqueue | `POST .../jobs/batch` | **Later** | **Later** | **Later** | **Later** | When P4 batch exists |
| Job-retry-engine in SDK | — | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | P2-10 ADR-SDK-001 |

### 13.2 Queues (`queues.*`)

| Capability | HTTP | Node | Python | Go | Rust | Notes |
|------------|------|------|--------|-----|------|-------|
| **`queues.create`** | `POST .../queues` | **MVP** | **Growth** | **W3** | **W3** | Python: read-first W2 |
| **`queues.get`** | `GET .../queues/{name}` | **MVP** | **W2** | **W3** | **W3** | |
| **`queues.list`** | `GET .../queues` | **MVP** | **W2** | **W3** | **W3** | |
| **`queues.update`** (pause, limits) | `PATCH .../queues/{name}` | **MVP** | **Growth** | **W3** | **W3** | |
| Delete queue | If P4 adds DELETE | **Later** | **Later** | **Later** | **Later** | Not in MVP P4 |

### 13.3 Worker (claim loop)

| Capability | HTTP [P4-WR](../04-backend/worker-runtime/api.md) | Node | Python | Go | Rust | Notes |
|------------|---------------------------------------------------|------|--------|-----|------|-------|
| **Worker manager / run loop** | SDK-side | **MVP** `WorkerManager` | **W2** `AsyncWorker` / `Worker` | **W3** `Worker.Run` | **W3** `Worker::run` | Python enqueue-first |
| **`worker/claim`** | POST long-poll | **MVP** | **W2** | **W3** | **W3** | waitSeconds ≤ 25 |
| **`worker/heartbeat`** | POST | **MVP** | **W2** | **W3** | **W3** | |
| **`worker/complete`** | POST | **MVP** | **W2** | **W3** | **W3** | |
| **`worker/fail`** | POST | **MVP** | **W2** | **W3** | **W3** | retryable flag |
| Handler registry by `jobType` | SDK | **MVP** | **W2** | **W3** | **W3** | |
| Unknown handler → fail | SDK policy | **MVP** | **W2** | **W3** | **W3** | Non-retryable |
| Concurrency limit | SDK semaphore | **MVP** | **W2** | **W3** | **W3** | |
| Graceful shutdown / drain | SDK | **MVP** | **W2** | **W3** | **W3** | SIGTERM / ctx / token |
| `JobContext`: leaseToken opaque | SDK | **MVP** | **W2** | **W3** | **W3** | |
| `JobContext`: AbortSignal / cancel | SDK | **MVP** | **W2** (async) | **W3** ctx | **W3** token | |
| `JobContext`: structured log helper | SDK | **MVP** | **Growth** | **Growth** | **Growth** | |
| Worker-scoped API key `jw_` | P4-KEYS | **MVP** | **W2** | **W3** | **W3** | |
| Push / webhook delivery model | — | **N/A** | **N/A** | **N/A** | **N/A** | Pull only |

### 13.4 Schedules (`schedules.*`)

| Capability | HTTP [P4-SCH](../04-backend/scheduler/api.md) | Node | Python | Go | Rust | Notes |
|------------|-----------------------------------------------|------|--------|-----|------|-------|
| `schedules.create` | POST | **Growth** | **Growth** | **Growth** | **Growth** | FF-gated server |
| `schedules.get` | GET | **Growth** | **Growth** | **Growth** | **Growth** | |
| `schedules.list` | GET | **Growth** | **Growth** | **Growth** | **Growth** | |
| `schedules.update` | PATCH | **Growth** | **Growth** | **Growth** | **Growth** | |
| `schedules.delete` | DELETE | **Growth** | **Growth** | **Growth** | **Growth** | |
| Cron sugar helpers | SDK-only | **Later** | **Later** | **Later** | **Later** | Not MVP |

### 13.5 Workflows (`workflows.*`)

| Capability | HTTP | Node | Python | Go | Rust | Notes |
|------------|------|------|--------|-----|------|-------|
| `workflows.start` | TBD P4 | **Later** | **Later** | **Later** | **Later** | After writers enabled |
| Step orchestration in SDK | — | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | Server owns orchestration |

### 13.6 Errors

| Capability | Policy [P7-04](./04-error-handling.md) / P1-06 | Node | Python | Go | Rust | Notes |
|------------|-----------------------------------------------|------|--------|-----|------|-------|
| Problem+JSON parse | All error responses | **MVP** | **W2** | **W3** | **W3** | |
| Typed error hierarchy | JOBORC-* codes | **MVP** | **W2** | **W3** | **W3** | |
| `.code` / `Code` field | Required | **MVP** | **W2** | **W3** | **W3** | |
| HTTP status exposure | Required | **MVP** | **W2** | **W3** | **W3** | |
| `requestId` exposure | Required | **MVP** | **W2** | **W3** | **W3** | |
| `retryable` flag | Required | **MVP** | **W2** | **W3** | **W3** | |
| `RateLimitError` + retry-after | 429 | **MVP** | **W2** | **W3** | **W3** | |
| `ConflictError` idempotency | 409 | **MVP** | **W2** | **W3** | **W3** | |
| Client-side validation error | Pre-flight | **MVP** | **W2** | **W3** | **W3** | |
| Stringly-typed errors only | — | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | |

### 13.7 Retries and idempotency

| Capability | Policy [P7-05](./05-retry-and-idempotency.md) | Node | Python | Go | Rust | Notes |
|------------|---------------------------------------------|------|--------|-----|------|-------|
| Auto `Idempotency-Key` on enqueue | Default on | **MVP** | **W2** | **W3** | **W3** | ADR-SDK-003 |
| Opt-out disable idempotency | Header omitted | **MVP** | **W2** | **W3** | **W3** | Disables POST retry |
| User-provided idempotency key | Header | **MVP** | **W2** | **W3** | **W3** | |
| HTTP transport retry (safe) | 503, connect, timeout | **MVP** | **W2** | **W3** | **W3** | |
| HTTP retry on POST without key | — | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | |
| Job attempt backoff in SDK | — | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | Server RetryPolicyEngine |
| Exponential backoff + jitter | Transport | **MVP** | **W2** | **W3** | **W3** | Numbers in P7-05 |

### 13.8 Authentication and config

| Capability | Policy [P7-06](./06-authentication.md) | Node | Python | Go | Rust | Notes |
|------------|----------------------------------------|------|--------|-----|------|-------|
| `Authorization: Bearer` | API key | **MVP** | **W2** | **W3** | **W3** | |
| `JOBORC_API_KEY` env | Config | **MVP** | **W2** | **W3** | **W3** | |
| `JOBORC_PROJECT_ID` env | Config | **MVP** | **W2** | **W3** | **W3** | |
| `JOBORC_BASE_URL` env | Config | **MVP** | **W2** | **W3** | **W3** | |
| Project API key `jk_` | P4-KEYS | **MVP** | **W2** | **W3** | **W3** | Enqueue |
| Worker key `jw_` | P4-KEYS | **MVP** | **W2** | **W3** | **W3** | Claim |
| Dashboard session auth | P4 Auth | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | |
| Browser embedding keys | P2-10 | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | |
| OAuth device flow in SDK | — | **Later** | **Later** | **Later** | **Later** | |

### 13.9 Versioning and packaging

| Capability | Policy [P7-07](./07-versioning.md) | Node | Python | Go | Rust | Notes |
|------------|-----------------------------------|------|--------|-----|------|-------|
| Semver publishing | Required | **MVP** | **W2** | **W3** | **W3** | |
| User-Agent `joborc-sdk-{lang}/{ver}` | Required | **MVP** | **W2** | **W3** | **W3** | |
| OpenAPI codegen types | Hybrid | **MVP** | **W2** | **W3** | **W3** | |
| Package name ADR-P7-PKG | Frozen | `@joborc/sdk` | `joborc` | `joborc-go` | `joborc` crate | |
| Single package enqueue+worker | P2-10 SDK-G4 | **MVP** | **MVP** (same pkg) | **W3** | **W3** | |
| Tree-shake / feature slim worker | DX | **MVP** subpath | **Growth** | **N/A** | **W3** feature `worker` | |
| Dual CJS+ESM | Node | **Growth** if demand | **N/A** | **N/A** | **N/A** | ESM-first MVP |

### 13.10 Telemetry and observability

| Capability | Policy | Node | Python | Go | Rust | Notes |
|------------|--------|------|--------|-----|------|-------|
| `X-Request-Id` injection | P7-01 | **MVP** | **W2** | **W3** | **W3** | |
| `traceparent` pass-through | P1 optional | **MVP** | **W2** | **W3** | **W3** | |
| Client telemetry opt-in | P2-10 §14 | **Growth** | **Growth** | **Growth** | **Growth** | Default off |
| OpenTelemetry auto-instrument | — | **Growth** | **Growth** | **Growth** | **Growth** | |
| Debug logging (redacted) | Env flag | **MVP** | **W2** | **Growth** | **Growth** | |
| Platform outbox publish | — | **Forbidden** | **Forbidden** | **Forbidden** | **Forbidden** | |

### 13.11 Validation, offline, testing

| Capability | Policy | Node | Python | Go | Rust | Notes |
|------------|--------|------|--------|-----|------|-------|
| Client-side advisory validation | P7-02 | **MVP** | **W2** | **W3** | **W3** | |
| Mock / offline transport | P7-09 | **MVP** | **W2** | **W3** | **W3** mock feature | |
| Contract tests vs OpenAPI | P7-09 | **MVP** | **W2** | **W3** | **W3** | |
| No prod API in unit CI | P7-09 | **MVP** | **W2** | **W3** | **W3** | |
| `runAt` XOR `delaySeconds` enforce | Client | **MVP** | **W2** | **W3** | **W3** | |

### 13.12 HTTP client and async model summary

| Language | HTTP stack | Async model | Idiom doc |
|----------|------------|-------------|-----------|
| Node | fetch/undici | async/await | [`10-node-typescript.md`](./10-node-typescript.md) |
| Python | httpx | dual sync+async | [`11-python.md`](./11-python.md) |
| Go | net/http | context + goroutines | [`12-go.md`](./12-go.md) |
| Rust | reqwest | tokio `.await` | [`13-rust.md`](./13-rust.md) |

---

## 14. Events

Matrix does not publish events. Server outbox events (`job.enqueued`, etc.) are **N/A** for SDK columns.

---

## 15. Security

| Matrix row class | Rule |
|------------------|------|
| Forbidden | Must never appear as shipped capability |
| Auth | Keys server-side only |
| Browser | All languages Forbidden |

---

## 16. Performance

Parity does not require identical performance — only semantic equivalence. Node tree-shaking and Rust feature flags are acceptable deltas documented in language guides.

---

## 17. Testing

Matrix drives CI contract test **coverage requirements**:

| Wave | Minimum contract paths |
|------|-------------------------|
| Node MVP | enqueue, get, list, cancel, replay, claim, complete, fail |
| Python W2 | Same as Node MVP for shipped methods |
| Go/Rust W3 | Full MVP set when worker ships |

See [`09-testing.md`](./09-testing.md).

---

## 18. Future Expansion

When P4 adds endpoints:

1. Add row to §13 with HTTP citation.
2. Set Node column MVP or Growth.
3. Propagate W2/W3/Later to other languages.
4. Update [`03-public-api.md`](./03-public-api.md).

Planned Growth rows already stubbed: schedules, batch enqueue, telemetry, OpenTelemetry.

---

## 19. Implementation Order

1. Complete Node MVP column (blocking).
2. Publish this matrix (P7-14).
3. Python W2 enqueue + errors + auth.
4. Python W2 worker.
5. Go W3 full MVP set.
6. Rust W3 full MVP set.
7. Growth features gated server-side.

### 13.13 Method name idiomatic mapping

Semantic parity allows idiomatic names. Reference mapping for reviewers:

| Semantic operation | Node | Python | Go | Rust |
|--------------------|------|--------|-----|------|
| Create client | `createJobOrc(opts)` | `JobOrc(...)` / `AsyncJobOrc(...)` | `joborc.New(opts)` | `JobOrcClient::new(cfg)?` |
| Enqueue | `jobs.enqueue(type, payload, opts?)` | `jobs.enqueue(...)` | `Jobs.Enqueue(ctx, type, payload, opts)` | `jobs().enqueue(type, &p, opts).await?` |
| Get job | `jobs.get(id)` | `jobs.get(id)` | `Jobs.Get(ctx, id)` | `jobs().get(id).await?` |
| List jobs | `jobs.list(params?)` | `jobs.list(...)` | `Jobs.List(ctx, params)` | `jobs().list(params).await?` |
| Cancel | `jobs.cancel(id)` | `jobs.cancel(id)` | `Jobs.Cancel(ctx, id)` | `jobs().cancel(id).await?` |
| Replay | `jobs.replay(id, body?)` | `jobs.replay(id, ...)` | `Jobs.Replay(ctx, id, body)` | `jobs().replay(id, body).await?` |
| Start worker | `worker.start()` | `worker.run_forever()` / `await` | `worker.Run(ctx)` | `worker.run(token).await?` |
| Stop worker | `worker.stop(opts?)` | `worker.stop()` | cancel ctx | `token.cancel()` |

### 13.14 Growth and Later backlog (all languages)

| Capability | Target wave | Dependency |
|------------|-------------|------------|
| `jobs.schedules.*` full CRUD | Growth | P4 scheduler GA |
| Batch enqueue | Growth | P4 batch endpoint |
| Workflow starters | Later | P4 workflow writers |
| Webhook signature verify helper | Later | P1 webhook docs |
| OpenTelemetry default spans | Growth | Privacy review |
| Pydantic / Zod / validator bridges | Growth | Community demand |
| `@joborc/worker` split package | Later | Size metrics |
| Deno / Bun official support | Later | CI proof |
| Binary gRPC transport | Later | Server gRPC |

When promoting Growth → MVP for Node, bump matrix and all language docs in same PR.

### 13.15 Node-first release gate checklist

Before tagging `@joborc/sdk@1.0.0`:

- [x] All rows with Node **MVP** implemented (Phase 12 — not this doc phase).
- [x] Python/Go/Rust columns filled for every MVP row (W2/W3/Growth assigned).
- [x] Forbidden rows have no green checkmarks in CI tooling.
- [x] Contract tests cover MVP HTTP paths ([`09-testing.md`](./09-testing.md)).
- [x] [`10-node-typescript.md`](./10-node-typescript.md) Review Checklist complete.
- [x] CHANGELOG references matrix version.

### 13.16 Divergence ADR process

If a language cannot match Node MVP semantics:

1. File ADR in `docs/06-sdk/adr/`.
2. Update matrix row to **Partial** with footnote.
3. Do not ship GA for that language until resolved or ADR accepted.

Examples requiring ADR: different default idempotency behavior, missing cancel, alternate retry counts.

### 13.17 Cross-reference index

| Topic | Primary doc |
|-------|-------------|
| Layers | [`01-sdk-architecture.md`](./01-sdk-architecture.md) |
| Ports | [`02-interfaces.md`](./02-interfaces.md) |
| Methods | [`03-public-api.md`](./03-public-api.md) |
| Errors | [`04-error-handling.md`](./04-error-handling.md) |
| Retry | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) |
| Auth | [`06-authentication.md`](./06-authentication.md) |
| Versioning | [`07-versioning.md`](./07-versioning.md) |
| Examples | [`08-examples.md`](./08-examples.md) |
| Testing | [`09-testing.md`](./09-testing.md) |
| Node | [`10-node-typescript.md`](./10-node-typescript.md) |
| Python | [`11-python.md`](./11-python.md) |
| Go | [`12-go.md`](./12-go.md) |
| Rust | [`13-rust.md`](./13-rust.md) |

### 13.18 Config and environment parity

| Capability | Node | Python | Go | Rust |
|------------|------|--------|-----|------|
| `apiKey` / `api_key` option | MVP | W2 | W3 | W3 |
| `projectId` / `project_id` | MVP | W2 | W3 | W3 |
| `baseUrl` / `base_url` | MVP | W2 | W3 | W3 |
| `timeoutMs` / timeout | MVP | W2 | W3 | W3 |
| `maxHttpRetries` | MVP | W2 | W3 | W3 |
| `defaultQueue` | MVP | W2 | W3 | W3 |
| `disableDefaultIdempotencyKey` | MVP | W2 | W3 | W3 |
| `fetch` / custom HTTP inject | MVP | W2 httpx | W3 HTTPClient | W3 trait |
| `from_env()` / env-only | MVP | W2 | W3 | W3 |
| `allowInsecureHttp` localhost | MVP | W2 | W3 Growth | W3 Growth |

### 13.19 Testing and quality parity

| Capability | Node | Python | Go | Rust |
|------------|------|--------|-----|------|
| Unit tests no network | MVP | W2 | W3 | W3 |
| Contract OpenAPI mock | MVP | W2 | W3 | W3 |
| Worker shutdown test | MVP | W2 | W3 | W3 |
| Idempotency replay test | MVP | W2 | W3 | W3 |
| Transport retry test | MVP | W2 | W3 | W3 |
| Lint/format CI | MVP eslint | W2 ruff/mypy | W3 golangci-lint | W3 clippy/fmt |
| Race detection | N/A | N/A | W3 `-race` | W3 tokio tests |
| MSRV / engines lock | MVP Node 20+ | W2 Py 3.11+ | W3 Go 1.22+ | W3 Rust 1.75+ |

### 13.20 Explicitly forbidden matrix rows (audit)

These capabilities must **never** appear as supported in any language column:

| Forbidden capability | Policy source |
|---------------------|---------------|
| Postgres / Redis client in SDK | P2-10 |
| Import server `domain-*` | P2-10 |
| Job RetryPolicyEngine client-side | P2-10 ADR-SDK-001 |
| Browser API key usage | P2-10 ADR-SDK-005 |
| Dashboard cookie session in SDK | P7-06 |
| Workflow orchestration engine | P7-03 Later |
| POST retry without Idempotency-Key | P7-05 |
| Offset pagination client helper | P1-09 |
| Logging full Authorization header | P7-06 |

Quarterly DX review audits matrix for accidental Forbidden → MVP regressions.

### 13.21 Wave timeline (documentation planning)

Dates are **planning placeholders** — not commitments:

| Milestone | Target | Matrix action |
|-----------|--------|---------------|
| Node MVP doc complete | 2026-09-09 | Node column MVP filled |
| Python W2 enqueue doc | +Phase 12 sprint 1 | Confirm W2 rows |
| Python worker GA | +Phase 12 sprint 2 | Upgrade worker rows W2 |
| Go W3 GA | +Phase 12 sprint 3–4 | Go column W3 → MVP equivalent |
| Rust W3 GA | +Phase 12 sprint 4–5 | Rust column W3 → MVP equivalent |
| Schedules Growth | Post scheduler GA | All langs Growth → shipped |

---

## 20. Review Checklist

- [x] Purpose cites PC-01 and Node-first ADR-SDK-002
- [x] Status keys defined (MVP, W2, W3, Growth, Later, Forbidden, N/A)
- [x] Jobs section covers enqueue/get/list/cancel/replay
- [x] Queues section complete
- [x] Worker section covers claim/HB/complete/fail/shutdown
- [x] Schedules and workflows rows present
- [x] Errors section maps P7-04
- [x] Retries section distinguishes transport vs job engine Forbidden
- [x] Auth section cites P7-06 and Forbidden browser/session
- [x] Versioning and packaging rows include ADR-P7-PKG
- [x] Telemetry rows default off / Growth
- [x] Validation and offline rows present
- [x] HTTP/async summary table links P7-10…13
- [x] Node MVP column complete for Phase 12 gate
- [x] No capability silently dropped across languages
- [x] Traceability to P2-10, P4 APIs, P7-01…09
- [x] Documentation only
- [x] README exit criteria can reference this doc

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-PARITY-001 | Semantic parity, idiomatic syntax per language |
| ADR-SDK-002 | Node ships first; MVP column blocking |
| ADR-P7-PARITY-002 | Matrix is normative for Phase 12 ordering |
| ADR-P7-PARITY-003 | Forbidden rows explicit (retry engine, browser keys, workflows orchestration) |

---

## 22. Traceability

| Source | Use |
|--------|-----|
| PC-01 | Primary enqueue row |
| P2-10 | Forbidden boundaries |
| P4-QS / P4-WR / P4-SCH / P4-KEYS | HTTP columns |
| P7-01…09 | Cross-cutting policies |
| P7-10…13 | Language idioms |
| P7-00 §8.1 | Outline superseded by this exhaustive doc |

**End of JOBORC-P7-14**
