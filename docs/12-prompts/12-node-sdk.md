# Phase 12 Prompt Pack — Node SDK (`@joborc/sdk`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P12-12` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Staff DX |
| **Module auth phrase** | `Implement node-sdk` |
| **Package** | `@joborc/sdk` (npm) — Node/TypeScript **first** |
| **Depends on** | Queue + worker + api-keys HTTP live locally; OpenAPI `/v1` stable enough for contract tests |
| **Blocks** | CLI pack (consumes SDK); Python/Go/Rust packs (not in this file) |
| **Quality bar** | PC-01 `await jobs.enqueue(...)` · thin client · no DB · no job-retry-engine · typed `JOBORC-*` errors |

---

## Gate (binding)

> Implement strictly per `/docs/06-sdk/` (especially `00-index.md`, `01-sdk-architecture.md`, `02-interfaces.md`, `03-public-api.md`, `04-error-handling.md`, `05-retry-and-idempotency.md`, `06-authentication.md`, `07-versioning.md`, `08-examples.md`, `09-testing.md`, `10-node-typescript.md`, `14-parity-matrix.md`), `/docs/02-architecture/10-sdk-boundary.md`, `/docs/04-backend/queue-service/api.md`, `/docs/04-backend/worker-runtime/api.md`, `/docs/01-engineering/06-error-handling-standards.md`, `/docs/01-engineering/09-api-standards.md`; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until a human says:** `Implement node-sdk`

Prepend [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md).

---

## 1. Purpose

Cursor prompts to implement the **reference** JobOrc client:

```ts
import { createJobOrc } from "@joborc/sdk";

const jobs = createJobOrc({ apiKey, projectId /* per docs */ });
await jobs.enqueue({ name, queue, payload /* … */ });
```

The SDK is a **thin HTTP client** over OpenAPI `/v1`. It must **never**:

- Open Postgres or Redis
- Import `domain-*` / `application-*` server packages
- Implement attempt backoff / `RetryPolicyEngine` (server-owned)
- Embed API keys in browser bundles (unsupported — ADR-SDK-005)

HTTP transport retries ≠ job retries. Preserve **PC-01** as the primary verb — no `queue.push` synonym as primary.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SDK-G1 | Publishable package layout per P7-10 | `packages/sdk` → `@joborc/sdk` |
| SDK-G2 | Enqueue / get / list / cancel / replay / queues / workers | Match `03-public-api.md` |
| SDK-G3 | Worker pull loop helper (Node) | `client.worker` / `@joborc/sdk/worker` subpath per ADR |
| SDK-G4 | Typed errors map Problem+JSON | `04-error-handling.md` |
| SDK-G5 | Idempotency-Key + transport retry policy | `05-retry-and-idempotency.md` |
| SDK-G6 | Contract tests vs OpenAPI | P7-09 + P10-04 |
| SDK-G7 | Schedules methods tolerate feature flag 404 | Examples § feature-flag |

---

## 3. Scope

### 3.1 In scope (this pack)

- Node 20+ LTS, TypeScript, ESM-first per P7-10 ADR-N-003.
- Single package `@joborc/sdk` with documented subpaths (`/worker`, `/errors` as specified).
- Auth: API keys / bearer as `06-authentication.md`.
- User-Agent + semver per `07-versioning.md`.
- Examples aligned to `08-examples.md` (docs site may lag; package README may link).

### 3.2 Out of scope

| Topic | Why |
|-------|-----|
| Python / Go / Rust packages | Later packs; parity matrix only guides naming |
| Browser primary SDK | Unsupported |
| Workflow sugar `jobs.workflow` | Growth |
| Generated OpenAPI client as the product SDK | Rejected as sole approach in P7 — hand-crafted surface OK with contract tests |
| CLI binary | Pack 13 |

---

## 4. Doc Citations

| Area | Path |
|------|------|
| Catalog | `/docs/06-sdk/00-index.md` |
| Architecture / boundary | `01-sdk-architecture.md`, `/docs/02-architecture/10-sdk-boundary.md` |
| Public API | `03-public-api.md` |
| Node specifics | `10-node-typescript.md` |
| Errors / retry / auth / versioning / examples / testing | `04`–`09` |
| Parity | `14-parity-matrix.md` |
| HTTP SoT | `/docs/04-backend/queue-service/api.md`, `worker-runtime/api.md`, `scheduler/api.md`, `api-keys/api.md` |
| Product | PC-01 in `/docs/00-product/00-index.md` |

---

## 5. Target Layout (normative from P7-10)

```text
packages/sdk/
  package.json                 # name: @joborc/sdk
  src/
    index.ts                   # createJobOrc, jobs.enqueue
    client/
    resources/                 # jobs, queues, workers, schedules?
    worker/
    errors/
    http/
  tests/
```

