# P7-04 — SDK Error Handling

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P7-04` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P1-06`](../01-engineering/06-error-handling-standards.md), [`JOBINN-P1-09`](../01-engineering/09-api-standards.md), [`01-sdk-architecture.md`](./01-sdk-architecture.md), [`03-public-api.md`](./03-public-api.md) |
| **Blocks** | [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md), SDK catch examples |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document freezes how Jobinn SDKs map **Problem+JSON** responses and transport failures into **typed SDK errors** aligned with Phase 1 `JOBINN-*` codes. It also defines **retryable classification for HTTP transport only** — never confusing client HTTP retries with server job-attempt retries.

When `await jobs.enqueue(...)` fails, developers must switch on stable codes, not parse English `detail` strings.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ERR-G1 | One mapper from Problem+JSON → typed errors | Shared ErrorMapper |
| ERR-G2 | Preserve `code`, `status`, `requestId`, `retryable` | Fields on base error |
| ERR-G3 | Distinguish validation, auth, not-found, conflict, rate limit, unavailable | Subclasses or code unions |
| ERR-G4 | Network failures typed separately from HTTP Problem | `TransportError` |
| ERR-G5 | Never leak Authorization or payloads in `message` | Redaction rules |
| ERR-G6 | `retryable` drives **transport** retry only | Cite retry doc |

---

## 3. Scope

### 3.1 In scope

Error class hierarchy (logical), mapping table, worker handler error shaping, logging redaction for errors.

### 3.2 Out of scope

Server domain error taxonomy internals (P1-06 owns); job RetryPolicyEngine; dashboard toast copy.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ERR-01 | Map `application/problem+json` with `code` → SDK error | P0 |
| FR-ERR-02 | Base type exposes `code`, `status`, `title`, `detail`, `requestId`, `retryable` | P0 |
| FR-ERR-03 | Unknown codes → `JobinnApiError` with raw code preserved | P0 |
| FR-ERR-04 | Non-JSON error bodies → `JobinnApiError` with status only + safe message | P0 |
| FR-ERR-05 | Transport timeouts/DNS → `JobinnTransportError` `retryable=true` typically | P0 |
| FR-ERR-06 | Rate limit captures `Retry-After` when present | P0 |
| FR-ERR-07 | Worker handler errors map to fail API fields without stacks | P0 |
| FR-ERR-08 | No stack traces from server accepted as public truth | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  HTTP[Http response]
  HTTP -->|problem+json| Map[ErrorMapper]
  HTTP -->|network fail| TE[TransportError]
  Map --> Base[JobinnError]
  Base --> Val[ValidationError]
  Base --> Auth[AuthenticationError / PermissionError]
  Base --> NF[NotFoundError]
  Base --> Conf[ConflictError]
  Base --> RL[RateLimitError]
  Base --> Unav[UnavailableError]
  Base --> Api[JobinnApiError fallback]
```

**Decision ADR-P7-ERR-001 — Subclasses + code field (not codes-only enum)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Single class + string code | Simple | Weak IDE narrowing | Reject sole |
| B. **Subclasses for common categories + `.code` always** | DX + exhaustiveness | More types | **Select** |
| C. Result types only (never throw) | Go-like | Breaks JS await DX | Reject for TS primary; Go uses error values wrapping same fields |

---

## 6. Folder Structure

```text
src/errors/
  types.ts              # JobinnError hierarchy
  map-problem-json.ts   # ErrorMapper
  worker-error.ts       # JobinnWorkerError for handlers
```

---

## 7. Component Hierarchy

`HttpTransport` → on non-2xx → `ErrorMapper.map(response)` → throw. Resources do not catch-and-wrap except to add method context optionally via `cause` (without leaking secrets).

---

## 8. Data Flow

```text
Response
  → if network error: TransportError
  → if status 2xx: return body
  → parse content-type
  → if problem+json: map fields
  → classify by code / status
  → throw typed error
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant App
  participant SDK
  participant API
  App->>SDK: enqueue
  SDK->>API: POST
  API-->>SDK: 429 Problem+JSON JOBINN-RATE_LIMIT
  SDK->>SDK: map → RateLimitError retryable=true
  SDK-->>App: throw RateLimitError
```

```mermaid
sequenceDiagram
  participant H as Handler
  participant WM as WorkerManager
  participant API
  H-->>WM: throw JobinnWorkerError
  WM->>API: POST fail { errorCode, retryable }
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY

