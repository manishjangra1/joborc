# P8-09 — `jobs logs`, `jobs replay`, `jobs workers`

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P8-09` |
| **Phase** | 8 — CLI |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Binary** | `jobs` (alias `jobinn`) |
| **Depends on** | [P2-11](../02-architecture/11-cli-boundary.md), [metrics/api.md](../04-backend/metrics/api.md), [search/api.md](../04-backend/search/api.md), [queue-service/api.md](../04-backend/queue-service/api.md) replay, [worker-runtime/api.md](../04-backend/worker-runtime/api.md), [P7-03](../06-sdk/03-public-api.md), [P6-07 logs UX](../05-frontend/pages/07-logs.md) (capability honesty), [07-jobs-commands.md](./07-jobs-commands.md) |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

Freeze three operator-facing command groups that complete the observe → act loop after enqueue:

1. **`jobs logs`** — job-scoped log pointers and optional body fetch; optional follow.  
2. **`jobs replay`** — top-level alias of `jobs jobs replay` for muscle memory.  
3. **`jobs workers`** — list worker presence (not claim; claim stays in SDK/`jobs dev`).

Honest MVP limits: no global log grep across the project ([P4-SEARCH](../04-backend/search/api.md), [P6-07](../05-frontend/pages/07-logs.md)). CLI must fail closed with clear messaging when `job_id` is missing for log search.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| LRW-G1 | Logs require job scope in MVP | Missing id → exit 2 + help |
| LRW-G2 | Pointers before bodies | Match metrics API |
| LRW-G3 | Replay alias parity | Same flags/exits as `jobs jobs replay` |
| LRW-G4 | Workers list is presence-only | Cite GET `/workers`; no claim |
| LRW-G5 | CI-friendly | `--json`, `--yes`, `NO_COLOR`, no hang without `--follow` budget |

---

## 3. Scope

### In

- `jobs logs` show/tail for a job  
- `jobs replay <jobId>`  
- `jobs workers list` (default)  

### Out

- Worker claim/heartbeat/complete from CLI resource commands (use `jobs dev` / SDK WorkerManager)  
- Project-wide log body search  
- LogQL/Loki  

---

## 4. Requirements

| ID | Req | Pri | Cite |
|----|-----|-----|------|
| LRW-R01 | Logs primary path `GET .../jobs/{id}/logs` | P0 | P4-METRICS |
| LRW-R02 | Optional `GET .../logs/search?job_id=` | P1 | P4-SEARCH |
| LRW-R03 | Bodies via storage pointers / signed URLs — never assume PG inline | P0 | P3-06 / metrics |
| LRW-R04 | `--follow` uses poll or SSE when available; SIGINT → 9 | P1 | P2-09 |
| LRW-R05 | Replay → POST replay; wrap SDK | P0 | P4/P7 |
| LRW-R06 | Workers → GET `/v1/projects/{id}/workers` | P0 | P4-WR |
| LRW-R07 | Non-interactive / `--json` / `NO_COLOR` | P0 | CI |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph CLI
    L[jobs logs]
    R[jobs replay]
    W[jobs workers]
  end
  L --> M[Metrics/Search /v1]
  R --> Q[Queue Service replay]
  W --> WR[Worker presence]
  R -.->|same codepath| JR[jobs jobs replay]
```

**Decision ADR-P8-LRW-001 — Top-level `jobs replay`**

| Alt | Pros | Cons | Decision |
|-----|------|------|----------|
| A. Only nested | Consistent | Muscle memory from other CLIs | Reject sole |
| B. **Alias top-level + nested** | DX | Two entrypoints | **Select** same handler |
| C. Top-level only | Short | Hides resource model | Reject |

**Decision ADR-P8-LRW-002 — Follow implementation MVP**

| Alt | Pros | Cons | Decision |
|-----|------|------|----------|
| A. SSE only | Efficient | Gateway complexity | Growth preferred |
| B. **Poll get+logs every N s** | Simple | Lag | **Select MVP** |
| C. No follow | Less work | Weak DX | Reject |

