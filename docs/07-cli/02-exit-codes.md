# P8-02 — CLI Exit Codes

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P8-02` |
| **Phase** | 8 — CLI |
| **Status** | Authorized 2026-09-09 — **taxonomy frozen for MVP** |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-cli-architecture.md`](./01-cli-architecture.md), [`JOBORC-P1-06`](../01-engineering/06-error-handling-standards.md), [`JOBORC-P7-04`](../06-sdk/04-error-handling.md), [`JOBORC-P1-09`](../01-engineering/09-api-standards.md), [`JOBORC-P2-11`](../02-architecture/11-cli-boundary.md) |
| **Blocks** | All command docs; CI scripting contracts |
| **Rule** | **Documentation only.** Exit numbers are a public CLI API — changing them is a breaking change. |

---

## 1. Purpose

This document **freezes** the JobOrc CLI process exit code taxonomy and its mapping from Phase 1 `JOBORC-*` Problem+JSON codes / SDK typed errors to stable integers for shells and CI.

Humans read stderr messages; machines switch on `$?`. Without a frozen map, GitHub Actions and Makefiles invent conflicting conventions (`exit 1` for everything), and Phase 12 “fixes” break automation.

Cite [`JOBORC-P1-06`](../01-engineering/06-error-handling-standards.md) as the code registry SoT and [`JOBORC-P7-04`](../06-sdk/04-error-handling.md) as the SDK error shape. This doc does **not** redefine server codes; it only maps them to CLI exits.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| EXIT-G1 | Stable small integer set for MVP | Table §5 immutable |
| EXIT-G2 | 1:1 category mapping from HTTP/SDK classes | Mapping table |
| EXIT-G3 | Usage errors distinguishable from auth and not-found | Codes 2 vs 3 vs 4 |
| EXIT-G4 | Rate limit and network separately scriptable | Codes 6 vs 7 |
| EXIT-G5 | Document stderr contract alongside exit | §8 |
| EXIT-G6 | Reserve range for Growth without colliding MVP | §18 |

---

## 3. Scope

### 3.1 In scope

Exit integers 0–15 for MVP, mapping rules, precedence when multiple errors, `--json` error envelope, testing matrix, breaking-change policy.

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact stderr copy per command | Per-command docs |
| Server retry policy | P4 / RetryPolicyEngine |
| Job handler failure inside `jobs dev` (attempt fail ≠ process fail) | [`05-init-and-dev.md`](./05-init-and-dev.md) |

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-EXIT-01 | Success always exit `0` | P0 |
| FR-EXIT-02 | Taxonomy in §5 is normative for MVP | P0 |
| FR-EXIT-03 | Map SDK/Problem codes via category, not English `detail` | P0 |
| FR-EXIT-04 | Argv/validation failures → exit `2` before network | P0 |
| FR-EXIT-05 | Missing/invalid credentials → exit `3` | P0 |
| FR-EXIT-06 | `--json` errors still use same exit codes; body on stderr or stdout per ADR-P8-ERRJSON | P0 |
| FR-EXIT-07 | Unknown `JOBORC-*` → exit `1` with code preserved in message/JSON | P0 |
| FR-EXIT-08 | Document that changing exit integers is semver-major for `@joborc/cli` | P0 |

---

## 5. Architecture — Frozen taxonomy

### 5.1 Normative exit codes (MVP)

