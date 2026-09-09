# P8-12 — Global UX, CI Recipes, and CLI Test Strategy

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P8-12` |
| **Phase** | 8 — CLI |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [P2-11](../02-architecture/11-cli-boundary.md), [01-cli-architecture.md](./01-cli-architecture.md), [02-exit-codes.md](./02-exit-codes.md), all command docs P8-03–P8-11, [P7-09 testing](../06-sdk/09-testing.md) |
| **Blocks** | Phase 10 CLI test plans; Phase 9 packaging CI examples |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document freezes **cross-cutting CLI UX** (progress, colors, paging, tables), **CI-friendly recipes** (`--json`, `--yes`, non-interactive, `NO_COLOR`), and the **test strategy** for `@jobinn/cli` / binary `jobs`. Command docs cite this file for shared behavior instead of re-specifying spinners and goldens.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| UX-G1 | Script-first, human-welcome | `--json` pure; TTY pretty |
| UX-G2 | Deterministic CI | no prompts; stable exits; no ANSI when NO_COLOR |
| UX-G3 | Layered tests | unit / integration / golden / boundary / smoke |
| UX-G4 | One exit taxonomy | map Problem+JSON consistently |
| UX-G5 | Progress without noise | spinners TTY-only |

---

## 3. Scope

### In

- Printer rules, color tokens, table layout, streaming, paging policy  
- Env vars: `CI`, `NO_COLOR`, `JOBINN_*`  
- GitHub Actions / generic CI recipes  
- Test pyramid for CLI  
- Golden file conventions  

### Out

- Full Phase 10 org-wide QA program  
- Installer packaging minutiae (Phase 9)  
- Dashboard UX  

---

## 4. Requirements

| ID | Req | Pri |
|----|-----|-----|
| UX-R01 | `--json` ⇒ stdout is JSON only; diagnostics stderr | P0 |
| UX-R02 | `NO_COLOR` or `--no-color` disables ANSI | P0 |
| UX-R03 | `CI=true` or non-TTY ⇒ never prompt; mutating needs `--yes` | P0 |
| UX-R04 | Spinners only if TTY && !json && !CI | P0 |
| UX-R05 | Exit codes per `02-exit-codes.md` | P0 |
| UX-R06 | Boundary lint: no `pg`/`ioredis` in apps/cli | P0 |
| UX-R07 | Golden tests for `--help` and `--json` snapshots | P0 |
| UX-R08 | Tables degrade to key:value on narrow width optional | P1 |
| UX-R09 | Progress to stderr | P0 |
| UX-R10 | Stable field ordering in JSON (document serialization) | P1 |

---

## 5. Architecture

```mermaid
flowchart TB
  Cmd[Command handler] --> Dec[Decision: json/quiet/human]
  Dec --> JSON[JSON printer]
  Dec --> Quiet[Quiet printer]
  Dec --> Human[Table / text printer]
  Human --> Color{color enabled?}
  Color -->|yes| ANSI
  Color -->|no| Plain
  Cmd --> Spin[Spinner stderr]
  Cmd --> Exit[mapProblemToExit]
```

**Decision ADR-P8-UX-001 — JSON purity**

| Alt | Decision |
|-----|----------|
| Mix logs on stdout | Reject |
| **JSON stdout / human stderr** | **Select** |

**Decision ADR-P8-UX-002 — Color**

Respect `NO_COLOR` (https://no-color.org), `FORCE_COLOR` optional, `--no-color` flag. Default color on TTY only.

**Decision ADR-P8-UX-003 — Paging**

MVP: no interactive pager by default (breaks CI pipes). Growth `--pager`.

---

## 6. Folder Structure

```text
apps/cli/src/ui/
  printer.ts
  table.ts
  color.ts
  spinner.ts
  confirm.ts
apps/cli/tests/
  unit/
  integration/
  golden/
  boundary/
