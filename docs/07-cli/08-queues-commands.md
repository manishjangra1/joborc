# P8-08 — `jobs queues` Commands (list / create / update / get)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P8-08` |
| **Phase** | 8 — CLI |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Binary** | `jobs` (alias `jobinn`) |
| **Depends on** | [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md), [`queue-service/api.md`](../04-backend/queue-service/api.md), [`JOBINN-P7-03`](../06-sdk/03-public-api.md) §12.6–12.7, [`02-exit-codes.md`](./02-exit-codes.md), [`01-cli-architecture.md`](./01-cli-architecture.md) |
| **Blocks** | Phase 12 CLI queue command prompts |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

Specify **`jobs queues`** for list/create/update/get so operators can manage queue topology without the dashboard. Commands wrap SDK `client.queues.*` and map 1:1 to P4 queue CRUD under `/v1/projects/{projectId}/queues`. Queues are **configuration**, not the primary DX verb — enqueue remains PC-01; this group is for concurrency, pause, and rate-limit knobs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| Q-CLI-G1 | Parity with P4 Queue DTO | Flags ↔ patch/create fields |
| Q-CLI-G2 | Safe updates | `--yes` for pause / destructive-feeling patches |
| Q-CLI-G3 | CI create bootstrap | `create --json` idempotent story documented |
| Q-CLI-G4 | Name-addressed get/update | Match API `{queueName}` not only UUID |
| Q-CLI-G5 | No invented queue.push | Help text points to `jobs jobs enqueue` |

---

## 3. Scope

### 3.1 In scope

- `jobs queues list|create|get|update`
- Pause/resume via update `--paused true|false` (maps `isPaused`)
- Cursor pagination on list
- Validation of kebab queue names client-side

### 3.2 Out of scope

- Deleting queues (not in P4 MVP API — document as deferred)
- Per-queue metrics charts (dashboard)
- Enqueue into queue (use `jobs jobs enqueue --queue`)

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| Q-CLI-R01 | Create → `POST .../queues` | P0 | P4-QS §12.1 |
| Q-CLI-R02 | List → `GET .../queues?cursor&limit` | P0 | P4-QS §12.2 |
| Q-CLI-R03 | Get/Patch by **name** | P0 | P4-QS §12.3 |
| Q-CLI-R04 | Patch fields only: concurrency, visibility, isPaused, rateLimit, description | P0 | P4 / P7 |
| Q-CLI-R05 | Name regex `^[a-z0-9]+(-[a-z0-9]+)*$` | P0 | P3/P4 |
| Q-CLI-R06 | `--json` / `--yes` / `NO_COLOR` | P0 | CI |
| Q-CLI-R07 | Wrap SDK queues namespace | P0 | P7-03 |
| Q-CLI-R08 | 409 name exists → exit 5 | P0 | P4 |

---

## 5. Architecture

```mermaid
flowchart LR
  CLI[jobs queues] --> SDK[client.queues]
  SDK --> API["/v1/projects/P/queues"]
  API --> QS[Queue Service]
```

**Decision ADR-P8-Q-001 — Pause via `update --paused` vs `queues pause` subcommand**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Dedicated pause/resume | Clear | Extra verbs; API is PATCH | Reject MVP |
| B. **`update --paused`** | Matches PATCH | Slightly less discoverable | **Select** |
| C. Both | DX | Drift | Growth optional aliases |

**Decision ADR-P8-Q-002 — No delete in MVP CLI**

P4 has no delete queue in MVP surface; CLI must not invent soft-delete. Help says “contact support / Growth” if asked.

---

## 6. Folder Structure

```text
apps/cli/src/commands/queues/
  list.ts
  create.ts
  get.ts
  update.ts
```

---

## 7. Component Hierarchy

Router → subcommands → `CliContext` → `client.queues` → Printer.

---

## 8. Data Flow

```text
create flags → CreateQueueInput → POST → Queue DTO → print
update flags → patch JSON → PATCH → Queue DTO → print
list → CursorPage → table/json
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant Op as Operator
  participant CLI as jobs queues create
  participant API
  Op->>CLI: emails --concurrency 20 --yes
  CLI->>API: POST /queues
  API-->>CLI: 201 Queue
  CLI-->>Op: name + id (--json full)
```

```mermaid
sequenceDiagram
  participant CLI as jobs queues update
  participant API
  CLI->>API: PATCH /queues/emails {isPaused:true}
  API-->>CLI: 200 Queue
```

