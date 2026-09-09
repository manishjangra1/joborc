# P8-04 — Config Commands (`config get` / `set` / `list`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P8-04` |
| **Phase** | 8 — CLI |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-cli-architecture.md`](./01-cli-architecture.md), [`02-exit-codes.md`](./02-exit-codes.md), [`03-auth-commands.md`](./03-auth-commands.md), [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md), [`JOBINN-P7-06`](../06-sdk/06-authentication.md), [`JOBINN-P1-02`](../01-engineering/02-naming-conventions.md) |
| **Blocks** | `jobs init` defaults; scripted profile switching |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document specifies **configuration inspection and mutation** via:

```text
jobs config get <key>
jobs config set <key> <value>
jobs config list
```

Config commands manage **non-secret** CLI context (base URL, project id, dashboard URL, current profile, output defaults) and explain **environment variable precedence** relative to files and flags. Secrets remain in CredentialsStore / env — never in `config set`.

Aligns with P2-11 CLI-FR-05 (project/org context) and P7-06 env names.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CFG-G1 | Get/set/list stable keys | Key registry §5 |
| CFG-G2 | Scope: user vs project vs profile | `--global` / `--local` |
| CFG-G3 | Refuse secret keys | Exit 2 + guidance |
| CFG-G4 | Show effective vs stored values | `list --effective` |
| CFG-G5 | Document env precedence with examples | §8 / §13 |
| CFG-G6 | JSON output for automation | `--json` |

---

## 3. Scope

### 3.1 In scope

`config get|set|list|unset` (unset optional alias), key registry, scopes, precedence education, validation, examples, errors, exits.

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Editing keychain secrets | `login` / `logout` |
| Server-side org settings | Dashboard / P4 orgs API |
| `jobinn.config.ts` handler map | [`05-init-and-dev.md`](./05-init-and-dev.md) |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-CFG-01 | Support get/set/list for registered keys | P0 |
| FR-CFG-02 | Default write scope: `--local` if `./.jobinn` exists or cwd project; else `--global` profile | P0 |
| FR-CFG-03 | Reject keys `apiKey`, `token`, `password`, etc. | P0 |
| FR-CFG-04 | `list --effective` shows resolved values + source layer | P0 |
| FR-CFG-05 | `config get` prints value only in quiet; table/json otherwise | P0 |
| FR-CFG-06 | Validate URLs and id formats | P0 |
| FR-CFG-07 | `config unset <key>` removes key from chosen scope | P1 |
| FR-CFG-08 | Document env vars mirroring keys | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  Cmd[jobs config *]
  Cmd --> Reg[KeyRegistry]
  Cmd --> Scope[ScopeResolver local|global|profile]
  Scope --> Local["./.jobinn/config.json"]
  Scope --> User["~/.config/jobinn/config.json"]
  Cmd --> Eff[Effective overlay: flags+env+files]
```

**Decision ADR-P8-CFGSCOPE — Local vs global writes**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Always global | Simple | Pollutes laptop when switching repos | Reject sole |
| B. Always local | Repo-centric | Fails outside project | Reject sole |
| C. **Prefer local when `.jobinn/` exists; else global profile** | Natural DX | Must document | **Select** |
| D. Require explicit always | Clear | Verbose | Allow flags override |

**Decision ADR-P8-CFGKEYS — Allowlist keys only**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Free-form JSON merge | Flexible | Typos become silent settings | Reject |
| B. **Allowlisted keys** | Safe; documentable | Less flexible | **Select** |
| C. Nested dotted arbitrary | Powerful | Validation hell | Reject MVP |

### 5.1 Key registry (normative)

| Key | Type | Stored in | Env mirror | Description |
|-----|------|-----------|------------|-------------|
| `baseUrl` | URL | user profile / local | `JOBINN_BASE_URL` | API origin |
| `projectId` | string | user profile / local | `JOBINN_PROJECT_ID` | Default project |
| `dashboardUrl` | URL | user profile / local | `JOBINN_DASHBOARD_URL` | For `jobs dashboard` |
| `defaultQueue` | string | local preferred | `JOBINN_DEFAULT_QUEUE` | Hint for enqueue/dev |
| `output` | enum | user profile | `JOBINN_OUTPUT` | `table`/`json`/`quiet` default |
| `currentProfile` | string | user config root only | `JOBINN_PROFILE` | Active profile name |
| `timeoutMs` | int | user profile | `JOBINN_TIMEOUT_MS` | HTTP timeout |

