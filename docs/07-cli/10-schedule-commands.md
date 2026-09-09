# P8-10 — `jobs schedule` Commands (list / create / pause / resume / delete)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P8-10` |
| **Phase** | 8 — CLI |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Binary** | `jobs` (alias `jobinn`) |
| **Depends on** | [scheduler/api.md](../04-backend/scheduler/api.md), [P7-03 §12.10](../06-sdk/03-public-api.md), [P2-11](../02-architecture/11-cli-boundary.md), [02-exit-codes.md](./02-exit-codes.md) |
| **Feature flag** | `JOBINN_FF_SCHEDULES` — fail closed |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

Specify **`jobs schedule`** (noun singular command group matching product language) for cron/once schedules: list, create, pause, resume, delete. Delayed one-shot jobs remain `jobs jobs enqueue --delay-seconds|--run-at` — schedules are **recurring/once definitions** owned by the scheduler service.

Because schedules are **feature-flagged** in P4 (`JOBINN_FF_SCHEDULES`), this doc is **flag-aware**: when the API returns 404 for the schedules surface (public beta hide), CLI maps to exit **15** with a clear “schedules not enabled” message rather than a generic not-found dead end — while still citing P4’s public 404 choice.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| SCH-CLI-G1 | 1:1 with P4 schedule APIs | Paths cited |
| SCH-CLI-G2 | Flag-aware UX | Exit 15 + actionable hint |
| SCH-CLI-G3 | Idempotent create for CI | `--idempotency-key` |
| SCH-CLI-G4 | Safe pause/resume/delete | `--yes` |
| SCH-CLI-G5 | Teach delay vs schedule | Help differentiates enqueue delay |

---

## 3. Scope

### In

- `jobs schedule list|create|get|pause|resume|delete`  
- Optional `jobs schedule runs` list (P1)  
- Cron + timezone validation client hints  
- FF disabled behavior  

### Out

- Tick/leader internals  
- Calendar UI  
- `jobs deploy` declarative sync (see deploy doc)  
- Workflow cron (workflow engine)  

---

## 4. Requirements

| ID | Req | Pri | Cite |
|----|-----|-----|------|
| SCH-CLI-R01 | Base path `/v1/projects/{projectId}/schedules` | P0 | P4-SCH |
| SCH-CLI-R02 | Create requires Idempotency-Key | P0 | P4-SCH |
| SCH-CLI-R03 | Pause/resume POST subresources | P0 | P4-SCH |
| SCH-CLI-R04 | Delete maps to cancel/delete semantics per OpenAPI — **Select** `DELETE` if present else `POST .../cancel`; document both pending OpenAPI freeze | P0 | P4 |
| SCH-CLI-R05 | FF off → exit 15 | P0 | P4 decision 404 public |
| SCH-CLI-R06 | `--json`/`--yes`/`NO_COLOR` | P0 | CI |
| SCH-CLI-R07 | Wrap SDK `schedules.*` when enabled | P0 | P7 |
| SCH-CLI-R08 | `kind=cron` requires `--cron` + `--timezone` | P0 | P4 |

---

## 5. Architecture

```mermaid
flowchart LR
  CLI[jobs schedule] --> FF{API enabled?}
  FF -->|404 schedules| E10[exit 15]
  FF -->|yes| SDK[client.schedules]
  SDK --> API["/v1/.../schedules"]
```

**Decision ADR-P8-SCH-001 — Command noun `schedule` vs `schedules`**

| Alt | Decision |
|-----|----------|
| `jobs schedules` | Matches REST plural |
| **`jobs schedule`** | Matches README planned surface + spoken UX | **Select**; accept `schedules` as hidden alias |

**Decision ADR-P8-SCH-002 — FF mapping**