Do not invent `@joborc/worker` as a separate MVP package (rejected in P7-10).

---

## 6. Pipeline Stage Prompts

### Stage 1 — Architecture

```text
Implement strictly per /docs/06-sdk/01-sdk-architecture.md, /docs/02-architecture/10-sdk-boundary.md, /docs/06-sdk/10-node-typescript.md; gap → RFC — do not invent.

Module: node-sdk. Human authorization: Implement node-sdk.

Architecture plan only:
1. Layer diagram: public API → resources → http transport → fetch
2. Confirm forbidden: DB, Redis, domain imports, job RetryPolicyEngine
3. Confirm PC-01 primary surface: jobs.enqueue
4. Subpath export plan per ADR-N-003
5. Auth header strategy from 06-authentication.md
6. Transport retry vs server job retry distinction written explicitly
Cite all paths. Stop — no code.
```

### Stage 2 — Folder Structure

```text
Implement strictly per /docs/06-sdk/10-node-typescript.md Folder Structure + P1-03; gap → RFC — do not invent.

Scaffold packages/sdk with exports map, tsconfig, vitest (or repo standard), dual publish settings only if docs require — prefer ESM-only Node 20+.
No apps/ code. No publishing to npm in this stage.
```

### Stage 3 — Interfaces

```text
Implement strictly per /docs/06-sdk/02-interfaces.md + 03-public-api.md; gap → RFC — do not invent.

Define TypeScript interfaces/types ONLY for:
- JobOrcClient / JobsResource / QueuesResource / WorkersResource
- EnqueueOptions (runAt/delay, idempotencyKey, queue, name, payload, … exactly as docs)
- Worker handlers and claim/complete types from worker-runtime api alignment
Do not add undocumented options “for convenience.”
```

### Stage 4 — Entities

```text
Implement strictly per public API resource models; gap → RFC — do not invent.

Implement immutable response types / mappers from JSON → SDK models (Job, Attempt, Queue, …).
No class hierarchy that embeds behavior beyond parsing. Status enums match OpenAPI.
```

### Stage 5 — Repositories

```text
Implement strictly per SDK boundary (HTTP only); gap → RFC — do not invent.

“Repositories” = resource clients calling /v1 paths from P4 api.md:
- enqueue POST, get, list (cursor), cancel, replay
- queues CRUD/list as documented for SDK surface
- workers connect/heartbeat helpers only as P7 allows
Path strings from OpenAPI — do not invent /v2 or RPC.
```

### Stage 6 — Services

```text
Implement strictly per 05-retry-and-idempotency.md + 04-error-handling.md + worker sections in P7-10; gap → RFC — do not invent.

Implement:
- HttpClient with Idempotency-Key injection, User-Agent, timeouts from config
- Transport retry policy (idempotent methods / documented cases ONLY)
- Error mapper Problem+JSON → JobOrcError subclasses
- Worker loop: claim → handler → complete/nack per worker-runtime — NO local exponential job backoff invention
Config via constructor env — no hardcoded base URLs.
```

### Stage 7 — Controllers

```text
Implement strictly per 03-public-api.md + 08-examples.md; gap → RFC — do not invent.

“Controllers” = public facade createJobOrc() and namespace methods.
Ensure await jobs.enqueue(...) ergonomics match examples.
Schedules namespace: if present, handle feature-flag 404 as documented — do not pretend cron always exists.
Tree-shake-friendly named exports.
```

### Stage 8 — Tests

```text
Implement strictly per /docs/06-sdk/09-testing.md + /docs/09-testing/04-contract-testing.md; gap → RFC — do not invent.

- Unit: error mapping, idempotency header set, retry backoff FakeClock
- Contract: OpenAPI response shapes for enqueue/get
- Integration against mock server or local api — never production
- Worker unit with fake HTTP claim/complete
Forbidden: live prod keys in CI; embedding retry-engine tests that assert client-side attempt scheduling.
```

### Stage 9 — Implementation

```text
Implement strictly per all Phase 7 Node docs; gap → RFC — do not invent.

Finish packaging, README snippets pointing at docs/06-sdk/08-examples.md, version 0.x per versioning policy until GA.
Wire monorepo build. Ensure CLI can depend on workspace:@joborc/sdk.
Preserve PC-01 naming in all public docs strings.
```

### Stage 10 — Review

```text
Review against P7-00/P7-10 Review Checklists + SDK boundary ADRs.
Confirm thin client; PC-01; no DB; transport vs job retry; Node-first only.
List must-fix / RFC.
```

### Stage 11 — Refactor