**Forbidden keys (always):** `apiKey`, `api_key`, `accessToken`, `refreshToken`, `token`, `password`, `secret`, `credentials`.

### 5.2 Env precedence (education)

Effective value for networked commands (from architecture):

1. Flag (`--project`, …)  
2. Env (`JOBINN_*`)  
3. Local `./.jobinn/config.json`  
4. User profile in `~/.config/jobinn/config.json`  
5. CLI defaults  

`jobs config set` only writes layers 3 or 4. It never changes process env or flags.

---

## 6. Folder Structure

```text
apps/cli/src/commands/config.ts
apps/cli/src/config/
  key-registry.ts
  mutate.ts
  effective.ts
```

---

## 7. Component Hierarchy

`config` router → `get` | `set` | `list` | `unset` → `KeyRegistry.validate` → `ConfigFiles.read/write` → `Printer`.

`list --effective` additionally runs full `ConfigResolver` (may read CredentialsStore only for authMethod hint — **not** secret values).

---

## 8. Data Flow

```text
config set projectId proj_abc --local
  → validate key + value
  → ensure ./.jobinn exists (create with mkdir if needed? ADR-P8-CFGDIR)
  → write JSON atomic replace
  → print confirmation

config get baseUrl --effective
  → resolve stack
  → print value (+ source if table)
```

**Decision ADR-P8-CFGDIR — `set --local` creates `.jobinn/` if missing**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fail if missing | Explicit init | Friction | Reject |
| B. **Create `.jobinn/` + gitignore stub** | Smooth | Surprising | **Select**; mention in output |
| C. Redirect to `jobs init` | Teaching | Blocks quick set | Tip only |

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant U
  participant CLI as jobs config
  participant FS as Config files
  U->>CLI: config set projectId proj_1 --local
  CLI->>CLI: validate allowlist
  CLI->>FS: atomic write .jobinn/config.json
  CLI-->>U: Set projectId (local)
```

```mermaid
sequenceDiagram
  participant U
  participant CLI
  U->>CLI: config list --effective --json
  CLI->>CLI: merge flags/env/files/defaults
  CLI-->>U: JSON array of {key,value,source}
```

---

## 10. Mermaid — Precedence example

```mermaid
flowchart TB
  subgraph Example["projectId resolution"]
    F["Flag --project proj_flag"]
    E["Env JOBINN_PROJECT_ID=proj_env"]
    L["Local file proj_local"]
    G["Global profile proj_global"]
  end
  F -->|wins| R[Resolved]
  E -.->|ignored if flag set| R
```

Concrete teaching example in docs/help:

```bash
export JOBINN_PROJECT_ID=proj_env
jobs config set projectId proj_file --local
jobs whoami --project proj_flag
# effective projectId = proj_flag
```

---

## 11. Database

**N/A.**

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY

type ConfigScope = "local" | "global";

type ConfigSource =
  | "flag"
  | "env"
  | "local"
  | "global"
  | "default"
  | "unset";

interface ConfigEntry {
  key: string;
  value: string | number | null;
  source: ConfigSource;
  scope?: ConfigScope;
}

interface KeyDefinition {
  key: string;
  type: "url" | "string" | "int" | "enum";
  enumValues?: string[];
  env?: string;
  allowLocal: boolean;
  allowGlobal: boolean;
}
```

---

## 13. API Design — Commands

### 13.1 `jobs config get`

#### Syntax

```text
jobs config get <key> [options]
```

#### Flags

| Flag | Description |
|------|-------------|
| `--effective` | Resolve through full stack (default **true** for get) |
| `--stored` | Read only from chosen file scope (no env/flags) |
| `--local` / `--global` | Scope for `--stored` |
| `--json` / `--quiet` | quiet → raw value only |
| Global | `--profile` |

#### Examples