```

---

## 7. Component Hierarchy

`Printer` ← `TableFormatter` ← `Colorizer`  
`Confirm` gated by `shouldPrompt()`  
`Spinner` gated by `shouldSpin()`

---

## 8. Data Flow — output decision

```text
shouldPrompt = isTTY(stdin) && !CI && !--yes && !--json
shouldSpin = isTTY(stderr) && !CI && !--json && !--quiet
color = isTTY(stdout) && !NO_COLOR && !--no-color
```

---

## 9. Sequence — CI enqueue

```mermaid
sequenceDiagram
  participant GHA as GitHub Actions
  participant CLI
  participant API
  GHA->>CLI: NO_COLOR=1 JOBINN_API_KEY=… jobs jobs enqueue … --json
  Note over CLI: no spinner no prompt
  CLI->>API: POST /jobs
  API-->>CLI: 201
  CLI-->>GHA: stdout JSON / exit 0
```

---

## 10. Mermaid — test pyramid

```mermaid
flowchart TB
  U[Unit: flags, exit map, color] --> I[Integration: mock API]
  I --> G[Golden snapshots]
  G --> B[Boundary lint]
  B --> S[Staging smoke]
```

---

## 11. Database

**N/A.**

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
interface Printer {
  printJson(value: unknown): void;
  printTable(columns: string[], rows: string[][]): void;
  printHuman(message: string): void;
  printError(err: ProblemDetails): void;
}

interface PromptGate {
  confirm(message: string): Promise<boolean>;
}

function mapProblemToExit(err: { status?: number; code?: string }): number;
```

---

## 13. API Design — UX behaviors (normative)

### 13.1 Progress

- Spinner glyphs on stderr for multi-second calls (follow, long list).  
- `--json`: no spinner.  
- Completion clears spinner line.

### 13.2 Colors

Semantic tokens (not hard-coded product purple):

| Semantic | Use |
|----------|-----|
| success | green status succeeded |
| danger | failed/cancelled emphasis |
| warning | paused / replayed |
| muted | ids secondary |

When disabled, plain text labels remain.

### 13.3 Tables

- Align columns with padding.  
- Truncate long ids with middle ellipsis in human mode; full in `--json`.  
- `--quiet` prints primary key column only.

### 13.4 Paging

- Cursor flags only.  
- Human footer: `nextCursor: …` / `Use --cursor to continue`.  
- Never invent page numbers.

### 13.5 Confirmations

Copy pattern: `About to {action} {resource} {id}. Continue? [y/N]`  
Default N. `--yes` skips.

---

## 14. Events

**N/A.**

---

## 15. Security

- Redact secrets in debug.  
- `--api-key` warns.  
- JSON keys create outputs are sensitive — CI recipes must scrub.  
- Do not print Authorization headers on verbose.

---

## 16. Performance

- Avoid huge tables without limit.  
- Stream follow lines.  
- Lazy-load heavy command modules.

---

## 17. Testing strategy (core of this doc)

### 17.1 Unit

- Flag parsing / XOR validation  
- `mapProblemToExit` matrix  
- `shouldPrompt` / `shouldSpin` / color matrix  
- Config precedence  

### 17.2 Integration

- MSW/WireMock/mock-api against OpenAPI fixtures  
- Each command happy + primary error path  
- Idempotency-Replayed enqueue  

### 17.3 Golden

- `jobs --help`, per-command `--help`  
- `--json` success fixtures  
- Normalize timestamps/ids with placeholders  

### 17.4 Boundary

- ESLint/depcruise forbid `pg`, `ioredis`, `typeorm` in `apps/cli`  
- Fail CI on violation  

### 17.5 Smoke

- Staging project: login/key → enqueue → get → list  
- Optional schedules if FF on  

### 17.6 Contract with SDK

- CLI version declares compatible `@jobinn/sdk` range  
- Shared error mapping tests imported from SDK test utils where possible ([P7-09](../06-sdk/09-testing.md))

---

## 18. Future Expansion

- `--pager`  
- Interactive TUI opt-in  
- Telemetry opt-in (privacy review)  

---

## 19. Implementation Order

1. Printer + gates + exit mapper  
2. Goldens for help  
3. Integration mock server  
4. Boundary lint  
5. Smoke workflow  

---

## 20. Exit codes (reference)

Cite [`02-exit-codes.md`](./02-exit-codes.md): 0–12, 15 (9=SIGINT cancel; 10=config; 15=deferred/FF).

---

## 21. CI recipes (copy/paste)

### 21.1 GitHub Actions — enqueue smoke