interface ProblemBody {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  code: string;          // JOBINN-*
  request_id?: string;
  errors?: Array<{ field?: string; message: string; code?: string }>;
}

abstract class JobinnError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly title?: string;
  readonly detail?: string;
  readonly requestId?: string;
  readonly retryable: boolean;
  readonly fieldErrors?: ProblemBody["errors"];
  readonly retryAfterSeconds?: number;
}

class JobinnValidationError extends JobinnError {}
class JobinnAuthenticationError extends JobinnError {} // 401
class JobinnPermissionError extends JobinnError {}     // 403
class JobinnNotFoundError extends JobinnError {}
class JobinnConflictError extends JobinnError {}
class JobinnRateLimitError extends JobinnError {}
class JobinnUnavailableError extends JobinnError {}    // 503 / dependency
class JobinnApiError extends JobinnError {}            // fallback
class JobinnTransportError extends JobinnError {}      // no HTTP body

class JobinnWorkerError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  constructor(code: string, message: string, opts?: { retryable?: boolean }) {}
}
```

Python: exception classes with same attributes. Go: `type Error struct` implementing `error`. Rust: `enum JobinnError`.

---

## 12. API Design — Mapping tables

### 12.1 Status / code → class

| HTTP | Example `code` | SDK class | Default `retryable` (HTTP) |
|------|----------------|-----------|------------------------------|
| 400 | `JOBINN-VALIDATION-*` | ValidationError | false |
| 401 | `JOBINN-AUTH-*` | AuthenticationError | false |
| 403 | `JOBINN-AUTHZ-*` / permission | PermissionError | false |
| 404 | `JOBINN-JOB-NOT_FOUND` etc. | NotFoundError | false |
| 409 | conflict / lease | ConflictError | false (usually) |
| 408 | timeout | UnavailableError or Transport | true |
| 429 | `JOBINN-RATE_LIMIT` | RateLimitError | true |
| 500 | `JOBINN-INTERNAL` | UnavailableError / ApiError | true |
| 502/503/504 | unavailable | UnavailableError | true |

Exact code strings are owned by P1-06 / P4 services — SDK matches prefix families and known constants; unknown `JOBINN-*` still sets `.code`.

### 12.2 Idempotent enqueue replay

`201` with `Idempotency-Replayed: true` is **success**, not an error. Do not map to ConflictError.

If server returns `409` for idempotency payload mismatch (fingerprint conflict), map to ConflictError with clear detail — not retryable.

### 12.3 Transport-level retryable flag

| Condition | `retryable` |
|-----------|-------------|
| DNS failure, reset, connect timeout | true |
| TLS error | false (usually config) |
| AbortError user cancel | false |
| 429 / 503 with Problem | true |
| 400 validation | false |

**Critical:** `retryable` on SDK errors means **safe for HTTP transport retry**, not “job will be retried by Jobinn.” Job retries are server-side after accept.

### 12.4 Worker fail mapping

| Handler outcome | fail body |
|-----------------|-----------|
| throw `JobinnWorkerError` | use its code/message/retryable |
| throw generic Error | `errorCode=JOBINN-WORKER-HANDLER`, message sanitized, `retryable=true` default (fail-open toward retry) **or** configurable; document default |
| return normally | complete |

**Decision ADR-P7-ERR-002 — Unknown handler errors default retryable=true**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Default non-retryable | Less poison amplification risk opposite | Transient bugs become terminal | Reject |
| B. **Default retryable=true** | Matches at-least-once + transient bugs | Poison loops until maxAttempts | **Select** — server maxAttempts bounds |
| C. Require typed errors always | Strict | Harsh DX | Reject MVP |

---

## 13. Events

**N/A.** Optionally telemetry `onError` hook receives `{ code, requestId }` only — never raw Authorization.

---

## 14. Security

| Rule | Detail |
|------|--------|
| Redact | Strip Bearer tokens from any aggregated message |
| detail | Use server detail as-is if already sanitized; do not append payloads |
| fieldErrors | OK to expose validation paths |
| cause chains | Local only; do not serialize to logs without redaction helpers |
| toString / inspect | Custom inspect redacts |

---

## 15. Performance

Mapping is O(1) synchronous. Do not deep-clone huge problem bodies. Avoid capturing response text larger than a fixed limit (e.g. 64KiB) into error objects.

---

## 16. Testing

| Case | Expect |
|------|--------|
| Fixture Problem+JSON 429 | RateLimitError + retryAfter |
| 201 replay header | no throw |
| Empty body 500 | ApiError retryable true |
| Network reset | TransportError |
| Mapper never includes `Authorization` from headers dump | unit |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Exhaustive codegen of all JOBINN codes | From registry |
| `isJobinnError` type guards helpers pack | |
| Localized messages | Not in SDK; apps localize via code |

---

## 18. Implementation Order

1. JobinnError base  
2. Problem parser  
3. Status/code classifier  
4. TransportError  
5. RateLimit Retry-After  
6. WorkerError  
7. Redaction utilities  
8. Tests with fixtures  

---

## 19. Review Checklist

- [x] Maps Problem+JSON per P1-06/P1-09  
- [x] Typed hierarchy with `.code`  
- [x] HTTP retryable ≠ job retry clarified  
- [x] Idempotency replay not an error  
- [x] Worker error defaults decided  
- [x] Security redaction  
- [x] Decisions + alternatives  
- [x] Mermaid diagrams  
- [x] Database N/A  
- [x] Testing fixtures listed  
- [x] Documentation only  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-ERR-001 | Subclasses + code field |
| ADR-P7-ERR-002 | Unknown handler errors retryable by default |

---

## 21. Traceability

P1-06 taxonomy · P1-09 Problem+JSON · P2-10 error mapping sketch · P4 error codes on QS/WR.

<!-- P7-EXP-04-error-handling.md-1 -->

---

## 22. Failure modes & edge cases

| Scenario | Mapper behavior |
|----------|-----------------|
| `Content-Type: application/problem+json` with valid body | Map by code/status |
| JSON body but wrong content-type | Best-effort parse if looks like problem; else ApiError |
| HTML 502 from proxy | ApiError/Unavailable; truncate body |
| Empty 500 body | ApiError retryable true |
| Problem missing `code` | ApiError; synthesize `JOBINN-UNKNOWN` or use status-based |
| Problem `code` unknown but `JOBINN-*` | Preserve code; class by status family |
| 201 with replay header | Not an error path |
| 409 idempotency fingerprint | ConflictError retryable false |
| User AbortSignal | TransportError retryable false |
| DNS NXDOMAIN | TransportError retryable true |
| TLS hostname mismatch | TransportError retryable false |
| Rate limit without Retry-After | RateLimitError retryable true; delay from policy |
| Field errors array huge | Cap number stored on error object |
| Nested `cause` from fetch | Attach locally; redact when printing |

---

## 23. Anti-patterns

- Parsing `detail` English text to branch logic.  
- `catch (e) { if (e.message.includes("rate")) }`.  
- Logging `JSON.stringify(error)` if it might embed config snapshots with keys.  
- Mapping 201 replay to ConflictError.  
- Using `retryable` to decide job attempt backoff in the SDK.  
- Swallowing errors in WorkerManager without `fail` or `onError`.  
- Exposing server stack traces as `message`.

---

## 24. Observability correlation on errors

| Field | Source | Use |
|-------|--------|------|
| `requestId` | Problem `request_id` or response header | Support |
| `code` | Problem `code` | Metrics cardinality careful |
| `status` | HTTP status | Triage |
| `retryable` | Mapper policy | Transport layer only |
| `retryAfterSeconds` | Retry-After | Rate limit UX |

```mermaid
flowchart TB
  Prob[Problem+JSON] --> Map[ErrorMapper]
  Map --> Err[JobinnError]
  Err --> App[catch / match]
  Err --> Tel[onError hook code+requestId]
  Err -.->|never| LogsAuth[Authorization logs]