| Exit | Name | Meaning | Typical trigger |
|------|------|---------|-----------------|
| **0** | `success` | Command completed intended effect | 2xx; idempotent success; help/version |
| **1** | `generic` | Unclassified / internal / unexpected | `JOBORC-INTERNAL`; bug; unmapped code |
| **2** | `usage` | Invalid argv, missing required flags, bad JSON payload file | Local validation; `--help` is **not** usage failure |
| **3** | `auth` | Unauthenticated or forbidden | 401/403; missing key; revoked key |
| **4** | `not_found` | Resource missing **in tenant** | 404 `JOBORC-NOT_FOUND-*` |
| **5** | `conflict` | State conflict / idempotency body mismatch | 409 `JOBORC-CONFLICT-*` |
| **6** | `rate_limit` | Throttled | 429 `JOBORC-RATE_LIMIT-*` |
| **7** | `network` | Transport failure (DNS, TLS, timeout, connection reset) | SDK `TransportError` |
| **8** | `server` | Upstream 5xx / unavailable | 5xx `JOBORC-UNAVAILABLE-*`, 500 |
| **9** | `canceled` | User interrupt / cooperative cancel | SIGINT after cleanup |
| **10** | `config` | Config file invalid / profile missing | Local config parse |
| **11** | `dependency` | Required local tool/file missing (e.g. init template) | Local DX |
| **12** | `timeout` | Command-level deadline exceeded (distinct from idle network) | `--timeout` budget |
| **13** | `reserved` | Reserved MVP — do not use | — |
| **14** | `reserved` | Reserved MVP — do not use | — |
| **15** | `deferred` | Feature not available in this CLI version (e.g. deploy Growth) | Explicit deferral |

**Decision ADR-P8-EXIT — Category exits vs per-JOBORC code exits**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Unique exit per `JOBORC-*` | Max precision | Exhausts 8-bit; brittle | Reject |
| B. **Category integers + JSON `code` field** | Scriptable + precise in machine mode | Two-layer | **Select** |
| C. Only 0/1 | Simple | Useless for CI branching | Reject |

**Decision ADR-P8-SIGINT — Exit 9 on interrupt**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Exit 130 (128+SIGINT) | Unix tradition | Collides with taxonomy; hard to remember in docs | Reject for JobOrc CLI norm |
| B. **Exit 9 `canceled`** | Fits table; stable | Slightly non-idiomatic | **Select**; document mapping |
| C. Exit 1 | Simple | Indistinguishable | Reject |

On SIGINT, prefer graceful worker shutdown in `jobs dev`, then exit 9.

### 5.2 Mapping from HTTP status / SDK class

```mermaid
flowchart TB
  Err[Error]
  Err -->|ArgvError| E2[exit 2]
  Err -->|ConfigFileError| E10[exit 10]
  Err -->|AuthenticationError / PermissionError / missing creds| E3[exit 3]
  Err -->|NotFoundError| E4[exit 4]
  Err -->|ConflictError| E5[exit 5]
  Err -->|RateLimitError| E6[exit 6]
  Err -->|TransportError| E7[exit 7]
  Err -->|UnavailableError / 5xx ApiError| E8[exit 8]
  Err -->|ValidationError from API 400| E2[exit 2]
  Err -->|FeatureDeferred| E15[exit 15]
  Err -->|other| E1[exit 1]
```

### 5.3 Mapping table: `JOBORC-*` → exit

| `JOBORC-*` (examples) | HTTP | SDK class (P7-04) | CLI exit |
|-----------------------|------|-------------------|----------|
| *(success)* | 2xx | — | **0** |
| `JOBORC-VALIDATION-*` | 400 | ValidationError | **2** |
| `JOBORC-JOB-PAYLOAD_TOO_LARGE` | 413 | ValidationError / ApiError | **2** |
| `JOBORC-AUTH-UNAUTHENTICATED` | 401 | AuthenticationError | **3** |
| `JOBORC-AUTH-API_KEY_REVOKED` | 401 | AuthenticationError | **3** |
| `JOBORC-AUTH-FORBIDDEN` | 403 | PermissionError | **3** |
| `JOBORC-NOT_FOUND-*` | 404 | NotFoundError | **4** |
| `JOBORC-CONFLICT-*` | 409 | ConflictError | **5** |
| `JOBORC-RATE_LIMIT-*` | 429 | RateLimitError | **6** |
| *(no response / DNS / TLS / ECONNRESET)* | — | TransportError | **7** |
| `JOBORC-UNAVAILABLE-*` | 503/504 | UnavailableError | **8** |
| `JOBORC-INTERNAL` | 500 | JobOrcApiError | **8** if status ≥500; else **1** |
| Unknown `JOBORC-*` | * | JobOrcApiError | **1** (preserve `code` in output) |
| Local profile missing | — | ConfigError | **10** |
| `jobs deploy` MVP | — | DeferredError | **15** |

