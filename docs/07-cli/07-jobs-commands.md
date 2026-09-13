# P8-07 — `jobs jobs` Commands (list / get / cancel / replay / enqueue)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P8-07` |
| **Phase** | 8 — CLI |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Binary** | `jobs` (alias `joborc`) |
| **Depends on** | [`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md), [`queue-service/api.md`](../04-backend/queue-service/api.md), [`JOBORC-P7-03`](../06-sdk/03-public-api.md), [`JOBORC-P7-06`](../06-sdk/06-authentication.md), [`00-product` PC-01](../00-product/10-mvp-scope.md), [`02-exit-codes.md`](./02-exit-codes.md), [`01-cli-architecture.md`](./01-cli-architecture.md) |
| **Blocks** | Phase 12 CLI command implementation prompts |
| **Rule** | **Documentation only.** Shell examples are normative UX, not shipped source. |

---

## 1. Purpose

This document freezes the **`jobs jobs`** resource group: list, get, cancel, replay, and enqueue. These commands are the CLI mirror of PC-01 (`await jobs.enqueue(...)`) and of SDK `client.jobs.*` ([`JOBORC-P7-03`](../06-sdk/03-public-api.md)). The CLI is a **thin `/v1` client**: it wraps `@joborc/sdk` where practical and never opens Postgres/Redis ([`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md)).

**Enqueue is the teaching surface.** Help text, success messages, and examples must show the SDK equivalent so developers learn one mental model: enqueue from code in production; use CLI for ops, demos, and CI smoke.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| JOBS-CLI-G1 | 1:1 mapping to P4 job APIs | Every subcommand cites HTTP path |
| JOBS-CLI-G2 | PC-01 teaching on enqueue | Post-success tip prints `await jobs.enqueue(...)` |
| JOBS-CLI-G3 | CI-friendly | `--json`, `--yes`, `NO_COLOR`, stable exit codes |
| JOBS-CLI-G4 | Safe mutations | Cancel/replay require `--yes` when non-TTY |
| JOBS-CLI-G5 | Cursor lists without inventing offsets | `--cursor` / `--limit` only |
| JOBS-CLI-G6 | Idempotent enqueue DX | `--idempotency-key` + header replay messaging |

---

## 3. Scope

### 3.1 In scope

- `jobs jobs list|get|cancel|replay|enqueue`
- Table / JSON / quiet output modes
- Filters: `status`, `queue`, `job-type`, optional `q` (ILIKE via search-backed list)
- Idempotency-Key on enqueue
- Mapping Problem+JSON → exit codes
- Teaching copy for PC-01

### 3.2 Out of scope

- Worker claim/complete (SDK WorkerManager / `jobs dev`)
- Bulk cancel/replay (Growth)
- Direct DLQ redrive bulk (cite P4 DLQ list separately if needed)
- Top-level `jobs replay` alias details beyond cross-link ([`09-logs-replay-workers.md`](./09-logs-replay-workers.md))
- Creating queues (see [`08-queues-commands.md`](./08-queues-commands.md))

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| JOBS-CLI-R01 | Thin client via SDK or OpenAPI HTTP only | P0 | P2-11 |
| JOBS-CLI-R02 | Enqueue → `POST /v1/projects/{projectId}/jobs` + `Idempotency-Key` | P0 | P4-QS-API |
| JOBS-CLI-R03 | List excludes payload; get includes payload | P0 | P4-QS-API |
| JOBS-CLI-R04 | Cancel/replay POSTs; no invented DELETE | P0 | P7-03 |
| JOBS-CLI-R05 | Non-interactive never prompts | P0 | P2-11 CLI-FR-08 |
| JOBS-CLI-R06 | `--json` writes only JSON to stdout; diagnostics to stderr | P0 | UX/CI |
| JOBS-CLI-R07 | Honor `NO_COLOR` / `--no-color` | P0 | CI |
| JOBS-CLI-R08 | Enqueue help teaches SDK one-liner | P0 | PC-01 |
| JOBS-CLI-R09 | `delaySeconds` XOR `runAt` validated client-side → exit 2 | P0 | P4 |
| JOBS-CLI-R10 | Scopes: read vs write from API key | P0 | P4-KEYS |

---

## 5. Architecture