**Decision ADR-P8-LRW-003 — No claim in `jobs workers`**

Claim is hot path for WorkerManager; exposing it in CLI invites misuse and lease leaks. Presence list only.

---

## 6. Folder Structure

```text
apps/cli/src/commands/
  logs.ts
  replay.ts          # re-exports jobs/replay handler
  workers/list.ts
```

---

## 7. Component Hierarchy

`logs` → LogFetcher → Printer  
`replay` → shared ReplayCommand  
`workers` → PresenceClient → Table  

---

## 8. Data Flow

### Logs

```text
jobId → GET logs pointers → optional GET signed bodies → print
--follow → loop until terminal status or timeout/SIGINT
```

### Replay

```text
jobId + resetAttempts → POST /replay → Job → print
```

### Workers

```text
GET /workers → best-effort presence array → print
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant U
  participant CLI as jobs logs
  participant API
  U->>CLI: logs --job 018f --follow
  loop every 2s
    CLI->>API: GET job + logs
    API-->>CLI: pointers / status
    CLI-->>U: append new lines
  end
```

```mermaid
sequenceDiagram
  participant CLI as jobs replay
  participant API
  CLI->>API: POST .../replay
  API-->>CLI: 200 queued Job
```

```mermaid
sequenceDiagram
  participant CLI as jobs workers
  participant API
  CLI->>API: GET .../workers
  API-->>CLI: 200 presence[]
```

---

## 10. Mermaid — Observe/act loop

```mermaid
stateDiagram-v2
  [*] --> Enqueued
  Enqueued --> Running
  Running --> Failed
  Failed --> Logs: jobs logs
  Logs --> Replay: jobs replay
  Replay --> Enqueued
  Running --> Workers: jobs workers
```

---

## 11. Database

**N/A** for CLI. Log SoR/pointers per P3-06; presence in Redis server-side.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
type LogsFlags = {
  job: string;
  attempt?: number;
  follow?: boolean;
  intervalMs?: number; // default 2000
  maxWaitSeconds?: number; // default 0 = forever (TTY); CI must set
  fetchBodies?: boolean; // default true for single shot; false prints pointers only
  json?: boolean;
};

