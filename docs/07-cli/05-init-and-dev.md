# P8-05 — Init & Dev (`jobs init` / `jobs dev`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P8-05` |
| **Phase** | 8 — CLI |
| **Status** | Authorized 2026-09-09 — **CRITICAL DX loop** |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-cli-architecture.md`](./01-cli-architecture.md), [`02-exit-codes.md`](./02-exit-codes.md), [`03-auth-commands.md`](./03-auth-commands.md), [`04-config-commands.md`](./04-config-commands.md), [`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md) ADR-CLI-004/005, [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md), [`JOBORC-P7-01`](../06-sdk/01-sdk-architecture.md), [`../04-backend/worker-runtime/api.md`](../04-backend/worker-runtime/api.md), [`../04-backend/queue-service/api.md`](../04-backend/queue-service/api.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-01** |
| **Blocks** | TTFV tutorials; Phase 12 CLI + sample apps |
| **Rule** | **Documentation only.** Usage examples are contracts — not application source trees. |

---

## 1. Purpose

This document fully specifies the **local developer loop** that makes JobOrc feel as easy as a function call:

```text
jobs init
jobs dev
# in app: await jobs.enqueue("email.send", payload)
```

`jobs init` scaffolds project-local JobOrc metadata and sample handler wiring. `jobs dev` runs a **local worker** using `@joborc/sdk` `WorkerManager` (or language-equivalent later) that **claims jobs via `/v1`** in **cloud** mode or via an **in-process mock API** in **mock** mode.

This is the highest-leverage CLI surface for MVP TTFV (cite P0 MVP and P2-11 CLI-G2). It must never open Postgres/Redis, never pretend mock durability is production, and never embed RetryPolicyEngine (server owns attempt backoff).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DEV-G1 | `jobs init` creates safe local config + sample in ≤ 1 minute | Scaffold checklist |
| DEV-G2 | `jobs dev --mode=cloud` claims real project jobs | End-to-end against staging/prod API |
| DEV-G3 | `jobs dev --mode=mock` zero-account tutorial loop | In-memory claim/complete |
| DEV-G4 | Handler map from `joborc.config.*` | Explicit registration |
| DEV-G5 | Concurrency, queue filters, once-mode for CI | Flags |
| DEV-G6 | Honest banners + exit semantics | No fake multi-tenant security in mock |
| DEV-G7 | Teach PC-01 enqueue path in printed tips | Help + post-init |
| DEV-G8 | Graceful shutdown / lease release via SDK | SIGINT → exit 9 |

---

## 3. Scope

### 3.1 In scope

`jobs init` and `jobs dev` complete command specs; config file formats; cloud vs mock architectures; local worker loop sequences; error/exit matrix; security; performance; testing; sample template contents (markdown-described).

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Full language pack templates (Python/Go) | Growth; Node/TS first |
| Webhook tunnel for HTTP delivery | P2-11 Growth note |
| `record` mode fixtures | Growth (P2-11) |
| Docker compose full stack | Future; still API-mediated |
| Dashboard UI | Phase 6 |

---

## 4. Requirements

### 4.1 `jobs init`

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-INIT-01 | Create `./.joborc/config.json` with projectId if known | P0 |
| FR-INIT-02 | Ensure `.gitignore` entries for secrets paths | P0 |
| FR-INIT-03 | Offer template: `typescript` (MVP), `empty` | P0 |
| FR-INIT-04 | Write sample `joborc.config.ts` (or `.mjs`) handler map **as docs-described scaffold** | P0 |
| FR-INIT-05 | Non-interactive `--yes` / `--template` for CI | P0 |
| FR-INIT-06 | Do not overwrite without `--force` | P0 |
| FR-INIT-07 | Print next steps: login, set project, `jobs dev`, enqueue tip | P0 |

### 4.2 `jobs dev`

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-DEV-01 | Modes: `cloud` (default), `mock` | P0 |
| FR-DEV-02 | Cloud mode uses SDK WorkerManager against `/v1` claim/complete/fail | P0 |
| FR-DEV-03 | Mock mode in-process API; single sandbox; durability disclaimer | P0 |
| FR-DEV-04 | Load handler map from config path | P0 |
| FR-DEV-05 | `--queues`, `--concurrency`, `--once`, `--timeout` | P0 |
| FR-DEV-06 | Stream attempt logs to stderr (human) | P0 |
| FR-DEV-07 | Handler throw → SDK fail API with retryable classification; **CLI keeps running** | P0 |
| FR-DEV-08 | SIGINT graceful stop → exit 9 (or 0 with `--once` success) | P0 |
| FR-DEV-09 | Refuse cloud mode without credentials | P0 |
| FR-DEV-10 | `--json` emits NDJSON events for tooling | P1 |

---

## 5. Architecture

### 5.1 System context

```mermaid
flowchart LR
  subgraph Laptop
    App[User app enqueue via SDK]
    CLI[jobs dev]
    Handlers[Local handlers]
    Mock[MockApi in-process]
  end
  Cloud["JobOrc /v1"]
  App -->|cloud enqueue| Cloud
  CLI -->|cloud claim/complete| Cloud
  CLI --> Handlers
  CLI -.->|mode=mock| Mock
  App -.->|mock enqueue optional| Mock
```

**Decision ADR-P8-DEVMODE — Cloud default, mock opt-in**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Mock default | Zero account | Teaches non-durable habits | Reject as default |
| B. **Cloud default; mock flag/tutorials** | Production-shaped | Needs account/key | **Select** |
| C. Auto-detect offline → mock | Magical | Surprising durability | Reject; require explicit `--mode=mock` or `--offline` implying mock for `dev` |

**Decision ADR-P8-HANDLERS — Config file registers handlers; CLI does not scan arbitrary dirs**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Convention filesystem scan | Magical | Ambiguous; security | Reject |
| B. **Explicit `joborc.config.ts` export** | Clear; testable | One file to learn | **Select** |
| C. Only CLI flags listing paths | CI flexible | Poor DX | Allow additive `--handler` Growth |

**Decision ADR-P8-MOCK — In-process mock, not Docker**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Docker Postgres+Redis local | Realistic | Heavy; violates thin CLI temptation to SQL | Reject for MVP `dev` |
| B. **In-process MockApi implementing claim subset** | Fast tutorials | Not full API fidelity | **Select** |
| C. Remote shared sandbox | Zero install | Multi-tenant risk | Reject |

Mock implements the **minimum** worker + enqueue surface for demos: enqueue, claim, heartbeat, complete, fail. It does **not** claim multi-tenant isolation.

### 5.2 `joborc.config.ts` shape (DOCUMENTATION ONLY)

```ts
// DOCUMENTATION ONLY — scaffold content for jobs init
import type { JobOrcConfigFile } from "@joborc/cli"; // types only

export default {
  queues: ["default"],
  concurrency: 2,
  handlers: {
    "email.send": async (job) => {
      // user business logic
      console.log("send", job.payload);
    },
    "ops.ping": async () => ({ ok: true }),
  },
} satisfies JobOrcConfigFile;
```

Language note: MVP CLI loads Node/TS via `jiti`/`tsx` or compiled `.mjs`. Python/Go configs are Growth parity.

### 5.3 Cloud worker loop (normative)

Reuses worker-runtime API via SDK (cite P4 worker-runtime + P7 WorkerManager):

1. Resolve credentials + projectId (required).  
2. Load handlers.  
3. Register worker / start poll loop.  
4. Claim leased jobs for configured queues.  
5. Invoke matching handler by job name.  
6. On success → complete; on throw → fail with error fields (no stacks to server).  
7. Heartbeat while running long handlers.  
8. On SIGINT → stop claiming; wait in-flight up to grace; exit.

### 5.4 Mock worker loop (normative)

1. Start `MockApi` in-process; print banner.  
2. Optionally seed sample job if `--seed`.  
3. Point SDK client `baseUrl` to mock listener (`http://127.0.0.1:<ephemeral>` with `allowInsecureHttp`).  
4. Same WorkerManager path as cloud against mock.  
5. User may also `createJobOrc({ baseUrl: mock })` in a sample script for enqueue — init can print a `scripts/enqueue-sample.ts` tip.

---

## 6. Folder Structure

### 6.1 CLI package

```text
apps/cli/src/commands/
  init.ts
  dev.ts
apps/cli/src/dev/
  load-config-file.ts
  run-cloud-dev.ts
  run-mock-dev.ts
  event-printer.ts
apps/cli/src/mock/
  mock-api.ts
  mock-store.ts
apps/cli/templates/
  typescript/
    joborc.config.ts
    README.joborc.md
    gitignore.fragment
```

### 6.2 User project after `jobs init --template typescript`

```text
project/
├── .joborc/
│   └── config.json
├── joborc.config.ts
├── .gitignore          # appended fragment
└── (user app sources)
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Init[init command] --> Tpl[Template writer]
  Dev[dev command] --> Load[load joborc.config]
  Dev --> Mode{mode}
  Mode -->|cloud| CloudRun[runCloudDev]
  Mode -->|mock| MockRun[runMockDev]
  CloudRun --> WM[WorkerManager SDK]
  MockRun --> Mock[MockApi]
  MockRun --> WM
  WM --> Handlers
  WM --> HTTP["/v1 or mock HTTP"]
```

---

## 8. Data Flow

### 8.1 Init

```text
parse flags → detect existing files
  → if conflict && !force → exit 2/5 per ADR
  → write .joborc/config.json
  → write template files
  → append gitignore
  → print next steps
```

### 8.2 Dev cloud

```text
resolve config + credentials
  → assert projectId
  → load handlers
  → createJobOrc({ apiKey|token, baseUrl, projectId })
  → WorkerManager.start({ queues, concurrency, handlers })
  → print "Listening on queues: … (cloud)"
  → wait
```

### 8.3 Dev mock

```text
start MockApi → baseUrl local
  → createJobOrc against mock (synthetic key mock_local)
  → WorkerManager.start
  → banner NOT PRODUCTION DURABLE
  → optional seed enqueue
  → wait
```

---

## 9. Sequence Diagrams

### 9.1 Cloud mode end-to-end

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant App as App process
  participant API as JobOrc /v1
  participant CLI as jobs dev
  participant H as Handler
  Dev->>CLI: jobs dev --mode=cloud
  CLI->>API: register/claim loop
  Dev->>App: await jobs.enqueue("email.send", …)
  App->>API: POST /v1/jobs
  API-->>App: job id
  CLI->>API: claim
  API-->>CLI: job email.send
  CLI->>H: invoke
  H-->>CLI: ok
  CLI->>API: complete
```

### 9.2 Mock mode tutorial

```mermaid
sequenceDiagram
  participant Dev
  participant CLI as jobs dev --mode=mock --seed
  participant Mock
  participant H as Handler
  Dev->>CLI: start
  CLI->>Mock: listen
  CLI->>Mock: enqueue seed ops.ping
  CLI->>Mock: claim
  Mock-->>CLI: job
  CLI->>H: run
  H-->>CLI: ok
  CLI->>Mock: complete
  CLI-->>Dev: printed success
```

### 9.3 Handler failure (CLI stays up)

```mermaid
sequenceDiagram
  participant CLI
  participant H
  participant API
  CLI->>H: invoke
  H-->>CLI: throw
  CLI->>API: fail { retryable, errorCode }
  Note over CLI: process continues polling; exit still 0 until SIGINT
```

---

## 10. Mermaid — Mode comparison

```mermaid
flowchart TB
  subgraph Cloud
    C1[Real durability]
    C2[Real auth/scopes]
    C3[Needs network + project]
  end
  subgraph Mock
    M1[Ephemeral memory]
    M2[No multi-tenant]
    M3[Offline tutorials]
  end
```

---

## 11. Database

**N/A** for CLI. Mock store is process memory (`Map`). Cloud data lives in JobOrc Postgres via API only.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY

interface JobOrcConfigFile {
  queues?: string[];
  concurrency?: number;
  handlers: Record<string, (job: DevJob) => Promise<unknown> | unknown>;
}

interface DevJob {
  id: string;
  name: string;
  payload: unknown;
  attempt: number;
  queue: string;
}

interface InitOptions {
  template: "typescript" | "empty";
  projectId?: string;
  force: boolean;
  yes: boolean;
}

interface DevOptions {
  mode: "cloud" | "mock";
  concurrency: number;
  queues?: string[];
  configPath: string; // default ./joborc.config.ts
  once: boolean;       // process one job then exit 0
  seed: boolean;       // mock only
  graceMs: number;     // shutdown
  timeoutMs?: number;  // per-handler optional override
}
```

---

## 13. API Design — Commands

### 13.1 `jobs init`

#### Syntax

```text
jobs init [options]
```

#### Flags

| Flag | Default | Description |
|------|---------|-------------|
| `--template <typescript\|empty>` | `typescript` | Scaffold type |
| `--project <id>` | from config/env | Seed `projectId` in `.joborc/config.json` |
| `--force` | false | Overwrite existing scaffold files |
| `--yes` / `-y` | false | No prompts |
| `--dir <path>` | `.` | Target directory |
| Global | | `--json`, `--profile`, … |

#### Examples

```bash
jobs init
jobs init --template empty --project proj_01ABC
jobs init --yes --template typescript
jobs init --force   # regenerate sample config
```

#### Errors

| Condition | Exit |
|-----------|------|
| Unknown template | 2 |
| Files exist without `--force` | **5** conflict (ADR-P8-INITOVER) |
| Target dir missing | 11 |
| Permission denied | 10/1 |

**Decision ADR-P8-INITOVER — Existing files → exit 5**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Exit 2 usage | Simple | Not really usage | Reject |
| B. **Exit 5 conflict** | Scriptable distinct | — | **Select** |
| C. Exit 0 skip | Silent | Surprising | Reject |

#### Exit codes

0 success; 2 usage; 5 conflict; 10/11 local FS.

#### UX notes

Post-init stdout (table):

```text
Created .joborc/config.json
Created joborc.config.ts
Updated .gitignore

Next:
  1. jobs login   # or export JOBORC_API_KEY
  2. jobs config set projectId <id> --local
  3. jobs dev
  4. In your app: await jobs.enqueue("ops.ping", {})
```

JSON: `{ "ok": true, "files": [...] }`.

#### Security (token)

Never scaffold real API keys. `.gitignore` must include:

```text
.joborc/credentials*
.env
.env.*
```

#### Testing

- Init in temp dir creates files.  
- Second init without force → 5.  
- `--force` overwrites.  
- gitignore fragment idempotent append.  

---

### 13.2 `jobs dev`

#### Syntax

```text
jobs dev [options]
```

#### Flags

| Flag | Default | Description |
|------|---------|-------------|
| `--mode <cloud\|mock>` | `cloud` | Execution mode |
| `--concurrency <n>` | config or `2` | Parallel handlers |
| `--queues <csv>` | config queues | Filter queues |
| `--config <path>` | `./joborc.config.ts` | Handler map |
| `--once` | false | Claim/run one job then exit |
| `--seed` | false | Mock: enqueue sample `ops.ping` |
| `--grace <ms>` | `10000` | Shutdown wait |
| `--timeout <ms>` | none | Optional per-handler wall clock |
| `--offline` | false | Alias forcing `--mode=mock` |
| `--json` | false | NDJSON events on stdout |
| Global | | `--project`, `--api-key`, `--base-url`, `--verbose`, … |

#### Examples

```bash
# Production-shaped local workers
jobs login
jobs config set projectId proj_… --local
jobs dev

# Tutorial / airplane mode
jobs dev --mode=mock --seed

# CI smoke: one mock job
jobs dev --mode=mock --seed --once --json

# Narrow queues
jobs dev --queues default,critical --concurrency 4

# Env auth without login
JOBORC_API_KEY=jk_… JOBORC_PROJECT_ID=proj_… jobs dev
```

#### Dev event stream (`--json` NDJSON examples)

```json
{"type":"listening","mode":"cloud","queues":["default"],"concurrency":2}
{"type":"claimed","jobId":"job_…","name":"email.send","attempt":1}
{"type":"completed","jobId":"job_…","durationMs":42}
{"type":"failed","jobId":"job_…","retryable":true,"errorCode":"JOBORC-JOB-HANDLER_THROW"}
{"type":"shutdown","reason":"SIGINT"}
```

Human mode prints colored one-liners to stderr; job ids copy-friendly.

#### Errors

| Condition | Exit |
|-----------|------|
| Cloud without creds | 3 |
| Cloud without projectId | 2 |
| Config file missing / invalid export | 10 |
| Handler name missing for claimed job | fail attempt via API; log error; **keep running** |
| Mock port bind fail | 1 |
| Network auth revoked mid-run | log; backoff; exit 3 if unrecoverable |
| `--once` and idle timeout with no job | **12** or **0** with warn — **Select exit 0 + stderr warn** for friendlier CI (ADR-P8-ONCEIDLE) |

**Decision ADR-P8-ONCEIDLE — `--once` with no job**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Exit 12 timeout | Strict CI | Flaky empty queues | Reject default |
| B. **Wait `--wait <sec>` then exit 0 with warn** | Stable demos | Hides empty misconfig | **Select**; default wait 30s; `--strict-once` → 12 if none |

#### Exit codes (summary)

| Situation | Exit |
|-----------|------|
| `--once` completed a job | 0 |
| SIGINT graceful | 9 |
| Startup auth failure | 3 |
| Startup usage | 2 |
| Config load failure | 10 |
| Feature/internal crash | 1 |
| Unreachable API at startup | 7 |
| Server 5xx at startup register | 8 |
| Handler failures during loop | **do not** change process exit until stop |

#### UX notes

- Cloud banner: `mode=cloud baseUrl=… project=… queues=…`.  
- Mock banner **must** include: `MOCK MODE — jobs are not durable; not for production`.  
- Teach enqueue: print sample SDK snippet once at start.  
- Do not open dashboard automatically (use `jobs dashboard`).  
- Verbose: show claim lease ids redacted.  

#### Security (token)

- Cloud: same token rules as architecture; worker may need `jw_` worker key (P7-06) — if enqueue key lacks claim scope, fail startup with clear exit 3 and tip to create worker key.  
- Mock: synthetic key never uploaded.  
- Handlers run with user code privileges — document that `jobs dev` executes local code; do not load remote handler bundles in MVP.  

#### Testing

| Test | Focus |
|------|-------|
| Unit | Config file loader |
| Integration | Mock claim/complete/fail |
| Integration | Cloud against mock HTTP of worker-runtime |
| Signal | SIGINT → exit 9 |
| Once | seed + once → 0 |
| Boundary | no `pg` in mock |
| Banner | mock disclaimer present |

---

## 14. Events

CLI does not emit platform integration events. `--json` NDJSON is **local process telemetry**, not JobOrc Eventbus.

---

## 15. Security

| Topic | Control |
|-------|---------|
| Code execution | Only local config handlers |
| Mock honesty | Banner + docs |
| Scopes | Distinguish enqueue vs worker keys |
| Secrets in payloads | User responsibility; CLI avoids logging payload by default (verbose opt-in truncated) |
| TLS | Cloud HTTPS; mock localhost HTTP allowed |

---

## 16. Performance

- Reuse SDK keepalive.  
- Concurrency bounded.  
- Avoid reloading config every claim (watch mode Growth).  
- Mock in-memory O(1) claim.  

---

## 17. Testing

See §13.2 Testing plus:

- Golden NDJSON types.  
- Init+dev mock e2e in CI without network.  
- Cloud e2e against staging nightly.  

---

## 18. Future Expansion

- `--watch` reload handlers  
- `record` / `replay` fixtures  
- Webhook tunnel  
- Multi-language config loaders  
- `jobs dev --docker` optional API-mediated stack (still no SQL from CLI)  

---

## 19. Implementation Order

1. `init` templates + gitignore  
2. Config file loader  
3. MockApi minimal + `dev --mode=mock --seed --once`  
4. Cloud `dev` wiring to WorkerManager  
5. NDJSON events  
6. Graceful shutdown  
7. Worker key scope messaging  

---

## 20. Review Checklist

- [x] Decisions include alternatives and explicit selection rationale  
- [x] Mermaid diagrams present for architecture / flows  
- [x] Interfaces and validation rules specified  
- [x] Error handling and observability covered  
- [x] Security and multi-tenancy considered  
- [x] Scalability and failure modes documented  
- [x] Extensibility / replaceability called out  
- [x] No implementation code unless Phase 12 explicitly requested  
- [x] Cross-links to dependent docs are valid  
- [x] Cloud + mock fully specified  
- [x] Handler failure ≠ process failure  
- [x] Mock durability disclaimer mandatory  
- [x] PC-01 teaching present  
- [x] Per-command Syntax/Flags/Examples/Errors/Exits/UX/Security/Testing present  

---

## 21. Tutorial scripts (normative copy)

### 21.1 Five-minute cloud path

```bash
npm i -g @joborc/cli @joborc/sdk
jobs login
jobs init --yes
jobs config set projectId "$PROJECT_ID" --local
# terminal A
jobs dev
# terminal B — sample enqueue (DOCUMENTATION ONLY)
node -e '/* createJobOrc + jobs.enqueue("ops.ping", {}) */'
jobs dashboard --path /jobs --print
```

### 21.2 Zero-account mock path

```bash
jobs init --yes
jobs dev --mode=mock --seed --once
# expect completed ops.ping; exit 0
```

### 21.3 Worker key vs enqueue key

If cloud `dev` starts and claim returns 403:

```text
Error: Forbidden (JOBORC-AUTH-FORBIDDEN)
hint: Create a worker key (jw_…) with claim scope, then:
  export JOBORC_API_KEY=jw_…
  # or jobs login --api-key --store on a dedicated profile
```

Cite P7-06 key kinds. Do not auto-create keys from CLI in MVP without `jobs keys` command wave.

### 21.4 MockApi behavioral contract (minimum)

| Endpoint behavior | Mock support |
|-------------------|--------------|
| Enqueue job | Yes — assign `job_*` id |
| Claim with lease | Yes — single tenant memory |
| Heartbeat | Yes — extend lease map |
| Complete / fail | Yes |
| List jobs | Optional for demos |
| Auth multi-tenant checks | **No** — accept synthetic key |
| Rate limits | Optional stub 429 for tests |

---

## 22. Failure modes matrix

| Mode | Failure | CLI response |
|------|---------|--------------|
| cloud | API down at start | Exit 7/8 |
| cloud | Lost network mid-run | Log; SDK transport retry; continue or exit 7 if fatal |
| cloud | Handler timeout | Fail attempt retryable; continue |
| mock | Handler timeout | Same local fail semantics |
| either | Unknown job name | Fail attempt; print registered handler keys |
| init | Partial write | Prefer transactional per-file; on failure leave tip to `--force` |

---

## 23. Traceability

| Source | Citation |
|--------|----------|
| P2-11 ADR-CLI-004/005 | Dev modes; mock honesty |
| P2-10 / P7 WorkerManager | Claim loop |
| P4 worker-runtime + queue-service | HTTP contracts |
| PC-01 / P0 MVP | TTFV |
| P8-02 | Exit semantics |
| P8-03/04 | Auth + project config |

---

## 24. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P8-DEVMODE | Cloud default; mock explicit |
| ADR-P8-HANDLERS | Explicit `joborc.config.ts` map |
| ADR-P8-MOCK | In-process MockApi |
| ADR-P8-INITOVER | Existing files → exit 5 |
| ADR-P8-ONCEIDLE | Soft wait then 0; `--strict-once` → 12 |

**End of JOBORC-P8-05**