```yaml
name: jobinn-smoke
on: [push]
jobs:
  smoke:
    runs-on: ubuntu-latest
    env:
      JOBINN_API_KEY: ${{ secrets.JOBINN_API_KEY }}
      JOBINN_PROJECT_ID: ${{ vars.JOBINN_PROJECT_ID }}
      JOBINN_BASE_URL: https://api.jobinn.dev
      NO_COLOR: "1"
      CI: "true"
    steps:
      - uses: actions/checkout@v4
      - name: Setup CLI
        run: npm i -g @jobinn/cli@^1
      - name: Enqueue
        run: |
          jobs jobs enqueue ci.smoke --payload "{\"sha\":\"$GITHUB_SHA\"}" \
            --idempotency-key "gha-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT" \
            --json | tee job.json
          test "$(jq -r .status job.json)" = "queued"
```

### 21.2 Cancel requires yes

```bash
jobs jobs cancel "$ID" --yes --json
# omitting --yes in CI must exit 2
```

### 21.3 Schedules soft-skip

```bash
jobs schedule list --json || {
  code=$?
  if [ "$code" -eq 15 ]; then echo "schedules disabled"; exit 0; fi
  exit $code
}
```

### 21.4 NO_COLOR assert

```bash
NO_COLOR=1 jobs jobs list | od -c | grep -v $'\033' || true
# Better: unit test Colorizer; CI grep for ESC on golden human output with NO_COLOR
```

### 21.5 Mock mode for tutorials

```bash
jobs dev --mode=mock &
jobs jobs enqueue demo.hello --payload '{}' --json
```

Cite P2-11 mock honesty banner.

---

## 22. Golden file conventions

```text
apps/cli/tests/golden/
  help/root.txt
  help/jobs_enqueue.txt
  json/enqueue_201.json
  json/list_empty.json
```

Replace UUIDs with `<UUID>` in serializers during snapshot.

---

## 23. mapProblemToExit (normative sketch)

| HTTP / code | Exit |
|-------------|------|
| success | 0 |
| validation 400 | 2 |
| 401/403 | 3 |
| 404 (resource) | 4 |
| 404 schedules FF | 10 |
| 409 | 5 |
| 429 / 402 quota | 6 |
| network thrown | 7 |
| 5xx | 8 |
| unknown | 1 |

---

## 24. Human vs JSON examples

Human:

```text
ID                 TYPE            STATUS
018f…              billing.charge  failed
```

JSON:

```json
{"data":[{"id":"018f…","jobType":"billing.charge","status":"failed"}],"nextCursor":null}
```

---

## 25. Spinner accessibility

Spinners must not be the only busy signal; `--json` users rely on process hang + completion. For screen readers, recommend `--json` or `--quiet`.

---

## 26. Version / User-Agent

`User-Agent: jobinn-cli/<version> (+https://jobinn.dev; sdk/@jobinn/sdk/<ver>)`  
`--version` prints CLI + SDK versions.

---

## 27. Failure injection tests

Integration suite should inject:

- Connection reset → 7  
- 500 Problem+JSON → 8  
- 409 cancel → 5  
- Malformed JSON payload client-side → 2  

---

## 28. Review Checklist

- [x] JSON purity ADR
- [x] Color/NO_COLOR rules
- [x] Prompt/spin gates
- [x] CI recipes include --json/--yes/NO_COLOR
- [x] Exit mapping table
- [x] Test pyramid complete
- [x] Boundary lint specified
- [x] Golden conventions
- [x] Mermaid diagrams
- [x] Security redaction notes
- [x] Documentation only
- [x] Cross-links to command docs

---

## 29. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P8-UX-001 | JSON stdout purity |
| ADR-P8-UX-002 | NO_COLOR respected |
| ADR-P8-UX-003 | No default interactive pager |

---

## 30. Relationship to Phase 10

Phase 10 owns org-wide coverage metrics; this doc owns CLI-specific strategy that Phase 10 should cite, not redefine.

---

## 31. Local developer UX loop

```bash
jobs login
jobs orgs use --org … --project …
jobs dev          # separate terminal
jobs jobs enqueue …   # see PC-01 tip
jobs logs <id> --follow
```

Progress spinners OK locally; same commands must work in CI with flags above.

---

## 32. Table width algorithm

If terminal columns < 80, drop secondary columns (priority, updatedAt) before truncating names. Always keep ID + STATUS.

---

## 33. Streaming JSON Growth

Future `--jsonl` for follow modes; MVP follow human-only or single JSON dump on Ctrl+C optional — default human lines.