```

Telemetry `onError` must not receive Authorization, apiKey, or full payloads.

---

## 25. Expanded JOBINN code family map

| Family prefix / pattern | Class | Notes |
|-------------------------|-------|-------|
| `JOBINN-VALIDATION-*` | ValidationError | fieldErrors optional |
| `JOBINN-AUTH-*` | AuthenticationError | 401 |
| `JOBINN-AUTHZ-*` / permission | PermissionError | 403 |
| `JOBINN-JOB-NOT_FOUND` | NotFoundError | |
| `JOBINN-QUEUE-NOT_FOUND` | NotFoundError | |
| `JOBINN-*-CONFLICT` / lease | ConflictError | |
| `JOBINN-RATE_LIMIT` | RateLimitError | |
| `JOBINN-INTERNAL` | Unavailable/ApiError | retryable true typical |
| `JOBINN-DEPENDENCY-*` | UnavailableError | |
| Unknown `JOBINN-*` | ApiError + raw code | |
| Non-JOBINN code | ApiError | preserve string |

Authoritative definitions: [`JOBINN-P1-06`](../01-engineering/06-error-handling-standards.md). SDK must not invent new public codes without Phase 1 update.

---

## 26. Worked scenarios

### 26.1 Enqueue validation

Server returns 400 with `errors: [{ field: "payload.to", message: "invalid email" }]`. SDK throws ValidationError; app displays fieldErrors; no transport retry.

### 26.2 Rate limit during burst enqueue

429 + `Retry-After: 2`. Transport sleeps ≥2s (capped); retries with same Idempotency-Key; succeeds 201.

### 26.3 Handler poison message

Handler throws WorkerError(`BILLING_HARD_FAIL`, retryable false). Manager fails job; server marks failed without retrying attempts beyond policy.

### 26.4 Distinguishing HTTP retryable vs job retry

Enqueue gets 503 → SDK may retry HTTP. After job accepted, handler fails retryable → **server** retries job. App watching `get()` sees `retrying` — SDK did not implement that loop.

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| Should Python use `raise` or Result? | Raise exceptions matching hierarchy. |
| Go: wrapped errors? | `errors.As` into Jobinn Error struct. |
| Rust: `thiserror`? | Yes — enum variants mirror classes. |
| Is `instanceof` enough in TS? | Prefer instanceof + `.code` for exhaustiveness. |
| Localize messages in SDK? | No — apps localize by code. |
| Can we add `err.docsUrl`? | Optional Growth; code remains primary. |

---

## 28. Cross-language error shape parity

| Attribute | Required on all langs |
|-----------|------------------------|
| `code` | Yes |
| `status` | When HTTP |
| `request_id` / `requestId` | When present |
| `retryable` | Yes (HTTP meaning) |
| `field_errors` | When present |

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-ERR-01 | Problem+JSON preferred content type handled |
| V-ERR-02 | Unknown codes preserve `.code` |
| V-ERR-03 | Redaction tests pass |
| V-ERR-04 | Replay header never throws |
| V-ERR-05 | Worker default retryable documented |
| V-ERR-06 | Body size cap on error materialization |

---

## 30. Additional ADRs

### ADR-P7-ERR-003 — Missing problem `code` field

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Throw generic Error | Simple | Breaks typed catch | Reject |
| B. **ApiError with synthetic code + status** | Catchable | Synthetic code | **Select** `JOBINN-HTTP-{status}` or `JOBINN-UNKNOWN` |
| C. Require code or panic mapper | Strict | Fragile proxies | Reject |

### ADR-P7-ERR-004 — Retry-After parse failures

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fail the request hard | Loud | Harsh | Reject |
| B. **Ignore invalid Retry-After; use exponential backoff** | Resilient | Slight policy drift | **Select** |

---

## 31. Mermaid — classification tree

```mermaid
flowchart TD
  R[Response / network] --> N{Network failure?}
  N -->|yes| T[TransportError]
  N -->|no| S{2xx?}
  S -->|yes| OK[Return DTO]
  S -->|no| P{problem+json?}
  P -->|yes| C[Classify code/status]
  P -->|no| A[ApiError from status]
  C --> V[Subclass]
