# P7-00 — Phase 7 SDK Index & Catalog

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P7-00` |
| **Phase** | 7 — SDK |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | Phase 0 **PC-01**, [`JOBINN-P1-02`](../01-engineering/02-naming-conventions.md), [`JOBINN-P1-06`](../01-engineering/06-error-handling-standards.md), [`JOBINN-P1-09`](../01-engineering/09-api-standards.md), [`JOBINN-P2-10`](../02-architecture/10-sdk-boundary.md), [`queue-service/api.md`](../04-backend/queue-service/api.md), [`worker-runtime/api.md`](../04-backend/worker-runtime/api.md), [`scheduler/api.md`](../04-backend/scheduler/api.md), [`api-keys/api.md`](../04-backend/api-keys/api.md) |
| **Blocks** | Phase 8 CLI (may consume SDK), Phase 12 SDK implementation prompts |
| **Rule** | **Documentation only.** Interface sketches and example snippets are contracts — not publishable package source trees. |

---

## 1. Purpose

This index is the **catalog of truth** for Jobinn Phase 7 SDK documentation. It freezes how multi-language clients deliver the north-star DX:

```text
await jobs.enqueue(...)
```

Phase 7 expands [`JOBINN-P2-10`](../02-architecture/10-sdk-boundary.md) into implementable DX specs without inventing a second API. The SDK is a **thin client over OpenAPI `/v1`**: configuration, HTTP transport, resource namespaces, typed errors, and (Node) a worker pull loop. It must **never** embed Postgres/Redis access, import `domain-*` / `application-*` server packages, or implement the job-retry-engine (server `RetryPolicyEngine` owns attempt backoff). SDK retries are **HTTP transport retries only**.

Without this catalog, Phase 12 invents package names, invents `queue.push` as the primary verb, ships retry engines in the client, or publishes incomplete language packages that diverge from PC-01 and P1 naming.

**Documentation only.** Pseudocode TypeScript and language-agnostic ports are contracts for Phase 12. Folder trees describe intended package layouts after Phase 12 — they are not source trees to create in this phase.

Parent gate: [`README.md`](./README.md). Authorization date: **2026-09-09**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P7-G1 | Catalog every Phase 7 SDK doc with ownership and exit criteria | This index + linked docs |
| P7-G2 | Preserve PC-01 as the primary developer verb across languages | Examples lead with `jobs.enqueue` / idiomatic equivalents |
| P7-G3 | Freeze package naming ADR for npm / PyPI / Go / Rust | ADR-P7-PKG accepted |
| P7-G4 | Publish cross-language parity matrix outline (MVP → Growth) | §8 matrix |
| P7-G5 | Cite P2-10 boundary, P4 APIs, P1 errors/API/naming — no redefinition | Traceability table |
| P7-G6 | Node/TS first; Python/Go/Rust documented parity path | Language waves |
| P7-G7 | Exit criteria unblock Phase 12 SDK prompts; CLI may depend on SDK | Checklist green |
| P7-G8 | Make “thin client” non-negotiable: no DB, no domain, no job-retry-engine | Review checklist + architecture doc |

---

## 3. Scope

### 3.1 In scope (this phase)

| Area | Deliverable |
|------|-------------|
| Phase catalog & exit criteria | This document |
| Architecture & layers | [`01-sdk-architecture.md`](./01-sdk-architecture.md) |
| Language-agnostic interfaces | [`02-interfaces.md`](./02-interfaces.md) |
| Public method catalog | [`03-public-api.md`](./03-public-api.md) |
| Error mapping | [`04-error-handling.md`](./04-error-handling.md) |
| Transport retry & idempotency | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) |
| Authentication | [`06-authentication.md`](./06-authentication.md) |
| Versioning & User-Agent | [`07-versioning.md`](./07-versioning.md) |
| Examples | [`08-examples.md`](./08-examples.md) |
| Testing strategy | [`09-testing.md`](./09-testing.md) |
| Node / TypeScript binding | [`10-node-typescript.md`](./10-node-typescript.md) |
| Python binding | [`11-python.md`](./11-python.md) |
| Go binding | [`12-go.md`](./12-go.md) |
| Rust binding | [`13-rust.md`](./13-rust.md) |
| Cross-language parity matrix | [`14-parity-matrix.md`](./14-parity-matrix.md) |

### 3.2 Explicitly out of scope

| Topic | Why |
|-------|-----|
| Publishable package source trees | Phase 12 only |
| Job attempt backoff / RetryPolicyEngine | Server ([`JOBINN-P2-10`](../02-architecture/10-sdk-boundary.md) ADR-SDK-001) |
| Database access from SDK | Forbidden |
| Browser SPA embedding of API keys | Unsupported ([`JOBINN-P2-10`](../02-architecture/10-sdk-boundary.md) ADR-SDK-005) |
| Full workflow sugar (`jobs.workflow`) | Growth; enqueue remains primary |
| CLI UX | Phase 8 ([`../07-cli/`](../07-cli/)); CLI may *depend on* SDK |
| Dashboard React clients | Phase 6 uses fetch/OpenAPI; not `@jobinn/sdk` in browser |

### 3.3 Documentation-only constraint

No npm/PyPI/crate publishes. No generated OpenAPI clients checked in as the “SDK”. Snippets labeled **DOCUMENTATION ONLY**.

---

## 4. Requirements

### 4.1 Functional (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P7-00-01 | Every major doc includes mandatory sections from [`../README.md`](../README.md) Document Template | P0 |
| FR-P7-00-02 | Every decision includes alternatives + tradeoffs + selected rationale | P0 |
| FR-P7-00-03 | Cite P2-10, P1-02/06/09, P4 queue-service + worker-runtime (+ scheduler for schedules.*) | P0 |
| FR-P7-00-04 | Canonical DX remains `await jobs.enqueue(...)` (PC-01); no synonym primary verbs | P0 |
| FR-P7-00-05 | Package names frozen per ADR-P7-PKG | P0 |
| FR-P7-00-06 | Parity matrix covers enqueue/get/list/cancel/replay/queues/workers/schedules | P0 |
| FR-P7-00-07 | Node/TS is MVP language; others have explicit wave | P0 |
| FR-P7-00-08 | Exit criteria distinguish Phase 8 (CLI soft) vs Phase 12 (hard) | P0 |

### 4.2 Non-functional (DX product)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P7-00-01 | Thin client: behavior changes require server+OpenAPI | P2-10 SDK-G2 |
| NFR-P7-00-02 | Safe by default: idempotency helpers; never log secrets | P2-10 SDK-G3 |
| NFR-P7-00-03 | Bundle-friendly core; no accidental fs/db deps | P2-10 SDK-NFR-02 |
| NFR-P7-00-04 | Semver for published packages | [`07-versioning.md`](./07-versioning.md) |

---

## 5. Architecture (Phase 7 documentation system)

Phase 7 docs form a layered DX specification that maps 1:1 onto public HTTP:

```mermaid
flowchart TB
  subgraph P7["Phase 7 docs"]
    IDX[00-index]
    ARCH[01-architecture]
    IF[02-interfaces]
    API[03-public-api]
    ERR[04-errors]
    RET[05-retry-idempotency]
    AUTH[06-auth]
    VER[07-versioning]
    EX[08-examples]
    TST[09-testing]
  end

  subgraph Prior["Prior approved"]
    P210[P2-10 SDK Boundary]
    P4Q[P4 queue-service/api]
    P4W[P4 worker-runtime/api]
    P1[P1 errors + API + naming]
  end

  P210 --> IDX
  P4Q --> API
  P4W --> API
  P1 --> ERR
  IDX --> ARCH --> IF --> API
  API --> ERR
  API --> RET
  API --> AUTH
  ARCH --> VER
  API --> EX
  ERR --> TST
