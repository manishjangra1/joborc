# Phase 12 Prompt Pack — CLI (`jobs` Binary)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P12-13` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Staff DX |
| **Module auth phrase** | `Implement cli` |
| **Binary** | Primary **`jobs`** · alias **`joborc`** (ADR-P8-BIN / P2-11) |
| **Depends on** | `Implement node-sdk` (workspace dependency); auth + queue APIs |
| **Package** | `@joborc/cli` → `apps/cli` per Phase 8 |
| **Quality bar** | Thin client · exit-code taxonomy · CI non-interactive · no DB/broker drivers |

---

## Gate (binding)

> Implement strictly per `/docs/07-cli/` (especially `00-index.md`, `01-cli-architecture.md`, `02-exit-codes.md`, `03-auth-commands.md`, `04-config-commands.md`, `05-init-and-dev.md`, `06-deploy-dashboard.md`, `07-jobs-commands.md`, `08-queues-commands.md`, `09-logs-replay-workers.md`, `10-schedule-commands.md`, `11-orgs-keys-commands.md`, `12-ux-ci-testing.md`, `13-command-reference.md`), `/docs/02-architecture/11-cli-boundary.md`, `/docs/06-sdk/` auth/errors, Phase 4 `/v1` APIs, Phase 1 naming/folders/errors; if a gap exists, stop and open an RFC — do not invent.

**Do not implement until a human says:** `Implement cli`

Prepend universal rules. Prefer consuming `@joborc/sdk` rather than a second HTTP stack (P2-11).

---

## 1. Purpose

Implement the terminal DX that mirrors PC-01:

```text
jobs jobs enqueue …    # same mental model as await jobs.enqueue(...)
jobs init
jobs dev
jobs auth login
```

The CLI is a **thin client**: no Postgres, no Redis, no embedded control-plane business logic, no second public API. Exit codes map to `JOBORC-*` per `02-exit-codes.md`.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CLI-G1 | Binary name `jobs` (+ `joborc` alias) | ADR-P8-BIN |
| CLI-G2 | Auth/config/init/dev MVP loop | Docs 03–05 |
| CLI-G3 | Jobs/queues/workers/keys command groups | Docs 07–11 as prioritized |
| CLI-G4 | Stable exit codes for CI | `02-exit-codes.md` |
| CLI-G5 | JSON/plain output modes | Architecture doc |
| CLI-G6 | Boundary lint: no `pg`/`ioredis` | P2-11 |

---

## 3. Scope

### 3.1 MVP command priority

| Priority | Commands | Cite |
|----------|----------|------|
| P0 | `auth`, `config`, `init`, `dev` | 03–05 |
| P0 | `jobs enqueue|get|list|cancel|replay` | 07 |
| P0 | `queues list|get|create…` (as documented) | 08 |
| P0 | `keys` create/list/revoke | 11 |
| P1 | `workers`, `logs`, `schedule` (schedule respects FF) | 09–10 |
| Flagged | `deploy` depth | 06 — do not overbuild if MVP says light |

### 3.2 Out of scope

| Topic | Why |
|-------|-----|
| Plugin marketplace / full TUI | Future |
| Windows keychain as MVP gate | P1 per P2-11 |
| Direct broker access | Forbidden |
| Inventing `jobs deploy` Kubernetes apply engine beyond docs | Cite 06 only |

---

## 4. Doc Citations

| Area | Path |
|------|------|
| Index / ADR-P8-BIN | `/docs/07-cli/00-index.md` |
| Architecture / exit codes | `01-cli-architecture.md`, `02-exit-codes.md` |
| Command groups | `03`–`11` |
| UX / CI testing | `12-ux-ci-testing.md` |
| Reference | `13-command-reference.md` |
| Boundary | `/docs/02-architecture/11-cli-boundary.md` |
| SDK dependency | `/docs/06-sdk/06-authentication.md`, `04-error-handling.md` |
| Folders | `/docs/01-engineering/03-folder-structures.md` |

---

## 5. Target Layout