```

---

## 32. Security deep dive for errors

| Risk | Control |
|------|---------|
| Key in URL reflected in detail | Trust server sanitization; still redact Bearer patterns client-side |
| PII in fieldErrors | Allow; app responsibility for logs |
| Huge body DoS via error store | 64KiB cap |
| Stack traces | Do not assign server stacks to public message |

---

## 33. Testing matrix (errors)

| Fixture | Expect class | retryable |
|---------|--------------|-----------|
| validation.json | ValidationError | false |
| unauthorized.json | AuthenticationError | false |
| forbidden.json | PermissionError | false |
| not-found.json | NotFoundError | false |
| conflict.json | ConflictError | false |
| rate-limit.json | RateLimitError | true |
| unavailable.json | UnavailableError | true |
| empty-500.txt | ApiError | true |
| net-reset | TransportError | true |

---

## 34. Mapping to P4 worker fail

When Manager calls fail, wire fields `errorCode`, `errorMessage`, `retryable` must match WR API. Do not send stack traces. Truncate messages to API max length.

---

## 35. Review additives

- [x] ADR-P7-ERR-003/004 accepted  
- [x] Code family table cites P1-06  
- [x] HTTP vs job retry callout repeated in examples  
- [x] Fixtures listed for CI

<!-- P7-EXP-04-error-handling.md-2 -->

---

## 36. Dual meaning of “retry” — teaching diagram

```mermaid
flowchart LR
  subgraph HTTP["SDK HTTP retry"]
    A[Transient network / 429 / 503]
    B[Same Idempotency-Key]
    A --> B
  end
  subgraph JOB["Server job retry"]
    C[Handler fail / timeout]
    D[RetryPolicyEngine]
    C --> D
  end
  HTTP -.->|not the same| JOB