---

## 10. Mermaid

```mermaid
flowchart TB
  L[list] --> G[get]
  C[create] --> G
  G --> U[update]
  U -->|isPaused| P[Workers stop claiming]
```

---

## 11. Database

**N/A.** SoR is `jobs.queues` on server (P3-04).

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY
type QueueCreateFlags = {
  name: string;
  description?: string;
  concurrencyLimit?: number;
  defaultPriority?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
};

type QueueUpdateFlags = {
  name: string; // positional queue name
  description?: string;
  concurrencyLimit?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
  paused?: boolean; // → isPaused
};
```

---

## 13. API Design (commands)

### Global flags (all resource commands)

| Flag | Env | Purpose |
|------|-----|---------|
| `--json` | — | Machine-readable stdout; no spinners |
| `--quiet` / `-q` | — | Suppress human chrome |
| `--yes` / `-y` | — | Skip confirmations (CI mutating cmds) |
| `--project <id>` | `JOBINN_PROJECT_ID` | Project scope |
| `--org <id>` | `JOBINN_ORG_ID` | Org context when needed |
| `--profile <name>` | `JOBINN_PROFILE` | Credentials profile |
| `--api-key <secret>` | `JOBINN_API_KEY` | Prefer env in CI; flag warns |
| `--base-url <url>` | `JOBINN_BASE_URL` | Override API host |
| `--no-color` | `NO_COLOR` / `JOBINN_NO_COLOR=1` | Disable ANSI |
| `--cursor <c>` | — | Opaque list cursor |
| `--limit <n>` | — | Page size (default 50) |

Non-interactive: if stdin is not a TTY **or** `CI=true` **or** `--yes` on mutating paths, never prompt. Config precedence: flags > env > `.jobinn/config.json` > `~/.config/jobinn/config.json` > defaults ([`01-cli-architecture.md`](./01-cli-architecture.md), [`JOBINN-P2-11`](../02-architecture/11-cli-boundary.md)).

---

### 13.1 `jobs queues list`

**HTTP:** `GET /v1/projects/{projectId}/queues?cursor=&limit=50`  
**SDK:** `queues.list`

#### Syntax

```bash
jobs queues list [--cursor c] [--limit 50] [--json]
```

#### Examples

```bash
jobs queues list
jobs queues list --json | jq '.data[] | {name,concurrencyLimit,isPaused}'
```

#### Errors / Exit

Auth 3; network 7; 5xx 8; empty list exit 0.

#### UX

Columns: `NAME`, `CONCURRENCY`, `VISIBILITY`, `RATE`, `PAUSED`, `UPDATED`.

---

### 13.2 `jobs queues create`

**HTTP:** `POST /v1/projects/{projectId}/queues`  
**SDK:** `queues.create`

#### Syntax

```bash
jobs queues create <name> [flags]
```

#### Flags

| Flag | Maps to | Notes |
|------|---------|-------|
| `--description` | description | optional |
| `--concurrency <n>` | concurrencyLimit | positive int |
| `--default-priority <n>` | defaultPriority | |
| `--visibility-timeout <sec>` | visibilityTimeoutSeconds | |
| `--rate-limit <n>` | rateLimitPerSecond | omit = null |
| `--yes` | — | skip confirm in CI |
| `--idempotency-key` | header if API supports | recommended for CI |

#### Examples

```bash
jobs queues create emails --concurrency 20 --visibility-timeout 60 --yes --json
jobs queues create default --yes  # may 409 if exists → exit 5
```

#### Errors / Exit

| Condition | Exit |
|-----------|------|
| Invalid name regex | 2 |
| 409 name exists | 5 |
| 400 validation | 2 or 8 if only server-side — **Select client 2 when local; else map 400→2** |
| Auth | 3 |

#### UX / Security

Creating queues is privileged (`queues:write`). Confirm in TTY: “Create queue {name} in project {id}?”

#### Testing

Contract: 201 body; 409; name validation unit tests.

---

### 13.3 `jobs queues get`

**HTTP:** `GET .../queues/{queueName}`  
**SDK:** `queues.get(name)`

#### Syntax

```bash
jobs queues get <name> [--json]
```

#### Examples

```bash
jobs queues get emails --json
```

#### Errors

404 → 4; auth → 3.

---

### 13.4 `jobs queues update`

**HTTP:** `PATCH .../queues/{queueName}`  
**SDK:** `queues.update(name, patch)`

#### Syntax

```bash
jobs queues update <name> [--concurrency n] [--visibility-timeout s] [--rate-limit n] [--description d] [--paused true|false] [--yes] [--json]
```

#### Examples

```bash
# Pause intake (workers may finish in-flight leases)
jobs queues update emails --paused true --yes --json