```text
Apply must-fix. No second language. No browser bundle entry unless docs explicitly add — default forbid.
Re-run contract tests.
```

---

## 7. Acceptance / Definition of Done

- [x] `createJobOrc` + `jobs.enqueue` works against local `/v1`
- [x] Delayed enqueue options match queue-service (`runAt`/`delay`)
- [x] Cancel/replay methods match OpenAPI
- [x] Worker helper claims/completes without local RetryPolicyEngine
- [x] Errors are typed and include request ids when present
- [x] Idempotency-Key supported on create paths
- [x] Contract tests green
- [x] Package name `@joborc/sdk` only (no shadow packages)
- [x] No `pg` / `ioredis` dependencies
- [x] Examples still read as PC-01
- [x] Schedules (if exported) tolerate FF 404

---

## 8. Security Notes

| Rule | Detail |
|------|--------|
| Keys | From env / explicit config — never commit |
| Logging | Redact Authorization headers |
| Browser | Warn in docs; do not provide first-class browser key SDK |

---

## 9. Review Checklist (pack)

- [x] Gate on every stage
- [x] PC-01 preserved
- [x] P2-10 + P7-10 cited
- [x] Pipeline complete
- [x] Hold: `Implement node-sdk`
- [x] DoD `- [ ]`
- [x] Docs-only

---

## 10. Explicit Hold

**Do not implement until a human says:** `Implement node-sdk`

---


---

## 12. Architecture Snapshot

```mermaid
flowchart LR
  User[Node app] --> Facade[createJobOrc]
  Facade --> Res[Resources jobs/queues/workers]
  Res --> Http[HttpClient]
  Http --> API[/v1 API]
  WorkerSub[@joborc/sdk/worker] --> Http
  Err[Error mapper] --> Facade
```

**Boundary law:** HTTP only. No DB, no Redis, no server `domain-*` imports, no client-side RetryPolicyEngine.

---

## 13. Anti-Patterns

| Anti-pattern | Reject |
|--------------|--------|
| `queue.push()` primary public verb | PC-01 drift |
| Generated OpenAPI blob with zero hand-curation | Poor DX |
| Browser-first API key SDK | Unsupported |
| Embedding job backoff logic client-side | Server-owned |
| Separate `@joborc/worker` MVP package | Rejected in P7-10 |

---

## 14. Resource Surface Checklist

- [x] jobs.enqueue / get / list / cancel / replay
- [x] queues methods documented in 03-public-api
- [x] worker helper surface aligns to worker-runtime
- [x] errors subpath exported if docs require
- [x] schedules namespace honest about feature-flag 404

---

## 15. Versioning & Release Notes

During implementation, follow P7-07: semver metadata, User-Agent format, no silent breaking renames, examples pointed back to docs.

---

## 16. Session Opener

```text
GATE: Implement strictly per /docs/06-sdk/** , /docs/02-architecture/10-sdk-boundary.md , /docs/04-backend/queue-service/api.md , /docs/04-backend/worker-runtime/api.md ; gap → RFC — do not invent.

I authorize: Implement node-sdk
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/12-node-sdk.md

Preserve PC-01: await jobs.enqueue(...). Thin HTTP client only.

Start Stage 1 — Architecture only.
```

---

## 17. Acceptance Scenarios

1. `createJobOrc` + `jobs.enqueue` works against local API.
2. Idempotency-Key set on create path when provided.
3. Problem+JSON validation error maps to typed SDK error.
4. Worker helper claims job, invokes handler, completes via server APIs.
5. Schedules call on FF-off server returns documented typed not-found behavior.

---


---

## 18. Review Questions For Human Approvers

Before saying `Implement node-sdk`, confirm:
1. Are queue and worker APIs stable enough for the initial reference SDK?
2. Is Node 20+ the enforced baseline in repo tooling?
3. Are examples in `08-examples.md` the exact public feel you want to freeze?
4. Are schedules methods meant to ship immediately or remain optional/flag-sensitive?
5. Is package README allowed to mirror docs examples, or should it link only?

---

## 19. Recommended PR Breakdown

| PR | Scope |
|----|-------|
| PR-1 | package scaffold + http core + config |
| PR-2 | jobs resource + errors |
| PR-3 | queues/workers resources |
| PR-4 | worker helper subpath |
| PR-5 | contract tests + example validation |

---

## 20. RFC Triggers

Open an RFC if:
- OpenAPI lacks a field needed by the reference examples,
- worker helper semantics differ from P4 worker-runtime,
- packaging constraints force CJS/ESM decisions outside P7-10,
- browser-compatible ambitions appear before a docs update.


## 11. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B Node SDK prompts |
