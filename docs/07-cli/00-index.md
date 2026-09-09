# P8-00 — Phase 8 CLI Index & Catalog

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P8-00` |
| **Phase** | 8 — CLI |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md), [`JOBINN-P7-06`](../06-sdk/06-authentication.md), [`JOBINN-P7-04`](../06-sdk/04-error-handling.md), [`JOBINN-P1-06`](../01-engineering/06-error-handling-standards.md), [`JOBINN-P1-09`](../01-engineering/09-api-standards.md), [`JOBINN-P1-02`](../01-engineering/02-naming-conventions.md), [`JOBINN-P1-03`](../01-engineering/03-folder-structures.md), Phase 4 `/v1` APIs (auth, queue-service, worker-runtime, api-keys), Phase 0 **PC-01**, [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) |
| **Blocks** | Phase 9 packaging notes that assume CLI install surface; Phase 12 CLI implementation prompts |
| **Rule** | **Documentation only.** CLI usage examples in markdown are contracts — not binary source trees under `apps/cli/`. |

---

## 1. Purpose

This index is the **catalog of truth** for Jobinn Phase 8 CLI documentation. It freezes how the terminal DX delivers the same mental model as the SDK:

```text
await jobs.enqueue(...)
```

…via a **thin client** binary whose primary name is **`jobs`**, with **`jobinn`** as an optional alias. The CLI never opens Postgres or Redis, never embeds control-plane business logic, and never invents a second API. It consumes versioned public HTTP `/v1` and `@jobinn/sdk` (Node) exactly as [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md) requires.

Without this catalog, Phase 12 invents binary names, ships a fat CLI with broker drivers, invents exit codes ad hoc, or treats `jobs deploy` as MVP when the product scope says otherwise.

**Documentation only.** Snippets labeled as usage examples are normative UX contracts for Phase 12. Folder trees describe intended layouts after Phase 12 — they are not source trees to create in this phase.

Parent gate: [`README.md`](./README.md). Authorization date: **2026-09-09**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P8-G1 | Catalog every Phase 8 CLI doc with ownership and exit criteria | This index + linked docs |
| P8-G2 | Freeze binary ADR: primary `jobs`, alias `jobinn` | ADR-P8-BIN + P2-11 ADR-CLI-001 |
| P8-G3 | Freeze exit code taxonomy mapped to `JOBINN-*` | [`02-exit-codes.md`](./02-exit-codes.md) |
| P8-G4 | Fully specify `jobs init` + `jobs dev` (cloud + mock) | [`05-init-and-dev.md`](./05-init-and-dev.md) |
| P8-G5 | Auth/config/dashboard/deploy command groups with flags, examples, errors, exit codes | Docs 03–06 |
| P8-G6 | Cite P2-11, P7 auth/errors, P4 APIs, P1 standards — no redefinition | Traceability § |
| P8-G7 | CI-friendly non-interactive modes everywhere interactive UX exists | Global flags + per-command |
| P8-G8 | Exit criteria unblock Phase 12 CLI prompts | Checklist green |

---

## 3. Scope

### 3.1 In scope (this phase — documentation)

| Area | Deliverable |
|------|-------------|
| Phase catalog & exit criteria | This document |
| CLI architecture (config, profiles, output, install) | [`01-cli-architecture.md`](./01-cli-architecture.md) |
| Exit code taxonomy | [`02-exit-codes.md`](./02-exit-codes.md) |
| Auth commands | [`03-auth-commands.md`](./03-auth-commands.md) |
| Config commands | [`04-config-commands.md`](./04-config-commands.md) |
| Init + local/dev loop | [`05-init-and-dev.md`](./05-init-and-dev.md) |
| Deploy + dashboard | [`06-deploy-dashboard.md`](./06-deploy-dashboard.md) |

### 3.2 Explicitly deferred to later Phase 8 docs (same folder, not this wave)

| Command group | Why deferred |
|---------------|--------------|
| `jobs jobs *` (enqueue/list/get/cancel/replay) | Resource depth; follows same exit/output rules once architecture frozen |
| `jobs queues *`, `jobs workers *`, `jobs schedule *` | Bind to P4 APIs after auth/dev loop |
| `jobs keys *`, `jobs logs`, `jobs orgs` | Credential/ops surfaces after config resolution |

Those groups **must** reuse exit codes, output formats, and config precedence from this wave. They must not invent parallel conventions.

### 3.3 Explicitly out of scope

| Topic | Why |
|-------|-----|
| Publishable `apps/cli` source trees | Phase 12 only |
| Direct DB/broker access from CLI | Forbidden ([`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md) ADR-CLI-002) |
| Plugin marketplace / TUI shell | Future Expansion |
| Windows keychain as MVP gate | macOS/Linux P0; Windows P1 per P2-11 |
| Replacing OpenAPI as SoT | CLI adds no new public product API (optional Growth `GET /v1/cli/version-check` only) |