```text
apps/cli/
  package.json          # bin: jobs, joborc
  src/
    commands/
    config/
    auth/
    output/
    dev/
  tests/golden/
```

---

## 6. Pipeline Stage Prompts

### Stage 1 — Architecture

```text
Implement strictly per /docs/07-cli/01-cli-architecture.md, /docs/02-architecture/11-cli-boundary.md, /docs/07-cli/02-exit-codes.md; gap → RFC — do not invent.

Module: cli. Authorization: Implement cli.

Plan only:
1. Config precedence (flags > env > file > defaults) exactly as docs
2. Output modes: plain / json / quiet
3. Exit code taxonomy mapping to JOBORC-*
4. SDK reuse plan — no duplicate HTTP client unless RFC
5. Binary names jobs + joborc alias
6. Non-interactive CI flags global
Cite paths. Stop.
```

### Stage 2 — Folder Structure

```text
Implement strictly per CLI architecture Folder Structure + P1-03; gap → RFC — do not invent.

Scaffold apps/cli with bin entries, command router (commander/yargs/other ONLY if docs allow — if unspecified pick one and note in PR citing common Node CLI practice OR RFC). Prefer matching any explicit choice in Phase 8 docs.
Add boundary eslint no-restricted-imports for pg/ioredis.
```

### Stage 3 — Interfaces

```text
Implement strictly per command docs Interfaces / flag tables; gap → RFC — do not invent.

Define:
- GlobalOptions, ProfileConfig types
- Per-command argv interfaces matching Flags sections
- OutputWriter port
- AuthTokenStore port (keychain/file per docs)
Do not invent hidden global flags.
```

### Stage 4 — Entities

```text
Implement strictly per docs; gap → RFC — do not invent.

Config profile entity, exit code enum, command result envelopes.
No job state machine in CLI — map SDK models only.
```

### Stage 5 — Repositories

```text
Implement strictly per P2-11 (HTTP via SDK); gap → RFC — do not invent.

Implement adapters:
- Profile store read/write
- Token store
- SDK-backed Jobs/Queues/Keys repositories wrapping @joborc/sdk
No SQL.
```

### Stage 6 — Services

```text
Implement strictly per 05-init-and-dev.md + auth/config services in architecture; gap → RFC — do not invent.

Implement:
- Init templates service
- Dev loop (cloud + mock modes as documented)
- Auth login/logout/device flows per 03-auth-commands.md
Map SDK errors → exit codes via 02-exit-codes.md exclusively.
```

### Stage 7 — Controllers

```text
Implement strictly per Syntax/Flags/Examples in command docs 03–11 (MVP set); gap → RFC — do not invent.

Implement command handlers (controllers):
- auth.*, config.*, init, dev
- jobs enqueue/get/list/cancel/replay
- queues.*
- keys.*
- workers/logs/schedule as P1 if time — still docs-only shapes
Help text must not claim cron if schedules FF off.
Zero business logic beyond orchestration + formatting.
```

### Stage 8 — Tests

```text
Implement strictly per /docs/07-cli/12-ux-ci-testing.md + /docs/09-testing/13-sdk-cli-dashboard-test-matrix.md; gap → RFC — do not invent.

- Unit: exit code mapping; config precedence
- Golden tests for --json output fixtures
- Integration with fake SDK/HTTP
- Smoke: jobs --help; enqueue dry paths
Non-interactive tests only in CI.
```

### Stage 9 — Implementation

```text
Implement strictly per Phase 8 docs; gap → RFC — do not invent.

Wire package bins, install docs pointers, version command if specified.
Ensure PC-01: enqueue help references await jobs.enqueue mental model.
No hardcoded API hosts — config/env only.
```

### Stage 10 — Review

```text
Review against P8-00 checklists + CLI boundary ADRs.
Confirm thin client, exit codes, binary names, no DB drivers.
List must-fix.
```

### Stage 11 — Refactor

```text
Apply must-fix. Deduplicate command option parsing. Re-run goldens. Do not add plugin system.
```