```mermaid
flowchart LR
  U[User / CI] --> CLI[apps/cli jobs jobs *]
  CLI --> SDK["@joborc/sdk client.jobs"]
  SDK --> HTTP["OpenAPI /v1"]
  HTTP --> QS[Queue Service]
  CLI -.->|forbidden| PG[(Postgres)]
  CLI -.->|forbidden| RD[(Redis)]
```

**Decision ADR-P8-JOBS-001 — Nested `jobs jobs` vs top-level `jobs enqueue`**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Top-level `jobs enqueue` only | Short | Competes with PC-01 noun; pollutes root | Reject sole |
| B. **`jobs jobs enqueue` + optional Growth alias** | Matches SDK `jobs.*`; discoverable | Extra token | **Select** |
| C. `jobs job enqueue` singular | Grammar | Breaks plural resource convention | Reject |

**Decision ADR-P8-JOBS-002 — CLI wraps SDK**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Raw fetch only | Fewer deps | Duplicates idempotency/errors | Reject |
| B. **Always `@joborc/sdk`** | One client brain | Version coupling | **Select** |
| C. Mix | Flexibility | Drift | Reject |

---

## 6. Folder Structure

```text
apps/cli/src/commands/jobs/
  index.ts          # commander/yargs router
  list.ts
  get.ts
  cancel.ts
  replay.ts
  enqueue.ts
  presenters.ts     # table/json/quiet
```

Presentation-only printers; domain errors from SDK (`JOBORC-*`).

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Router[jobs jobs] --> List
  Router --> Get
  Router --> Cancel
  Router --> Replay
  Router --> Enqueue
  List --> Ctx[CliContext]
  Get --> Ctx
  Cancel --> Ctx
  Replay --> Ctx
  Enqueue --> Ctx
  Ctx --> Client[JobOrcClient.jobs]
  Ctx --> Printer
  Ctx --> Creds[CredentialsStore]
```

---

## 8. Data Flow

```text
argv → parse flags → resolve project/auth → SDK method → map DTO → print → exit code
```

Enqueue:

```text
jobType + payload + options
  → ensure Idempotency-Key (flag or auto UUID)
  → POST /jobs
  → print id (+ PC-01 tip unless --quiet/--json)
```

---

## 9. Sequence Diagrams

### 9.1 Enqueue (PC-01 teaching)

```mermaid
sequenceDiagram
  participant U as Developer
  participant CLI as jobs jobs enqueue
  participant SDK as client.jobs
  participant API as POST /v1/.../jobs
  U->>CLI: billing.charge --payload '{"orderId":"42"}'
  CLI->>SDK: enqueue(type, payload, opts)
  SDK->>API: Idempotency-Key + body
  API-->>SDK: 201 JobHandle
  SDK-->>CLI: handle
  CLI-->>U: id + tip: await jobs.enqueue(...)
```

### 9.2 Cancel conflict

```mermaid
sequenceDiagram
  participant CLI
  participant API
  CLI->>API: POST .../cancel
  API-->>CLI: 409 JOBORC-CONFLICT-STATE
  CLI-->>CLI: exit 5 + Problem+JSON to stderr (or --json object)
```

---

## 10. Mermaid — Subcommand map

```mermaid
mindmap
  root((jobs jobs))
    enqueue
      PC-01 teaching
      Idempotency-Key
    list
      filters + cursor
    get
      payload included
    cancel
      --yes
    replay
      resetAttempts
```

---

## 11. Database

**N/A.** CLI stores no job SoR. Credentials/config only per P2-11.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
export type JobsEnqueueFlags = {
  jobType: string;
  payload?: string;          // JSON string or @file.json
  queue?: string;
  priority?: number;
  delaySeconds?: number;
  runAt?: string;
  maxAttempts?: number;
  timeoutSeconds?: number;
  idempotencyKey?: string;
  json?: boolean;
  quiet?: boolean;
};

export type JobsListFlags = {
  status?: string[];
  queue?: string;
  jobType?: string;
  q?: string;
  cursor?: string;
  limit?: number;
  json?: boolean;
};
```

---

## 13. API Design (commands)

### Global flags (all resource commands)