### 3.4 Documentation-only constraint

No npm publishes of `@jobinn/cli`. No binary builds. Markdown may show `jobs …` invocations and TypeScript **interface sketches** marked **DOCUMENTATION ONLY**.

---

## 4. Requirements

### 4.1 Functional (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P8-00-01 | Every major doc includes mandatory sections from [`../README.md`](../README.md) Document Template | P0 |
| FR-P8-00-02 | Every decision includes alternatives + tradeoffs + selected rationale | P0 |
| FR-P8-00-03 | Cite P2-11, P7-06/P7-04, P1-06/09/02/03, P4 auth + worker-runtime + queue-service as needed | P0 |
| FR-P8-00-04 | Binary primary name is `jobs`; `jobinn` is alias only | P0 |
| FR-P8-00-05 | Exit taxonomy frozen and mapped to `JOBINN-*` | P0 |
| FR-P8-00-06 | Per-command docs include Syntax, Flags, Examples, Errors, Exit codes, UX notes, Security (token), Testing | P0 |
| FR-P8-00-07 | `jobs deploy` MVP vs Growth decision explicit (ADR) | P0 |
| FR-P8-00-08 | PC-01 teaching preserved in help copy and enqueue-adjacent UX | P0 |

### 4.2 Non-functional (CLI product)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P8-00-01 | Thin client: behavior changes require server + OpenAPI / SDK | P2-11 CLI-G1 |
| NFR-P8-00-02 | Tokens in OS keychain preferred; never log secrets | P2-11 CLI-G3, P7-06 |
| NFR-P8-00-03 | Stable exit codes for CI scripting | [`02-exit-codes.md`](./02-exit-codes.md) |
| NFR-P8-00-04 | Boundary lint: no `pg` / `ioredis` in `apps/cli` | P2-11 CLI-G5 |

---

## 5. Architecture (Phase 8 documentation system)

Phase 8 docs form a layered DX specification that maps onto P2-11 + `/v1`:

```mermaid
flowchart TB
  subgraph P8["Phase 8 docs"]
    IDX[00-index]
    ARCH[01-architecture]
    EXIT[02-exit-codes]
    AUTH[03-auth]
    CFG[04-config]
    DEV[05-init-dev]
    DEP[06-deploy-dashboard]
  end

  subgraph Prior["Prior approved"]
    P211[P2-11 CLI Boundary]
    P7A[P7-06 Auth]
    P7E[P7-04 Errors]
    P4[P4 /v1 APIs]
    P1[P1 standards]
  end

  P211 --> IDX
  P7A --> AUTH
  P7E --> EXIT
  P4 --> AUTH
  P1 --> EXIT
  IDX --> ARCH --> EXIT
  ARCH --> AUTH
  ARCH --> CFG
  ARCH --> DEV
  ARCH --> DEP
```

**Decision ADR-P8-BIN — Primary binary name `jobs` (alias `jobinn`)**

Reaffirms and operationalizes [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md) ADR-CLI-001 for Phase 8 packaging and docs.

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Primary `jobinn` only | Clear brand; fewer PATH collisions | Breaks PC-01 noun; longer typing; diverges from P2-11 | Reject as primary |
| B. **Primary `jobs`, alias `jobinn`** | Matches `jobs.enqueue` metaphor; brand recoverable via alias | Possible collision with other `jobs` tools on PATH | **Select** |
| C. Primary `jn` | Short | Cryptic; poor discoverability; fails teaching | Reject |
| D. Dual equal primaries | Marketing flexibility | Docs/scripts bifurcate; support confusion | Reject |