# Raise concurrency
jobs queues update emails --concurrency 50 --yes
```

#### Errors / Exit

No fields provided → 2; 404 → 4; 409 rare state → 5; auth → 3.

#### UX notes

Emphasize pause does **not** cancel running jobs; cite worker lease/visibility. Point operators to `jobs jobs cancel` for work cancellation.

#### Security

Require `--yes` non-interactive. Never accept queue rename via update (name is path key; rename deferred).

#### Testing

Patch coalescing: only sent fields appear in JSON body; `paused` → `isPaused`.

---

## 14. Events

**N/A** CLI-side. Server outbox may emit queue config events for audit (Growth).

---

## 15. Security

| Topic | Control |
|-------|---------|
| Scope | `queues:read` / `queues:write` |
| Tenant | Project path binding |
| Tokens | Same as global CLI auth |
| CI | Create with least privilege key |

---

## 16. Performance

List is lightweight; create/update rare. No watch loops in MVP.

---

## 17. Testing

| Layer | Focus |
|-------|-------|
| Unit | Name regex; paused bool parsing (`true`/`false`/`1`/`0`) |
| Integration | Mock 201/409/200 patch |
| UX | `--json` omits spinner |
| CI recipe | Bootstrap `default` + `emails` queues |

---

## 18. Future Expansion

- `jobs queues delete` when API exists  
- `pause`/`resume` aliases  
- Import from `jobinn.config` declarative topology (`jobs deploy`)  

---

## 19. Implementation Order

1. list/get  
2. create  
3. update (incl. pause)  
4. goldens  

---

## 20. Exit codes

| Code | Meaning | Typical triggers |
|------|---------|------------------|
| `0` | Success | Happy path; empty list still success |
| `1` | Generic failure | Unexpected; prefer specific codes |
| `2` | Usage / validation | Bad flags, XOR conflicts, missing args |
| `3` | Auth | Missing/invalid credentials, 401/403 |
| `4` | Not found | 404 `JOBINN-*-NOT_FOUND` |
| `5` | Conflict | 409 cancel/replay/idempotency/state |
| `6` | Rate / quota | 429 / 402 `JOBINN-RATE_*` / `JOBINN-QUOTA-*` |
| `7` | Network | DNS, TLS, timeout, connection refused |
| `8` | Server | 5xx Problem+JSON |
| `15` | Feature disabled / deferred | Schedule FF off → mapped 404 |
| `9` | Canceled | SIGINT on `--follow` ([`02-exit-codes.md`](./02-exit-codes.md)) |

Normative detail: [`02-exit-codes.md`](./02-exit-codes.md).

---

## 21. CI bootstrap recipe

```bash
#!/usr/bin/env bash
set -euo pipefail
export NO_COLOR=1
jobs queues create default --concurrency 10 --yes --json || true
# Prefer explicit conflict handling:
if ! jobs queues get default --json >/dev/null; then
  jobs queues create default --concurrency 10 --yes --json
