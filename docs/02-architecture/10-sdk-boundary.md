# P2-10 — SDK Boundary Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-10` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft for Principal Architect / Staff Backend / DX sign-off |
| **Owner** | Principal Software Architect / Staff Backend (DX) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/05-dependency-rules.md`](../01-engineering/05-dependency-rules.md), [`../01-engineering/06-error-handling-standards.md`](../01-engineering/06-error-handling-standards.md), [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md), [`06-queue-layer.md`](./06-queue-layer.md), [`08-worker-runtime.md`](./08-worker-runtime.md), Phase 0 **PC-01**, [`../06-sdk/README.md`](../06-sdk/README.md) |
| **Blocks** | Phase 7 SDK detailed specs, public package publishing |
| **Related** | P2-11 CLI Boundary, OpenAPI `/v1` |
| **Quality bar** | Stripe SDK thinness · idempotent clients · zero server leakage |

---

## 1. Purpose

This document defines the **boundary of `@jobinn/sdk`**: what lives in the client SDK versus Jobinn server packages, how **PC-01** `await jobs.enqueue(...)` maps to `/v1`, authentication, retries, idempotency keys, typing, versioning, and the language matrix (**Node/TypeScript first**).

**Forbidden in SDK:** embedding secrets in published artifacts, talking to Postgres/Redis, importing `domain-*` / `application-*` server packages, implementing retry policy engines, or bypassing the public API.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SDK-G1 | PC-01 is the primary verb | Docs/examples lead with `jobs.enqueue` |
| SDK-G2 | Thin client over OpenAPI | Behavior changes require server+OpenAPI, not SDK forks |
| SDK-G3 | Safe by default | Idempotency helpers; no secret logging |
| SDK-G4 | Worker + enqueue in one package (Node) | One install for north-star journey |
| SDK-G5 | Extractable publish boundary | Can move repo later without rewrite |
| SDK-G6 | Multi-language parity path | Matrix + versioning policy |

---

## 3. Scope

### 3.1 In scope

Package boundary, public surface sketch, auth, HTTP retries vs job retries, idempotency, typing, error mapping, worker client, versioning, language matrix, folder structure, testing strategy.

### 3.2 Out of scope

- Full idiomatic guides per language (Phase 7)  
- Codegen pipeline details (Phase 7/12)  
- CLI (P2-11) though CLI may depend on SDK  

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| SDK-FR-01 | `jobs.enqueue(name, payload, options?)` returns job handle | P0 |
| SDK-FR-02 | Supports `Idempotency-Key` (auto or user-provided) | P0 |
| SDK-FR-03 | Auth via API key / bearer | P0 |
| SDK-FR-04 | Maps Problem+JSON to typed errors | P0 |
| SDK-FR-05 | WorkerManager pull loop (Node) | P0 |
| SDK-FR-06 | Configurable base URL, timeout, user-agent | P0 |
| SDK-FR-07 | Trace propagation (`traceparent`) optional | P1 |
| SDK-FR-08 | `jobs.get`, list helpers thin | P0 |
| SDK-FR-09 | Schedule helpers when API exists | P1 |

### 4.2 Non-functional

| ID | Requirement | Priority |
|----|-------------|----------|
| SDK-NFR-01 | Zero Node server package imports | P0 |
| SDK-NFR-02 | Bundle-friendly; no accidental fs/db deps in core | P0 |
| SDK-NFR-03 | Semver for `@jobinn/sdk` | P0 |
| SDK-NFR-04 | Default HTTP retries only for idempotent/safe transport failures | P0 |

---

## 5. Architecture

### 5.1 Boundary diagram

```mermaid
flowchart TB
  subgraph SDK["@jobinn/sdk — ALLOWED"]
    Enq[Enqueue client]
    Auth[Auth header injector]
    HTTP[HTTP transport + retry]
    Idem[Idempotency key helper]
    Types[DTO types from OpenAPI]
    Err[Error mapper]
    WM[WorkerManager]
  end

  subgraph Server["Jobinn server — FORBIDDEN to SDK"]
    Dom[domain-*]
    App[application-*]
    PG[(Postgres)]
    RD[(Redis)]
    Policy[RetryPolicyEngine]
  end

  Enq -->|HTTPS /v1/jobs| API[Public API]
  WM -->|HTTPS claim/complete| API
  API --> App
  App --> Dom
  App --> Policy
  App --> PG