---

## 34. Flake control

Integration tests use fake timers for follow intervals; never sleep real 2s in unit tests.

---

## 35. Sign-off criteria for this doc

DX + Backend agree on exit mapping and CI recipes before Phase 12 CLI prompts.

---

## Appendix A — Glossary for this command group

| Term | Meaning |
|------|---------|
| Thin client | CLI calls `/v1` / SDK only; no Postgres/Redis |
| PC-01 | North-star `await jobs.enqueue(...)` |
| Problem+JSON | Error body with `JOBINN-*` code |
| Idempotency-Key | Deduplicate mutating creates |
| Non-interactive | non-TTY, `CI=true`, or `--yes` |
| NO_COLOR | Disables ANSI per community convention |
| Cursor | Opaque pagination token |
| Show-once | Secret displayed only on create/rotate |

---

## Appendix B — Cross-links checklist for implementers

- [`../02-architecture/11-cli-boundary.md`](../02-architecture/11-cli-boundary.md)
- [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md)
- [`../01-engineering/06-error-handling-standards.md`](../01-engineering/06-error-handling-standards.md)
- [`./01-cli-architecture.md`](./01-cli-architecture.md)
- [`./02-exit-codes.md`](./02-exit-codes.md)
- [`./12-ux-ci-testing.md`](./12-ux-ci-testing.md)
- [`./13-command-reference.md`](./13-command-reference.md)

---

## Appendix C — Acceptance vignette

A Staff engineer should be able to implement the command modules from this document alone, wiring SDK methods and exit mapping, without inventing new HTTP routes. If a gap appears, file an RFC against Phase 4/7 — do not silently extend `/v1` from the CLI layer.

---

## Appendix D — Non-goals reminder

Do not add: interactive TUIs that break scripting, hidden DB tunnels, custom retry engines that diverge from SDK transport policy, or alternate verbs that compete with `enqueue`.

---

## Appendix E — Full env var list

| Var | Purpose |
|-----|---------|
| `JOBINN_API_KEY` | Bearer key |
| `JOBINN_PROJECT_ID` | Default project |
| `JOBINN_ORG_ID` | Default org |
| `JOBINN_BASE_URL` | API base |
| `JOBINN_PROFILE` | Cred profile |
| `JOBINN_NO_COLOR` | Alias disable color |
| `NO_COLOR` | Community disable color |
| `CI` | Non-interactive signal |
| `FORCE_COLOR` | Optional force |

---

## Appendix F — Sample jest/vitest cases (documentation only)

```ts
// DOCUMENTATION ONLY
expect(mapProblemToExit({ status: 409, code: "JOBINN-CONFLICT-STATE" })).toBe(5);
expect(shouldPrompt({ ci: true, yes: false, json: false, tty: true })).toBe(false);
expect(shouldSpin({ ci: false, json: true, tty: true })).toBe(false);
```


---

## Extended operator FAQ

### Why does the CLI wrap the SDK?

Duplicating HTTP, idempotency, and error mapping would drift from [`JOBINN-P7-03`](../06-sdk/03-public-api.md). The CLI is a presentation and argv layer over the same client libraries applications use. Transport retries follow SDK policy; job retries remain server-side.

### What if OpenAPI adds a field?

CLI may expose new flags only after Phase 4/7 docs update. Do not reverse-engineer undocumented fields from staging responses into stable CLI flags.

### How should docs examples be tested?

Phase 12 prompts should generate golden tests from fenced bash blocks marked with `<!-- CLI-GOLDEN -->` where present. Until then, treat examples as normative UX.

### Windows notes

Primary MVP targets macOS/Linux per P2-11. Windows keychain and path separators are Growth; examples use POSIX. `jobinn.exe` alias should behave identically for argv parsing when added.

### Rate limits

On exit 6, print `Retry-After` if present. CI should fail or backoff — CLI does not auto-sleep on rate limits in MVP (avoid hidden long jobs in scripts).

### Proxy / TLS

Respect `HTTPS_PROXY` via underlying fetch stack. Custom CA bundles via Node `NODE_EXTRA_CA_CERTS` documented for enterprise. No CLI-specific MITM flags in MVP.

### Offline

`--offline` / mock mode owned by architecture + `jobs dev`; resource commands fail with exit 7 or dedicated mock read paths as specified in P2-11 — do not silently invent local durable state.