```

**Decision ADR-P7-DOC-001 — Index as catalog + ADRs, not a duplicate of P2-10**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Rewrite entire boundary in index | Self-contained | Drift from P2-10 | Reject |
| B. Index catalogs; cite P2-10; expand details in child docs | Single SoT for boundary | Readers follow links | **Select** |
| C. Skip index; only child docs | Faster start | No exit criteria / parity home | Reject |

---

## 6. Folder Structure (documentation + future packages)

### 6.1 Documentation tree (this phase)

```text
docs/06-sdk/
├── README.md                 # Phase gate stub + links
├── 00-index.md               # THIS FILE — catalog, ADRs, exit
├── 01-sdk-architecture.md
├── 02-interfaces.md
├── 03-public-api.md
├── 04-error-handling.md
├── 05-retry-and-idempotency.md
├── 06-authentication.md
├── 07-versioning.md
├── 08-examples.md
├── 09-testing.md
├── 10-node-typescript.md     # Language binding — first ship
├── 11-python.md
├── 12-go.md
├── 13-rust.md
└── 14-parity-matrix.md       # Exhaustive MVP vs Later matrix
```

### 6.2 Intended publish layout (Phase 12 — illustrative only)

```text
packages/sdk/                 # @jobinn/sdk (Node/TS)
sdks/python/                  # jobinn (PyPI)
sdks/go/                      # github.com/jobinn/jobinn-go
sdks/rust/                    # jobinn crate
packages/contracts-*/         # OpenAPI SoT (server); SDK consumes generated types
```

**Ban (from P2-10):** SDK imports from `packages/domain-*`, `application-*`, `infra-*`, `apps/*`.

---

## 7. Component Hierarchy (SDK product surface)

```mermaid
flowchart TB
  create[createJobinn / JobinnClient]
  create --> jobs[jobs.*]
  create --> queues[queues.*]
  create --> schedules[schedules.*]
  create --> workers[workers.* / worker manager]
  create --> http[HttpTransport]
  http --> auth[Auth injector]
  http --> retry[Transport retry]
  http --> err[Error mapper]
  jobs --> enqueue[enqueue — PC-01]
```

Language ports expose the same semantic hierarchy; idioms differ (Python `client.jobs.enqueue`, Go `client.Jobs.Enqueue`, Rust `client.jobs().enqueue`).

---

## 8. Data Flow — Catalog to implementer

```text
Product need (PC-01)
  → P2-10 boundary (allowed/forbidden)
  → P4 OpenAPI paths
  → P7 interfaces + public-api method map
  → P7 examples + tests
  → Phase 12 prompts generate packages
```

### 8.1 Cross-language parity matrix (outline)

Status keys: **MVP** = ships with Node first release; **W2** = Python wave; **W3** = Go/Rust wave; **Growth** = post-MVP; **N/A** = not applicable for language wave.

| Capability | HTTP (cite) | Node `@jobinn/sdk` | Python `jobinn` | Go `jobinn-go` | Rust `jobinn` |
|------------|-------------|--------------------|-----------------|----------------|---------------|
| `jobs.enqueue` | `POST .../jobs` + `Idempotency-Key` ([QS API](../04-backend/queue-service/api.md)) | MVP | W2 | W3 | W3 |
| Auto `Idempotency-Key` if omitted | Header | MVP | W2 | W3 | W3 |
| `jobs.get` | `GET .../jobs/{id}` | MVP | W2 | W3 | W3 |
| `jobs.list` (cursor) | `GET .../jobs?cursor=` | MVP | W2 | W3 | W3 |
| `jobs.cancel` | `POST .../cancel` | MVP | W2 | W3 | W3 |
| `jobs.replay` | `POST .../replay` | MVP | W2 | W3 | W3 |
| `queues.list/get/create/update` | queues CRUD | MVP (read+write) | W2 read; write Growth | W3 | W3 |
| Worker claim/heartbeat/complete/fail | [WR API](../04-backend/worker-runtime/api.md) | MVP | W2 (enqueue-first; worker later) | W3 optional | W3 optional |
| Worker handler registration + loop | SDK WorkerManager | MVP | W2 later | W3 later | W3 later |
| `schedules.*` | [SCH API](../04-backend/scheduler/api.md) | P1 / FF-gated | W2 | W3 | W3 |
| Problem+JSON → typed errors | P1-06 | MVP | W2 | W3 | W3 |
| Transport retry (idempotent only) | P2-10 ADR-SDK-003 | MVP | W2 | W3 | W3 |
| `JOBINN_API_KEY` / base URL | Auth doc | MVP | W2 | W3 | W3 |
| User-Agent `jobinn-sdk-*/x.y.z` | Versioning | MVP | W2 | W3 | W3 |
| Browser privileged keys | — | Forbidden | Forbidden | Forbidden | Forbidden |
| Job-retry-engine in SDK | — | Forbidden | Forbidden | Forbidden | Forbidden |

**Parity rule:** A capability marked MVP in Node must appear in the parity matrix for other languages as W2/W3/Growth — never silently dropped without an ADR.

**Decision ADR-P7-PARITY-001 — Semantic parity, not syntactic clone**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Identical method names in every language | Easy matrix | Fights idioms (`enqueue` vs `Enqueue`) | Reject absolute |
| B. Semantic parity matrix + idiomatic wrappers | DX quality | Mapping discipline | **Select** |
| C. Generate only; no hand wrappers | Fast | Weak PC-01 DX | Reject sole approach |

---

## 9. Sequence / Mermaid — Phase gate

```mermaid
sequenceDiagram
  participant DX as Staff DX
  participant Docs as docs/06-sdk
  participant Arch as P2-10 / P4
  participant P12 as Phase 12

  DX->>Docs: Authorize 2026-09-09
  Docs->>Arch: Cite boundary + OpenAPI
  DX->>Docs: Green exit criteria
  Docs->>P12: Unlock SDK implementation prompts