| Flag | Env | Purpose |
|------|-----|---------|
| `--json` | — | Machine-readable stdout; no spinners |
| `--quiet` / `-q` | — | Suppress human chrome; ids/status only |
| `--yes` / `-y` | — | Skip confirmations (required in CI for mutating cmds) |
| `--project <id>` | `JOBORC_PROJECT_ID` | Project scope |
| `--org <id>` | `JOBORC_ORG_ID` | Org context when needed |
| `--profile <name>` | `JOBORC_PROFILE` | Credentials profile |
| `--api-key <secret>` | `JOBORC_API_KEY` | Prefer env in CI; flag warns |
| `--base-url <url>` | `JOBORC_BASE_URL` | Override API host |
| `--no-color` | `NO_COLOR` / `JOBORC_NO_COLOR=1` | Disable ANSI |
| `--cursor <c>` | — | Opaque list cursor |
| `--limit <n>` | — | Page size (default 50, max per OpenAPI) |

Non-interactive: if stdin is not a TTY **or** `CI=true` **or** `--yes` on mutating paths, never prompt.

---

### 13.1 `jobs jobs enqueue` — PC-01

**HTTP:** `POST /v1/projects/{projectId}/jobs` ([P4-QS §12.4](../04-backend/queue-service/api.md))  
**SDK:** `client.jobs.enqueue(jobType, payload, options)` ([P7-03 §12.1](../06-sdk/03-public-api.md))

#### Syntax

```bash
jobs jobs enqueue <jobType> [flags]
jobs jobs enqueue billing.charge --payload '{"orderId":"42"}'
jobs jobs enqueue billing.charge --payload @./payload.json --queue default
```

#### Flags

| Flag | Required | Default | Notes |
|------|----------|---------|-------|
| `<jobType>` | yes | — | `^[a-zA-Z][a-zA-Z0-9._-]*$` |
| `--payload <json\|@file>` | yes* | — | JSON value; `@path` reads file |
| `--queue <name>` | no | `default` | Kebab queue name |
| `--priority <n>` | no | server | -1000..1000 |
| `--delay-seconds <n>` | no | — | XOR `--run-at` |
| `--run-at <rfc3339>` | no | — | XOR `--delay-seconds` |
| `--max-attempts <n>` | no | server | 1..100 |
| `--timeout-seconds <n>` | no | server | 1..86400 |
| `--idempotency-key <k>` | no | auto UUID | 1–256 chars |
| `--json` / `--quiet` | no | — | Output modes |

\* Interactive may prompt for payload once; **CI must pass `--payload`** (else exit 2).

#### Examples

```bash
# Human demo — teaches PC-01
jobs jobs enqueue email.send --payload '{"to":"a@b.co"}'
# stdout tip:
# Enqueued job 018f… (status=queued)
# Equivalent SDK: await jobs.enqueue("email.send", { to: "a@b.co" })

# CI smoke
export JOBORC_API_KEY=jk_live_…
export JOBORC_PROJECT_ID=018f…
jobs jobs enqueue smoke.ping --payload '{}' --idempotency-key "ci-$GITHUB_RUN_ID" --json
# {"id":"…","status":"queued","idempotencyReplayed":false}

# Delayed
jobs jobs enqueue billing.charge --payload @order.json --delay-seconds 300 --yes
```

#### Errors

| Condition | `JOBORC-*` / HTTP | Exit |
|-----------|-------------------|------|
| Bad JSON payload / XOR delay+runAt | validation | 2 |
| Unauthorized | 401/403 | 3 |
| Queue missing | 404 | 4 |
| Idempotency fingerprint conflict | `JOBORC-CONFLICT-IDEMPOTENCY` 409 | 5 |
| Quota | `JOBORC-QUOTA-EXCEEDED` 402 | 6 |
| Network | — | 7 |
| 5xx | Problem+JSON | 8 |

Idempotent **replay** of same key+fingerprint → still exit **0**; human mode prints `idempotency replayed`; JSON sets `idempotencyReplayed: true` (header `Idempotency-Replayed`).

#### Exit codes

See taxonomy table below. Success always `0` including empty-feeling enqueue that returned 201.

#### UX notes

- Spinners only on TTY and not `--json`.
- Never print full API key.
- Teaching tip **omitted** for `--json` / `--quiet`.
- Color status tokens respect `NO_COLOR`.