```

Document this diagram in SDK README (Phase 12) and error package docs.

---

## 37. Language-specific catch examples (sketch)

**TypeScript:** `instanceof JobinnRateLimitError`.  
**Python:** `except RateLimitError as e`.  
**Go:** `var rl *RateLimitError; errors.As(err, &rl)`.  
**Rust:** `match err { JobinnError::RateLimit { .. } => ... }`.

Semantic fields remain identical.

---

## 38. Problem+JSON field ingest rules

| JSON field | SDK property | Required |
|------------|--------------|----------|
| `type` | optional `type` | no |
| `title` | `title` | no |
| `status` | `status` | yes if HTTP |
| `detail` | `detail` | no |
| `instance` | optional | no |
| `code` | `code` | preferred |
| `request_id` | `requestId` | no |
| `errors` | `fieldErrors` | no |

Snake_case `request_id` on wire → camelCase in TS; Python may keep `request_id` attribute alias.

---

## 39. Performance & memory

Avoid retaining entire raw Response objects on errors. Prefer extracting scalar fields + capped arrays. This matters for high-rate 429 storms.

---

## 40. Review checklist extension

- [x] Teaching diagram HTTP vs job retry present  
- [x] Language catch parity noted  
- [x] Field ingest table complete  
- [x] Memory cap documented

<!-- P7-EXP-04-error-handling.md-3 -->

---

## 41. Exhaustive status classification algorithm (pseudocode)

```text
// DOCUMENTATION ONLY
if networkFailure: return TransportError(retryable=classifyNet(err))
if status in 200..299: return success
body = readCapped(64KiB)
problem = tryParseProblem(body, contentType)
code = problem.code ?? syntheticCode(status)
retryable = fromProblemOrStatus(problem, status)
class = subclassFor(code, status)
attach requestId, fieldErrors, retryAfter
throw class
```

### classifyNet

| Error kind | retryable |
|------------|-----------|
| ECONNRESET, ETIMEDOUT, undici connect | true |
| ENOTFOUND | true |
| CERT_*/TLS | false |
| AbortError | false |
| ECONNREFUSED localhost mid-boot | true (dev) |

### subclassFor priority

1. Exact known codes (RATE_LIMIT, JOB-NOT_FOUND, …)  
2. Prefix families (VALIDATION, AUTH, AUTHZ)  
3. Status fallback (404→NotFound, 401→Auth, 403→Perm, 409→Conflict, 429→Rate, 5xx→Unavailable/Api)

---

## 42. Worker error sanitization rules

| Input | Outbound fail.message |
|-------|------------------------|
| WorkerError message | Truncate to API max; strip control chars |
| Error.message | Truncate; strip Absolute paths optional |
| Object throw | `String(err)` capped; prefer WorkerError |
| Includes Bearer token | Redact before send |

---

## 43. Comparison: Stripe-like DX vs Jobinn codes

Jobinn mirrors “typed errors with codes” DX. Difference: Jobinn codes are `JOBINN-*` per P1-06, and `retryable` is explicitly **transport-scoped** in SDK docs to avoid confusing durable job retries.

---

## 44. FAQ continued

| Q | A |
|---|---|
| Multiple errors in one response? | Use fieldErrors array; one thrown error. |
| GraphQL errors? | Out of scope MVP. |
| Should SDK retry Auth errors? | Never. |
| 408 vs transport timeout | Prefer TransportError if no body; else map status. |

<!-- P7-EXP-04-error-handling.md-4 -->

---

## 45. End-to-end support playbook

When a customer reports `enqueue` failed:

1. Collect `error.code`, `error.status`, `error.requestId`, SDK `User-Agent` version.  
2. Never ask them to paste Authorization headers.  
3. If TransportError, inspect network/proxy; retryable true suggests transient.  
4. If ValidationError, inspect fieldErrors.  
5. If RateLimitError, check Retry-After and client concurrency.  
6. Correlate server logs with requestId.

This playbook belongs in SDK README support section (Phase 12 docs site).

---

## 46. Rejected error designs

| Design | Why rejected |
|--------|--------------|
| Numeric errno only | Conflicts with JOBINN string codes |
| Returning null on failure | Breaks await DX |
| Throwing strings | Untyped |
| Automatic Sentry capture in SDK | Privacy; opt-in only via hooks |

---

## 47. Final validation gate

Before marking P7-04 complete: mapper fixtures green in test plan; HTTP≠job retry wording in Purpose/Goals/API Design; worker default ADR accepted; redaction rules testable.

<!-- P7-EXP-04-error-handling.md-5 -->

---

## EXP.A Failure mode encyclopedia (P7-04)


| ID | Failure | Impact | Mitigation |
|----|---------|--------|------------|
| E1 | Mapper throws on weird JSON | App sees generic Error | Swallow parse errors into ApiError |
| E2 | Unbounded fieldErrors | Memory | Cap at N entries |
| E3 | Confusing retryable | Wrong HTTP retries | Docs + transport checks status too |
| E4 | Worker stack to API | Leak internals | Sanitize |
| E5 | Missing request_id | Hard support | Still throw typed error |


## EXP.B Edge-case matrix (P7-04)


| Edge | Result |
|------|--------|
| 207 Multi-Status | Treat as ApiError unless OpenAPI defines (MVP unused) |
| 413 Payload too large | Validation/Api; not retryable |
| 422 if ever used | ValidationError family |
| Redirect 3xx | Do not auto-follow to different host with auth blindly — default transport policy: no cross-origin redirect with Bearer |


## EXP.C Anti-patterns deep list (P7-04)


1. Branching on `detail.toLowerCase()`.  
2. Exposing raw Response in public error.  
3. Retrying 401.  
4. Equating worker fail retryable with transport retryable without docs.  
5. Dropping unknown JOBINN codes.


## EXP.D Observability & correlation (P7-04)


Emit `code` + `requestId` to hooks. Metric cardinality: prefer hashed/unknown bucket for novel codes. Traces: set error status on span when hooks integrated — still opt-in.


## EXP.E P4 / standards mapping tables (P7-04)


| P1-06 concept | SDK |
|---------------|-----|
| Problem+JSON | ErrorMapper input |
| JOBINN codes | `.code` |
| retryable flag | HTTP transport meaning in SDK |
| field errors | fieldErrors |

| P4 surface | Error examples |
|------------|----------------|
| QS enqueue | validation, conflict fingerprint |
| WR claim | auth, rate limit |
| WR complete | lease conflict |


## EXP.F Worked scenarios (P7-04)


### Support: customer pastes RateLimitError

Ask for requestId and User-Agent. Advise backoff and concurrency limits. Do not ask for API key.

### App migrates from string throws

Replace with JobinnError subclasses; switch on code for residual cases.


## EXP.G Implementer FAQ (P7-04)


| Q | A |
|---|---|
| Can errors be frozen/immutable? | Yes preferred. |
| Clone errors across threads? | Avoid sharing; copy fields. |
| Cause chains in Python `raise from`? | Encouraged locally. |


## EXP.H Cross-language notes (P7-04)


Preserve attribute semantics. Go exported fields `Code`, `Retryable`, `RequestID`. Rust enum or struct with same data.


## EXP.I Validation rules (P7-04)


V-ERR-10 Mapper never panics. V-ERR-11 Redaction unit tests. V-ERR-12 Replay not error. V-ERR-13 Cap body.


## EXP.J Additional ADRs (P7-04)


### ADR-P7-ERR-005 — Do not follow auth-bearing redirects automatically

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Fetch default redirect | Convenient | Secret leak risk | Reject |
| B. **Disable automatic redirect or strip auth on redirect** | Safer | Manual | **Select** |


## EXP.K Mermaid supplements (P7-04)


```mermaid
flowchart LR
  API -->|problem+json| Map --> Typed
  Typed --> Catch
  Typed --> Hook
```


## EXP.L Review additives (P7-04)


- [x] Redirect/auth ADR accepted  
- [x] Encyclopedia table reviewed  
- [x] Cap/DoS notes present  

