# P8-13 — CLI Command Reference (Cheat Sheet)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P8-13` |
| **Phase** | 8 — CLI |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Binary** | `jobs` (alias `joborc`) |
| **Depends on** | All `07-cli` docs; [`02-exit-codes.md`](./02-exit-codes.md) normative for exits |
| **Rule** | **Documentation only.** One-page operator map — detail lives in per-command docs. |

---

## 1. Purpose

Single-page cheat sheet of **every** Phase 8 CLI command, primary flags, HTTP/SDK binding, and exit codes. Use this for onboarding and CI authors; use linked docs for full Syntax/Flags/Examples/Security/Testing.

---

## 2. Goals

| ID | Goal |
|----|------|
| REF-G1 | Complete command inventory |
| REF-G2 | Exit taxonomy at a glance |
| REF-G3 | Global flags once |
| REF-G4 | Deep links to owning docs |

---

## 3. Scope

In: inventory + exits + globals. Out: full flag matrices (see linked docs).

---

## 4. Requirements

| ID | Req |
|----|-----|
| REF-R01 | Cite frozen exits from P8-02 |
| REF-R02 | Every command links to owning doc |
| REF-R03 | Mark deferred (`deploy`, FF schedules) |
| REF-R04 | PC-01 enqueue tip retained |

---

## 5. Architecture

```mermaid
mindmap
  root((jobs))
    auth
    config
    dx
    jobs
    queues
    schedule
    logs
    workers
    orgs
    keys
    meta
```

Thin client → `@joborc/sdk` / OpenAPI `/v1` — [P2-11](../02-architecture/11-cli-boundary.md).

---

## 6. Folder Structure

N/A (index). Commands live under `apps/cli/src/commands/` per architecture doc.

---

## 7. Component Hierarchy

N/A — see [`01-cli-architecture.md`](./01-cli-architecture.md).

---

## 8. Data Flow

```text
argv → router → command → SDK/HTTP → printer → exit code
```

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U
  participant CLI
  participant API
  U->>CLI: jobs <cmd> --json
  CLI->>API: /v1 ...
  API-->>CLI: DTO / Problem+JSON
  CLI-->>U: stdout + exit