```bash
jobs config get projectId
jobs config get baseUrl --stored --global
jobs config get output --json
jobs config get projectId --quiet
```

#### Errors

| Condition | Exit |
|-----------|------|
| Unknown key | 2 |
| Stored missing and `--stored` | 4 (not found) |
| Corrupt JSON file | 10 |

#### Exit codes

Success 0; usage 2; not found 4; config 10.

#### UX notes

Table mode for `--effective` shows Key / Value / Source. Quiet prints value suitable for shell capture:

```bash
PROJECT=$(jobs config get projectId --quiet)
```

#### Security (token)

If user asks `config get apiKey` → exit 2: “Secrets are not stored in config. Use jobs whoami / env.”

#### Testing

- Effective source labeling unit tests.  
- Quiet no trailing spaces.  

---

### 13.2 `jobs config set`

#### Syntax

```text
jobs config set <key> <value> [options]
```

#### Flags

| Flag | Description |
|------|-------------|
| `--local` | Write `./.jobinn/config.json` |
| `--global` | Write current profile in user config |
| `--json` | Machine confirmation |

#### Examples

```bash
jobs config set projectId proj_01ABC --local
jobs config set baseUrl https://api.jobinn.dev --global
jobs config set output json --global
jobs config set currentProfile staging --global
```

#### Errors

| Condition | Exit |
|-----------|------|
| Unknown / forbidden key | 2 |
| Invalid URL / enum | 2 |
| `currentProfile` with `--local` | 2 |
| FS permission | 1 or 10 |

#### Exit codes

0 success; 2 usage; 10 config FS.

#### UX notes

Print: `Set baseUrl = https://… (global profile: default)`.  
If creating `.jobinn/`, note gitignore ensured.

#### Security (token)

Reject secret-like keys; reject values matching `^(jk_|jw_|Bearer )` with warning tip to use `login`.

#### Testing

- Atomic write (temp + rename).  
- Forbidden key matrix.  
- URL validation.  

---

### 13.3 `jobs config list`

#### Syntax

```text
jobs config list [options]
```

#### Flags

| Flag | Description |
|------|-------------|
| `--effective` | Show resolved view (default) |
| `--stored` | Show file contents only |
| `--local` / `--global` | Filter stored scope |
| `--json` | Array of `ConfigEntry` |

#### Examples

```bash
jobs config list
jobs config list --effective --json
jobs config list --stored --global
```

#### Errors

Corrupt file → 10; else 0 even if empty.

#### Exit codes

0 / 2 / 10.

#### UX notes

Empty local config → friendly “No local config. Run jobs init or config set --local”.

#### Security (token)

List must never read-decrypt and display API keys. Optional row `authMethod` from store metadata only.

#### Testing

Snapshot effective list with env override.

---

### 13.4 `jobs config unset` (P1)

#### Syntax

```text
jobs config unset <key> [--local|--global]
```

Removes key from scope; exit 0 if already absent (idempotent). Unknown key → 2.

---

## 14. Events

**N/A.**

---

## 15. Security

- Allowlist only.  
- No secrets in files.  
- File modes: user config `0600` optional; project config may be `0644` but must be non-secret.  
- Path traversal: config paths fixed; no user-supplied file path in MVP.  

---

## 16. Performance

Config read is small JSON; cache per process in `CliContext`.

---

## 17. Testing

| Test | Expect |
|------|--------|
| set local creates directory | `.jobinn/config.json` |
| env overrides stored in `--effective` | source=`env` |
| forbidden key | exit 2 |
| get quiet | exact value |
| corrupt JSON | exit 10 |

---

## 18. Future Expansion

- `jobs config edit` opens `$EDITOR`  
- Import/export profile zip (secrets excluded)  
- Org-level recommended defaults from API  

---

## 19. Implementation Order

1. Key registry + file IO  
2. `list` / `get`  
3. `set` / `unset`  
4. `--effective` source attribution  
5. Wire help text for env mirrors  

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
- [x] Precedence matches architecture doc  
- [x] Secret keys rejected  
- [x] Per-command required sections present  

---

## 21. Env precedence deep dive

### 21.1 Full variable catalog