| Alt | Pros | Cons | Decision |
|-----|------|------|----------|
| A. Exit 4 not found | Matches HTTP | Confusing DX | Reject |
| B. **Exit 15 feature disabled** | Actionable | Extra code | **Select** when body/code indicates feature or path missing for schedules resource |
| C. Exit 8 | Wrong | — | Reject |

Heuristic: if path is schedules and status 404 with code `JOBINN-FEATURE-DISABLED` **or** CLI known-ff cache — exit 15. Pure unknown schedule id on enabled cluster remains exit 4.

**Decision ADR-P8-SCH-003 — Delete vs cancel**

Product status includes `cancelled`. CLI `delete` should:

1. Call documented destroy/cancel endpoint.  
2. Be idempotent where API is.  
3. Require `--yes`.

If OpenAPI only has pause + status cancelled via patch, implement `delete` as cancel alias and document.

---

## 6. Folder Structure

```text
apps/cli/src/commands/schedule/
  list.ts create.ts get.ts pause.ts resume.ts delete.ts runs.ts
  feature.ts   # maps FF errors → exit 15
```

---

## 7. Component Hierarchy

Router → subcommands → SchedulesClient → FeatureGate mapper → Printer.

---

## 8. Data Flow

```text
create flags → validate kind → Idempotency-Key → POST → Schedule
pause → POST .../pause → Schedule
resume → POST .../resume → Schedule
delete → DELETE/cancel → 204/200
list → cursor page
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant U
  participant CLI
  participant API
  U->>CLI: schedule create --cron "0 * * * *" ...
  CLI->>API: POST /schedules
  alt FF off
    API-->>CLI: 404
    CLI-->>U: exit 15 schedules not enabled
  else ok
    API-->>CLI: 201
    CLI-->>U: exit 0
  end
```

```mermaid
sequenceDiagram
  participant CLI
  participant API
  CLI->>API: POST .../pause
  API-->>CLI: 200 paused
```

---

## 10. Mermaid — delay vs schedule

```mermaid
flowchart TB
  Need[Need future work?] --> One{One-time delay?}
  One -->|yes| Enq["jobs jobs enqueue --delay-seconds / --run-at"]
  One -->|recurring or named once def| Sch["jobs schedule create"]
```

---

## 11. Database

**N/A.** Server tables `schedules.schedules` / `schedule_runs` (P3-05).

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
type ScheduleCreateFlags = {
  name: string;
  kind: "cron" | "once";
  cron?: string;
  timezone?: string;
  runAt?: string;
  queue: string;
  jobType: string;
  payload: string; // JSON or @file
  overlapPolicy?: "forbid" | "allow" | "replace";
  catchUpPolicy?: "skip" | "fire_once" | "fire_all_capped";
  maxCatchUp?: number;
  idempotencyKey?: string;
};
```

---

## 13. API Design — Commands

### Global flags

| Flag | Env | Purpose |
|------|-----|---------|
| `--json` | — | JSON stdout |
| `--yes` | — | Confirm mutations |
| `--project` | `JOBINN_PROJECT_ID` | Scope |
| `--api-key` | `JOBINN_API_KEY` | Auth |
| `--no-color` | `NO_COLOR` | Plain |
| `--cursor` / `--limit` | — | List |

---

### 13.1 `jobs schedule list`

**HTTP:** `GET .../schedules?cursor&limit`  
**SDK:** `schedules.list`

#### Syntax

```bash
jobs schedule list [--status active,paused] [--cursor c] [--limit 50] [--json]
```

#### Examples

```bash
jobs schedule list --json
NO_COLOR=1 jobs schedule list
```

#### Errors / Exit

FF off → 15; auth → 3; empty → 0.

#### UX

Columns: `ID`, `NAME`, `KIND`, `CRON/AT`, `QUEUE`, `STATUS`, `NEXT_RUN`.

---

### 13.2 `jobs schedule create`

**HTTP:** `POST .../schedules` + `Idempotency-Key`  
**SDK:** `schedules.create`

#### Syntax

```bash
jobs schedule create <name> --kind cron|once [flags]
```

#### Flags

| Flag | Required | Notes |
|------|----------|-------|
| `--kind` | yes | `cron` or `once` |
| `--cron` | if cron | 5/6 field per server validator |
| `--timezone` | if cron | IANA |
| `--run-at` | if once | RFC3339 |
| `--queue` | yes | |
| `--job-type` | yes | |
| `--payload` | yes | JSON/@file |
| `--overlap-policy` | no | default server |
| `--catch-up-policy` | no | |
| `--max-catch-up` | no | |
| `--idempotency-key` | recommended | auto if omitted |
| `--yes` | CI | |

#### Examples

```bash
jobs schedule create hourly-sync \
  --kind cron --cron "0 * * * *" --timezone America/Los_Angeles \
  --queue default --job-type sync.run --payload '{}' \
  --idempotency-key sched-hourly-sync-v1 --yes --json