type WorkersListFlags = { json?: boolean; queue?: string /* filter client-side if API lacks */ };
```

---

## 13. API Design — Commands

### Global flags

| Flag | Env | Purpose |
|------|-----|---------|
| `--json` | — | JSON stdout; no spinners |
| `--quiet` / `-q` | — | Minimal output |
| `--yes` / `-y` | — | Non-interactive confirm |
| `--project` | `JOBINN_PROJECT_ID` | Project |
| `--org` | `JOBINN_ORG_ID` | Org |
| `--profile` | `JOBINN_PROFILE` | Cred profile |
| `--api-key` | `JOBINN_API_KEY` | Prefer env |
| `--base-url` | `JOBINN_BASE_URL` | API host |
| `--no-color` | `NO_COLOR` | Disable ANSI |
| `--cursor` / `--limit` | — | Pagination |

Non-interactive when non-TTY, `CI=true`, or `--yes`. Precedence: flags > env > project config > user config > defaults ([P2-11](../02-architecture/11-cli-boundary.md)).

---

### 13.1 `jobs logs`

**HTTP:** `GET /v1/projects/{projectId}/jobs/{jobId}/logs` ([metrics API](../04-backend/metrics/api.md)); optional search with required `job_id` ([search API](../04-backend/search/api.md)).  
**SDK:** thin HTTP helper if SDK lacks dedicated logs method in MVP — **Decision:** CLI may call OpenAPI client generated types directly for logs until P7 adds `jobs.logs`; do not invent server API.

#### Syntax

```bash
jobs logs --job <jobId> [flags]
jobs logs <jobId> [flags]          # positional sugar
```

#### Flags

| Flag | Default | Notes |
|------|---------|-------|
| `--job` / positional | required | UUIDv7 |
| `--attempt <n>` | all | Filter pointers |
| `--pointers-only` | false | Skip body download |
| `--follow` / `-f` | false | Poll loop |
| `--interval <sec>` | 2 | Follow poll |
| `--max-wait <sec>` | 0 TTY / **required conceptually in CI** | If CI+follow without max-wait → exit 2 |
| `--json` | false | Structured pointers + chunks |

#### Examples

```bash
jobs logs 018f… 
jobs logs --job 018f… --pointers-only --json
jobs logs 018f… --follow --interval 2 --max-wait 120
NO_COLOR=1 jobs logs "$ID" --json
```

#### Errors / Exit

| Condition | Exit |
|-----------|------|
| Missing job id | 2 |
| Follow in CI without max-wait | 2 |
| 404 job | 4 |
| Auth | 3 |
| Search without job_id if misused | 2 (client) |
| Network | 7 |
| SIGINT | 9 |

#### UX notes

- Human mode prints attempt headers then log chunks.  
- Empty pointers: “No logs yet — is the job still queued?”  
- Explicit copy: “MVP logs are job-scoped; global search is not available.”  
- Colors for stderr vs stdout streams if metadata distinguishes; respect `NO_COLOR`.

#### Security

Signed URLs for bodies must not be logged at debug in CI transcripts if avoidable; `--json` may include short-lived URLs — treat as secrets. Scopes: `jobs:read` / logs read family.

#### Testing

Mock pointers; mock body fetch; follow exits on max-wait with code 0 if completed observation window; SIGINT test.

---

### 13.2 `jobs replay` (top-level)

**HTTP / SDK:** identical to [`jobs jobs replay`](./07-jobs-commands.md §13.5).

#### Syntax

```bash
jobs replay <jobId> [--reset-attempts] [--yes] [--json]
```

#### Examples

```bash
jobs replay 018f… --yes --json
jobs jobs replay 018f… --reset-attempts --yes   # equivalent
```

#### Errors / Exit

Same matrix as nested replay (404→4, conflict→5, auth→3, missing yes→2).

#### UX

Help text: “Alias of `jobs jobs replay`.”

#### Security / Testing

Shared unit tests; ensure argv router dispatches one implementation.

---

### 13.3 `jobs workers` / `jobs workers list`

**HTTP:** `GET /v1/projects/{projectId}/workers` ([P4-WR §12](../04-backend/worker-runtime/api.md))  
**SDK:** `workers.list()`

#### Syntax

```bash
jobs workers
jobs workers list [--json]
```

#### Flags

| Flag | Notes |
|------|-------|
| `--json` | Raw presence array |
| `--quiet` | worker ids only |

#### Examples

```bash
jobs workers list
jobs workers list --json | jq 'length'
```

#### Errors / Exit

Auth 3; network 7; empty presence **exit 0** with human message “No workers reporting presence.”

#### UX

Columns: `WORKER_ID`, `QUEUES`, `LAST_SEEN`, `VERSION` (fields best-effort; omit column if absent). Banner: “Presence is best-effort; not a lease inspector.”

#### Security

Read scope; do not print API keys from worker env.

#### Testing

Empty array golden; non-empty table formatting; `--json` schema.

---

## 14. Events

CLI may **consume** SSE `job.updated` / `job.attempt` for follow Growth path ([P2-09](../02-architecture/09-dashboard-architecture.md)). MVP poll does not require event bus.

---

## 15. Security

| Topic | Control |
|-------|---------|
| Log bodies | May contain secrets from user jobs — operator responsibility |
| Signed URLs | HTTPS only; short TTL |
| Replay | `--yes` gate; write scope |
| Workers | Read-only presence |

---

## 16. Performance

- Single-shot logs: one metadata RTT + N body fetches (cap concurrent downloads ≤ 4).  
- Follow: default interval 2s; warn if interval < 1s.  
- Workers list: one RTT; no watch MVP.

---

## 17. Testing

| Layer | Cases |
|-------|-------|
| Unit | CI follow without max-wait → 2; alias wiring |
| Integration | Mock metrics logs; mock replay 200/409; workers [] |
| Contract | Exit codes |
| UX | NO_COLOR; --json no spinner |

---

## 18. Future Expansion

- SSE follow  
- `jobs logs search` Growth with ACL  
- `jobs workers drain`  
- Attach stack traces from attempts API when exposed  

---

## 19. Implementation Order

1. workers list  
2. replay alias  
3. logs pointers  
4. body fetch  
5. follow poll + max-wait  

---

## 20. Exit codes

| Code | Meaning | Typical triggers |
|------|---------|------------------|
| `0` | Success | Happy path; empty list still success |
| `1` | Generic failure | Unexpected; prefer specific codes |
| `2` | Usage / validation | Bad flags, XOR conflicts, missing args |
| `3` | Auth | Missing/invalid credentials, 401/403 |
| `4` | Not found | 404 `JOBINN-*-NOT_FOUND` |
| `5` | Conflict | 409 state / idempotency |
| `6` | Rate / quota | 429 / 402 |
| `7` | Network | DNS, TLS, timeout |
| `8` | Server | 5xx |
| `15` | Feature disabled | FF schedules off |
| `9` | Canceled | SIGINT |

See [`02-exit-codes.md`](./02-exit-codes.md).

---

## 21. CI recipes

### Assert no workers in preview env

```bash
NO_COLOR=1 jobs workers list --json | jq -e 'length==0'
```

### Replay failed smoke job

```bash
ID=$(jobs jobs list --status failed --limit 1 --json | jq -r '.data[0].id')
test "$ID" != null
jobs replay "$ID" --yes --json
```

### Fetch logs for artifact upload

```bash
jobs logs "$ID" --json > logs.json
# upload logs.json as CI artifact — scrub if needed
```

---

## 22. Capability honesty strings (normative)

Use these exact themes in help/empty states:

1. “Log body search is job-scoped in MVP. Pass `--job <id>`.”  
2. “Worker claim is not available here; use `jobs dev` or the SDK WorkerManager.”  
3. “`jobs replay` is an alias of `jobs jobs replay`.”  

---

## 23. JSON shapes

### Logs `--json` (illustrative)

```json
{
  "jobId": "018f…",
  "status": "failed",
  "pointers": [
    { "attempt": 1, "stream": "stdout", "objectRef": "s3://…", "bytes": 1204 }
  ],
  "chunks": [
    { "attempt": 1, "stream": "stdout", "text": "…" }
  ],
  "requestId": "…"
}
```

### Workers `--json`

```json
{
  "data": [
    { "workerId": "w_…", "queues": ["default"], "lastSeenAt": "…", "version": "1.0.0" }
  ],
  "requestId": "…"
}
```

---

## 24. Failure modes

| Scenario | Behavior |
|----------|----------|
| Job running, no pointers yet | Empty + tip; follow waits |
| Body fetch 403 on signed URL | Exit 3/8 with detail; still show pointers |
| Presence Redis empty | Empty success |
| Replay succeeded job | Exit 5 conflict |

---

## 25. Observability

Request ids on all calls; follow mode prints periodic stderr heartbeat when TTY (`still following… status=running`) suppressed for `--json` (JSON Lines optional Growth).

---

## 26. Accessibility

Prefer `--json` for automation; human follow must remain interruptible; never rely on color alone for stream type — prefix `stdout:` / `stderr:`.

---

## 27. Review Checklist

- [x] Logs cite metrics + search APIs with job_id requirement
- [x] Pointers-before-bodies decision clear
- [x] Follow MVP = poll + max-wait in CI
- [x] Replay alias shares handler with nested command
- [x] Workers presence-only; no claim
- [x] Exit codes + SIGINT → 9
- [x] `--json` / `--yes` / `NO_COLOR`
- [x] Mermaid + sequences
- [x] Security for signed URLs / secrets in logs
- [x] Testing matrix
- [x] Documentation only
- [x] Cross-links to P8-07 valid

---

## 28. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P8-LRW-001 | Top-level replay alias |
| ADR-P8-LRW-002 | Poll follow MVP |
| ADR-P8-LRW-003 | No worker claim in CLI resource cmds |

**End of JOBINN-P8-09**


---

## 29. Worked example — debug a failed job end-to-end

```bash
# Find failure
jobs jobs list --status failed --limit 5
ID=… # pick one