**Note:** API `400` validation is treated as **usage (2)** so scripts can fix inputs without treating it as auth. Local argv errors also use **2**.

### 5.4 Precedence when multiple failures

1. If process interrupted → **9** (after best-effort cleanup)  
2. Else if local argv invalid → **2** (do not call network)  
3. Else if config file unreadable/invalid → **10**  
4. Else if no credentials for networked command → **3**  
5. Else map first failed HTTP/SDK error from the primary operation  
6. Partial success commands must document whether any failure forces non-zero (default: non-zero if any item failed)

---

## 6. Folder Structure

```text
apps/cli/src/errors/
  map-exit-code.ts      # Error → number
  cli-error.ts          # ArgvError, ConfigError, DeferredError
  format-error.ts       # stderr + json envelope
```

---

## 7. Component Hierarchy

`Command.run` throws or returns `Result` → `main` catches → `mapExitCode(err)` → `formatError(err, printer)` → `process.exit(code)`.

Commands **must not** call `process.exit` internally except documented subprocess wrappers; centralize for testing.

---

## 8. Data Flow

```text
try:
  code = await command.run(...)
  // command may return 0 or domain exit
catch err:
  code = mapExitCode(err)
  printError(err)  // stderr; if --json use error envelope
exit(code)
```

**Decision ADR-P8-ERRJSON — Where JSON errors go**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. JSON errors on stdout | Easy `jq` | Mixes with success pipelines | Reject |
| B. **JSON errors on stderr; stdout empty on failure** | Safe pipes | Slightly harder | **Select** |
| C. Envelope always on stdout with `ok: false` | Uniform | Breaks `jobs … --json \| jq .id` | Reject |

Success `--json` → stdout. Failure → stderr JSON:

```json
{
  "ok": false,
  "exitCode": 4,
  "code": "JOBORC-NOT_FOUND-JOB",
  "status": 404,
  "title": "Not Found",
  "detail": "Job not found in project",
  "requestId": "req_..."
}
```

Never include Authorization headers or raw API keys.

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant CI
  participant CLI
  participant API
  CI->>CLI: jobs whoami --json
  CLI->>API: GET /v1/me
  API-->>CLI: 401 JOBORC-AUTH-UNAUTHENTICATED
  CLI-->>CI: stderr JSON exitCode 3
  Note over CI: $? = 3 → refresh secrets
```

```mermaid
sequenceDiagram
  participant Dev
  participant CLI
  Dev->>CLI: jobs config get nosuch.key
  CLI-->>Dev: usage/not found style
  Note over CLI: unknown config key → exit 2
```

---

## 10. Mermaid — CI branching cheat sheet

```mermaid
flowchart LR
  A[Run CLI] --> B{exit}
  B -->|0| OK[Continue]
  B -->|3| Auth[Refresh JOBORC_API_KEY]
  B -->|6| Wait[Sleep Retry-After]
  B -->|7| Net[Retry network]
  B -->|8| Page[Page on-call / backoff]
  B -->|2| Fix[Fix argv]
  B -->|4| Skip[Treat missing]
  B -->|15| SkipFeat[Feature N/A]
```

---

## 11. Database

**N/A.**

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY

function mapExitCode(err: unknown): number;

interface CliErrorJson {
  ok: false;
  exitCode: number;
  code?: string;        // JOBORC-* when known
  status?: number;
  title?: string;
  detail?: string;
  requestId?: string;
  retryAfterSec?: number;
}

class ArgvError extends Error { readonly cliExit = 2; }
class ConfigError extends Error { readonly cliExit = 10; }
class DeferredFeatureError extends Error { readonly cliExit = 15; }
```

Mapping must use SDK error fields (`code`, `status`, `retryable`) when `err` is `JobOrcError`.

---

## 13. API Design (exit codes as API)