#### Security

- Prefer `JOBORC_API_KEY` over `--api-key`.
- Payload may contain PII — do not log payload at info level; `--json` is intentional stdout.
- Requires `jobs:write` / enqueue scope family.

#### Testing

- Unit: XOR flag validation; `@file` load; auto idempotency key generation.
- Integration: mock API 201 / 409 conflict / Idempotency-Replayed.
- Golden: `--json` enqueue snapshot.
- Boundary: no `pg` import in command module.

---

### 13.2 `jobs jobs list`

**HTTP:** `GET /v1/projects/{projectId}/jobs?...` ([P4-QS §12.5](../04-backend/queue-service/api.md); filters/q via [search API](../04-backend/search/api.md))  
**SDK:** `client.jobs.list(params)`

#### Syntax

```bash
jobs jobs list [--status queued,failed] [--queue default] [--job-type billing.charge] [--q text] [--cursor c] [--limit 50] [--json]
```

#### Flags

| Flag | Notes |
|------|-------|
| `--status` | CSV of enum statuses |
| `--queue` | Queue **name** |
| `--job-type` | Equality preferred |
| `--q` | Bounded ILIKE; max length enforced (exit 2 if too long client-side) |
| `--cursor` / `--limit` | Opaque cursor pagination |

#### Examples

```bash
jobs jobs list --status failed --limit 20
jobs jobs list --json | jq '.data[].id'
jobs jobs list --cursor "$NEXT" --json
```

#### Errors / Exit

| Condition | Exit |
|-----------|------|
| Bad status enum / q too long | 2 |
| Auth | 3 |
| `JOBORC-SEARCH-TIMEOUT` | 8 or mapped retryable → prefer 8 with stderr hint |
| Network | 7 |

Empty `data: []` → exit **0**.

#### UX

Table columns: `ID`, `TYPE`, `QUEUE`, `STATUS`, `ATTEMPTS`, `CREATED`. No payload column. Print `nextCursor` footer in human mode; JSON includes `nextCursor`.

---

### 13.3 `jobs jobs get`

**HTTP:** `GET .../jobs/{jobId}`  
**SDK:** `client.jobs.get(id)`

#### Syntax

```bash
jobs jobs get <jobId> [--json] [--quiet]
```

#### Examples

```bash
jobs jobs get 018f…
jobs jobs get 018f… --json | jq .payload
```

#### Errors / Exit

404 → 4; 401/403 → 3; network → 7; 5xx → 8.

#### UX

Human mode pretty-prints status + payload as indented JSON. Quiet prints `id\tstatus` only.

---

### 13.4 `jobs jobs cancel`

**HTTP:** `POST .../jobs/{jobId}/cancel`  
**SDK:** `client.jobs.cancel(id)` — **no default POST transport retry** (P7)

#### Syntax

```bash
jobs jobs cancel <jobId> [--yes] [--json]
```

#### Flags

`--yes` required when non-TTY / `CI=true`; otherwise interactive confirm.

#### Examples

```bash
jobs jobs cancel 018f… --yes --json
```

#### Errors / Exit

| Condition | Exit |
|-----------|------|
| Missing `--yes` in CI | 2 |
| 404 | 4 |
| Already terminal / 409 | 5 |
| Auth | 3 |

#### UX / Security

Confirm copy: “Cancel job {id} ({status})? This stops future attempts.” Never cancel without explicit yes in scripts.

#### Testing

Mock 200 and 409; assert no SDK auto-retry on cancel.

---

### 13.5 `jobs jobs replay`

**HTTP:** `POST .../jobs/{jobId}/replay` body `{ resetAttempts?: boolean }`  
**SDK:** `client.jobs.replay(id, { resetAttempts })`

Alias: top-level `jobs replay` — same implementation ([`09`](./09-logs-replay-workers.md)).

#### Syntax

```bash
jobs jobs replay <jobId> [--reset-attempts] [--yes] [--json]
```

#### Examples

```bash
jobs jobs replay 018f… --yes
jobs jobs replay 018f… --reset-attempts --yes --json
```

#### Errors / Exit

Not replayable (not failed/DLQ) → 5; 404 → 4; auth → 3.

#### UX

Explain `resetAttempts=false` keeps attempt history counters unless flag set (server policy per P4).