**Tradeoffs accepted:** document PATH collision remediation (`npm i -g @jobinn/cli` installs `jobs` + `jobinn`); help banner shows both; CI examples prefer `jobs`. Package name remains `@jobinn/cli` (npm), not `jobs` (too generic on registry).

**Decision ADR-P8-CLIENT — Thin client over `/v1` + `@jobinn/sdk`**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. CLI embeds Redis claim loop | Low latency local | Second control plane; security; violates P2-11 | Reject |
| B. **CLI → SDK + OpenAPI HTTP** | One SoT; reuse WorkerManager | Network or mock required | **Select** |
| C. CLI shells out to `curl` only | Zero deps | Poor UX; no typed errors; duplicates SDK | Reject |

---

## 6. Folder Structure (documentation + intended package)

### 6.1 Docs tree (this phase)

```text
docs/07-cli/
├── README.md                 # Phase gate
├── 00-index.md               # This catalog
├── 01-cli-architecture.md
├── 02-exit-codes.md
├── 03-auth-commands.md
├── 04-config-commands.md
├── 05-init-and-dev.md
└── 06-deploy-dashboard.md
```

### 6.2 Intended package layout (Phase 12 — not created now)

Cite [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md) §6 and [`JOBINN-P1-03`](../01-engineering/03-folder-structures.md) §9.7:

```text
apps/cli/
├── package.json              # bin: { "jobs": "...", "jobinn": "..." }
├── src/
│   ├── main.ts
│   ├── composition-root.ts
│   ├── config/
│   ├── commands/
│   ├── mock/
│   └── ui/
└── tests/
```

Depends on `@jobinn/sdk`. **No** `infra-*`, **no** `pg`, **no** Redis clients.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  User[Developer / CI]
  User --> Bin[jobs | jobinn alias]
  Bin --> Router[Command Router]
  Router --> Global[Global flags + Printer]
  Router --> Auth[login/logout/whoami]
  Router --> Config[config get/set/list]
  Router --> InitDev[init / dev]
  Router --> Meta[dashboard / deploy]
  Auth --> Cred[CredentialsStore]
  Config --> Resolve[ConfigResolver]
  InitDev --> WM[SDK WorkerManager]
  Meta --> Browser[OS open URL]
  Resolve --> SDK[JobinnClient]
  Cred --> SDK
  SDK --> HTTP["/v1 OpenAPI"]
```

---

## 8. Data Flow (catalog-level)

```text
argv + env + profiles
  → resolve CliContext (config, credentials, output mode)
  → dispatch command
  → SDK / HTTP / local mock / OS browser
  → map result | Problem+JSON → exit code + stdout/stderr
```

Detailed flows live in architecture and per-command docs.

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant Dev
  participant CLI as jobs
  participant SDK as @jobinn/sdk
  participant API as /v1
  Dev->>CLI: jobs whoami --json
  CLI->>CLI: resolve config + credentials
  CLI->>SDK: createJobinn(...)
  SDK->>API: GET /v1/me (or auth session)
  API-->>SDK: principal
  SDK-->>CLI: typed result
  CLI-->>Dev: JSON + exit 0
```

---

## 10. Mermaid — Document reading order

```mermaid
flowchart LR
  A[00-index] --> B[01-architecture]
  B --> C[02-exit-codes]
  C --> D[03-auth]
  D --> E[04-config]
  E --> F[05-init-dev]
  F --> G[06-deploy-dashboard]
```

**Reading order (normative for implementers):**

1. This index (binary ADR + catalog)  
2. Architecture (config, profiles, output, install)  
3. Exit codes (freeze before command implementations)  
4. Auth → Config → Init/Dev → Deploy/Dashboard  

---

## 11. Database

**N/A** for CLI product data plane. Local stores only:

| Store | Purpose |
|-------|---------|
| OS keychain / secure credentials file | Tokens, API keys |
| `~/.config/jobinn/config.json` | Profiles, defaults |
| `./.jobinn/config.json` | Project-local non-secret context |
| In-process mock memory | `jobs dev --mode=mock` only |

No Postgres. No Redis. Cite P2-11 §11.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY — Phase 12 contracts

interface CliContext {
  config: ResolvedConfig;
  client: JobinnClient; // @jobinn/sdk
  output: Printer;
  profile: string;
  offline: boolean;
}