jobs schedule create one-shot-report \
  --kind once --run-at 2026-12-01T00:00:00Z \
  --queue default --job-type report.gen --payload @./p.json --yes
```

#### Errors / Exit

| Condition | Exit |
|-----------|------|
| Missing cron/tz | 2 |
| Invalid cron (client or `JOBINN-VALIDATION-CRON`) | 2 |
| FF off | 10 |
| Conflict name / idempotency | 5 |
| Auth | 3 |

#### UX / Security / Testing

Human success prints next run if present. Cron expressions can be sensitive to escaping in shells — prefer single quotes. Tests: FF mapper; XOR kind fields; idempotent replay header if any.

---

### 13.3 `jobs schedule get`

```bash
jobs schedule get <scheduleId> [--json]
```

404 → 4 (when FF on); FF off → 15 for list/create entry, get by id on disabled may also 15.

---

### 13.4 `jobs schedule pause` / `resume`

**HTTP:** `POST .../schedules/{id}/pause|resume`

#### Syntax

```bash
jobs schedule pause <id> --yes [--json]
jobs schedule resume <id> --yes [--json]
```

#### Examples

```bash
jobs schedule pause 018f… --yes
jobs schedule resume 018f… --yes --json
```

#### Errors

Conflict state → 5; not found → 4; auth → 3; missing yes → 2.

#### UX

Pause copy: “Stops future fires; in-flight enqueued jobs unaffected.”

---

### 13.5 `jobs schedule delete`

#### Syntax

```bash
jobs schedule delete <id> --yes [--json]
```

#### Semantics

Cancels schedule definition (status `cancelled` / deleted per API). Idempotent delete → exit 0.

#### Errors

Same family as pause; FF → 15.

---

### 13.6 `jobs schedule runs` (optional P1)

```bash
jobs schedule runs <id> [--cursor] [--limit] [--json]
```

**HTTP:** `GET .../schedules/{id}/runs`  
Exit codes standard; empty 0.

---

## 14. Events

**N/A** CLI emit. Server schedule.* outbox.

---

## 15. Security

Scopes `schedules:read|write`. Cron can enqueue privileged job types — treat create as sensitive as enqueue. `--yes` required non-interactive.

---

## 16. Performance

List/create rare vs enqueue. No local cron evaluator beyond light client validation.

---

## 17. Testing

| Case | Expect |
|------|--------|
| FF off create | exit 15 |
| Valid cron create mock 201 | 0 |
| Invalid tz | 2 |
| Pause without yes in CI | 2 |
| Idempotent create | 0 + replay messaging if applicable |
| `NO_COLOR` list | no ANSI |

---

## 18. Future Expansion

- `jobs deploy` schedule-as-code  
- Dry-run next N fires  
- Bulk pause  

---

## 19. Implementation Order

1. FeatureGate mapper  
2. list/get  
3. create  
4. pause/resume/delete  
5. runs  

---

## 20. Exit codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 2 | Usage/validation |
| 3 | Auth |
| 4 | Schedule not found (FF on) |
| 5 | Conflict |
| 6 | Rate/quota |
| 7 | Network |
| 8 | Server |
| 15 | Schedules feature disabled / deferred surface |
| 9 | SIGINT / canceled |

See [`02-exit-codes.md`](./02-exit-codes.md).


---

## 21. CI recipes

### Create schedule only if feature enabled

```bash
set +e
jobs schedule list --json >/tmp/sched.json
code=$?
set -e
if [ "$code" -eq 15 ]; then
  echo "schedules disabled — skipping"
  exit 0