### Localization

English MVP. Error `detail` from API may be passed through unmodified.

### Semantic versioning of CLI

CLI major bumps when exit taxonomy or JSON schemas break. Adding flags is minor; removing flags is major. Align with [`07-versioning.md`](../06-sdk/07-versioning.md) spirit.

### Support bundles

`jobs support bundle` is Growth. Until then, operators paste `requestId` from errors.

---

## Extended validation narrative

Client-side validation exists only to fail fast and teach. The server remains SoT for authorization, plan limits, feature flags, and state machines. When client and server disagree, trust the server Problem+JSON and improve the client validator in a follow-up — never retry with mutated meaning.

Sparse patches must omit undefined fields rather than sending nulls unless the user explicitly clears a value (`--rate-limit none` pattern). This prevents accidental wiping of description or concurrency.

---

## Extended security narrative

Tokens in process memory should not be logged. Crash reporters (if any) must scrub `JOBINN_API_KEY` and `Authorization`. Core dumps are out of scope but document that developers should not run CLI under elevated strace logging in shared demos when using live keys.

Multi-tenant safety is enforced by API path binding (PC-07). The CLI passes project ids but must not allow `--project` from an untrusted PR build without acknowledging that secrets grant access — CI OIDC/secret cloud policies are customer responsibility.

---

## Extended testing narrative

Flaky tests often come from real clocks in follow mode and from unordered JSON keys. Mandate deterministic serializers and fake timers. Prefer contract fixtures checked into `packages/contracts-*-openapi` examples. When SDK golden fixtures exist, import them rather than forking response shapes.

Boundary tests are release-blocking: a single `pg` import fails the CLI package CI job even if unit tests pass. This protects the thin-client invariant harder than code review alone.

Smoke tests against staging must use dedicated projects and idempotency keys namespaced by CI run id to avoid collisions across concurrent pipelines.


---

## Extended operator FAQ

### Why does the CLI wrap the SDK?

Duplicating HTTP, idempotency, and error mapping would drift from [`JOBINN-P7-03`](../06-sdk/03-public-api.md). The CLI is a presentation and argv layer over the same client libraries applications use. Transport retries follow SDK policy; job retries remain server-side.

### What if OpenAPI adds a field?

CLI may expose new flags only after Phase 4/7 docs update. Do not reverse-engineer undocumented fields from staging responses into stable CLI flags.

### How should docs examples be tested?

Phase 12 prompts should generate golden tests from fenced bash blocks marked with `<!-- CLI-GOLDEN -->` where present. Until then, treat examples as normative UX.

### Windows notes

Primary MVP targets macOS/Linux per P2-11. Windows keychain and path separators are Growth; examples use POSIX. `jobinn.exe` alias should behave identically for argv parsing when added.

### Rate limits

On exit 6, print `Retry-After` if present. CI should fail or backoff — CLI does not auto-sleep on rate limits in MVP (avoid hidden long jobs in scripts).

### Proxy / TLS

Respect `HTTPS_PROXY` via underlying fetch stack. Custom CA bundles via Node `NODE_EXTRA_CA_CERTS` documented for enterprise. No CLI-specific MITM flags in MVP.

### Offline

`--offline` / mock mode owned by architecture + `jobs dev`; resource commands fail with exit 7 or dedicated mock read paths as specified in P2-11 — do not silently invent local durable state.

### Localization

English MVP. Error `detail` from API may be passed through unmodified.

### Semantic versioning of CLI

CLI major bumps when exit taxonomy or JSON schemas break. Adding flags is minor; removing flags is major. Align with [`07-versioning.md`](../06-sdk/07-versioning.md) spirit.

### Support bundles

`jobs support bundle` is Growth. Until then, operators paste `requestId` from errors.

---

## Extended validation narrative

Client-side validation exists only to fail fast and teach. The server remains SoT for authorization, plan limits, feature flags, and state machines. When client and server disagree, trust the server Problem+JSON and improve the client validator in a follow-up — never retry with mutated meaning.

Sparse patches must omit undefined fields rather than sending nulls unless the user explicitly clears a value (`--rate-limit none` pattern). This prevents accidental wiping of description or concurrency.

---

## Extended security narrative