---

## 7. Acceptance / Definition of Done

- [x] `jobs` and `joborc` bins resolve
- [x] `jobs auth` / `config` / `init` / `dev` work per docs
- [x] `jobs jobs enqueue` succeeds against local API using profile auth
- [x] Exit codes match taxonomy for authz, not found, validation, network
- [x] `--json` stable for CI parsing on primary commands
- [x] No `pg`/`ioredis` in dependency tree of apps/cli
- [x] Golden tests green
- [x] Schedule commands fail honestly when API 404 (FF off)
- [x] Help/docs do not invent deploy supersets beyond `06-deploy-dashboard.md`

---

## 8. Review Checklist (pack)

- [x] Gate + hold `Implement cli`
- [x] ADR-P8-BIN cited
- [x] SDK dependency explicit
- [x] Pipeline complete
- [x] MVP command priority table present
- [x] DoD `- [ ]`
- [x] Docs-only

---

## 9. Explicit Hold

**Do not implement until a human says:** `Implement cli`

---


---

## 11. Architecture Snapshot

```mermaid
flowchart LR
  User[Terminal / CI] --> CLI[jobs binary]
  CLI --> Cmd[Command handlers]
  Cmd --> SDK[@joborc/sdk]
  SDK --> API[/v1 API]
  Cmd --> Out[plain/json output]
  Cmd --> Cfg[config + token store]
```

Primary binary is `jobs`; alias `joborc`. Keep mental model aligned with SDK, not a second product worldview.

---

## 12. Anti-Patterns

| Anti-pattern | Reject |
|--------------|--------|
| Fat CLI with direct DB/broker access | P2-11 forbids |
| Interactive-only flows with no CI mode | Violates CLI goals |
| Unstable ad-hoc exit codes | 02-exit-codes.md exists |
| Help text promising cron GA | Schedule feature may be FF off |
| Separate raw fetch client instead of SDK without RFC | Duplicated boundary |

---

## 13. UX Guardrails

- Command help must mirror docs examples.
- `--json` output is stable for CI on primary commands.
- Human-readable mode stays concise; machine-readable mode stays exact.
- Errors print remediation without leaking secrets.

---

## 14. Session Opener

```text
GATE: Implement strictly per /docs/07-cli/** , /docs/02-architecture/11-cli-boundary.md , and supporting /docs/06-sdk auth/error docs ; gap → RFC — do not invent.

I authorize: Implement cli
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/13-cli.md

Primary bin: jobs. Thin client. CI-safe non-interactive.

Start Stage 1 — Architecture only.
```

---

## 15. Acceptance Scenarios

1. `jobs auth login` and `jobs config` persist a profile per docs.
2. `jobs jobs enqueue --json` emits stable JSON.
3. SDK network failure maps to documented exit code.
4. `jobs schedule *` fails honestly when API 404s.
5. `joborc` alias works but docs still prefer `jobs`.

---


---

## 16. Review Questions For Human Approvers

Before saying `Implement cli`, confirm:
1. Is `jobs` the final preferred binary name for docs and demos?
2. Is the SDK mature enough to be the CLI substrate for MVP commands?
3. Which command groups are true P0 vs can trail behind beta?
4. Is config storage/keychain behavior fully specified across macOS/Linux?
5. Are schedule commands expected to be visibly feature-flagged in help output?

---

## 17. Recommended PR Breakdown

| PR | Scope |
|----|-------|
| PR-1 | app scaffold + global options + config |
| PR-2 | auth commands |
| PR-3 | init/dev |
| PR-4 | jobs commands |
| PR-5 | queues/keys |
| PR-6 | goldens + CI wiring |

---

## 18. RFC Triggers

Open an RFC if:
- Phase 8 docs do not pin the parser framework choice clearly enough,
- keychain support differs by OS beyond documented scope,
- JSON output contracts need stronger schema promises than docs state,
- deploy commands begin implying a release system not frozen in P9.


## 10. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B CLI prompts |