### 13.1 Stability contract

| Change | Semver impact on `@joborc/cli` |
|--------|--------------------------------|
| Remap existing category to new integer | **Major** |
| Add new exit ≥16 for Growth | Minor (if unused by MVP scripts) |
| Add more `JOBORC-*` → existing category | Patch |
| Change stderr wording only | Patch |

### 13.2 Help / version

| Command | Exit |
|---------|------|
| `jobs --help`, `jobs <cmd> --help` | **0** |
| `jobs --version` | **0** |
| Unknown command name | **2** |

### 13.3 `jobs dev` special case

| Situation | Exit |
|-----------|------|
| Dev loop runs until SIGINT cleanly | **9** (or **0** if `--once` completed — see init/dev doc) |
| Handler fails a job attempt | **0** still running; attempt failure is job state, not CLI failure |
| Cannot claim due to auth | **3** at startup |
| Mock mode banner only | still **0** while running |

Normative detail: [`05-init-and-dev.md`](./05-init-and-dev.md).

---

## 14. Events

**N/A.**

---

## 15. Security

- Error JSON must redact secrets (P7-06).  
- Do not put tokens in `detail` echoes.  
- Auth failures must not reveal whether email exists (server rule); CLI prints server `detail` as returned after server-side safe messaging.  

---

## 16. Performance

Mapping is O(1). No network in `mapExitCode`.

---

## 17. Testing

| Case | Expected exit |
|------|---------------|
| Mock 401 | 3 |
| Mock 404 | 4 |
| Mock 409 | 5 |
| Mock 429 | 6 |
| AbortController network | 7 |
| Mock 503 | 8 |
| Bad `--output` value | 2 |
| Corrupt config JSON | 10 |
| `jobs deploy` MVP | 15 |
| `jobs --help` | 0 |
| Unmapped code | 1 with `code` preserved |

Golden stderr JSON fixtures under `tests/fixtures/exit/`.

---

## 18. Future Expansion

| Exit | Tentative Growth use |
|------|----------------------|
| 16 | Plugin error |
| 17 | Payment / plan required (`JOBORC-BILLING-*` if introduced) |
| 18 | Multi-error batch partial failure explicit mode |

Do not reuse 13–14 until a committed ADR amends this doc.

---

## 19. Implementation Order

1. `CliError` types + `mapExitCode`  
2. Wire `main`  
3. Unit table tests against P7-04 classes  
4. Integrate with each command  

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
- [x] Taxonomy 0–15 frozen  
- [x] Mapping covers P1-06 registry categories  
- [x] JSON error envelope on stderr  
- [x] Semver policy documented  

---

## 21. Shell & CI recipes (normative examples)

### 21.1 Retry on rate limit and network

```bash
#!/usr/bin/env bash
set -euo pipefail
attempt=0
until jobs whoami --json >/dev/null; do
  code=$?
  attempt=$((attempt+1))
  if [[ $code -eq 6 ]]; then
    # Prefer Retry-After from stderr JSON when present
    sleep "${RETRY_AFTER:-5}"
  elif [[ $code -eq 7 ]]; then
    sleep $((attempt * 2))
  elif [[ $code -eq 3 ]]; then
    echo "auth failed" >&2
    exit 3
  else
    exit "$code"
  fi
  [[ $attempt -lt 5 ]] || exit "$code"
done
```

### 21.2 Distinguish not-found from conflict

```bash
set +e
jobs jobs get "$JOB_ID" --json >/dev/null
code=$?
set -e
case $code in
  0) echo "exists" ;;
  4) echo "missing" ;;
  5) echo "conflict unexpected on get" ;;
  *) exit "$code" ;;
esac
```

(Resource command docs bind `jobs jobs get`; exit taxonomy remains this document.)

### 21.3 Detect deferred features

```bash
jobs deploy --json 2>deploy.err
code=$?
if [[ $code -eq 15 ]]; then
  echo "deploy not in this CLI version; skip"
fi
```

### 21.4 Make / GitHub Actions snippet