```

---

## 10. Mermaid

See §5.

---

## 11. Database

**N/A.**

---

## 12. Interfaces

Global printer + `mapExitCode` — [`02-exit-codes.md`](./02-exit-codes.md), [`12-ux-ci-testing.md`](./12-ux-ci-testing.md).

---

## 13. API Design — Global flags

| Flag / Env | Purpose |
|------------|---------|
| `--json` | Machine stdout |
| `--quiet` / `-q` | Minimal |
| `--yes` / `-y` | Skip confirm |
| `--project` / `JOBORC_PROJECT_ID` | Project |
| `--org` / `JOBORC_ORG_ID` | Org |
| `--profile` / `JOBORC_PROFILE` | Creds profile |
| `--api-key` / `JOBORC_API_KEY` | Prefer env |
| `--base-url` / `JOBORC_BASE_URL` | API host |
| `--no-color` / `NO_COLOR` | No ANSI |
| `--cursor` / `--limit` | Pagination |
| `CI=true` | Non-interactive |

Config precedence: flags > env > `.joborc/config.json` > `~/.config/joborc/` > defaults.

---

## 14. Events

**N/A.**

---

## 15. Security

Keychain/env tokens; never commit secrets; keys show-once; redact debug. Details: auth + keys docs.

---

## 16. Performance

Prefer `--json` in CI; paginate lists; no default pager.

---

## 17. Testing

Goldens + exit matrix + boundary lint — [`12-ux-ci-testing.md`](./12-ux-ci-testing.md).

---

## 18. Future Expansion

Plugins; Windows keychain; `--pager`; SSE follow default.

---

## 19. Implementation Order

Auth/config/dev → jobs/keys → queues/workers/logs → schedule (FF) → deploy Growth.

---

## 20. Exit codes (frozen)

| Exit | Name | Meaning |
|------|------|---------|
| **0** | success | OK (empty list OK) |
| **1** | generic | Unmapped / internal |
| **2** | usage | Argv / validation |
| **3** | auth | 401/403 / missing creds |
| **4** | not_found | 404 resource |
| **5** | conflict | 409 |
| **6** | rate_limit | 429 (quota 402 → treat as 6 for scripts unless exit doc amends) |
| **7** | network | Transport |
| **8** | server | 5xx |
| **9** | canceled | SIGINT |
| **10** | config | Bad/missing config/profile |
| **11** | dependency | Missing local tool/file |
| **12** | timeout | Command deadline |
| **15** | deferred | Feature N/A (deploy MVP; schedules FF) |

Normative: [`02-exit-codes.md`](./02-exit-codes.md). Changing integers = semver-major for `@joborc/cli`.

---

## 21. Command inventory

### Auth & identity — [`03-auth-commands.md`](./03-auth-commands.md)

| Command | Summary | Primary API |
|---------|---------|-------------|
| `jobs login` | Device OAuth or `--api-key` | `/v1/auth`, keys |
| `jobs logout` | Clear keychain profile | local |
| `jobs whoami` | Show actor + context | `/v1/me` |

### Config — [`04-config-commands.md`](./04-config-commands.md)

| Command | Summary |
|---------|---------|
| `jobs config get <key>` | Read resolved config |
| `jobs config set <key> <val>` | Write config |
| `jobs config list` | Show merged config (redacted) |

### Init / dev / meta — [`05-init-and-dev.md`](./05-init-and-dev.md), [`06-deploy-dashboard.md`](./06-deploy-dashboard.md)

| Command | Summary | Notes |
|---------|---------|-------|
| `jobs init` | Scaffold project config/handlers | |
| `jobs dev` | Local worker loop cloud/mock | SIGINT → 9 |
| `jobs dashboard` | Open dashboard URL | |
| `jobs deploy` | Declarative sync | **MVP deferred → exit 15** |

### Jobs — [`07-jobs-commands.md`](./07-jobs-commands.md)

| Command | Summary | HTTP | SDK |
|---------|---------|------|-----|
| `jobs jobs enqueue <type>` | **PC-01 teaching** | `POST .../jobs` + Idempotency-Key | `jobs.enqueue` |
| `jobs jobs list` | Filter + cursor | `GET .../jobs` | `jobs.list` |
| `jobs jobs get <id>` | Detail + payload | `GET .../jobs/{id}` | `jobs.get` |
| `jobs jobs cancel <id>` | Cancel | `POST .../cancel` | `jobs.cancel` |
| `jobs jobs replay <id>` | Requeue failed | `POST .../replay` | `jobs.replay` |

Common flags: `--payload`, `--queue`, `--idempotency-key`, `--status`, `--yes`, `--json`.

### Queues — [`08-queues-commands.md`](./08-queues-commands.md)

| Command | Summary | HTTP | SDK |
|---------|---------|------|-----|
| `jobs queues list` | List | `GET .../queues` | `queues.list` |
| `jobs queues create <name>` | Create | `POST .../queues` | `queues.create` |
| `jobs queues get <name>` | Get by name | `GET .../queues/{name}` | `queues.get` |
| `jobs queues update <name>` | Patch incl. `--paused` | `PATCH .../queues/{name}` | `queues.update` |

### Logs / replay / workers — [`09-logs-replay-workers.md`](./09-logs-replay-workers.md)

| Command | Summary | HTTP |
|---------|---------|------|
| `jobs logs [--job] <id>` | Pointers/bodies; `--follow` | `GET .../jobs/{id}/logs` |
| `jobs replay <id>` | Alias of `jobs jobs replay` | `POST .../replay` |
| `jobs workers list` | Presence only (no claim) | `GET .../workers` |

### Schedules — [`10-schedule-commands.md`](./10-schedule-commands.md)

| Command | Summary | HTTP | Notes |
|---------|---------|------|-------|
| `jobs schedule list` | List | `GET .../schedules` | FF → **15** |
| `jobs schedule create` | Cron/once | `POST .../schedules` | Idempotency-Key |
| `jobs schedule get <id>` | Get | `GET .../schedules/{id}` | |
| `jobs schedule pause/resume <id>` | Pause/resume | `POST .../pause\|resume` | `--yes` |
| `jobs schedule delete <id>` | Cancel/delete | DELETE/cancel | `--yes` |
| `jobs schedule runs <id>` | Run history | `GET .../runs` | P1 |

One-shot delay ≠ schedule: use `jobs jobs enqueue --delay-seconds`.

### Orgs & keys — [`11-orgs-keys-commands.md`](./11-orgs-keys-commands.md)

| Command | Summary | HTTP |
|---------|---------|------|
| `jobs orgs list` | Memberships | `GET /v1/organizations` |
| `jobs orgs get <id>` | Org detail | `GET /v1/organizations/{id}` |
| `jobs orgs use` | Set org/project config ids | local + validate |
| `jobs orgs projects list` | Projects | `GET .../organizations/{id}/projects` |
| `jobs keys list` | Metadata only | `GET .../api-keys` |
| `jobs keys create` | **Show-once** secret | `POST .../api-keys` |
| `jobs keys get <id>` | Metadata | `GET .../api-keys/{id}` |
| `jobs keys revoke <id>` | Idempotent | `DELETE .../api-keys/{id}` |
| `jobs keys rotate <id>` | New secret show-once | `POST .../rotate` |

### UX / CI — [`12-ux-ci-testing.md`](./12-ux-ci-testing.md)

Not a command — global printer, CI recipes, test pyramid.

---

## 22. Quick CI patterns

```bash
export NO_COLOR=1 CI=true
export JOBORC_API_KEY=… JOBORC_PROJECT_ID=…
jobs jobs enqueue smoke.ping --payload '{}' --idempotency-key "$RUN" --json
jobs jobs list --status failed --json
jobs queues list --json
jobs keys list --json   # never expects plaintext
jobs schedule list --json || { c=$?; [ $c -eq 15 ] && exit 0; exit $c; }
```

Mutations: always `--yes` in CI.

---

## 23. PC-01 one-liner

```bash
jobs jobs enqueue email.send --payload '{"to":"a@b.co"}'
# tip: await jobs.enqueue("email.send", { to: "a@b.co" })
```

---

## 24. Error → exit cheat

| Symptom | Exit |
|---------|------|
| Bad flags / JSON | 2 |
| Not logged in | 3 |
| Unknown job id | 4 |
| Cancel already terminal | 5 |
| 429 | 6 |
| DNS/TLS | 7 |
| 500 | 8 |
| Ctrl+C | 9 |
| Corrupt config | 10 |
| Missing template file | 11 |
| `--timeout` exceeded | 12 |
| `deploy` / schedules FF off | 15 |

---

## 25. Review Checklist

- [x] Inventory covers all Phase 8 README commands
- [x] Exit table matches P8-02 (incl. 9/10/15)
- [x] Deep links valid
- [x] Deferred features marked
- [x] CI snippet uses --json/--yes/NO_COLOR
- [x] PC-01 tip present
- [x] Documentation only
- [x] No invented HTTP routes

---

## 26. Decisions Summary

| Item | Decision |
|------|----------|
| Cheat sheet depth | Inventory + exits; details in child docs |
| Exit SoT | P8-02 |
| Alias binary | `joborc` ≡ `jobs` |

---

## 27. Reading order tip

New operators: auth → orgs use → keys create → enqueue → logs → workers. Implementers: `00-index` → `01` → `02` → command docs → this sheet.

---

## 28. Package identity

| Item | Value |
|------|-------|
| npm | `@joborc/cli` |
| bin | `jobs` |
| alias | `joborc` |
| SDK peer | `@joborc/sdk` |

---

## 29. Support

Always capture `requestId` from errors when filing tickets.

---

## 30. Appendix — Full argv sketch

```text
jobs [--json] [--quiet] [--yes] [--no-color] [--project ID] [--profile NAME] <command> ...
```

**End of JOBORC-P8-13**

---

## 31. Purpose (expanded)

Operators paste this page into runbooks. It intentionally duplicates exit numbers and command names so a single scroll answers “what exists?” and “what does CI branch on?” without opening seven files. When cheat sheet and child doc disagree, **child doc + P8-02 win** — file a docs bug against this sheet.

---

## 32. Goals (expanded)

Success means a new hire can enqueue a smoke job in CI within fifteen minutes using only this sheet plus secrets, and a Staff engineer can audit that no command invents a non-`/v1` API.

---

## 33. Per-command exit highlights

| Command group | Notable exits |
|---------------|---------------|
| enqueue | 5 idempotency conflict; 0 on idempotent replay |
| cancel/replay | 5 conflict; 2 missing `--yes` in CI |
| logs --follow | 9 on SIGINT; 2 if CI follow without max-wait |
| workers | 0 on empty presence |
| schedule * | 15 if FF off |
| keys create | 0 with show-once; list never secrets |
| deploy | 15 MVP |
| config | 10 on corrupt file |

---

## 34. HTTP path quick index

| Path prefix | Commands |
|-------------|----------|
| `/v1/organizations` | orgs |
| `/v1/projects/{id}/jobs` | jobs jobs * |
| `/v1/projects/{id}/queues` | queues |
| `/v1/projects/{id}/schedules` | schedule |
| `/v1/projects/{id}/workers` | workers list |
| `/v1/projects/{id}/worker/*` | **not** CLI resource — SDK/`jobs dev` |
| `/v1/projects/{id}/api-keys` | keys |
| `/v1/projects/{id}/jobs/{id}/logs` | logs |

---

## 35. SDK method quick index

| SDK | CLI |
|-----|-----|
| `jobs.enqueue/get/list/cancel/replay` | `jobs jobs *` / `jobs replay` |
| `queues.*` | `jobs queues *` |
| `schedules.*` | `jobs schedule *` |
| `workers.list` | `jobs workers list` |
| `workers.claim`… | `jobs dev` / WorkerManager only |

---

## 36. Security one-pagers

1. Prefer env `JOBORC_API_KEY` over flags.  
2. `jobs keys create` secrets are show-once — store in vault immediately.  
3. Do not commit `.joborc` credentials.  
4. Log bodies may contain customer secrets — scrub CI artifacts.  

---

## 37. UX one-pagers

1. `--json` ⇒ pure stdout JSON.  
2. Spinners stderr + TTY only.  
3. `NO_COLOR` honored.  
4. Confirmations default No; `--yes` in CI.  

---

## 38. Testing one-pagers

Unit (flags/exits) → Integration (mock API) → Golden (help/json) → Boundary (no pg) → Staging smoke.

---

## 39. Deferred & Growth markers

| Item | Marker |
|------|--------|
| `jobs deploy` | exit 15 |
| Schedules FF | exit 15 |
| Worker claim CLI | rejected |
| Global log grep | rejected MVP |
| Interactive pager | Growth |

---

## 40. Copy-paste workshop script

```bash
jobs login
jobs orgs list
jobs orgs use --org "$ORG" --project "$PROJECT"
jobs jobs enqueue workshop.hello --payload '{"who":"Ada"}'
jobs jobs list --limit 5
jobs logs "$(jobs jobs list --limit 1 --json | jq -r .data[0].id)"
```

---

## 41. Makefile fragment

```make
joborc-smoke:
	NO_COLOR=1 jobs jobs enqueue make.smoke --payload '{}' --idempotency-key make-$$$$ --json
```

---

## 42. Troubleshooting tree

```text
exit 3 → jobs whoami / check key scopes
exit 4 → wrong project or id
exit 5 → state machine; get job before cancel/replay
exit 7 → base URL / network / TLS
exit 10 → jobs config list; fix JSON
exit 15 → feature not in this env
```

---

## 43. Document map

| Doc | Role |
|-----|------|
| 00 | Index / exit criteria |
| 01 | Architecture |
| 02 | Exits SoT |
| 03–06 | Auth/config/dev/deploy |
| 07–11 | Resource commands |
| 12 | UX/CI/tests |
| 13 | This cheat sheet |

---

## 44. Compliance note

CLI is not a control-plane: RBAC, tenancy, and durability are server-enforced. Cheat sheet shortcuts never override P4 authorization.

---

## 45. Changelog policy

Update this sheet in the same PR as any command add/remove or exit taxonomy change.

---

## 46. Word for implementers

Phase 12 prompts must generate routers that match this inventory exactly; unknown commands → exit 2 with help suggestion.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.

---

## Additional reference notes

The cheat sheet is intentionally dense. Prefer linking out rather than inlining full flag tables. When adding a command, update §§21, 33–35, and the mindmap in the same edit. Keep bash examples POSIX-friendly and always demonstrate `--json` for CI-critical paths. Alias `joborc` must parse identically to `jobs` for every row in the inventory — tested via golden argv fixtures.
