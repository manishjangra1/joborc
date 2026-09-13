# P2-11 — CLI Boundary Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P2-11` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft for Principal Architect / Staff Backend / DX sign-off |
| **Owner** | Principal Software Architect / Staff Backend (DX) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`10-sdk-boundary.md`](./10-sdk-boundary.md), [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-01**, [`../07-cli/README.md`](../07-cli/README.md) |
| **Blocks** | Phase 8 CLI command specs, local DX loop |
| **Related** | P2-08 Worker Runtime, P2-09 Dashboard |
| **Quality bar** | Vercel/GitHub CLI thinness · secure token storage · CI-friendly |

---

## 1. Purpose

This document specifies the **JobOrc CLI boundary**: the CLI is a **thin client** over versioned public APIs (and `@joborc/sdk` where useful), plus a **local development loop** (`jobs dev`). It must never open Postgres/Redis directly, never embed control-plane business logic, and must store auth tokens safely.

Phase 8 owns per-command syntax/flags/exit codes. This Phase 2 doc freezes **architecture**, **command surface map**, **auth storage**, and **offline/mock mode**.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CLI-G1 | One mental model with SDK | Same `/v1` resources |
| CLI-G2 | Fast local loop | `jobs dev` runs workers against cloud or mock |
| CLI-G3 | Safe credentials | OS keychain / secure file perms |
| CLI-G4 | CI-friendly | Non-interactive flags; stable exit codes (Phase 8) |
| CLI-G5 | No DB reachability | Boundary tests fail if pg imported |
| CLI-G6 | PC-01 teaching | CLI demos enqueue without competing verbs |

---

## 3. Scope

### 3.1 In scope

Binary naming, package layout, command surface map (high-level), auth token storage, config resolution, `jobs dev` architecture, offline/mock mode, security, testing, future expansion.

### 3.2 Out of scope

- Full flag matrices / UX copy (Phase 8)  
- Installer packaging minutiae (Phase 8/9)  
- Plugin marketplace  

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| CLI-FR-01 | Auth login/logout/whoami via API | P0 |
| CLI-FR-02 | Enqueue / list / inspect jobs | P0 |
| CLI-FR-03 | `jobs dev` local worker loop | P0 |
| CLI-FR-04 | API key management commands | P0 |
| CLI-FR-05 | Project/org context config | P0 |
| CLI-FR-06 | Logs/tail via API | P1 |
| CLI-FR-07 | Offline/mock mode for demos/tests | P1 |
| CLI-FR-08 | Non-interactive mode for CI | P0 |

### 4.2 Non-functional

| ID | Requirement | Priority |
|----|-------------|----------|
| CLI-NFR-01 | No direct DB/broker drivers | P0 |
| CLI-NFR-02 | Token files `0600` or OS keychain | P0 |
| CLI-NFR-03 | Works on macOS/Linux; Windows Next | P0/P1 |
| CLI-NFR-04 | Help text teaches `jobs.enqueue` equivalent | P0 |

---

## 5. Architecture

### 5.1 Decision: Binary name (ADR-CLI-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| `joborc` | Clear brand | Longer | Acceptable alias |
| **`jobs`** | Matches PC-01 noun | Potential PATH collisions | **Select primary** |
| `jn` | Short | Cryptic | Reject primary |

**Selected:** primary binary `jobs`; package `@joborc/cli`; optional alias `joborc`.

### 5.2 Decision: Thin client (ADR-CLI-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| CLI embeds worker Redis | Fast local | Splits brain from cloud; security | Reject |
| **CLI → API + SDK** | One SoT | Needs network (or mock) | **Select** |
| CLI generates SQL migrations | Tempting | Violates docs-first server ownership | Reject |

```mermaid
flowchart LR
  User --> CLI[apps/cli]
  CLI --> SDK[@joborc/sdk]
  CLI --> HTTP[OpenAPI HTTP]
  SDK --> HTTP
  HTTP --> API[apps/api /v1]
  CLI -.->|forbidden| PG[(Postgres)]
  CLI -.->|forbidden| RD[(Redis)]
```

### 5.3 Config & context resolution

Order (highest wins):

1. CLI flags (`--project`, `--api-key`)  
2. Env (`JOBORC_API_KEY`, `JOBORC_PROJECT_ID`, `JOBORC_BASE_URL`)  
3. Project local `./.joborc/config.json`  
4. User global `~/.config/joborc/config.json`  
5. Defaults (`https://api.joborc.dev`)  

Auth tokens **not** stored in plaintext project config committed to git — use global credentials store + `.gitignore` templates.

### 5.4 Auth token storage (ADR-CLI-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Plaintext `~/.joborc/credentials` | Simple | Theft risk | Reject default |
| **OS keychain (keytar/libsecret)** | Strong | Native deps | **Select preferred** |
| Encrypted file + chmod 600 fallback | Portable | Weaker | **Select fallback** |
| Browser-only device flow storing refresh | UX | Complexity | Growth |

**Login flows:**

1. `jobs login` → device code / browser OAuth → store refresh/access.  
2. `jobs login --api-key` → store API key in keychain (CI: env only, don’t persist).  

`jobs logout` deletes keychain entry.

### 5.5 `jobs dev` local loop (ADR-CLI-004)

Purpose: minimize TTFV — run handlers locally while enqueue hits cloud (or mock).

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant CLI as jobs dev
  participant SDK as WorkerManager
  participant API as JobOrc Cloud
  participant App as Local handlers

  Dev->>CLI: jobs dev
  CLI->>SDK: start worker (local)
  Note over Dev: await jobs.enqueue in app
  Dev->>API: enqueue via SDK in app
  SDK->>API: claim
  API-->>SDK: job
  SDK->>App: invoke handler
  App-->>SDK: ok
  SDK->>API: complete
```

Modes:

| Mode | Behavior |
|------|----------|
| `cloud` (default) | Claim from real project queues |
| `mock` | In-memory API mock; enqueue stays local |
| `record` | Growth: record fixtures |

`jobs dev` may also:

- Load `joborc.config.ts` for handler map.  
- Tunnel webhook for HTTP delivery testing (Growth).  
- Stream logs to terminal.

### 5.6 Offline / mock mode (ADR-CLI-005)

| Capability | Offline behavior |
|------------|------------------|
| `jobs jobs list` | Fail with clear error **or** read mock fixture if `--offline` |
| `jobs enqueue` | Mock server assigns ids; no durability promise |
| `jobs dev --mode=mock` | Full local loop for unit demos |
| Docs/tutorials | Prefer mock for zero-account tutorials |

Mock **must not** pretend multi-tenant security; single sandbox.

---

## 6. Folder Structure

```text
apps/cli/
├── package.json              # bin: { "jobs": "dist/cli.js" }
├── src/
│   ├── main.ts               # argv parse / command router
│   ├── composition-root.ts
│   ├── config/
│   │   ├── load-config.ts
│   │   └── credentials-store.ts
│   ├── commands/
│   │   ├── login.ts
│   │   ├── logout.ts
│   │   ├── whoami.ts
│   │   ├── init.ts
│   │   ├── dev.ts
│   │   ├── jobs.ts
│   │   ├── queues.ts
│   │   ├── workers.ts
│   │   ├── schedules.ts
│   │   ├── keys.ts
│   │   ├── logs.ts
│   │   ├── replay.ts
│   │   ├── orgs.ts
│   │   ├── dashboard.ts      # open URL
│   │   └── deploy.ts         # Growth: sync schedules/handlers metadata
│   ├── mock/
│   │   └── mock-api.ts
│   └── ui/
│       └── printer.ts        # tables, colors — presentation only
└── tests/
```

Depends on `@joborc/sdk` + OpenAPI types. **No** `infra-*`.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Router[Command Router]
  Router --> AuthCmds
  Router --> ResourceCmds
  Router --> DevCmd
  AuthCmds --> CredStore[CredentialsStore]
  ResourceCmds --> ApiClient
  DevCmd --> WorkerManager
  ApiClient --> SDKTransport
  DevCmd --> MockApi
```

---

## 8. Data Flow

### 8.1 Enqueue via CLI

```mermaid
sequenceDiagram
  participant U as User
  participant CLI
  participant API
  U->>CLI: jobs jobs enqueue email.send --payload '{}'
  CLI->>API: POST /v1/jobs
  API-->>CLI: job id
  CLI-->>U: print id (PC-01 teaching text)
```

### 8.2 Login

```mermaid
sequenceDiagram
  participant U
  participant CLI
  participant ID as Identity API
  participant KC as Keychain
  U->>CLI: jobs login
  CLI->>ID: device auth
  ID-->>CLI: tokens
  CLI->>KC: store
```

---

## 9. Sequence Diagrams

### 9.1 CI non-interactive

```mermaid
sequenceDiagram
  participant CI
  participant CLI
  participant API
  CI->>CLI: JOBORC_API_KEY=... jobs jobs list --json
  CLI->>API: GET /v1/jobs
  API-->>CLI: JSON
  CLI-->>CI: exit 0 stdout
```

### 9.2 Mock dev

```mermaid
sequenceDiagram
  participant CLI as jobs dev --mode=mock
  participant Mock
  participant Handler
  CLI->>Mock: start in-process
  CLI->>Mock: enqueue sample
  CLI->>Mock: claim
  Mock-->>CLI: job
  CLI->>Handler: run
```

---

## 10. Mermaid — Command surface map (Phase 8 binding input)

```mermaid
mindmap
  root((jobs))
    auth
      login
      logout
      whoami
    project
      init
      orgs
      config
    jobs
      enqueue
      list
      get
      retry
      cancel
      replay
    runtime
      dev
      workers
      logs
    topology
      queues
      schedule
    credentials
      keys
    meta
      dashboard
      deploy
```

High-level mapping to APIs:

| Command group | Primary APIs |
|---------------|--------------|
| `jobs login/whoami` | `/v1/auth`, `/v1/me` |
| `jobs jobs *` | `/v1/jobs` |
| `jobs queues *` | `/v1/queues` |
| `jobs workers *` | `/v1/workers` |
| `jobs schedule *` | `/v1/schedules` |
| `jobs keys *` | `/v1/api-keys` |
| `jobs logs` | `/v1/jobs/{id}/attempts` / logs |
| `jobs replay` | `/v1/jobs/{id}/retry` or replay |
| `jobs dashboard` | open `https://dashboard...` |
| `jobs deploy` | Growth: declarative sync |
| `jobs dev` | claim/complete + local handlers |

Exact flags → Phase 8.

---

## 11. Database (Logical Stores)

| Store | Location | Contents |
|-------|----------|----------|
| Credentials | OS keychain / secure file | tokens, api keys |
| Config | `~/.config/joborc`, `.joborc/` | baseUrl, default project |
| Mock state | process memory | ephemeral jobs |

**No** product Postgres access.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
export interface CredentialsStore {
  get(profile: string): Promise<Credentials | null>;
  set(profile: string, creds: Credentials): Promise<void>;
  delete(profile: string): Promise<void>;
}

export interface CliContext {
  config: ResolvedConfig;
  client: JobOrcClient; // from @joborc/sdk
  output: Printer;
  offline: boolean;
}

export interface DevCommandOptions {
  mode: "cloud" | "mock";
  concurrency: number;
  queues?: string[];
  configPath?: string;
}
```

---

## 13. API Design

CLI adds **no new public HTTP API**. It may call:

- Same `/v1` as SDK  
- Optional `GET /v1/cli/version-check` (Growth) for upgrade nags  

Exit code taxonomy frozen in Phase 8; architecture requires: `0` success, non-zero for API/user/errors distinguishable.

---

## 14. Events

CLI does not emit platform integration events.  
May print SSE-tail for `jobs logs --follow` by consuming event APIs (P2-09 SSE).

---

## 15. Security

| Topic | Control |
|-------|---------|
| Tokens | Keychain preferred; never log |
| Project config | Gitignore `.joborc/credentials*` |
| `--api-key` flag | Warn; prefer env in CI |
| Mock mode | Banner “not production durable” |
| Supply chain | Signed npm package |
| Update | Optional version check HTTPS |

---

## 16. Performance

- Prefer `--json` for scripting without spinners.  
- Paginate list commands.  
- `jobs dev` reuses SDK keepalive.  
- Lazy-load heavy deps (deploy).  

---

## 17. Testing

| Test | Focus |
|------|-------|
| Unit | Config merge order |
| Unit | Credentials fallback |
| Integration | CLI against mock API |
| Smoke | `jobs jobs enqueue` against staging |
| Boundary lint | No `pg`/`ioredis` imports in `apps/cli` |
| CI | Non-interactive golden outputs |

---

## 18. Future Expansion

- `jobs deploy` schedule-as-code.  
- Plugins.  
- Windows keychain.  
- Interactive TUI (careful — keep scriptable core).  
- Local full stack via Docker compose **as optional DX**, still API-mediated (not CLI→SQL).  

---

## 19. Implementation Order

1. Config + credentials store + `login/whoami`.  
2. `jobs jobs enqueue/list/get`.  
3. `jobs keys`.  
4. `jobs dev` cloud mode.  
5. Mock mode.  
6. Queues/workers/logs.  
7. Schedules when API ready.  
8. `deploy` Growth.  
9. Phase 8 fleshes every flag/exit code.  

---

## 20. Review Checklist

- [x] ADR-CLI-001 `jobs` binary selected  
- [x] ADR-CLI-002 thin API/SDK client; no DB  
- [x] ADR-CLI-003 keychain + secure fallback  
- [x] ADR-CLI-004 `jobs dev` cloud/mock modes  
- [x] ADR-CLI-005 offline/mock honesty  
- [x] Command surface maps to Phase 8 README  
- [x] PC-01 teaching preserved  
- [x] Mermaid diagrams present  
- [x] Folder structure under `apps/cli`  
- [x] Security token rules clear  
- [x] Documentation only; Phase 8 owns flag-level detail  

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-CLI-001 | Primary binary `jobs` |
| ADR-CLI-002 | Thin client over `/v1` + SDK |
| ADR-CLI-003 | OS keychain preferred for tokens |
| ADR-CLI-004 | `jobs dev` local handlers + cloud/mock claim |
| ADR-CLI-005 | Explicit mock/offline; no fake durability |

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Enqueue via CLI teaches same metaphor |
| Phase 8 README | Command list source |
| P2-10 | SDK dependency; shared HTTP |
| P2-08 | WorkerManager used by `jobs dev` |
| Phase 1 folders | `apps/cli` |
| Phase 0 MVP | DX surface; docs quickstart path |