Tokens in process memory should not be logged. Crash reporters (if any) must scrub `JOBINN_API_KEY` and `Authorization`. Core dumps are out of scope but document that developers should not run CLI under elevated strace logging in shared demos when using live keys.

Multi-tenant safety is enforced by API path binding (PC-07). The CLI passes project ids but must not allow `--project` from an untrusted PR build without acknowledging that secrets grant access — CI OIDC/secret cloud policies are customer responsibility.

---

## Extended testing narrative

Flaky tests often come from real clocks in follow mode and from unordered JSON keys. Mandate deterministic serializers and fake timers. Prefer contract fixtures checked into `packages/contracts-*-openapi` examples. When SDK golden fixtures exist, import them rather than forking response shapes.

Boundary tests are release-blocking: a single `pg` import fails the CLI package CI job even if unit tests pass. This protects the thin-client invariant harder than code review alone.

Smoke tests against staging must use dedicated projects and idempotency keys namespaced by CI run id to avoid collisions across concurrent pipelines.


---

## Extended operator FAQ

### Why does the CLI wrap the SDK?

Duplicating HTTP, idempotency, and error mapping would drift from [`JOBINN-P7-03`](../06-sdk/03-public-api.md). The CLI is a presentation and argv layer over the same client libraries applications use. Transport retries follow SDK policy; job retries remain server-side.

### What if OpenAPI adds a field?

CLI may expose new flags only after Phase 4/7 docs update. Do not reverse-engineer undocumented fields from staging responses into stable CLI flags.

### How should docs examples be tested?

Phase 12 prompts should generate golden tests from fenced bash blocks marked with `<!-- CLI-GOLDEN -->` where present. Until then, treat examples as normative UX.

### Windows notes

Primary MVP targets macOS/Linux per P2-11. Windows keychain and path separators are Growth; examples use POSIX. `jobinn.exe` alias should behave identically for argv parsing when added.

### Rate limits

On exit 6, print `Retry-After` if present. CI should fail or backoff — CLI does not auto-sleep on rate limits in MVP (avoid hidden long jobs in scripts).

### Proxy / TLS

Respect `HTTPS_PROXY` via underlying fetch stack. Custom CA bundles via Node `NODE_EXTRA_CA_CERTS` documented for enterprise. No CLI-specific MITM flags in MVP.

### Offline

`--offline` / mock mode owned by architecture + `jobs dev`; resource commands fail with exit 7 or dedicated mock read paths as specified in P2-11 — do not silently invent local durable state.

### Localization

English MVP. Error `detail` from API may be passed through unmodified.

### Semantic versioning of CLI

CLI major bumps when exit taxonomy or JSON schemas break. Adding flags is minor; removing flags is major. Align with [`07-versioning.md`](../06-sdk/07-versioning.md) spirit.

### Support bundles

`jobs support bundle` is Growth. Until then, operators paste `requestId` from errors.

---

## Extended validation narrative

Client-side validation exists only to fail fast and teach. The server remains SoT for authorization, plan limits, feature flags, and state machines. When client and server disagree, trust the server Problem+JSON and improve the client validator in a follow-up — never retry with mutated meaning.

Sparse patches must omit undefined fields rather than sending nulls unless the user explicitly clears a value (`--rate-limit none` pattern). This prevents accidental wiping of description or concurrency.

---

## Extended security narrative

Tokens in process memory should not be logged. Crash reporters (if any) must scrub `JOBINN_API_KEY` and `Authorization`. Core dumps are out of scope but document that developers should not run CLI under elevated strace logging in shared demos when using live keys.

Multi-tenant safety is enforced by API path binding (PC-07). The CLI passes project ids but must not allow `--project` from an untrusted PR build without acknowledging that secrets grant access — CI OIDC/secret cloud policies are customer responsibility.

---

## Extended testing narrative

Flaky tests often come from real clocks in follow mode and from unordered JSON keys. Mandate deterministic serializers and fake timers. Prefer contract fixtures checked into `packages/contracts-*-openapi` examples. When SDK golden fixtures exist, import them rather than forking response shapes.

Boundary tests are release-blocking: a single `pg` import fails the CLI package CI job even if unit tests pass. This protects the thin-client invariant harder than code review alone.

Smoke tests against staging must use dedicated projects and idempotency keys namespaced by CI run id to avoid collisions across concurrent pipelines.