| Variable | Config key | Used by | Notes |
|----------|------------|---------|-------|
| `JOBINN_API_KEY` | *(secret; not a config key)* | All networked commands | P7-06; never `config set` |
| `JOBINN_BASE_URL` | `baseUrl` | SDK client | No trailing slash preference |
| `JOBINN_PROJECT_ID` | `projectId` | Most commands | |
| `JOBINN_DASHBOARD_URL` | `dashboardUrl` | `dashboard` | |
| `JOBINN_DEFAULT_QUEUE` | `defaultQueue` | enqueue/dev hints | |
| `JOBINN_OUTPUT` | `output` | Printer | `table`/`json`/`quiet` |
| `JOBINN_PROFILE` | `currentProfile` | Resolver | |
| `JOBINN_TIMEOUT_MS` | `timeoutMs` | HTTP | |
| `NO_COLOR` / `FORCE_COLOR` | — | Printer | Industry standard |
| `CI` | — | Implies non-interactive | Treat like `--yes` for prompts |

### 21.2 Layered example with annotations

Given:

```text
flag --project proj_flag
env JOBINN_PROJECT_ID=proj_env
./.jobinn/config.json { "projectId": "proj_local" }
~/.config/jobinn profile.default.projectId = proj_global
```

Effective `projectId` = **`proj_flag`**.

Remove the flag → **`proj_env`**.  
Unset env → **`proj_local`**.  
Delete local file → **`proj_global`**.  
Clear profile → CLI may require explicit project (exit 2 on commands that need it).

### 21.3 `config list --effective` sample JSON

```json
[
  { "key": "baseUrl", "value": "https://api.jobinn.dev", "source": "default" },
  { "key": "projectId", "value": "proj_env", "source": "env" },
  { "key": "output", "value": "json", "source": "global" },
  { "key": "dashboardUrl", "value": "https://dashboard.jobinn.dev", "source": "default" }
]
```

Scripts should switch on `source` to detect accidental env leakage into developer machines.

### 21.4 Team workflows

| Workflow | Recommendation |
|----------|----------------|
| Open-source sample repo | Commit `.jobinn/config.json` with public demo project id **or** omit project id and document env |
| Private monorepo | Commit local `projectId` + `defaultQueue`; secrets via CI env |
| Agency multi-client laptop | Profiles only; avoid committing client project ids to shared templates |
| Ephemeral codespaces | Env-only; skip `config set` |

### 21.5 Anti-patterns

| Anti-pattern | Why harmful | Do instead |
|--------------|-------------|------------|
| `config set apiKey …` | Secrets in git-friendly JSON | `login` / env |
| Putting `baseUrl` only in shell aliases | Invisible to teammates | Local or global config |
| Copying `~/.config/jobinn` between machines including credentials file | Credential sprawl | Re-login; use keychain |
| Relying on CLI default `baseUrl` in prod CI | Wrong-env risk | Set `JOBINN_BASE_URL` explicitly |

---

## 22. Validation rules (normative)

| Key | Rule |
|-----|------|
| `baseUrl` / `dashboardUrl` | Absolute URL; `https:` required unless host is `localhost` / `127.0.0.1` |
| `projectId` | Non-empty; recommend `proj_` prefix check as warning not hard fail |
| `output` | Enum exact match |
| `timeoutMs` | Integer 1…600000 |
| `currentProfile` | Must exist in user config profiles map when set |
| `defaultQueue` | Non-empty string; charset `[A-Za-z0-9._-]` |

Atomic write algorithm: write `config.json.tmp` → `fsync` → rename over target. On crash, tmp may remain; next write deletes stale tmp.

---

## 23. Traceability

| Source | Citation |
|--------|----------|
| P2-11 §5.3 | Precedence |
| P7-06 | Env var names |
| P8-01 | Resolver algorithm |
| P8-02 | Exit 2/4/10 |
| P8-03 | Secrets not in config |
| P1-02 | Naming `projectId` camel in JSON files |

---

## 24. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P8-CFGSCOPE | Local if `.jobinn` exists else global; flags override |
| ADR-P8-CFGKEYS | Allowlisted keys only |
| ADR-P8-CFGDIR | `set --local` may create `.jobinn/` |

**End of JOBINN-P8-04**
