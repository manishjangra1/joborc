# P8-01 — CLI Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P8-01` |
| **Phase** | 8 — CLI |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md), [`JOBORC-P7-06`](../06-sdk/06-authentication.md), [`JOBORC-P7-01`](../06-sdk/01-sdk-architecture.md), [`JOBORC-P1-03`](../01-engineering/03-folder-structures.md), [`JOBORC-P1-09`](../01-engineering/09-api-standards.md), [`JOBORC-P1-10`](../01-engineering/10-security-standards.md) |
| **Blocks** | All Phase 8 command docs; Phase 12 CLI scaffolding |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document freezes the **runtime architecture** of the JobOrc CLI: how configuration resolves, how **profiles** work, how **output formats** (table / json / quiet) behave, which **global flags** every command inherits, and how the binary is **installed**. It expands [`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md) from boundary policy into implementable DX contracts without inventing a second control plane.

The CLI exists so a developer can authenticate, point at a project, run `jobs dev`, and teach the same PC-01 metaphor as `await jobs.enqueue(...)`. Architecture must make thinness structural: presentation and argv parsing live in the CLI; HTTP and worker loops live in `@joborc/sdk`; durability and retries live on the server.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ARCH-G1 | One deterministic config resolution order | Precedence table + tests |
| ARCH-G2 | Profiles for multi-account / multi-env DX | `--profile` + named stores |
| ARCH-G3 | Scriptable output: table default, json, quiet | Printer contract |
| ARCH-G4 | Global flags consistent across commands | Flag matrix |
| ARCH-G5 | Install paths for npm + future Homebrew | Install section |
| ARCH-G6 | Alias `joborc` behaves identically to `jobs` | Same entrypoint |
| ARCH-G7 | Fail closed on missing auth for network commands | Exit 3 |
| ARCH-G8 | Replaceable CredentialsStore / Http transport via SDK | DI in composition root |

---

## 3. Scope

### 3.1 In scope

Config files, env vars, profiles, credentials storage integration points, output modes, global flags, install/distribution (docs-level), composition root, printer, version/help UX, telemetry opt-in stub.

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Per-command flag matrices | Docs 03–06 (+ later resource docs) |
| Exit code numeric taxonomy | [`02-exit-codes.md`](./02-exit-codes.md) |
| Device OAuth step detail | [`03-auth-commands.md`](./03-auth-commands.md) |
| `jobs dev` worker loop detail | [`05-init-and-dev.md`](./05-init-and-dev.md) |
| OS package formula internals | Phase 9 DevOps |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ARCH-01 | Resolve config per ADR-P8-CFG precedence | P0 |
| FR-ARCH-02 | Support named profiles (`default` + user-defined) | P0 |
| FR-ARCH-03 | Output modes: `table` (default TTY), `json`, `quiet` | P0 |
| FR-ARCH-04 | Global flags listed in §13 apply to all commands unless documented exception | P0 |
| FR-ARCH-05 | `joborc` argv entry invokes same `main` as `jobs` | P0 |
| FR-ARCH-06 | Create `JobOrcClient` via `@joborc/sdk` `createJobOrc` | P0 |
| FR-ARCH-07 | Never write secrets into project config JSON | P0 |
| FR-ARCH-08 | `--help` / `-h` and `--version` / `-V` work before network | P0 |
| FR-ARCH-09 | Color auto-detect; `--no-color` / `NO_COLOR` respected | P0 |
| FR-ARCH-10 | Non-interactive: no prompts when stdin not TTY or `--yes` / CI env | P0 |

### 4.2 Non-functional

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-ARCH-01 | Cold start help < 200 ms on reference laptop (best-effort) | P1 |
| NFR-ARCH-02 | No `pg` / Redis imports | P0 |
| NFR-ARCH-03 | Credentials file mode `0600` if file fallback used | P0 |
| NFR-ARCH-04 | JSON output is newline-delimited object(s) suitable for `jq` | P0 |

---

## 5. Architecture

### 5.1 Layered runtime

```mermaid
flowchart TB
  subgraph Presentation
    Argv[Argv Parser]
    Print[Printer]
  end
  subgraph Application
    Router[Command Router]
    Cmds[Command Handlers]
  end
  subgraph Infrastructure
    Cfg[ConfigResolver]
    Cred[CredentialsStore]
    SDK[JobOrcClient / WorkerManager]
    Mock[MockApi]
    OS[Browser / FS / Keychain]
  end
  Argv --> Router --> Cmds
  Cmds --> Cfg
  Cmds --> Cred
  Cmds --> SDK
  Cmds --> Mock
  Cmds --> OS
  Cmds --> Print
  SDK --> HTTP["HTTPS /v1"]
```

**Decision ADR-P8-CFG — Config precedence (highest wins)**

Aligns with P2-11 §5.3 and P7-06 config-over-env pattern, extended for CLI files and profiles.

| Priority | Source | Examples |
|----------|--------|----------|
| 1 (highest) | CLI flags | `--project`, `--api-key`, `--base-url`, `--profile` |
| 2 | Process environment | `JOBORC_API_KEY`, `JOBORC_PROJECT_ID`, `JOBORC_BASE_URL`, `JOBORC_PROFILE` |
| 3 | Project local file | `./.joborc/config.json` |
| 4 | User profile store | `~/.config/joborc/config.json` → selected profile |
| 5 (lowest) | Built-in defaults | `baseUrl` docs default for **CLI interactive** only; see ADR-P8-BASE |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Env always wins over flags | 12-factor purity | Breaks one-off `--project` overrides | Reject |
| B. **Flags > env > project > user > defaults** | Familiar (AWS/gh/vercel CLIs) | Must document carefully | **Select** |
| C. Project file wins over env | Repo-centric | Breaks CI secrets-in-env | Reject |

**Decision ADR-P8-BASE — CLI may default `baseUrl` for interactive DX; SDK library must not**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. CLI also requires explicit base URL always | Consistent with P7-06 library | Hurts TTFV for humans | Reject for interactive |
| B. **CLI default `https://api.joborc.dev` when unset** | Fast start | Wrong-env risk | **Select** with `--base-url` / env override + print active host on `whoami` |
| C. Prompt for base URL every login | Safe | Annoying | Reject |

CI **should** set `JOBORC_BASE_URL` explicitly. `--json` scripts should not rely on silent defaults without documenting the host in runbooks.

**Decision ADR-P8-OUT — Output formats**

| Mode | When | Stdout | Stderr |
|------|------|--------|--------|
| `table` | Default if TTY and not `--json`/`--quiet` | Human tables / keys | Progress, warnings |
| `json` | `--json` or `JOBORC_OUTPUT=json` | Single JSON value (or NDJSON for streams) | Diagnostics only |
| `quiet` | `--quiet` / `-q` | Success identifiers only (e.g. job id) or empty | Errors only |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Always JSON | Easy CI | Poor human DX | Reject sole |
| B. **table + json + quiet** | Covers humans + scripts | Three paths to test | **Select** |
| C. YAML output | Some ops prefer | Extra parser surface | Defer Growth |

**Decision ADR-P8-PROFILE — Named profiles**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Single global config only | Simple | Multi-env pain | Reject |
| B. **Named profiles in user config** | Staging/prod/personal | Slight complexity | **Select** |
| C. Direnv-only | Flexible | Not portable Windows; undocumented | Complement, not replace |

Profile selects which credentials keychain account and which default `projectId` / `baseUrl` apply **before** env/flags override.

---

## 6. Folder Structure

```text
apps/cli/                          # Phase 12 — DOCUMENTATION ONLY layout
├── package.json                   # name: @joborc/cli
│                                  # bin: { "jobs": "dist/main.js", "joborc": "dist/main.js" }
├── src/
│   ├── main.ts                    # entry; process.exit(code)
│   ├── composition-root.ts        # wire ConfigResolver, CredentialsStore, SDK
│   ├── argv/
│   │   ├── global-flags.ts
│   │   └── parse.ts
│   ├── config/
│   │   ├── load-config.ts
│   │   ├── paths.ts               # XDG ~/.config/joborc, ./.joborc
│   │   ├── profiles.ts
│   │   └── credentials-store.ts   # keychain + file fallback
│   ├── output/
│   │   ├── printer.ts
│   │   ├── table.ts
│   │   └── json.ts
│   ├── errors/
│   │   └── map-exit-code.ts       # see 02-exit-codes
│   ├── commands/
│   │   ├── login.ts
│   │   ├── logout.ts
│   │   ├── whoami.ts
│   │   ├── config.ts
│   │   ├── init.ts
│   │   ├── dev.ts
│   │   ├── dashboard.ts
│   │   └── deploy.ts
│   ├── mock/
│   │   └── mock-api.ts
│   └── ui/
│       └── themes.ts              # color tokens; no business logic
└── tests/
    ├── config-precedence.test.ts
    ├── printer.test.ts
    └── boundary-imports.test.ts
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Main[main.ts] --> Parse[parseArgv]
  Parse --> Root[compositionRoot]
  Root --> Ctx[CliContext]
  Ctx --> Resolver[ConfigResolver]
  Ctx --> Store[CredentialsStore]
  Ctx --> Client[JobOrcClient]
  Ctx --> Printer
  Main --> Router
  Router --> Handler[Command.run]
  Handler --> Ctx
  Handler --> ExitMap[mapExitCode]
```

Composition root injects:

- `CredentialsStore` (keychain preferred per P2-11 ADR-CLI-003)  
- `ConfigResolver`  
- Factory `createClient(resolved): JobOrcClient`  
- `Printer` bound to stdout/stderr + mode  

Commands receive `CliContext`; they must not construct raw `fetch` except through SDK (mock mode may inject mock transport).

---

## 8. Data Flow

### 8.1 Config resolution algorithm

```text
profileName = flag --profile
           ?? env JOBORC_PROFILE
           ?? userConfig.currentProfile
           ?? "default"

userProfile = userConfig.profiles[profileName] ?? {}
projectFile = readOptional("./.joborc/config.json")

resolved.baseUrl =
  flag --base-url
  ?? env JOBORC_BASE_URL
  ?? projectFile.baseUrl
  ?? userProfile.baseUrl
  ?? DEFAULT_API_BASE   # CLI only

resolved.projectId =
  flag --project / --project-id
  ?? env JOBORC_PROJECT_ID
  ?? projectFile.projectId
  ?? userProfile.projectId
  ?? null

resolved.apiKey =
  flag --api-key
  ?? env JOBORC_API_KEY
  ?? credentialsStore.get(profileName).apiKey
  ?? null

resolved.accessToken =
  credentialsStore.get(profileName).accessToken  # from device login
  # flags/env do not take session tokens in MVP (avoid accidental leak in shell history)
```

**Auth header selection:** if `apiKey` present, use Bearer API key (P7-06). Else if `accessToken` present, use Bearer session token from device login. Else network commands fail with exit **3**.

### 8.2 Output selection

```text
if --quiet: mode = quiet
else if --json or JOBORC_OUTPUT=json: mode = json
else if stdout is TTY: mode = table
else: mode = json   # ADR-P8-PIPE — non-TTY defaults to json for script safety
```

**Decision ADR-P8-PIPE — Non-TTY defaults to JSON**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Always table | Pretty pipes | Breaks `jq` | Reject |
| B. **Non-TTY → json** | CI-safe | Surprising for `jobs whoami \| less` | **Select**; document `--output table` override |
| C. Require explicit always | Clear | Verbose | Reject |

---

## 9. Sequence Diagrams

### 9.1 Typical networked command

```mermaid
sequenceDiagram
  participant U as User
  participant CLI
  participant Cfg as ConfigResolver
  participant Cred as CredentialsStore
  participant SDK
  participant API as /v1
  U->>CLI: jobs whoami --json
  CLI->>Cfg: resolve(argv, env, files)
  CLI->>Cred: get(profile)
  CLI->>SDK: createJobOrc(config)
  CLI->>SDK: me.get() / equivalent
  SDK->>API: GET with Authorization
  API-->>SDK: 200 principal
  SDK-->>CLI: result
  CLI-->>U: stdout JSON + exit 0
```

### 9.2 Missing credentials

```mermaid
sequenceDiagram
  participant U
  participant CLI
  U->>CLI: jobs whoami
  CLI->>CLI: resolve → no apiKey/token
  CLI-->>U: stderr hint "jobs login" + exit 3
```

---

## 10. Mermaid — Profiles and files

```mermaid
flowchart LR
  subgraph UserHome["~/.config/joborc"]
    UC[config.json]
    CF[credentials via keychain id]
  end
  subgraph Project["./.joborc"]
    PC[config.json]
    GI[.gitignore template]
  end
  Flags --> Merge[ConfigResolver]
  Env --> Merge
  PC --> Merge
  UC --> Merge
  CF --> Merge
  Merge --> Ctx[CliContext]
```

### 10.1 Example user config shape (non-secret)

```json
{
  "version": 1,
  "currentProfile": "default",
  "profiles": {
    "default": {
      "baseUrl": "https://api.joborc.dev",
      "projectId": "proj_...",
      "dashboardUrl": "https://dashboard.joborc.dev"
    },
    "staging": {
      "baseUrl": "https://api.staging.joborc.dev",
      "projectId": "proj_..."
    }
  }
}
```

### 10.2 Example project config shape

```json
{
  "version": 1,
  "projectId": "proj_...",
  "defaultQueue": "default"
}
```

**Forbidden keys in committed project config:** `apiKey`, `accessToken`, `refreshToken`, `password`. `jobs init` must add `.joborc/credentials*` to `.gitignore`.

---

## 11. Database

**N/A.** Local filesystem + OS keychain only. Cite P2-11 §11.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY

type OutputMode = "table" | "json" | "quiet";

interface ResolvedConfig {
  profile: string;
  baseUrl: string;
  projectId: string | null;
  dashboardUrl: string;
  apiKey: string | null;
  accessToken: string | null;
  output: OutputMode;
  color: boolean;
  timeoutMs: number;
  insecureHttp: boolean; // default false; localhost exception
}

interface Credentials {
  apiKey?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string; // ISO
  tokenType: "api_key" | "session";
}

interface CredentialsStore {
  get(profile: string): Promise<Credentials | null>;
  set(profile: string, creds: Credentials): Promise<void>;
  delete(profile: string): Promise<void>;
}

interface Printer {
  mode: OutputMode;
  table(headers: string[], rows: string[][]): void;
  json(value: unknown): void;
  quiet(line?: string): void;
  success(message: string): void; // stderr or stdout depending on mode
  warn(message: string): void;
  error(message: string): void;   // stderr; never includes secrets
}

interface CliContext {
  config: ResolvedConfig;
  client: JobOrcClient | null; // null until credentials allow
  credentials: CredentialsStore;
  output: Printer;
  cwd: string;
  offline: boolean;
}

interface GlobalFlags {
  profile?: string;
  project?: string;
  baseUrl?: string;
  apiKey?: string;
  json?: boolean;
  quiet?: boolean;
  output?: OutputMode;
  yes?: boolean;
  noColor?: boolean;
  verbose?: boolean;
  offline?: boolean;
  help?: boolean;
  version?: boolean;
}
```

---

## 13. API Design — Global flags & install (commands as API)

### 13.1 Global flags

| Flag | Env / notes | Effect |
|------|-------------|--------|
| `--profile <name>` | `JOBORC_PROFILE` | Select profile |
| `--project <id>` | `JOBORC_PROJECT_ID` | Override project |
| `--base-url <url>` | `JOBORC_BASE_URL` | Override API origin |
| `--api-key <key>` | Prefer `JOBORC_API_KEY`; flag warns once | Override key (not persisted unless `login --api-key --store`) |
| `--json` | `JOBORC_OUTPUT=json` | JSON stdout |
| `--quiet` / `-q` | | Minimal stdout |
| `--output <table\|json\|quiet>` | | Explicit mode |
| `--yes` / `-y` | `CI=true` implies non-interactive | Skip confirms |
| `--no-color` | `NO_COLOR`, `FORCE_COLOR` | Disable ANSI |
| `--verbose` / `-v` | | Extra stderr diagnostics (redacted) |
| `--offline` | | Prefer mock/fixture paths where supported |
| `-h` / `--help` | | Help; exit 0 |
| `-V` / `--version` | | Version; exit 0 |

**Nested command help:** `jobs <command> --help`.

### 13.2 Install

| Channel | MVP | Notes |
|---------|-----|-------|
| `npm i -g @joborc/cli` | **Yes** | Installs `jobs` and `joborc` bins |
| `npx @joborc/cli` | Yes | No global install |
| Homebrew / apt | Growth / Phase 9 | Formulas must wrap same package |
| Standalone binary | Growth | Optional; still thin client |

**Version output example:**

```text
@joborc/cli/0.1.0 jobs
```

Alias:

```bash
joborc whoami   # identical to jobs whoami
```

### 13.3 Help teaching (PC-01)

Root help must include a short teaching block:

```text
North star (SDK):  await jobs.enqueue("email.send", payload)
CLI equivalent:    jobs jobs enqueue email.send --payload '{}'
```

Exact resource enqueue command ships in a later doc; architecture requires the teaching string exist from day one.

---

## 14. Events

**N/A** (no platform event emission). Optional Growth: anonymous version-check GET — not an event bus.

---

## 15. Security

| Topic | Control |
|-------|---------|
| Secret storage | Keychain preferred; file `~/.config/joborc/credentials.json` mode `0600` fallback |
| `--api-key` on argv | Print one-time warning: visible in `ps`; prefer env |
| Project config | Never secrets; `jobs init` gitignores credential paths |
| TLS | Require HTTPS except localhost / `--insecure` explicit (dangerous; exit warn) |
| Verbose logs | Redact tokens per P7-06 `redactSecrets` |
| Multi-tenant | `projectId` always sent when API requires; never cross-read by CLI |
| Update nag | HTTPS only; ignore failures |

---

## 16. Performance

- Lazy-require heavy modules (`dev`, future `deploy`) after argv route  
- Reuse single SDK client per process  
- Table rendering streaming for large lists (paginate via API)  
- Spinners disabled for `--json`/`--quiet`/non-TTY  

---

## 17. Testing

| Test | Assertion |
|------|-----------|
| Unit precedence | Flag beats env beats project beats user |
| Unit pipe | Non-TTY → json without `--json` |
| Unit alias | `joborc` entry same parser |
| Unit redaction | Printer never emits raw `jk_` full key |
| Integration | Against mock HTTP |
| Boundary | Import graph forbids `pg`, `ioredis`, `postgres` |
| Snapshot | `--help` teaching text includes enqueue |

---

## 18. Future Expansion

- `JOBORC_CONFIG` path override  
- Encrypted profile export/import  
- Plugin hooks after resolve  
- Windows Credential Manager  
- Shell completion (bash/zsh/fish) generated from command graph  

---

## 19. Implementation Order

1. `main` + global flag parse + Printer  
2. Config paths + precedence  
3. CredentialsStore (file fallback first, then keychain)  
4. SDK client factory  
5. `mapExitCode` wiring  
6. Commands in Phase 12 order from [`00-index.md`](./00-index.md)  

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
- [x] Precedence table matches P2-11 + P7-06  
- [x] Output modes table/json/quiet frozen  
- [x] Install documents `jobs` + `joborc` bins  
- [x] PC-01 teaching required in root help  

---

## 21. Worked examples (config + output)

### 21.1 Multi-profile laptop

Developer has personal and work JobOrc accounts:

```bash
jobs login --profile personal
jobs config set projectId proj_personal --global --profile personal

jobs login --profile work
jobs config set baseUrl https://api.joborc.dev --global --profile work
jobs config set projectId proj_work --global --profile work

jobs config set currentProfile work --global
jobs whoami
# uses work credentials + proj_work

JOBORC_PROFILE=personal jobs whoami
# one-off override without mutating currentProfile
```

### 21.2 CI job (non-interactive)

```bash
export JOBORC_API_KEY="jk_…"          # from secrets store
export JOBORC_BASE_URL="https://api.joborc.dev"
export JOBORC_PROJECT_ID="proj_…"
export JOBORC_OUTPUT=json

jobs whoami            # exit 0 or 3
jobs config list --effective --json | jq '.[] | select(.source=="env")'
```

No `jobs login` required. No keychain writes. Flags may still override for canary project:

```bash
jobs whoami --project proj_canary --json
```

### 21.3 Project-local defaults with env secret

```bash
cd ~/src/my-app
jobs init --yes
jobs config set projectId proj_app --local
# commit .joborc/config.json (non-secret) if team shares project id
# never commit API keys
export JOBORC_API_KEY=jk_…   # direnv / 1Password / shell
jobs dev
```

Effective `projectId` comes from local file; `apiKey` from env (precedence layer 2 beats empty store).

### 21.4 Output mode matrix

| Context | Recommended | Why |
|---------|-------------|-----|
| Human terminal | default table | Readable |
| `jobs … \| jq` | `--json` or non-TTY auto json | Parseable |
| Makefile capturing id | `--quiet` | Single token |
| Debug support | `--verbose` + table | Redacted diagnostics on stderr |

---

## 22. Failure modes & operability

| Failure | Detection | CLI behavior |
|---------|-----------|--------------|
| Keychain unavailable | OS error on store | Fall back to `0600` file; warn once |
| Corrupt user config JSON | Parse error | Exit 10; path printed; no partial merge |
| Clock skew device login | Token `expires_in` weird | Still poll; server authoritative |
| Mixed `--json` and `--quiet` | Argv | Exit 2 usage |
| Proxy / corporate TLS MITM | TLS fail | Exit 7; tip `NODE_EXTRA_CA_CERTS` in docs only — no insecure default |
| Stale alias `joborc` vs `jobs` versions | Two installs | Both bins must ship from same package version |

**Observability:** every networked command should print `requestId` on failure (from Problem+JSON). Success paths may include `X-Request-Id` in `--verbose` stderr only.

**Replaceability:** `CredentialsStore`, `Printer`, and HTTP transport (via SDK) are injectable at composition root for tests. Commands depend on interfaces, not concrete `keytar` calls.

---

## 23. Traceability

| Source | How this doc uses it |
|--------|----------------------|
| P2-11 §5.3 | Precedence baseline |
| P2-11 ADR-CLI-002/003 | Thin client; keychain |
| P7-06 | Env names; redaction; no browser keys |
| P7-01 | SDK client factory |
| P1-03 | `apps/cli` layout |
| P1-09 | `/v1` only |
| P1-10 | Secret handling |

---

## 24. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P8-CFG | Flags > env > project file > user profile > defaults |
| ADR-P8-BASE | CLI may default API base URL; SDK library must not silently |
| ADR-P8-OUT | table / json / quiet |
| ADR-P8-PIPE | Non-TTY defaults to json |
| ADR-P8-PROFILE | Named profiles in user config |

**End of JOBORC-P8-01**