fi
if [ "$code" -ne 0 ]; then exit $code; fi
jobs schedule create ci-heartbeat \
  --kind cron --cron "*/15 * * * *" --timezone UTC \
  --queue default --job-type ci.heartbeat --payload '{}' \
  --idempotency-key "ci-heartbeat-$GITHUB_SHA" --yes --json
```

### Pause all matching prefix (careful)

MVP: no bulk API — script page loop with `--yes` per id; document rate-limit risk.

---

## 22. Deferred / flag messaging (normative)

```text
Schedules are not enabled for this project/API (JOBINN_FF_SCHEDULES).
Delayed one-shot work: jobs jobs enqueue --delay-seconds N
Docs: https://jobinn.dev/docs/schedules
```

Exit 15.

When deferred entirely in early MVP binary builds, `jobs schedule --help` may still render with footer “Available when schedules feature flag is on.”

---

## 23. JSON schema (Schedule)

Align with P4 DTO:

```json
{
  "id": "018f…",
  "projectId": "018f…",
  "name": "hourly-sync",
  "kind": "cron",
  "cronExpression": "0 * * * *",
  "timezone": "America/Los_Angeles",
  "queue": "default",
  "jobType": "sync.run",
  "payload": {},
  "overlapPolicy": "forbid",
  "catchUpPolicy": "skip",
  "nextRunAt": "2026-09-09T13:00:00.000Z",
  "status": "active",
  "createdAt": "…",
  "updatedAt": "…"
}
```

---

## 24. Validation matrix

| Kind | Required flags | Forbidden together |
|------|----------------|--------------------|
| cron | cron, timezone, queue, job-type, payload | run-at |
| once | run-at, queue, job-type, payload | cron/timezone |

Shell escaping: document `--cron '0 0 * * *'`.

---

## 25. Operator runbook — rotate cron safely

1. `jobs schedule pause $OLD --yes`  
2. Create new definition with new idempotency key  
3. Verify `nextRunAt`  
4. `jobs schedule delete $OLD --yes`  

Avoid delete-first to prevent missed windows.

---

## 26. Relationship to SDK

```ts
await schedules.create({ name, kind: "cron", cronExpression, timezone, queue, jobType, payload });
await schedules.pause(id);
await schedules.resume(id);
```

CLI flags use `--job-type` ↔ `jobType`, `--cron` ↔ `cronExpression`.

---

## 27. Failure modes

| Scenario | Behavior |
|----------|----------|
| Clock skew once runAt past | Server validation error → 2 |
| Overlap forbid while running | Server skip/fail run — inspect `schedule runs` |
| Network mid-create | Retry with same idempotency key |

---

## 28. Observability

User-Agent + request id; print nextRunAt prominently on create/resume.

---

## 29. Accessibility / CI

No spinners with `--json`/`CI`; pause/resume/delete never prompt if `--yes`.

---

## 30. Review Checklist

- [x] Flag-aware exit 15 documented with P4 404 cite
- [x] Delay vs schedule teaching present
- [x] Create/list/pause/resume/delete syntax complete
- [x] Idempotency-Key on create
- [x] `--json`/`--yes`/`NO_COLOR`
- [x] SDK mapping table
- [x] Mermaid + sequences
- [x] Delete semantics ADR
- [x] CI recipe handles exit 15
- [x] Testing matrix
- [x] Documentation only
- [x] Hidden `schedules` alias noted

---

## 31. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P8-SCH-001 | `jobs schedule` primary noun |
| ADR-P8-SCH-002 | FF → exit 15 |
| ADR-P8-SCH-003 | delete = API cancel/delete |

**End of JOBINN-P8-10**


---

## 32. Worked example — hourly job with pause window

```bash
# Create
jobs schedule create etl-hourly   --kind cron --cron "0 * * * *" --timezone UTC   --queue default --job-type etl.tick --payload '{"src":"main"}'   --overlap-policy forbid --catch-up-policy skip   --idempotency-key etl-hourly-v1 --yes --json | tee /tmp/s.json
SID=$(jq -r .id /tmp/s.json)