---

## 14. Events

**N/A** for CLI emission. Server emits `job.*` outbox; CLI may later subscribe SSE for follow (Growth / logs follow).

---

## 15. Security

| Topic | Control |
|-------|---------|
| Tokens | Keychain / env; never echo |
| `--api-key` | Warn once to stderr |
| Tenant | Project id from config/flags; API enforces PC-07 |
| Payload secrets | Treat stdout as sensitive when printing get/enqueue json |
| Audit | Prefer dashboard for human audit; CLI is operator tool |

---

## 16. Performance

- List default limit 50; discourage unbounded loops without cursor.
- Prefer `--json` in CI (no spinner timers).
- Enqueue: single RTT; SDK keepalive reused across subcommands in one process only (CLI is short-lived — connection per invoke OK).

---

## 17. Testing

| Layer | Cases |
|-------|-------|
| Unit | Flag XOR, payload `@file`, confirm gating |
| Integration | Mock OpenAPI: enqueue/list/get/cancel/replay |
| Contract | Exit code matrix vs Problem+JSON |
| Snapshot | `--json` golden files |
| Boundary lint | No DB drivers in `apps/cli` |

---

## 18. Future Expansion

- `jobs jobs batch-enqueue` (Growth; cite P4 future)
- `--follow` after enqueue (poll get until terminal)
- DLQ list subcommand under `jobs jobs dlq`
- Watch mode with SSE

---

## 19. Implementation Order

1. Shared presenter + exit mapper.  
2. `get` + `list`.  
3. `enqueue` + PC-01 tip.  
4. `cancel` + `replay` with `--yes`.  
5. CI goldens + boundary lint.  

---

## 20. Exit code taxonomy (binding)

| Code | Meaning | Typical triggers |
|------|---------|------------------|
| `0` | Success | Happy path; empty list still success |
| `1` | Generic failure | Unexpected; prefer specific codes |
| `2` | Usage / validation | Bad flags, XOR conflicts, missing args |
| `3` | Auth | Missing/invalid credentials, 401/403 |
| `4` | Not found | 404 `JOBORC-*-NOT_FOUND` |
| `5` | Conflict | 409 cancel/replay/idempotency/state |
| `6` | Rate / quota | 429 / 402 `JOBORC-RATE_*` / `JOBORC-QUOTA-*` |
| `7` | Network | DNS, TLS, timeout, connection refused |
| `8` | Server | 5xx Problem+JSON |
| `15` | Feature disabled / deferred | Schedule FF off → mapped 404 |
| `9` | Canceled | SIGINT on `--follow` ([`02-exit-codes.md`](./02-exit-codes.md)) |

Normative detail: [`02-exit-codes.md`](./02-exit-codes.md) (sibling Phase 8 doc).

---

## 21. Review Checklist

- [x] ADR nested `jobs jobs` recorded with alternatives
- [x] Enqueue cites P4 path + P7 SDK + PC-01 teaching
- [x] Idempotency-Key + Idempotency-Replayed behavior specified
- [x] List/get payload rules match P4
- [x] Cancel/replay `--yes` / non-interactive rules clear
- [x] Exit codes map to `JOBORC-*` and `02-exit-codes.md`
- [x] `--json`, `--yes`, `NO_COLOR` covered
- [x] Mermaid architecture + sequences present
- [x] Security token storage cited (no plaintext project secrets)
- [x] Testing matrix includes boundary lint
- [x] Documentation only — no CLI source tree invented beyond illustrative paths
- [x] Cross-links to queues/logs/replay docs valid

---

## 22. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P8-JOBS-001 | Resource group `jobs jobs *` |
| ADR-P8-JOBS-002 | Wrap `@joborc/sdk` jobs namespace |
| ADR-P8-JOBS-003 | PC-01 tip on human enqueue success |
| ADR-P8-JOBS-004 | Mutating commands require `--yes` when non-interactive |

**End of JOBORC-P8-07**


---

## 23. Operator runbooks (normative examples)

### 23.1 Smoke enqueue in GitHub Actions