interface CommandModule {
  name: string;
  description: string;
  run(argv: string[], ctx: CliContext): Promise<number>; // exit code
}
```

Full resolver and printer interfaces: [`01-cli-architecture.md`](./01-cli-architecture.md).

---

## 13. API Design (commands as API)

CLI **public API** is the command surface, not new HTTP resources.

| Command group | Doc | MVP? |
|---------------|-----|------|
| Global flags / install / config resolution | 01 | Yes |
| Exit codes | 02 | Yes |
| `login` / `logout` / `whoami` | 03 | Yes |
| `config get/set/list` | 04 | Yes |
| `init` / `dev` | 05 | Yes |
| `dashboard` | 06 | Yes |
| `deploy` | 06 | **Deferred Growth** (ADR-P8-DEPLOY) |

HTTP calls remain Phase 4 `/v1` (+ optional Growth version-check). Device-code login endpoints used by CLI are specified in [`03-auth-commands.md`](./03-auth-commands.md) as **CLI-required Auth API surface** that Phase 4 must expose or extend — CLI does not invent a parallel auth protocol.

---

## 14. Events

**N/A** for CLI emission of platform integration events. CLI may *consume* SSE/log-follow APIs for future `jobs logs --follow` (not this wave). Cite P2-11 §14.

---

## 15. Security

| Control | Rule |
|---------|------|
| Tokens | Keychain preferred; file fallback `0600`; never commit |
| Flags | `--api-key` warns; prefer env `JOBINN_API_KEY` in CI (P7-06) |
| Logging | Redact Bearer and `jk_`/`jw_` prefixes in stderr |
| Mock | Banner: not production durable |
| Supply chain | Signed npm; pinned CLI version in CI |

---

## 16. Performance

- Default table output may use spinners; `--json` / `--quiet` skip animation  
- Reuse SDK HTTP keepalive in `jobs dev`  
- Lazy-load Growth `deploy` module  

---

## 17. Testing (phase-level)

| Layer | Focus |
|-------|-------|
| Unit | Config precedence, exit mapping, argv parsing |
| Integration | Commands against mock `/v1` |
| Boundary lint | No DB/broker imports |
| Golden | Non-interactive `--json` stdout fixtures |
| Manual | Device login + keychain on macOS/Linux |

---

## 18. Future Expansion

- Remaining resource command docs (`jobs jobs`, queues, workers, …)  
- Windows credential store  
- Plugins; interactive TUI (keep scriptable core)  
- `jobs deploy` Growth declarative sync  
- Optional local Docker compose **API-mediated** DX  

---

## 19. Implementation Order (Phase 12 binding)

1. Scaffold `@jobinn/cli` with `jobs` + `jobinn` bins, global flags, Printer  
2. ConfigResolver + CredentialsStore  
3. Exit code mapper from SDK errors  
4. `login` / `logout` / `whoami`  
5. `config get/set/list`  
6. `init`  
7. `dev` cloud mode → mock mode  
8. `dashboard`  
9. Stub `deploy` with clear “Growth / not in MVP” message (exit usage or deferred code)  
10. Later docs: resource commands  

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
- [x] ADR-P8-BIN: primary `jobs`, alias `jobinn`  
- [x] ADR-P8-CLIENT: thin `/v1` + SDK; no DB  
- [x] Exit taxonomy frozen in `02-exit-codes.md`  
- [x] `jobs dev` cloud + mock fully specified  
- [x] `jobs deploy` MVP deferral ADR accepted  
- [x] Authorized date **2026-09-09** recorded  

---

## 21. Catalog table

| Doc ID | File | Owner focus | Exit criteria slice |
|--------|------|-------------|---------------------|
| JOBINN-P8-00 | `00-index.md` | Catalog + binary ADR | Reading order + phase exit |
| JOBINN-P8-01 | `01-cli-architecture.md` | Config, profiles, output, install | Precedence + formats frozen |
| JOBINN-P8-02 | `02-exit-codes.md` | Exit ↔ `JOBINN-*` | Taxonomy immutable for MVP |
| JOBINN-P8-03 | `03-auth-commands.md` | login/logout/whoami | Device + API-key paths |
| JOBINN-P8-04 | `04-config-commands.md` | config + env precedence | Profiles documented |
| JOBINN-P8-05 | `05-init-and-dev.md` | init + dev loop | TTFV local loop |
| JOBINN-P8-06 | `06-deploy-dashboard.md` | deploy ADR + dashboard | Open URL + defer deploy |

---

## 22. Phase exit criteria

Phase 8 **this wave** is complete when:

- [x] All docs 00–06 exist with required template sections  
- [x] Binary ADR documented with tradeoffs  
- [x] Exit codes frozen and mapped to P1 `JOBINN-*`  
- [x] Auth, config, init, dev, dashboard specified at flag/example/error level  
- [x] `jobs deploy` explicitly MVP-deferred with ADR  
- [x] CI non-interactive patterns documented  
- [x] No contradiction with P2-11 / P7-06 / P4 APIs  
- [x] Principal Architect / Staff DX review checklist green  

**Then:** remaining command-group docs may proceed; Phase 12 CLI prompts may reference these docs.

---

## 23. Traceability

| Source | Citation |
|--------|----------|
| P2-11 | Boundary, binary, thin client, `jobs dev`, token storage |
| P7-06 | `JOBINN_API_KEY` / base URL / project ID / redaction |
| P7-04 | Typed errors → exit mapping input |
| P1-06 | `JOBINN-*` registry |
| P1-09 | Problem+JSON, `/v1` |
| P1-02 / P1-03 | Naming, `apps/cli` |
| PC-01 | Enqueue metaphor; CLI teaches same noun |
| P0 MVP | Local DX loop priority; deploy not MVP-critical |

---

## 24. Cross-wave conventions (binding on later CLI docs)

Any subsequent Phase 8 command doc (`07-jobs-commands`, queues, workers, logs, …) **must**:

1. Use exit codes from [`02-exit-codes.md`](./02-exit-codes.md) without remapping.  
2. Inherit global flags from [`01-cli-architecture.md`](./01-cli-architecture.md).  
3. Resolve config via the same precedence stack.  
4. Call `/v1` only through `@jobinn/sdk` (or shared OpenAPI types) — no parallel HTTP client.  
5. Include per-command Syntax, Flags, Examples, Errors, Exit codes, UX notes, Security (token), Testing.  
6. Preserve PC-01 teaching wherever enqueue appears.  
7. Stay documentation-only until Phase 12.

### 24.1 Relationship to parallel resource docs

If sibling files `07-*.md` … `11-*.md` exist in this folder from a concurrent documentation wave, they are **additive** command catalogs. This index’s “deferred” note (§3.2) means “not required to close *this* architecture wave’s exit criteria,” not “forbidden.” Architecture + exit + auth/config/dev/deploy remain the gate for Phase 8 thin-client correctness.

### 24.2 Quality bar

Comparable CLIs: GitHub `gh`, Vercel CLI, Stripe CLI — thin, scriptable, keychain-aware, JSON-friendly. Jobinn additionally teaches `jobs.enqueue` as the product noun.

### 24.3 Authorization record

| Gate | Date | Result |
|------|------|--------|
| Phase 8 documentation start | 2026-09-09 | **Authorized** |
| Docs 00–06 this wave | 2026-09-09 | Written for review |
| Principal Architect sign-off | TBD | Checklist in each doc |

Until sign-off, Phase 12 must not generate `apps/cli` source. Snippets in these docs are contracts only.

### 24.4 Non-goals reminder

The CLI will not: ship a second job engine; open SQL tunnels “for debugging”; store production secrets in git; treat mock mode as multi-tenant safe; or remap exit codes per command whim.

### 24.5 Document size & depth expectation

Architecture-class docs in this phase (index, architecture, exit codes) target roughly three to five thousand words of implementable detail—not marketing fluff. Command-group docs target roughly twenty-five hundred to four thousand words including flag matrices and examples. Reviewers should reject “summary-only” stubs that omit ADRs, mermaid, or exit mapping.

Reading time for a Staff engineer should be enough to implement without inventing argv semantics. If a question remains (“where do tokens live?” / “what is exit 6?”), the owning doc failed its Purpose section.

---

## 25. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P8-BIN | Primary binary `jobs`; alias `jobinn`; package `@jobinn/cli` |
| ADR-P8-CLIENT | Thin client over `/v1` + `@jobinn/sdk`; no DB/broker |
| ADR-P8-DEPLOY | `jobs deploy` deferred to Growth (see doc 06) |

**End of JOBINN-P8-00**
