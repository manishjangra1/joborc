# P7-01 — SDK Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-01` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md), [`JOBORC-P1-05`](../01-engineering/05-dependency-rules.md), [`JOBORC-P1-09`](../01-engineering/09-api-standards.md), P4 OpenAPI (queue-service, worker-runtime, scheduler) |
| **Blocks** | [`02-interfaces.md`](./02-interfaces.md), Phase 12 package scaffolding prompts |
| **Rule** | **Documentation only.** Folder trees are intended layouts — not source to create now. |

---

## 1. Purpose

This document freezes the **internal architecture** of JobOrc language SDKs: layered modules (config, HTTP, resources, errors, telemetry), dependency rules, and the **codegen vs hand-written** ADR that keeps PC-01 delightful while staying honest to OpenAPI `/v1`.

The SDK exists so developers write:

```text
await jobs.enqueue("email.send", payload)
```

…and never learn lease Lua, outbox, or RetryPolicyEngine. Architecture must make that thinness structural: every layer above HTTP is ergonomics; every layer at HTTP is a faithful transport; nothing below HTTP exists in the package.

Cite [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md) as the boundary SoT. This doc **implements the boundary as a module design**, not a second policy.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ARCH-G1 | Clear layers with one-way dependencies | Import graph enforceable in CI (Phase 12) |
| ARCH-G2 | Config is explicit, env-friendly, secret-safe | `JOBORC_API_KEY`, base URL, timeouts |
| ARCH-G3 | HTTP transport owns retries, headers, request IDs | No resource module speaks TCP |
| ARCH-G4 | Resources map 1:1 to OpenAPI resources | jobs / queues / schedules / workers |
| ARCH-G5 | Errors are a single mapper from Problem+JSON | No stringly `catch` in resource code |
| ARCH-G6 | Telemetry is opt-in and privacy-safe | Default off; redaction rules |
| ARCH-G7 | Hybrid codegen: types from OpenAPI; wrappers hand-written | ADR-P7-CODEGEN |
| ARCH-G8 | Node/TS reference architecture; other languages mirror layers | Parity path |

---

## 3. Scope

### 3.1 In scope

- Layer definitions and allowed calls  
- Package folder structure (Node reference + parity notes)  
- Component hierarchy of client modules  
- Data flow for enqueue and worker claim  
- Codegen vs hand-written decision  
- Replaceability of HTTP client implementation  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact public method signatures | [`03-public-api.md`](./03-public-api.md) |
| Error class catalog | [`04-error-handling.md`](./04-error-handling.md) |
| Retry/idempotency policy numbers | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) |
| Auth credential types | [`06-authentication.md`](./06-authentication.md) |
| Semver / User-Agent policy | [`07-versioning.md`](./07-versioning.md) |
| Server retry engine | Phase 4 / P2 queue layer |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ARCH-01 | Layers: Config → Resources → HTTP → (platform network) | P0 |
| FR-ARCH-02 | Resources: `jobs`, `queues`, `schedules`, `workers` (worker manager Node MVP) | P0 |
| FR-ARCH-03 | Shared ErrorMapper used by all resources | P0 |
| FR-ARCH-04 | Idempotency helper lives in HTTP/helpers — not in domain | P0 |
| FR-ARCH-05 | OpenAPI-generated types are importable but not the public DX surface | P0 |
| FR-ARCH-06 | Public exports limited to documented surface (`index` / `__init__`) | P0 |
| FR-ARCH-07 | Optional telemetry hooks behind interface; default no-op | P1 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-ARCH-01 | Zero imports from server domain/application/infra | Hard ban |
| NFR-ARCH-02 | Core package free of native DB drivers | Hard ban |
| NFR-ARCH-03 | Tree-shakeable / modular install path for worker (Growth) | Optional subpath |
| NFR-ARCH-04 | Deterministic User-Agent and X-Request-Id injection | Every request |

---

## 5. Architecture

### 5.1 Layer diagram