# Inspect job payload/error
jobs jobs get "$ID" --json | jq '{status,lastErrorCode,lastErrorMessage,payload}'

# Pull logs
jobs logs "$ID" | tee /tmp/job.log

# Optional pointers only for ticket attachment metadata
jobs logs "$ID" --pointers-only --json > /tmp/pointers.json

# Fix code, then replay
jobs replay "$ID" --yes --json

# Follow until terminal (local TTY)
jobs logs "$ID" --follow --interval 2
```

---

## 30. Follow mode state machine

```mermaid
stateDiagram-v2
  [*] --> FetchJob
  FetchJob --> FetchLogs
  FetchLogs --> PrintNew
  PrintNew --> Sleep
  Sleep --> FetchJob: interval elapsed
  FetchJob --> Done: status terminal
  FetchJob --> Done: max-wait exceeded
  FetchJob --> Done: SIGINT
```

Terminal statuses: `succeeded`, `failed`, `cancelled`. `queued`/`running`/`retrying` continue. On max-wait exceed with non-terminal: exit **0** if observation succeeded (window ended) — **Decision ADR-P8-LRW-004**: max-wait timeout is successful observation end, not failure; use `--fail-if-not-terminal` Growth flag later if CI needs fail.

---

## 31. Why claim is excluded (expanded)

Worker claim requires `leaseToken` discipline, long-poll gateway timeouts, and heartbeat. Putting claim in `jobs workers claim` would:

1. Duplicate `jobs dev` / WorkerManager.  
2. Encourage one-off scripts that leak leases.  
3. Mix admin presence with hot path.

If a user runs `jobs workers claim`, CLI must print:

```text
Unknown command. To run workers locally: jobs dev
To claim from code: use @jobinn/sdk WorkerManager
```

Exit 2.

---

## 32. SSE Growth sketch (non-binding)

When P2-09 SSE is available:

```text
jobs logs --job ID --follow --transport sse|poll
```

Default remains poll until SSE contract stable. Document in Future Expansion only; do not block MVP.

---

## 33. Comparison — Dashboard Logs vs CLI logs

| Concern | Dashboard P6-07 | CLI P8-09 |
|---------|-----------------|-----------|
| Auth | Session cookie | API key / login |
| Global ILIKE job search | Yes via jobs search UI | Use `jobs jobs list --q` |
| Log bodies | Drawer + storage | stdout / --json |
| Follow | SSE in drawer | Poll MVP |

CLI does not replace dashboard for exploratory search.

---

## 34. Negative tests

- [x] `jobs logs` without job → 2  
- [x] `jobs logs --follow` with `CI=true` and no max-wait → 2  
- [x] `jobs replay` without `--yes` in CI → 2  
- [x] `jobs workers claim` → 2 unknown  
- [x] Replay on succeeded → 5  
- [x] Workers empty → 0  

---

## 35. Sign-off

Ensure capability honesty strings appear in `--help` output snapshots.


---

## 36. Poll interval guidance

| Environment | Suggested `--interval` | `--max-wait` |
|-------------|------------------------|--------------|
| Local TTY debug | 2 | 0 (until Ctrl+C) |
| CI verify completion | 3 | 180–600 |
| Incident bridge | 5 | 0 |

Do not set interval below 1s in MVP — rate-limit risk against metrics API.

---

## 37. Output paging

Human logs longer than terminal height stream continuously (no less-pager by default) to keep CI piping simple. Optional `--pager` Growth. JSON never paginates interactively.

---

## 38. Security deep-dive — log redaction

CLI does **not** attempt automatic secret redaction of job log bodies (false sense of safety). Operators must:

- Avoid `--json` logs in public CI logs when payloads may contain secrets.  
- Prefer artifact private storage.  
- Use project-level secret hygiene in job code.

Document this explicitly in help under Security section footer.

---

## 39. Expanded review notes

Cross-check that `jobs replay --help` and `jobs jobs replay --help` share examples via single source string table.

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