# Verify
jobs schedule get "$SID" --json | jq '{status,nextRunAt,cronExpression}'

# Maintenance window
jobs schedule pause "$SID" --yes
# ... migrate ...
jobs schedule resume "$SID" --yes --json | jq .nextRunAt

# Retire
jobs schedule delete "$SID" --yes
```

---

## 33. Flag ↔ DTO map

| Flag | DTO |
|------|-----|
| `--kind` | `kind` |
| `--cron` | `cronExpression` |
| `--timezone` | `timezone` |
| `--run-at` | `runAt` |
| `--queue` | `queue` |
| `--job-type` | `jobType` |
| `--payload` | `payload` |
| `--overlap-policy` | `overlapPolicy` |
| `--catch-up-policy` | `catchUpPolicy` |
| `--max-catch-up` | `maxCatchUp` |

---

## 34. Error catalog (schedule-specific)

| Code | Exit | Notes |
|------|------|-------|
| `JOBINN-VALIDATION-CRON` | 2 | |
| `JOBINN-VALIDATION-TIMEZONE` | 2 | |
| `JOBINN-NOT_FOUND-SCHEDULE` | 4 | |
| `JOBINN-CONFLICT-STATE` | 5 | bad pause/resume |
| `JOBINN-FEATURE-DISABLED` | 10 | |
| 404 without body on schedules base | 10 | public hide |

---

## 35. Help footer (normative)

```text
One-time delays: use `jobs jobs enqueue --delay-seconds` (not schedules).
Schedules require JOBINN_FF_SCHEDULES on the API.
```

---

## 36. Negative tests checklist

- [x] create cron without timezone → 2
- [x] create once with cron → 2
- [x] pause without --yes in CI → 2
- [x] FF off list → 15
- [x] delete idempotent second call → 0
- [x] alias `jobs schedules list` works

---

## 37. Performance notes

Client-side cron validation should use a well-known library; do not reimplement cron quirks differently from server — on mismatch, trust server error.

---

## 38. Implementation Phase 12 reminders

- Wire FeatureGate before any schedule command network call optional probe `GET .../schedules?limit=1` caching result for 60s in process only (CLI short-lived — optional).  
- Prefer SDK methods.  
- Golden help text includes delay vs schedule tip.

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

## Appendix E — Cron quoting examples by shell

```bash
# zsh/bash — single quotes protect *
jobs schedule create x --kind cron --cron "0 * * * *" --timezone UTC ...

# Avoid:
# --cron 0 * * * *     # shell glob expansion risk
```

Windows PowerShell users should pass `--cron '0 * * * *'` and prefer `--json` for scripting.

---

## Appendix F — Overlap and catch-up operator guide

| Policy | When to use |
|--------|-------------|
| overlap forbid | Default ETL |
| overlap allow | Embarrassingly parallel ticks |
| overlap replace | Latest-wins sensors |
| catch-up skip | Metrics ticks OK to miss |
| catch-up fire_once | Collapse backlog |
| catch-up fire_all_capped | Need bounded replay after outage |

CLI only passes policies through; semantics owned by scheduler service docs.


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