```yaml
- name: JobOrc enqueue smoke
  env:
    JOBORC_API_KEY: ${{ secrets.JOBORC_API_KEY }}
    JOBORC_PROJECT_ID: ${{ vars.JOBORC_PROJECT_ID }}
    NO_COLOR: "1"
  run: |
    jobs jobs enqueue ci.smoke --payload '{"sha":"'"$GITHUB_SHA"'"}' \
      --idempotency-key "gha-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT" \
      --json > /tmp/job.json
    test "$(jq -r .status /tmp/job.json)" = "queued"
```

Exit expectations: `0` on create or idempotent replay; `5` if key reused with different payload (fail the job intentionally).

### 23.2 Drain failed jobs carefully

```bash
# List failures
jobs jobs list --status failed --json > failed.json
# Inspect one
jobs jobs get "$(jq -r '.data[0].id' failed.json)" --json | jq '{id,lastErrorCode,lastErrorMessage,payload}'
# Replay without resetting attempts
jobs jobs replay "$(jq -r '.data[0].id' failed.json)" --yes --json
```

Do **not** script blind replay of entire pages in MVP without human review — conflict and thundering herd risk. Growth may add filtered bulk with rate limits.

### 23.3 Cancel a stuck queued job

```bash
jobs jobs get "$ID" --json | jq .status
jobs jobs cancel "$ID" --yes --json
```

If status is already `succeeded`/`failed`/`cancelled`, expect exit `5` (`JOBORC-CONFLICT-STATE` or equivalent). Treat exit `5` as “no-op needed” only when your automation explicitly documents that policy; default CI should fail closed on unexpected conflicts.

### 23.4 Teaching workshop script

Facilitators should run enqueue **without** `--quiet` so attendees see:

```text
Enqueued job 018f… (status=queued)
Equivalent SDK: await jobs.enqueue("demo.hello", { name: "Ada" })
```

Then open dashboard (`jobs dashboard`) or `jobs jobs get` to reinforce observe → replay loop. This is intentional product pedagogy, not noise.

---

## 24. Output schemas (`--json`)

### Enqueue / get / cancel / replay success object

Align field names with SDK `Job` / `JobHandle` ([P7-03](../06-sdk/03-public-api.md)):

```json
{
  "id": "018f…",
  "projectId": "018f…",
  "queue": "default",
  "jobType": "billing.charge",
  "status": "queued",
  "priority": 0,
  "attemptCount": 0,
  "maxAttempts": 5,
  "payload": { "orderId": "42" },
  "createdAt": "2026-09-09T12:00:00.000Z",
  "updatedAt": "2026-09-09T12:00:00.000Z",
  "idempotencyReplayed": false,
  "requestId": "018f…"
}
```

List responses:

```json
{
  "data": [ { "id": "…", "jobType": "…", "queue": "…", "status": "…", "attemptCount": 1, "createdAt": "…" } ],
  "nextCursor": "eyJ…",
  "requestId": "018f…"
}
```

Error object on stdout **only** when `--json` (otherwise Problem+JSON summary on stderr):

```json
{
  "error": {
    "code": "JOBORC-CONFLICT-IDEMPOTENCY",
    "status": 409,
    "title": "Idempotency conflict",
    "detail": "…",
    "requestId": "018f…"
  }
}
```

---

## 25. Validation matrix (client-side before HTTP)

| Check | Exit | Message theme |
|-------|------|---------------|
| Missing `jobType` | 2 | usage |
| Payload not JSON | 2 | invalid payload |
| Both delay and runAt | 2 | XOR conflict |
| `q` length > API max | 2 | query too long |
| Missing project id | 2 | configure project |
| Missing credentials | 3 | login or JOBORC_API_KEY |
| Mutate without `--yes` non-TTY | 2 | pass --yes |

Server-side validation still authoritative; client checks are DX fail-fast only.

---

## 26. Observability

Every HTTP call sets `User-Agent: joborc-cli/…` and forwards/generates `X-Request-Id`. Human errors print `requestId=…` for support. `--json` includes `requestId` on success and error envelopes. No OpenTelemetry exporter in MVP CLI; rely on API server traces correlating request id.

---

## 27. Accessibility & localization

MVP CLI is English-only. Color is never the sole status signal (text status words always present). Screen-reader users should prefer `--json` or `--quiet`. Progress spinners must be suppressed when `CI=true` or non-TTY even without `--json`.