```

### 5.2 Decision: What lives where (ADR-SDK-001)

| Concern | SDK | Server |
|---------|-----|--------|
| `jobs.enqueue` DX | ✓ | validates + persists |
| Idempotency key generation helper | ✓ (optional UUID) | ✓ durable dedupe store |
| Job retry backoff | ✗ | ✓ RetryPolicyEngine |
| Queue lease Lua | ✗ | ✓ QueuePort |
| Payload schema validation | light client hints | ✓ authoritative |
| RBAC / entitlements | ✗ | ✓ |
| Worker handler invocation | ✓ (customer process) | claim APIs |
| Logging of API key | ✗ never | hashed at rest |

### 5.3 Decision: Node first language matrix (ADR-SDK-002)

| Language | Package | MVP | Notes |
|----------|---------|-----|-------|
| **TypeScript/Node** | `@jobinn/sdk` | **Required** | Enqueue + worker |
| Python | `jobinn` | Next | Enqueue first; worker later |
| Go | `github.com/jobinn/jobinn-go` | Later | |
| Rust | `jobinn` crate | Later | |
| Java/Kotlin | TBD | Later | Enterprise demand |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Four languages day 1 | Marketing | Support death | Reject |
| **Node first + OpenAPI** | Matches web/dev personas | Others wait | **Select** |
| Generate all from OpenAPI immediately | Parity | Weak idiomatic DX | Hybrid: OpenAPI types + hand-idiomatic wrappers |

### 5.4 Mapping PC-01 → `/v1`

| SDK | HTTP |
|-----|------|
| `await jobs.enqueue("email.send", payload, { delay, priority, queue, idempotencyKey })` | `POST /v1/jobs` |
| `await jobs.get(id)` | `GET /v1/jobs/{id}` |
| `await jobs.list(params)` | `GET /v1/jobs` |
| `await jobs.cancel(id)` | `POST /v1/jobs/{id}/cancel` |
| `worker.start({ queues, concurrency, handlers })` | `POST /v1/jobs/claim` + complete/fail |
| `jobs.schedules.create(...)` (later) | `POST /v1/schedules` |

**Naming rule:** SDK method names stay enqueue-centric; do not expose `queue.push` as primary.

### 5.5 Auth model

```ts
// DOCUMENTATION ONLY
createJobinn({
  apiKey: process.env.JOBINN_API_KEY!, // server-side only
  baseUrl: "https://api.jobinn.dev",
});
```

| Context | Credential |
|---------|------------|
| Backend enqueue | Project API key (`jk_...`) |
| Worker process | Worker key preferred (`jw_...`) or scoped key |
| Browser | **Not supported** — use dashboard session (P2-09) |

SDK must warn in docs: never ship API keys to SPAs.

### 5.6 HTTP retries vs job retries (ADR-SDK-003)

| Layer | Retries what |
|-------|--------------|
| SDK HTTP transport | Transient network, 408/429/5xx on **idempotent** requests; respects `Retry-After` |
| Jobinn job retries | Handler failures after accept — server policy |

Enqueue with `Idempotency-Key` is safe to HTTP-retry. Without key, SDK **should not** auto-retry POST on ambiguity (or require key by default for enqueue).

**Decision: Default generate idempotency key for enqueue if omitted** (opt-out documented) — improves PC-01 safety.

### 5.7 Typing

- Generate types from OpenAPI 3.1 (`JobCreateRequest`, …).  
- Allow generics: `enqueue<TPayload>(name, payload: TPayload)`.  
- Payload schema version field optional in options.  
- Do not embed Zod from server domain packages; SDK may depend on lightweight local validators optional.

### 5.8 Versioning (ADR-SDK-004)

| Channel | Policy |
|---------|--------|
| API | `/v1` sticky; additive first (Phase 1 API standards) |
| `@jobinn/sdk` | Semver; major when breaking DX |
| User-Agent | `jobinn-sdk-node/x.y.z` |
| Min API | SDK declares `minApiVersion`; server may reject with upgrade hint |

Changesets in monorepo for publish (Phase 1 folders).

---

## 6. Folder Structure

```text
packages/sdk/
├── package.json                 # name: @jobinn/sdk
├── src/
│   ├── index.ts                 # public exports only
│   ├── client.ts                # createJobinn
│   ├── jobs/
│   │   ├── enqueue.ts
│   │   ├── get.ts
│   │   └── list.ts
│   ├── worker/
│   │   ├── manager.ts
│   │   ├── handlers.ts
│   │   └── shutdown.ts
│   ├── http/
│   │   ├── transport.ts
│   │   ├── retries.ts
│   │   └── idempotency.ts
│   ├── auth/
│   │   └── api-key.ts
│   ├── errors/
│   │   └── map-problem-json.ts
│   └── types/                   # openapi generated
└── tests/
```

**Ban:** imports from `packages/domain-*`, `application-*`, `infra-*`, `apps/*`.

CLI may depend on `@jobinn/sdk`; SDK must not depend on CLI.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  createJobinn --> JobsNamespace
  createJobinn --> WorkerFactory
  createJobinn --> HttpTransport
  JobsNamespace --> Enqueue
  JobsNamespace --> Get
  WorkerFactory --> WorkerManager
  HttpTransport --> AuthInjector
  HttpTransport --> RetryPolicyHttp
  HttpTransport --> ErrorMapper
```

---

## 8. Data Flow

```mermaid
sequenceDiagram
  participant App as Customer App
  participant SDK as @jobinn/sdk
  participant API as POST /v1/jobs

  App->>SDK: await jobs.enqueue(...)
  SDK->>SDK: ensure Idempotency-Key
  SDK->>API: HTTPS JSON
  API-->>SDK: 201 job
  SDK-->>App: { id, ... }
```

Worker flow per P2-08 (SDK implements Manager only).

---

## 9. Sequence Diagrams

### 9.1 Transport retry with idempotency

```mermaid
sequenceDiagram
  participant SDK
  participant API
  SDK->>API: POST /v1/jobs Key=abc
  API--xSDK: network timeout
  SDK->>API: POST /v1/jobs Key=abc (retry)
  API-->>SDK: 201 same jobId (replay)
```

### 9.2 Error mapping

```mermaid
sequenceDiagram
  participant SDK
  participant API
  API-->>SDK: 429 Problem+JSON JOBINN-RATE_LIMIT
  SDK-->>SDK: throw RateLimitError
```

---

## 10. Mermaid — Package dependency law

```mermaid
flowchart LR
  CLI[@jobinn/cli] --> SDK[@jobinn/sdk]
  Dash[dashboard] -.->|no| SDK
  SDK --> OpenAPI[contracts / types]
  SDK -.->|forbidden| Dom[domain-jobs]
```

Dashboard uses fetch/OpenAPI types; **does not** embed worker SDK in browser builds.

---

## 11. Database (Logical Stores)

**N/A — SDK has no database.**  
Idempotency and jobs live server-side. Local offline/mock mode may use in-memory fakes (see CLI) without persisting secrets.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
export interface JobinnClient {
  jobs: JobsClient;
  worker(config: WorkerConfig): WorkerManager;
}

export interface JobsClient {
  enqueue(
    name: string,
    payload: unknown,
    options?: EnqueueOptions
  ): Promise<JobHandle>;
  get(jobId: string): Promise<Job>;
  list(params?: ListJobsParams): Promise<CursorPage<Job>>;
}

export interface EnqueueOptions {
  queue?: string;
  priority?: number;
  runAt?: Date | string;
  delaySeconds?: number;
  idempotencyKey?: string;
  metadata?: Record<string, string>;
}

export interface WorkerConfig {
  queues?: string[];
  concurrency?: number;
  handlers: Record<string, JobHandler>;
  apiKey?: string; // else inherit client
}

export type JobHandler = (
  payload: unknown,
  ctx: JobContext
) => Promise<void | unknown>;
```

---

## 13. API Design

SDK is not an HTTP API; it **consumes** OpenAPI:

- Base path `/v1`  
- Headers: `Authorization: Bearer jk_...`, `Idempotency-Key`, `X-Request-Id` (generate), `User-Agent`  
- Errors: Problem+JSON → `JobinnError` hierarchy aligned with Phase 1 codes  

Version negotiation: prefer URL versioning only (no body version).

---

## 14. Events

SDK does not publish platform integration events.  
Optional **client telemetry** (opt-in later) — privacy review required; default off for MVP architecture.

Worker completes cause **server** events.

---

## 15. Security

| Rule | Detail |
|------|--------|
| No secrets in repo examples | Use env vars |
| Redact Authorization in debug logs | Default |
| TLS required for non-localhost | |
| Worker/enqueue key separation | Documented |
| Supply chain | Publish provenance / npm 2FA (Phase 8) |
| Snyk/audit | CI |

---

## 16. Performance

- Keep connections keepalive.  
- Claim long-poll when API supports.  
- Avoid giant default deps (no aws-sdk).  
- Tree-shakeable subpath exports optional Growth (`@jobinn/sdk/worker`).

---

## 17. Testing

| Test | Focus |
|------|-------|
| Unit | Idempotency header behavior; error mapping |
| Contract | Against OpenAPI mock server |
| Integration | Record/replay HTTP |
| Worker | Shutdown + slot tests with mock claim API |
| Matrix | Node LTS versions |

---

## 18. Future Expansion

- Python/Go parity packages.  
- Subpath export split.  
- `jobs.workflow` sugar later without breaking enqueue.  
- Local mock transport for `jobs.dev`.  
- Binary protocol later behind same client facade.

---

## 19. Implementation Order

1. OpenAPI types package.  
2. HttpTransport + errors + auth.  
3. `jobs.enqueue/get/list`.  
4. Idempotency default.  
5. WorkerManager.  
6. Examples in docs site.  
7. Publish pipeline + semver.  
8. Python enqueue client.  

---

## 20. Review Checklist

- [x] ADR-SDK-001 boundary table accepted  
- [x] ADR-SDK-002 Node first matrix  
- [x] ADR-SDK-003 HTTP vs job retry separation; default idempotency key  
- [x] ADR-SDK-004 semver + `/v1` mapping  
- [x] Forbidden: DB, domain imports, secrets in package  
- [x] PC-01 verb preserved  
- [x] Worker client in Node SDK  
- [x] Browser use explicitly unsupported for API keys  
- [x] Mermaid diagrams present  
- [x] Phase 7 can expand without changing boundary  
- [x] Documentation only  

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-SDK-001 | Thin HTTPS client; all policies server-side |
| ADR-SDK-002 | Node/TS first |
| ADR-SDK-003 | Transport retries ≠ job retries; default idempotency keys |
| ADR-SDK-004 | Semver SDK over sticky `/v1` |
| ADR-SDK-005 | No `@jobinn/sdk` in browser for privileged keys |

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Canonical `jobs.enqueue` |
| Phase 1 dependency rules | SDK cannot import domain/infra |
| Phase 1 API | OpenAPI SoT, Problem+JSON, idempotency |
| Phase 7 README | Languages + non-negotiables |
| P2-08 | WorkerManager behavior |
| P2-09 | Dashboard ≠ SDK auth |