```

```mermaid
flowchart LR
  PC01[PC-01 enqueue] --> SDK[SDK method]
  SDK --> OA[OpenAPI /v1]
  OA --> QS[queue-service]
  OA --> WR[worker-runtime]
  OA --> SCH[scheduler]
```

---

## 10. Database

**N/A — SDK has no database.** Idempotency stores, jobs, leases, and schedules live server-side (Phase 3 / Phase 4). Local mock transports for tests may use in-memory maps without persisting secrets ([`09-testing.md`](./09-testing.md)).

---

## 11. Interfaces

Phase-level ports (detailed in [`02-interfaces.md`](./02-interfaces.md)):

| Port | Role |
|------|------|
| `JobinnClient` | Root factory; holds config + namespaces |
| `JobsClient` | `enqueue`, `get`, `list`, `cancel`, `replay` |
| `QueuesClient` | queue CRUD helpers |
| `SchedulesClient` | schedule CRUD (FF-aware) |
| `WorkersClient` / `WorkerManager` | claim loop + handlers (Node MVP) |
| `HttpTransport` | request, retries, headers |
| `ErrorMapper` | Problem+JSON → typed errors |

---

## 12. API Design

SDK is **not** an HTTP API. It **consumes** OpenAPI `/v1` with project nesting:

```text
/v1/projects/{projectId}/jobs
/v1/projects/{projectId}/queues
/v1/projects/{projectId}/worker/claim|heartbeat|complete|fail
/v1/projects/{projectId}/schedules
```

Headers (P1-09 / P2-10): `Authorization`, `Idempotency-Key` (enqueue/create), `X-Request-Id`, `User-Agent`, optional `traceparent`.

Cursor pagination only for lists — no offset pages (P1-09).

---

## 13. Events

**N/A for SDK as publisher.** Platform outbox events (`job.*`, etc.) are server-side. Optional notes:

| Topic | SDK stance |
|-------|------------|
| Outbound webhooks | Not in SDK MVP; customers verify signatures server-side (P1-09) |
| Client telemetry | Opt-in later; default off (P2-10 §14) |
| Webhook *client* helpers | Future expansion — signature verify helpers only, not delivery engine |

---

## 14. Security

| Rule | Detail |
|------|--------|
| Secrets | `JOBINN_API_KEY` / explicit config; never hardcode in examples |
| Logging | Redact `Authorization` and key material always |
| Browser | No privileged API keys in SPAs |
| TLS | Required except explicit localhost/dev |
| Supply chain | Provenance / 2FA on publish (Phase 8/9) |
| Scopes | Document `jobs:write`, `jobs:read`, `worker:claim`, etc. ([`06-authentication.md`](./06-authentication.md)) |

---

## 15. Performance

| Concern | Guidance |
|---------|----------|
| Keepalive | Prefer reusable HTTP clients |
| Claim | Long-poll up to API `waitSeconds` max (WR API) |
| Bundle | Tree-shakeable subpaths optional (`@jobinn/sdk/worker`) |
| Deps | No heavy cloud SDKs in core |

---

## 16. Testing (phase-level)

| Layer | Focus |
|-------|-------|
| Unit | Idempotency header default; error map; retry classifier |
| Contract | OpenAPI mock / WireMock / MSW |
| Integration | Record/replay fixtures — **no live prod in CI** |
| Matrix | Node LTS; later Python/Go/Rust CI |

Full strategy: [`09-testing.md`](./09-testing.md).

---

## 17. Future Expansion

| Item | Wave |
|------|------|
| Python enqueue client | W2 |
| Go / Rust enqueue | W3 |
| Workflow sugar without breaking enqueue | Growth |
| Batch enqueue | Growth (P4 QS future) |
| Local `jobs.dev` mock transport | Growth / CLI synergy |
| Binary protocol behind same facade | Later |

---

## 18. Implementation Order (documentation → code)

### 18.1 Documentation order (this phase)

1. [`00-index.md`](./00-index.md) (this file) — authorize catalog + ADRs  
2. [`01-sdk-architecture.md`](./01-sdk-architecture.md)  
3. [`02-interfaces.md`](./02-interfaces.md)  
4. [`03-public-api.md`](./03-public-api.md)  
5. [`04-error-handling.md`](./04-error-handling.md)  
6. [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md)  
7. [`06-authentication.md`](./06-authentication.md)  
8. [`07-versioning.md`](./07-versioning.md)  
9. [`08-examples.md`](./08-examples.md)  
10. [`09-testing.md`](./09-testing.md)  
11. Update [`README.md`](./README.md) exit criteria  

### 18.2 Code order (Phase 12 — preview only)

1. OpenAPI types package  
2. HttpTransport + auth + errors  
3. `jobs.enqueue/get/list/cancel/replay`  
4. Default idempotency key  
5. `queues.*`  
6. WorkerManager (Node)  
7. `schedules.*` (FF)  
8. Publish pipeline + semver  
9. Python enqueue parity  

---

## 19. ADR-P7-PKG — Package naming

### Decision

| Language | Registry | Package name |
|----------|----------|--------------|
| Node / TypeScript | npm | **`@jobinn/sdk`** |
| Python | PyPI | **`jobinn`** |
| Go | module path | **`github.com/jobinn/jobinn-go`** |
| Rust | crates.io | **`jobinn`** |

### Alternatives considered

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `@jobinn/client` / `jobinn-client` | Clear “client” | Diverges from P2-10; weaker brand | Reject |
| B. Separate `@jobinn/jobs` + `@jobinn/worker` day-1 | Smaller installs | Fragments PC-01 journey | Reject for MVP; optional subpath Growth |
| C. **`@jobinn/sdk` + `jobinn` + `jobinn-go` + `jobinn` crate** | Matches P2-10; short PyPI/crate | Go needs `-go` suffix (module convention) | **Select** |
| D. Monorepo-only unpublished packages | Fast internal | Breaks external DX promise | Reject |

### Tradeoffs

- Go cannot use bare `jobinn` as module path without owning that import vanity; `jobinn-go` is conventional.  
- Rust crate `jobinn` and PyPI `jobinn` share a short name across ecosystems — acceptable and brand-aligned.  
- npm scope `@jobinn` reserves brand; `sdk` signals the primary developer kit (enqueue + worker).

### User-Agent prefixes (normative sketch)

| Package | User-Agent product token |
|---------|--------------------------|
| `@jobinn/sdk` | `jobinn-sdk-node/x.y.z` |
| `jobinn` (Python) | `jobinn-sdk-python/x.y.z` |
| `jobinn-go` | `jobinn-sdk-go/x.y.z` |
| `jobinn` (Rust) | `jobinn-sdk-rust/x.y.z` |

---

## 20. Exit Criteria

Phase 7 documentation is **complete for Phase 12 SDK prompts** when:

- [x] All catalog docs §1–20 (or equivalent mandatory sections) present  
- [x] ADR-P7-PKG package names accepted  
- [x] Parity matrix outline reviewed; Node MVP column complete  
- [x] Breaking change policy published in [`07-versioning.md`](./07-versioning.md)  
- [x] Examples cover enqueue, delayed, worker loop, cancel/replay, error handling  
- [x] Explicit: no DB, no domain imports, no job-retry-engine in SDK  
- [x] Explicit: HTTP transport retries ≠ job retries  
- [x] Explicit: Problem+JSON / `JOBINN-*` mapping  
- [x] Explicit: `Idempotency-Key` + cursor pagination alignment with P1-09 / P4  
- [x] CI testing doc forbids live prod  
- [x] Cross-links to P2-10 and P4 APIs valid  
- [x] Principal Architect / Staff Backend / DX sign-off recorded  

**Soft dependency:** Phase 8 CLI may start design citing this catalog before all language waves exist (Node sufficient).

**Hard gate:** Phase 12 must not generate SDK packages until this checklist is green.

---

## 21. Review Checklist

- [x] Purpose states PC-01 and thin-client boundary  
- [x] Goals measurable; scope excludes server concerns  
- [x] Decisions include alternatives + tradeoffs  
- [x] Parity matrix covers jobs/queues/workers/schedules  
- [x] Package naming ADR frozen  
- [x] Mermaid diagrams present  
- [x] Database marked N/A  
- [x] Events stance clear (N/A publisher; webhook notes)  
- [x] Security / performance / testing addressed at phase level  
- [x] Implementation order for docs + Phase 12 preview  
- [x] Exit criteria actionable  
- [x] No publishable source trees created  
- [x] Citations: P2-10, P1-02/06/09, P4 QS/WR/SCH  

---

## 22. Traceability

| Source | How cited |
|--------|-----------|
| PC-01 | Canonical `jobs.enqueue` |
| P1-02 Naming | Glossary; verb `enqueue`; package naming |
| P1-06 Errors | `JOBINN-*`, Problem+JSON, retryable flags |
| P1-09 API | `/v1`, Idempotency-Key, cursor, User-Agent |
| P2-10 | Boundary ADRs; forbidden list |
| P4 QS/WR/SCH | HTTP method mapping |
| Phase 0 MVP | Language priority alignment |

<!-- P7-EXPANSION:00-index.md -->


---

## 23. Failure modes & edge cases (phase catalog)

| Failure / edge | Symptom | Owner doc | SDK stance |
|----------------|---------|-----------|------------|
| Implementer invents `queue.push` as primary | DX drift from PC-01 | [`03-public-api.md`](./03-public-api.md) | Reject; enqueue only |
| SDK embeds RetryPolicyEngine | Dual backoff systems | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) | Forbidden (P2-10 ADR-SDK-001) |
| SDK opens Postgres/Redis | Boundary violation | [`01-sdk-architecture.md`](./01-sdk-architecture.md) | Forbidden |
| Browser SPA ships `jk_` key | Key exfiltration | [`06-authentication.md`](./06-authentication.md) | Unsupported (ADR-SDK-005) |
| Language package drops cancel/replay | Parity hole | [`14-parity-matrix.md`](./14-parity-matrix.md) | Require W2/W3 row or ADR |
| Docs redefine Problem+JSON shape | Drift from P1-06 | [`04-error-handling.md`](./04-error-handling.md) | Cite only; map |
| CI hits live prod | Secret/cost/flake risk | [`09-testing.md`](./09-testing.md) | Hard ban |
| Offset pagination in list helpers | Violates P1-09 | [`03-public-api.md`](./03-public-api.md) | Cursor only |
| Missing Idempotency-Key on enqueue | P4 400 | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) | Auto-gen default |
| Phase 12 starts before exit green | Premature code | This index §20 | Hard gate |

---

## 24. Anti-patterns / reject list (normative)

Phase 7 **rejects** the following in documentation and future packages:

1. **Primary verb synonyms** for enqueue: `push`, `submit`, `publish`, `dispatch`, `sendJob` as the documented happy path.
2. **Fat clients** that import server `domain-*` / `application-*` or reimplement lease Lua.
3. **Job-attempt backoff** inside the SDK (sleep based on `attemptCount`, local DLQ, local maxAttempts mutation).
4. **Shadow HTTP APIs** not present in P4 OpenAPI (private mesh paths, undocumented `/internal`).
5. **Offset/limit pages** as the public list contract.
6. **Privileged keys in browsers** or mobile apps shipping long-lived `jk_` / `jw_` secrets.
7. **Generated-only DX** shipping raw openapi-generator method names as the only surface.
8. **Silent production base URL** baked into the library without config/env (see auth ADR).
9. **Logging Authorization** or full API keys in default or debug modes.
10. **Treating `Idempotency-Replayed` as an error**.

---

## 25. Observability correlation

Every outbound SDK request should carry correlation headers aligned with P1-09 / P2-10:

| Header | Source | Purpose |
|--------|--------|---------|
| `X-Request-Id` | SDK-generated UUID if caller omits | Support + log join |
| `traceparent` | Optional; propagate if present in env/context | W3C trace continuity |
| `User-Agent` | `jobinn-sdk-{lang}/{semver}` | Support triage |
| `Authorization` | API key | Auth — never log |

**Decision ADR-P7-OBS-001 — Generate X-Request-Id by default**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only forward if caller sets | Minimal | Hard to support “SDK call failed” | Reject |
| B. **Always set; allow override** | Correlatable | Tiny header cost | **Select** |
| C. Require OpenTelemetry always | Rich | Heavy MVP deps | Reject |

Telemetry hooks (architecture) receive `{ requestId, method, path, status, durationMs }` — never payloads or secrets. Default hooks are no-ops.

```mermaid
flowchart LR
  App -->|optional traceparent| SDK
  SDK -->|X-Request-Id + UA| API
  API -->|request_id in Problem+JSON| SDK
  SDK -->|onError code+requestId| Hooks