```yaml
- name: Verify JobOrc auth
  env:
    JOBORC_API_KEY: ${{ secrets.JOBORC_API_KEY }}
    JOBORC_BASE_URL: https://api.joborc.dev
    JOBORC_PROJECT_ID: ${{ vars.JOBORC_PROJECT_ID }}
  run: |
    jobs whoami --json
    # $? must be 0; 3 fails the job intentionally
```

---

## 22. Extended mapping notes (edge cases)

| Edge case | Exit | Notes |
|-----------|------|-------|
| HTTP 401 with HTML body (WAF) | 3 if status 401; else 1 | Prefer status; preserve raw snippet redacted in verbose |
| HTTP 204 success | 0 | Empty stdout OK |
| Idempotent enqueue returns existing job | 0 | Not conflict |
| Idempotent enqueue body mismatch | 5 | `JOBORC-CONFLICT-IDEMPOTENCY` |
| Local JSON payload file missing | 2 or 11 | Prefer **2** if flag path invalid; **11** if required template tool missing |
| `jobs dev` handler throws | 0 (process) | Attempt failed server-side |
| Partial batch cancel (future) | Document per command; default non-zero if any fail | |
| Ctrl+C during `login` poll | 9 | Delete nothing partial; no half-written keychain if atomic set |
| `--help` on unknown command | 2 | Unknown command is usage |
| Version check Growth 5xx | Ignore; do not fail primary command | Soft dependency |

**SDK `retryable` vs exit:** transport retries may occur inside SDK before CLI sees an error. Final error still maps via this table. CLI does not translate `retryable=true` into exit 0.

**Validation from API vs local:** both use exit **2** so authors fix inputs uniformly. Auth remains **3** even if message mentions “invalid key format” when server returns 401.

### 22.1 Compatibility with Unix `errno` culture

JobOrc CLI exits are a **product API**, not a mirror of libc errno. Do not assume `EPERM`-style values. Document JobOrc exits in runbooks next to `gh` / `vercel` patterns. When wrapping in Make, always capture `$?` immediately:

```bash
jobs whoami --json; ec=$?
```

### 22.2 Changelog discipline

Any PR that edits §5.1 integers must: (1) bump major in proposed `@joborc/cli` version plan, (2) update this doc’s “frozen” note with amendment date, (3) add migration notes for CI users. Prefer adding Growth exits ≥16 over reusing 13–14 casually.

### 22.3 Mapping completeness checklist for implementers

Before marking `mapExitCode` done in Phase 12, verify unit coverage for:

- Every P7-04 public error subclass at least once  
- Transport timeout vs DNS vs TLS failure variants (all → 7)  
- 400 vs 401 vs 403 vs 404 vs 409 vs 429 vs 500 vs 503  
- `ArgvError`, `ConfigError`, `DeferredFeatureError`  
- Unknown `JOBORC-FOO-BAR` preserved in JSON `code` with exit 1  
- Help/version still 0 after mapper wiring (no false catch)

Golden fixtures live beside tests; regenerate only with intentional taxonomy amendments.

---

## 23. Printer contract on failure (human)

Human stderr pattern:

```text
Error: Not Found (JOBORC-NOT_FOUND-JOB)
detail: Job not found in project
requestId: req_01H…
hint: jobs jobs list --json
```

No stack traces by default. `--verbose` may add SDK error class name. Never dump response headers that include `Authorization`.

---

## 24. Traceability

| Source | Role |
|--------|------|
| P1-06 | `JOBORC-*` registry |
| P7-04 | Typed SDK errors |
| P1-09 | Problem+JSON |
| P2-11 | Require distinguishable non-zero exits |
| P8-01 | Printer / json mode |
| P8-05 | Dev-loop exit exceptions |
| P8-06 | Exit 15 deploy stub |

---

## 25. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P8-EXIT | Category exits + machine `code` field |
| ADR-P8-SIGINT | Interrupt → 9 |
| ADR-P8-ERRJSON | Errors as JSON on stderr |

**End of JOBORC-P8-02**