fi
jobs queues create emails --concurrency 20 --yes --json
```

Note: `|| true` on create hides exit 5 — prefer get-or-create pattern for clarity.

---

## 22. Relationship to PC-01

Help footer for all queue commands:

```text
Tip: enqueue work with `jobs jobs enqueue <type> --queue <name>` or SDK `await jobs.enqueue(...)`.
```

Never introduce `jobs queues push`.

---

## 23. Human table vs JSON field mapping

| Column | JSON field |
|--------|------------|
| NAME | `name` |
| CONCURRENCY | `concurrencyLimit` |
| VISIBILITY | `visibilityTimeoutSeconds` |
| RATE | `rateLimitPerSecond` |
| PAUSED | `isPaused` |
| UPDATED | `updatedAt` |

---

## 24. Failure modes

| Scenario | Behavior |
|----------|----------|
| Pause while jobs running | Update succeeds; running leases continue until complete/fail/visibility |
| Invalid rate limit | 400 → exit 2 |
| Stale CLI vs API | Prefer server error detail; do not invent fields |
| Offline | Exit 7 unless `--offline` mock mode from architecture doc |

---

## 25. Observability

`X-Request-Id` on all calls; print on errors. User-Agent `jobinn-cli`.

---

## 26. Review Checklist

- [x] Create/list/get/update cite P4 paths
- [x] SDK mapping documented
- [x] Pause via update ADR recorded
- [x] No delete invented
- [x] Name validation specified
- [x] `--json` / `--yes` / `NO_COLOR` covered
- [x] Exit code table present
- [x] PC-01 tip / no queue.push
- [x] Mermaid diagrams present
- [x] Security scopes listed
- [x] Testing + CI bootstrap included
- [x] Documentation only

---

## 27. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P8-Q-001 | Pause via `update --paused` |
| ADR-P8-Q-002 | No delete in MVP CLI |
| ADR-P8-Q-003 | Address queues by name |

**End of JOBINN-P8-08**


---

## 28. Extended flag reference (create)

| Flag | Type | Min | Max | Default behavior if omitted |
|------|------|-----|-----|-----------------------------|
| `--concurrency` | int | 1 | plan-capped server-side | Server default (document as “omit to use platform default”) |
| `--visibility-timeout` | int seconds | 1 | 43200 MVP soft | Server default |
| `--default-priority` | int | -1000 | 1000 | 0 typical |
| `--rate-limit` | int or `none` | 1 | high | `none` clears / null |
| `--description` | string | 0 | 512 | null |

Client should reject obviously invalid ints with exit 2 before HTTP. Plan caps return `JOBINN-QUOTA-*` / validation from server → exit 6 or 2 per Problem+JSON mapping in exit-codes doc.

---

## 29. Extended flag reference (update)

Updates are **sparse patches**. Sending `--concurrency 20` must not null out description. Boolean `--paused` accepts:

- `true` / `false`
- `1` / `0`
- `yes` / `no` (optional sugar; document as accepted)

Invalid boolean token → exit 2.

---

## 30. JSON schemas

### Queue object

```json
{
  "id": "018f…",
  "projectId": "018f…",
  "name": "emails",
  "description": "Transactional mail",
  "concurrencyLimit": 20,
  "defaultPriority": 0,
  "visibilityTimeoutSeconds": 60,
  "rateLimitPerSecond": 100,
  "isPaused": false,
  "createdAt": "2026-09-09T12:00:00.000Z",
  "updatedAt": "2026-09-09T12:00:00.000Z",
  "requestId": "018f…"
}
```

### List envelope

```json
{ "data": [/* Queue */], "nextCursor": null, "requestId": "…" }
```

### Error envelope (`--json`)

```json
{ "error": { "code": "JOBINN-CONFLICT", "status": 409, "title": "…", "detail": "…", "requestId": "…" } }
```

---

## 31. Operator runbooks

### Bootstrap a new project topology

```bash
export NO_COLOR=1
jobs queues create default --concurrency 25 --visibility-timeout 60 --yes --json
jobs queues create emails --concurrency 10 --rate-limit 50 --yes --json
jobs queues create webhooks --concurrency 5 --visibility-timeout 120 --yes --json
jobs queues list --json | jq '.data[].name'
```

### Incident: pause noisy queue

```bash
jobs queues update webhooks --paused true --yes --json
# investigate
jobs jobs list --queue webhooks --status failed --json
# resume
jobs queues update webhooks --paused false --yes --json
```

### Verify pause state in CI after terraform-like apply

```bash
paused=$(jobs queues get emails --json | jq -r .isPaused)
test "$paused" = "false"
```

---

## 32. Help text (normative)

```text
Manage project queues (concurrency, pause, rate limits).

  list      List queues
  create    Create a queue
  get       Show one queue by name
  update    Patch queue settings (incl. --paused)

Enqueue work with:
  jobs jobs enqueue <jobType> --queue <name>
  await jobs.enqueue(...) // SDK PC-01