```mermaid
flowchart TB
  subgraph Public["Public surface"]
    Factory[createJobOrc / Client]
    JobsR[jobs resource]
    QueuesR[queues resource]
    SchedR[schedules resource]
    WorkR[workers / WorkerManager]
  end

  subgraph Core["Core SDK"]
    Cfg[Config]
    Idem[Idempotency helper]
    Err[ErrorMapper]
    Tel[Telemetry hooks]
    HTTP[HttpTransport + Retry]
  end

  subgraph Gen["Generated — not public DX"]
    Types[OpenAPI DTO types]
  end

  Factory --> Cfg
  Factory --> JobsR
  Factory --> QueuesR
  Factory --> SchedR
  Factory --> WorkR
  JobsR --> HTTP
  QueuesR --> HTTP
  SchedR --> HTTP
  WorkR --> HTTP
  HTTP --> Err
  HTTP --> Idem
  HTTP --> Tel
  JobsR --> Types
  HTTP -->|HTTPS /v1| API[JobOrc Public API]
```

### 5.2 Layer responsibilities

| Layer | Owns | Must not own |
|-------|------|--------------|
| **Config** | `apiKey`, `baseUrl`, `projectId`, timeouts, retry knobs, `userAgent`, env resolution | Network I/O |
| **HTTP** | Serialize request, headers, transport retry, parse response, map errors | Job semantics, backoff for handler failures |
| **Resources** | Idiomatic methods (`enqueue`), option bags → DTO mapping | Raw socket retries (delegate), auth crypto |
| **Errors** | Problem+JSON → typed errors; `retryable` for **HTTP** classification | Job attempt retry decisions |
| **Telemetry** | Opt-in spans/metrics hooks; redaction | Shipping customer payloads by default |
| **Generated types** | Wire shapes matching OpenAPI | Public method names / PC-01 DX |

### 5.3 Decision ADR-P7-CODEGEN — Hybrid codegen

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fully hand-written types + client | Max control | Drift from OpenAPI; multi-lang cost | Reject sole |
| B. Fully generated client (openapi-generator) | Parity speed | Ugly DX; breaks PC-01 verb; poor errors | Reject sole |
| C. **Generate types (+ optional low-level ops); hand-write resource wrappers** | Contract fidelity + delightful DX | Two-track maintenance | **Select** |
| D. GraphQL client gen | — | Not MVP API | Reject |

**Selected rationale:** OpenAPI is SoT ([`JOBORC-P1-09`](../01-engineering/09-api-standards.md)). Hand wrappers preserve `jobs.enqueue` naming ([`JOBORC-P1-02`](../01-engineering/02-naming-conventions.md)) and Stripe-like ergonomics. Generated `JobCreateRequest` stays internal or advanced escape hatch.

**Tradeoff:** CI must fail on OpenAPI ↔ wrapper drift (contract tests in [`09-testing.md`](./09-testing.md)).

### 5.4 Decision ADR-P7-HTTP — Pluggable transport interface

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Hardcode `fetch` / `requests` only | Simple | Hard to mock; poor edge runtimes | Reject sole |
| B. **Transport interface + default impl** | Testability; undici/fetch/custom | Small abstraction cost | **Select** |
| C. Require user-supplied agent always | Flexible | Hurts PC-01 zero-config | Reject |

### 5.5 Forbidden architecture (normative)

```text
SDK MUST NOT:
  - import domain-*, application-*, infra-*
  - open Postgres / Redis / Kafka clients
  - implement job attempt backoff / RetryPolicyEngine
  - embed API keys in published artifacts
  - call non-/v1 private service meshes
```

---

## 6. Folder Structure

### 6.1 Node / TypeScript reference (`@joborc/sdk`)

```text
packages/sdk/
├── package.json                 # name: @joborc/sdk
├── tsconfig.json
├── src/
│   ├── index.ts                 # public exports ONLY
│   ├── client.ts                # createJobOrc
│   ├── config.ts                # resolve env + validate
│   ├── http/
│   │   ├── transport.ts
│   │   ├── retries.ts
│   │   ├── headers.ts
│   │   └── idempotency.ts
│   ├── resources/
│   │   ├── jobs.ts
│   │   ├── queues.ts
│   │   ├── schedules.ts
│   │   └── workers.ts
│   ├── worker/
│   │   ├── manager.ts
│   │   ├── handlers.ts
│   │   └── shutdown.ts
│   ├── errors/
│   │   ├── types.ts
│   │   └── map-problem-json.ts
│   ├── telemetry/
│   │   └── hooks.ts             # no-op default
│   └── types/                   # openapi generated (gitignored or generated pkg)
│       └── generated/
├── tests/
└── README.md                    # points to docs/06-sdk
```

### 6.2 Python parity sketch (`joborc`)

```text
sdks/python/src/joborc/
  __init__.py
  client.py
  config.py
  http/
  resources/
  errors/
  types/   # generated
```