```

---

## 26. Detailed P4 endpoint mapping (index view)

| SDK capability | P4 service | Path sketch | Cite |
|----------------|------------|-------------|------|
| `jobs.enqueue` | queue-service | `POST /v1/projects/{projectId}/jobs` | [`queue-service/api.md`](../04-backend/queue-service/api.md) |
| `jobs.get/list/cancel/replay` | queue-service | `/jobs`, `/cancel`, `/replay` | same |
| `queues.*` | queue-service | `/queues` | same |
| `workers.claim/heartbeat/complete/fail` | worker-runtime | `/worker/*` | [`worker-runtime/api.md`](../04-backend/worker-runtime/api.md) |
| `workers.list` | worker-runtime | `GET /workers` | same |
| `schedules.*` | scheduler | `/schedules` | [`scheduler/api.md`](../04-backend/scheduler/api.md) |
| Auth key issuance | api-keys | Dashboard / api-keys API — not SDK CRUD | [`api-keys/api.md`](../04-backend/api-keys/api.md) |

SDK never calls worker-runtime “internal” admin routes or queue-service private mesh.

---

## 27. Worked scenario — catalog reader path

**Scenario:** A Staff engineer must implement `@jobinn/sdk` enqueue in Phase 12.

1. Read this index for package name (`@jobinn/sdk`) and forbidden list.  
2. Read [`01-sdk-architecture.md`](./01-sdk-architecture.md) for layers + hybrid codegen.  
3. Read [`02-interfaces.md`](./02-interfaces.md) for `JobsClient.enqueue` port.  
4. Read [`03-public-api.md`](./03-public-api.md) for HTTP binding + options.  
5. Read [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) for Idempotency-Key.  
6. Read [`04-error-handling.md`](./04-error-handling.md) for Problem+JSON map.  
7. Read [`06-authentication.md`](./06-authentication.md) for `JOBINN_API_KEY`.  
8. Read [`10-node-typescript.md`](./10-node-typescript.md) for Node idioms.  
9. Validate against [`14-parity-matrix.md`](./14-parity-matrix.md) MVP column.  
10. Implement only after §20 exit criteria green.

**Scenario:** Python wave starts.

1. Confirm W2 cells in parity matrix.  
2. Mirror layers from architecture; snake_case bindings from interfaces.  
3. Do not invent new HTTP resources.

---

## 28. Implementer FAQ

| Question | Answer |
|----------|--------|
| Can the SDK talk to Redis for “faster claim”? | No. HTTP `/worker/claim` only. |
| Can we ship `jobs.retry()` that re-POSTs fail logic? | No local retry engine. Use server replay/cancel or worker `fail`. |
| Is OpenAPI the DX surface? | No — OpenAPI is wire SoT; hand wrappers are DX. |
| Must all languages ship WorkerManager on day one? | No — Node MVP; others W2/W3 later per matrix. |
| Can CLI bypass the SDK? | Phase 8 may depend on SDK or share transport — must not redefine enqueue semantics. |
| Where do package names live? | ADR-P7-PKG in this file — frozen. |
| What if P4 adds a field? | Ignore-unknown in SDK; expose in MINOR when useful ([`07-versioning.md`](./07-versioning.md)). |

---

## 29. Cross-language binding notes (catalog)

| Concern | Node | Python | Go | Rust |
|---------|------|--------|----|------|
| Package | `@jobinn/sdk` | `jobinn` | `jobinn-go` | `jobinn` |
| Doc | [`10`](./10-node-typescript.md) | [`11`](./11-python.md) | [`12`](./12-go.md) | [`13`](./13-rust.md) |
| Async model | Promise | sync + AsyncClient | `context.Context` | async/`Result` |
| Errors | throw subclasses | exceptions | `error` values | `thiserror` enum |
| First ship | MVP | W2 | W3 | W3 |

Semantic parity is mandatory; syntactic clone is not (ADR-P7-PARITY-001).

---

## 30. Validation rules (phase-level)

| Rule ID | Validation | Severity |
|---------|------------|----------|
| V-P7-01 | Catalog lists docs 00–14 | Block exit |
| V-P7-02 | Every major doc has mandatory template sections | Block exit |
| V-P7-03 | ADR tables include alternatives + selected | Block exit |
| V-P7-04 | Citations to P2-10, P1-02/06/09, P4 QS/WR present | Block exit |
| V-P7-05 | Explicit ban: DB, domain imports, job-retry-engine | Block exit |
| V-P7-06 | Parity matrix exists and Node MVP column filled | Block exit |
| V-P7-07 | Examples cover enqueue, delay, worker, cancel/replay, errors | Block exit |

---

## 31. Additional ADR — Documentation waves vs code waves

**Decision ADR-P7-DOC-002 — Document all four languages before Phase 12 Node code**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Document Node only until code ships | Faster | Other langs invent later | Reject |
| B. **Docs 00–14 complete; code Node-first** | Parity design upfront | More doc work now | **Select** |
| C. Generate all four packages day one | Market story | Dilutes quality | Reject |

**Tradeoff:** Language docs (10–13) and [`14-parity-matrix.md`](./14-parity-matrix.md) constrain Node so we do not paint into a corner.

<!-- P7-EXPANSION2:00-index.md -->

---

## 32. Deepened exit criteria mapping

| Exit criterion | Evidence artifact |
|----------------|-------------------|
| ADR-P7-PKG accepted | §19 this file |
| Parity matrix reviewed | [`14-parity-matrix.md`](./14-parity-matrix.md) + §8 outline |
| Breaking change policy | [`07-versioning.md`](./07-versioning.md) §12.3 |
| Examples coverage | [`08-examples.md`](./08-examples.md) §12 |
| No DB/domain/retry-engine | Architecture forbidden list + review checklists |
| HTTP ≠ job retries | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md) |
| Problem+JSON mapping | [`04-error-handling.md`](./04-error-handling.md) |
| Idempotency-Key + cursor | P7-03 / P7-05 / P1-09 citations |
| No live prod CI | [`09-testing.md`](./09-testing.md) |
| Cross-links valid | Manual + link check in Phase 9 |

### Soft vs hard gates (expanded)

| Consumer | Gate type | Minimum docs |
|----------|-----------|--------------|
| Phase 8 CLI design | Soft | 00, 01, 03, 06, 10 |
| Phase 12 Node SDK prompts | Hard | 00–10 + 14 MVP column |
| Phase 12 Python prompts | Hard | +11 + W2 matrix rows |
| Phase 12 Go/Rust prompts | Hard | +12/13 + W3 rows |

---

## 33. Naming glossary crosswalk (P1-02)

| Preferred term | Reject | Where enforced |
|----------------|--------|----------------|
| enqueue | push/submit | Public API + examples |
| jobType | taskName (primary) | Interfaces |
| JobHandle | JobRef (unless alias) | Interfaces |
| cursor | page/offset | List params |
| leaseToken | lockId in public DX | Worker ports |

---

## 34. Security summary for phase reviewers

Reviewers signing Phase 7 must confirm: secrets only via env/config; browser keys forbidden; redaction always-on; TLS defaults; scopes documented; no key material in User-Agent or examples committed to git.