Docs: https://jobinn.dev/docs/cli/queues
```

---

## 33. AuthZ matrix

| Command | Minimum scope family | Session alternative |
|---------|----------------------|---------------------|
| list/get | `queues:read` | org member+ |
| create/update | `queues:write` | org admin / project admin |

API keys used in CI should be narrowly scoped. Dashboard session users use `jobs login` device flow.

---

## 34. Compatibility with SDK examples

From [`06-sdk/08-examples.md`](../06-sdk/08-examples.md) patterns, CLI create mirrors:

```ts
await queues.create({ name: "emails", concurrencyLimit: 20 });
```

Field naming in flags uses kebab-case; JSON output uses API camelCase to match SDK.

---

## 35. Negative tests checklist

- [x] `jobs queues create Emails` → exit 2 (case)
- [x] `jobs queues create emails_1` → exit 2 (underscore)
- [x] `jobs queues update emails` (no fields) → exit 2
- [x] `jobs queues update missing --paused true --yes` → exit 4
- [x] `jobs queues create emails` twice → second exit 5
- [x] Without credentials → exit 3
- [x] `NO_COLOR=1` produces no ESC sequences in human list

---

## 36. Performance & scale notes

Thousands of queues per project is not an MVP expectation; list pagination still mandatory. Clients must not request `limit` above OpenAPI max (clamp or exit 2). Update storms: CLI is single-shot; no batch update MVP.

---

## 37. Future Expansion (detail)

| Idea | Gate |
|------|------|
| Declarative `queues:` in config synced by `jobs deploy` | Growth + deploy ADR |
| `jobs queues stats` | Metrics API |
| Soft delete + rename | P4 API first |
| Queue templates | Enterprise |

---

## 38. Implementation notes for Phase 12 prompts

Implementers must:

1. Reuse shared `mapProblemToExit(error)` from exit-codes module.  
2. Use SDK methods exclusively — do not re-encode queue DTOs differently from SDK types.  
3. Add cobra/yargs examples in help.  
4. Wire golden tests under `apps/cli/tests/golden/queues/`.  

No business logic for “default queue must exist” in CLI — server/product owns that invariant; CLI may *document* creating `default` as convention.


---

## 39. Worked example — from zero to paused queue

Assume `jobs login` completed and project is configured.

```bash
# 1. See what exists
jobs queues list --json

# 2. Create a dedicated queue for a new service
jobs queues create invoices \
  --description "Invoice PDF generation" \
  --concurrency 8 \
  --visibility-timeout 180 \
  --default-priority 10 \
  --yes --json | tee /tmp/q.json

# 3. Confirm addressability by name
jobs queues get invoices

# 4. Enqueue proving PC-01 linkage
jobs jobs enqueue invoices.render --queue invoices --payload '{"invoiceId":"1"}' --json

# 5. Incident pause
jobs queues update invoices --paused true --yes
jobs queues get invoices --json | jq .isPaused

# 6. Resume
jobs queues update invoices --paused false --yes
```

Expected teaching: developers still enqueue via SDK in apps; CLI is for topology and incidents.

---

## 40. Mapping table — flags to OpenAPI

| CLI flag | OpenAPI property | Create | Update |
|----------|------------------|--------|--------|
| `<name>` | `name` | yes | path only |
| `--description` | `description` | optional | optional |
| `--concurrency` | `concurrencyLimit` | optional | optional |
| `--default-priority` | `defaultPriority` | optional | no (MVP) — **if API omits on patch, CLI flag create-only** |
| `--visibility-timeout` | `visibilityTimeoutSeconds` | optional | optional |
| `--rate-limit` | `rateLimitPerSecond` | optional | optional |
| `--paused` | `isPaused` | no | yes |

If implementers discover OpenAPI allows patching `defaultPriority`, enable the flag on update without ADR change — keep sparse patch semantics.

---

## 41. Error deep-dive

### 409 name exists

Human stderr:

```text
Error: queue "emails" already exists (JOBINN-CONFLICT)
requestId=018f…
Hint: jobs queues get emails
```

Exit 5. CI get-or-create should catch this explicitly.

### 400 validation from server

Map to exit 2 when `code` starts with `JOBINN-VALIDATION`. Include `detail` field.

### 401/403

Exit 3. Hint: `jobs whoami` / check scopes `queues:write`.

---

## 42. Concurrency interaction with workers

Document for operators (not enforced in CLI):

- Lowering concurrency does not preempt running jobs.  
- Pausing stops **new claims** for that queue (server semantics).  
- Visibility timeout interacts with worker crashes — cite worker-runtime docs.  

Link: [`../04-backend/worker-runtime/README.md`](../04-backend/worker-runtime/README.md).

---

## 43. Review sign-off notes

Reviewers should verify kebab-case names, sparse PATCH, and that help never mentions `push`/`publish`/`produce` as Jobinn verbs.