### 6.3 Go / Rust

Same layer names under idiomatic layouts (`internal/http`, `jobs`, `errors`). Public API packages stay small; internals unexported.

**Decision ADR-P7-LAYOUT-001 — resources/ vs flat jobs/**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Flat `jobs.ts` at root of src | Fewer folders | Crowds as surface grows | Reject |
| B. **`resources/` + `worker/` split** | Clear; worker loop special | Two homes for “workers” | **Select** — `resources/workers.ts` for API; `worker/` for Manager runtime |

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  createJobOrc --> Config
  createJobOrc --> HttpTransport
  createJobOrc --> JobsClient
  createJobOrc --> QueuesClient
  createJobOrc --> SchedulesClient
  createJobOrc --> WorkerFactory
  JobsClient --> Enqueue
  JobsClient --> Get
  JobsClient --> List
  JobsClient --> Cancel
  JobsClient --> Replay
  WorkerFactory --> WorkerManager
  WorkerManager --> Handlers
  HttpTransport --> AuthInjector
  HttpTransport --> RetryPolicyHttp
  HttpTransport --> ErrorMapper
  HttpTransport --> TelemetryHooks
```

**Naming:** Prefer `JobsClient` internally; public access is `client.jobs` (P1-02 glossary: Job, enqueue).

---

## 8. Data Flow

### 8.1 Enqueue (PC-01)

```text
App
  → jobs.enqueue(name, payload, options?)
    → map options → EnqueueJobRequest DTO
    → ensure Idempotency-Key (helper)
    → HttpTransport.request POST /v1/projects/{projectId}/jobs
      → inject Authorization, User-Agent, X-Request-Id, traceparent?
      → on transient failure: transport retry if safe
      → on Problem+JSON: ErrorMapper → throw
    → map 201 Job → JobHandle
  ← JobHandle { id, ... }
```

### 8.2 Worker claim loop (Node)

```text
WorkerManager.start
  → loop while running:
      POST /worker/claim (long-poll)
      for each job: invoke handler
        → heartbeat as needed
        → complete OR fail(errorCode, retryable?)
      → on shutdown: drain in-flight with timeout
```

Server decides whether `fail` becomes `retrying` vs terminal `failed`. SDK only reports handler outcome.

---

## 9. Sequence Diagrams

### 9.1 Enqueue happy path

```mermaid
sequenceDiagram
  participant App
  participant Jobs as JobsClient
  participant Idem as Idempotency
  participant HTTP as HttpTransport
  participant API as POST /v1/.../jobs

  App->>Jobs: enqueue("email.send", payload)
  Jobs->>Idem: ensureKey(options)
  Jobs->>HTTP: POST body + headers
  HTTP->>API: HTTPS
  API-->>HTTP: 201 Job + Idempotency-Replayed?
  HTTP-->>Jobs: Job DTO
  Jobs-->>App: JobHandle
```

### 9.2 Layered error path

```mermaid
sequenceDiagram
  participant Jobs
  participant HTTP
  participant Map as ErrorMapper
  participant App

  HTTP-->>Jobs: 429 Problem+JSON
  Jobs->>Map: map(problem)
  Map-->>Jobs: RateLimitError retryable=true
  Jobs-->>App: throw
```

### 9.3 Dependency law

```mermaid
flowchart LR
  CLI[@joborc/cli] --> SDK[@joborc/sdk]
  SDK --> Types[OpenAPI types]
  SDK -.->|forbidden| Dom[domain-jobs]
  Dash[dashboard] -.->|no privileged SDK| SDK
```

---

## 10. Database

**N/A.** No SDK persistence. Mock transports for tests may hold ephemeral maps in process memory only.

---

## 11. Interfaces (architectural ports)

```ts
// DOCUMENTATION ONLY — architectural ports; full DX in 02-interfaces.md

interface JobOrcConfig {
  apiKey: string;
  baseUrl: string;
  projectId: string;
  timeoutMs?: number;
  maxTransportRetries?: number;
  defaultHeaders?: Record<string, string>;
  transport?: HttpTransport;
  telemetry?: TelemetryHooks;
}

interface HttpTransport {
  request<T>(req: HttpRequest): Promise<HttpResponse<T>>;
}

interface HttpRequest {
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  path: string; // under /v1/...
  headers?: Record<string, string>;
  body?: unknown;
  idempotent?: boolean; // transport retry eligibility hint
  signal?: AbortSignal;
}

interface TelemetryHooks {
  onRequest?(info: { method: string; path: string; requestId: string }): void;
  onResponse?(info: { status: number; requestId: string; durationMs: number }): void;
  onError?(info: { code?: string; requestId?: string }): void;
}
```

Resources depend on `HttpTransport` + `JobOrcConfig`, never on concrete `fetch`.

---

## 12. API Design (consumption rules)

| Rule | Detail |
|------|--------|
| Base path | `{baseUrl}/v1` |
| Project nesting | All MVP resources under `/projects/{projectId}/...` (P4 QS ADR) |
| JSON | `application/json`; errors `application/problem+json` |
| Lists | Cursor: `{ data, nextCursor? }` |
| Enqueue success | Always treat 201 as success; honor `Idempotency-Replayed` header if present |
| Versioning | URL `/v1` only; no body API version field |

Escape hatch (advanced): optional `client.raw.request(...)` **may** exist Growth — must still use ErrorMapper and auth injector; must not bypass redaction.

---

## 13. Events

**N/A as publisher.** Telemetry hooks are client-local observers, not JobOrc platform events. Do not confuse with outbox `job.enqueued` etc.

Webhook verification helpers (future) would live under `resources/webhooks` or `crypto/` — still no delivery engine.

---

## 14. Security

| Concern | Architecture control |
|---------|----------------------|
| Secret material | Config holds key; HTTP injects; logs redact |
| Transport | TLS by default; reject `http://` except localhost allowlist |
| Generated types | No secrets in OpenAPI examples copied to package |
| Worker vs enqueue keys | Config may override per WorkerManager |
| Supply chain | Minimal dependency surface in `http/` and `resources/` |

---

## 15. Performance

| Topic | Guidance |
|-------|----------|
| Connection reuse | Single transport instance per client |
| Claim long-poll | Avoid stacking retries on top of long-poll timeouts carelessly — see retry doc |
| Payload size | Do not buffer unbounded streams in MVP JSON client |
| Codegen size | Prefer selective type import; avoid mega barrel of unused schemas |
| Worker concurrency | Manager schedules N slots; does not open N HTTP clients |

---

## 16. Testing

| Test | Architectural assertion |
|------|-------------------------|
| Import boundary lint | No domain/infra imports |
| Transport mock | Resources work without network |
| Codegen drift | Wrapper fields ⊆ OpenAPI |
| Layer unit | Retry module pure; ErrorMapper pure |

---

## 17. Future Expansion

| Expansion | Impact |
|-----------|--------|
| `@joborc/sdk/worker` subpath | Split Manager for smaller enqueue-only installs |
| gRPC transport | Same resources; new HttpTransport analog |
| Middleware pipeline | Ordered hooks before/after request |
| Auto-pagination helpers | Iterator over cursor pages |
| Python asyncio client | Same layers; async transport |

---

## 18. Implementation Order

1. Config + validation (fail fast on missing key/baseUrl/projectId)  
2. HttpTransport default + interface  
3. ErrorMapper  
4. Idempotency helper  
5. Jobs resource (enqueue first)  
6. Queues resource  
7. Worker manager  
8. Schedules resource (FF-aware errors)  
9. Telemetry no-op + docs for opt-in  
10. OpenAPI type generation wiring  
11. Public export freeze + semver  

---

## 19. Review Checklist

- [x] Layers and forbidden list match P2-10  
- [x] ADR-P7-CODEGEN hybrid selected with tradeoffs  
- [x] ADR-P7-HTTP pluggable transport selected  
- [x] Folder structure Node reference + parity notes  
- [x] Component hierarchy Mermaid present  
- [x] Enqueue + worker data flows documented  
- [x] Sequence diagrams present  
- [x] Database N/A  
- [x] Architectural interfaces sketched  
- [x] API consumption rules cite `/v1` + cursor + idempotency  
- [x] Events / telemetry distinction clear  
- [x] Security redaction + TLS  
- [x] Performance keepalive / long-poll notes  
- [x] Testing asserts import boundary  
- [x] Implementation order enqueue-first  
- [x] Documentation only — no package source tree published  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-CODEGEN | Generate types; hand-write resource DX |
| ADR-P7-HTTP | Pluggable transport + default |
| ADR-P7-LAYOUT-001 | `resources/` + separate `worker/` runtime |
| (cite) ADR-SDK-001 | Thin HTTPS client; policies server-side |

---

## 21. Traceability

| Citation | Use |
|----------|-----|
| P2-10 | Boundary, forbidden, Node-first |
| P1-05 | Dependency rules |
| P1-09 | OpenAPI SoT, `/v1` |
| P4 QS/WR/SCH | Resource mapping targets |
| P7-00 | Package names, parity waves |

<!-- P7-EXPANSION:01-sdk-architecture.md -->


---

## 22. Failure modes & edge cases

| Failure | Detection | Mitigation |
|---------|-----------|------------|
| Resource module calls `fetch` directly | Import/lint boundary | Force `HttpTransport` only |
| Generated types leaked as public DX | Export freeze review | Public `index` allowlist |
| Worker Manager opens N HTTP clients | Code review / perf test | One transport per client |
| Long-poll + full retry budget | Stuck claim loop | Special-case claim in retry policy |
| Circular import Config ↔ Resources | Build fail | Factory wires dependencies |
| Telemetry ships payload by default | Security review | Default no-op; redact |
| Accidental DB driver dependency | Bundle/dep audit | Deny-list in CI |
| Double `/v1/v1` paths | Contract test | Normalize baseUrl once |

---

## 23. Anti-patterns

- Putting business scheduling rules in `resources/jobs.ts`.  
- Sharing TypeORM/Prisma models via a “common” package into the SDK.  
- Making `ErrorMapper` optional “for speed.”  
- Embedding cloud SDK (AWS/GCP) clients in core for “uploads.”  
- Using global mutable singleton client without documenting thread/async safety.  
- Codegen of entire SDK with only thin re-exports of ugly names.

---

## 24. Observability correlation in the transport layer

```mermaid
sequenceDiagram
  participant Res as Resource
  participant HTTP as HttpTransport
  participant Tel as TelemetryHooks
  participant API
  Res->>HTTP: request(idempotent?)
  HTTP->>HTTP: ensure X-Request-Id
  HTTP->>Tel: onRequest
  HTTP->>API: headers include UA, auth, traceparent?
  API-->>HTTP: status + body
  HTTP->>Tel: onResponse / onError
  HTTP-->>Res: DTO or throw mapped error
```

| Field | Where set | Logged by default? |
|-------|-----------|--------------------|
| `requestId` | headers + hooks | yes (hooks opt-in) |
| `traceparent` | forward if present | meta only |
| `Authorization` | injector | never |
| Payload body | resource | never in hooks |

---

## 25. P4 mapping through layers

| Layer | Enqueue responsibility | Claim responsibility |
|-------|------------------------|----------------------|
| Config | `projectId`, timeouts | optional worker `apiKey` |
| Jobs/Workers resource | map EnqueueOptions → DTO | map ClaimRequest |
| Idempotency helper | ensure key | N/A (claim not idempotent key) |
| HttpTransport | POST jobs | POST claim long-poll |
| ErrorMapper | Problem+JSON | lease 409 → Conflict |

---

## 26. Worked scenarios

### 26.1 Replace default fetch with undici MockAgent in tests

1. Implement `HttpTransport` interface.  
2. Inject via `createJobOrc({ transport: mock })`.  
3. Resources unchanged — proves ADR-P7-HTTP.

### 26.2 OpenAPI adds optional `Job.tags[]`

1. Regenerate types.  
2. Ignore-unknown keeps old SDK working.  
3. Hand wrapper exposes `tags` in MINOR when product wants it.  
4. Contract test updated deliberately (pinned OpenAPI bump).

### 26.3 Accidental import of domain package

CI dependency-cruiser / eslint boundary fails the build. Architecture NFR-ARCH-01 is non-negotiable.

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| Why not one mega `client.request` as public MVP? | Escape hatch Growth only; PC-01 is resource methods. |
| Where does User-Agent get built? | HTTP headers module + `SDK_VERSION`. |
| Can Python skip Worker folder? | Yes until W2 worker wave; keep `http/` + `resources/jobs`. |
| Are generated files committed? | Prefer generate in CI or publish `contracts` dep — ADR local to Phase 12. |
| Is middleware a layer? | Future expansion; MVP is hooks on telemetry + transport retry only. |

---

## 28. Cross-language layer parity

| Layer | TS module | Python | Go | Rust |
|-------|-----------|--------|----|------|
| Config | `config.ts` | `config.py` | `config.go` | `config.rs` |
| HTTP | `http/*` | `http/` | `internal/http` | `http` mod |
| Resources | `resources/*` | `resources/` | exported pkgs | `jobs` mod |
| Errors | `errors/*` | `errors.py` | `errors` | `error` enum |
| Worker runtime | `worker/*` | later | later | later |

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-ARCH-01 | No domain/infra imports |
| V-ARCH-02 | Public exports documented allowlist |
| V-ARCH-03 | Transport interface injectable |
| V-ARCH-04 | ErrorMapper single path for non-2xx |
| V-ARCH-05 | Forbidden list mirrored from P2-10 |

---

## 30. Additional ADRs

### ADR-P7-ARCH-TEL — Telemetry default off

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. OpenTelemetry always on | Observability | Dep weight; privacy | Reject |
| B. **No-op hooks; user opts in** | Safe default | Less free insight | **Select** |
| C. Sample 1% always | Compromise | Surprise network | Reject |

### ADR-P7-ARCH-RAW — Raw request escape hatch timing

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Ship `client.raw` in MVP | Power users | Undocumented shadow DX | Reject |
| B. **Growth after public catalog stable** | Protects PC-01 | Advanced users wait | **Select** |

---

## 31. Sequence — config fail-fast

```mermaid
sequenceDiagram
  participant App
  participant Factory as createJobOrc
  App->>Factory: missing apiKey and env
  Factory-->>App: throw config/auth error before any HTTP
```

Fail-fast belongs in Config layer (auth doc ADR-P7-AUTH-004), not lazy on first enqueue.

<!-- P7-EXPANSION2:01-sdk-architecture.md -->

---

## 32. Dependency direction laws (expanded)

```mermaid
flowchart TB
  subgraph Allowed
    Pub[Public resources]
    Core[Config HTTP Errors]
    Gen[Generated types]
    Net[Platform HTTPS]
  end
  Pub --> Core --> Net
  Pub --> Gen
  subgraph Banned
    Dom[domain-*]
    App[application-*]
    Infra[infra-* DB Redis]
    RPE[RetryPolicyEngine]
  end
  Pub -.->|lint fail| Dom
  Core -.->|lint fail| Infra
  Pub -.->|lint fail| RPE
```

| Import | Allowed? |
|--------|----------|
| `undici` / `fetch` inside default transport | Yes |
| `pg` / `ioredis` / `kafkajs` | Never |
| `@joborc/domain-jobs` | Never |
| OpenAPI generated types package | Yes (internal) |
| OpenTelemetry API optional peer | Yes if behind hooks |

---

## 33. Replaceability matrix

| Component | Default | Replace with | Keep contract |
|-----------|---------|--------------|---------------|
| HttpTransport | fetch/undici | custom agent, proxy | `request()` |
| Idempotency keyGenerator | UUID | ULID/customer | `() => string` |
| TelemetryHooks | no-op | OTel bridge | hook shapes |
| ErrorMapper | built-in | extended mapper | Problem+JSON fields |
| WorkerManager | Node loop | user claim loop via WorkersClient | HTTP semantics |

---

## 34. Performance budgets (client-side)

| Operation | Client budget guidance |
|-----------|------------------------|
| enqueue mapping + header inject | < 1ms CPU typical |
| ErrorMapper | < 1ms; cap body read 64KiB |
| Claim wait | Dominated by server `waitSeconds` |
| Worker concurrency N | N handler slots; 1 HTTP client |

Do not add client-side queues that duplicate server queue-service.

---

## 35. Worked scenario — hybrid codegen drift

1. OpenAPI adds required enqueue field without default.  
2. Generated type now requires field.  
3. Hand wrapper must supply default or bump MAJOR if cannot.  
4. Contract test fails until wrapper updated — this is desired.

---

## 36. Implementer FAQ (continued)

| Q | A |
|---|---|
| May `schedules` resource be stub throwing “not implemented”? | Prefer call API and map 404 when FF off — honesty to server. |
| Can folder `types/generated` be a separate npm package? | Yes; still not public DX. |
| Should CLI import deep `http/transport`? | Prefer public client; deep imports unstable across MINOR. |

---

## 37. Validation & review additives

- [x] Replaceability matrix reviewed  
- [x] Dependency ban graph agreed  
- [x] Performance budgets acknowledged as guidance not SLOs  
- [x] Telemetry default-off ADR accepted  
