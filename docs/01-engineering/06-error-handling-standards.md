# Jobinn Error Handling Standards

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P1-06` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft for Staff Eng + Platform sign-off |
| **Owner** | Staff Backend / Platform Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/13-risks.md`](../00-product/13-risks.md), [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) |
| **Blocks** | Phase 2 Architecture, Phase 4 Backend services, Phase 6 SDK, Phase 7 CLI, Phase 9 Testing |
| **Related** | [`07-logging-standards.md`](./07-logging-standards.md), [`08-validation-standards.md`](./08-validation-standards.md), [`09-api-standards.md`](./09-api-standards.md), [`10-security-standards.md`](./10-security-standards.md) |
| **Quality bar** | Stripe API errors · Supabase PostgREST errors · Trigger.dev / Inngest failure semantics |

---

## 1. Purpose

This document defines the **binding error taxonomy, classification rules, HTTP/SDK mapping, retry semantics, and safe exposure rules** for every Jobinn service, worker, SDK, and CLI.

Jobinn’s north-star DX is:

```text
await jobs.enqueue(...)
```

Errors must never undermine that promise. When enqueue fails, the developer must receive a **stable, actionable, non-leaky** error. When a job fails during execution, the platform must classify **retryable vs non-retryable** correctly so the retry engine is **retry-safe** and idempotent clients do not amplify damage.

Without a frozen taxonomy, Phase 2 architects invent per-service exception trees, Phase 4 controllers leak stack traces, Phase 6 SDKs invent incompatible error classes, and ops cannot correlate failures across **OpenTelemetry** traces and structured logs.

This is a **documentation-only** standard. It does not implement libraries; it constrains them.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G-EH-01 | One taxonomy for Domain / Application / Infrastructure errors | Every service maps thrown types to this taxonomy; no ad-hoc `Error` subclasses in controllers |
| G-EH-02 | Stable public error codes (`JOBINN-*`) | SDK and dashboard can switch on codes without parsing message strings |
| G-EH-03 | Correct retry classification for workers | Retry matrix reviewed in every job-pipeline PR; poison messages do not infinite-loop |
| G-EH-04 | Safe external surfaces | Problem+JSON / SDK errors never leak internals, secrets, or other tenants’ data |
| G-EH-05 | Correlation by default | Every error carries or inherits `request_id` / `trace_id` / `job_id` / `attempt` |
| G-EH-06 | Controllers remain thin | Zero business logic in controllers; mapping only — cite Clean Architecture + DDD |
| G-EH-07 | Idempotency-aware failures | Conflict / duplicate enqueue paths return deterministic outcomes for the same idempotency key |

### 2.1 Non-goals

- Defining product copy for every user-facing toast (dashboard UX owns presentation).
- Implementing the shared `@jobinn/errors` package (Phase 4+).
- Full enterprise compliance error catalogs (Phase 11 expands audit-facing codes).
- Exactly-once execution guarantees (product truth: at-least-once + idempotency guidance).

---

## 3. Scope

### 3.1 In scope

| Area | Applies to |
|------|------------|
| Error class hierarchy | API, control plane, data plane, workers, schedulers, webhooks outbound, SDK, CLI |
| Public codes | REST, future gRPC status details, SDK exception types, dashboard job failure UI |
| Retry taxonomy | Worker attempts, enqueue retries (client), webhook delivery retries, outbox publishers |
| HTTP mapping | Problem+JSON (`application/problem+json`), status codes, rate-limit headers |
| Cause chains | Internal logging + OTel exception events; truncated public `cause` |
| Cross-cutting | Multi-tenant isolation on error payloads; RBAC denial shaping |

### 3.2 Out of scope

| Topic | Owning doc / phase |
|-------|-------------------|
| Structured log field schemas | [`07-logging-standards.md`](./07-logging-standards.md) |
| Input schema validation rules | [`08-validation-standards.md`](./08-validation-standards.md) |
| API versioning / pagination | [`09-api-standards.md`](./09-api-standards.md) |
| Threat models / secrets | [`10-security-standards.md`](./10-security-standards.md) |
| Concrete service exception lists | Phase 4 service docs |

### 3.3 Documentation-only constraint

No application code, no package scaffolding. Tables, interfaces, Mermaid, and illustrative snippets are **contracts**, not implementations.

---

## 4. Requirements

### 4.1 Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-EH-01 | Every failure is classified as DomainError, ApplicationError, or InfrastructureError (or a sealed subtype) | P0 |
| FR-EH-02 | Every public failure exposes a `JOBINN-*` code, HTTP status (or SDK equivalent), human `title`/`detail`, and correlation IDs | P0 |
| FR-EH-03 | Retryability is an explicit boolean (or enum) on Application/Infrastructure errors that affect jobs | P0 |
| FR-EH-04 | Controllers / transport adapters map domain outcomes → HTTP/SDK errors only; no business rules | P0 |
| FR-EH-05 | Cause chains are recorded internally; public responses never include stack traces or SQL/driver messages | P0 |
| FR-EH-06 | Idempotent enqueue conflicts return success-equivalent or documented conflict codes per API standards | P0 |
| FR-EH-07 | Rate-limit, unauthorized, not-found, validation, conflict, and unavailable categories are distinguishable | P0 |
| FR-EH-08 | Worker fatal classification prefers fail-closed for unknown errors (treat as retryable only when safe) | P0 |

### 4.2 Non-functional requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-EH-01 | Public error schema stable within an API major version | No breaking code renames without deprecation |
| NFR-EH-02 | Mapping latency | Negligible; synchronous map in request path |
| NFR-EH-03 | Observability | 100% of 5xx and job-terminal failures emit OTel exception events |
| NFR-EH-04 | Security | Zero known internal leakage in public error bodies (reviewed in security checklist) |

---

## 5. Architecture

### 5.1 Layered error model

Errors follow Clean Architecture boundaries:

1. **Domain layer** raises `DomainError` for invariant violations and aggregate conflicts (pure domain language).
2. **Application layer** raises `ApplicationError` for use-case failures (authorization outcomes expressed as domain/application decisions, orchestration failures, validation of use-case preconditions beyond DTO schema).
3. **Infrastructure layer** raises `InfrastructureError` for IO, network, datastore, broker, clock, and third-party failures.
4. **Transport adapters** (HTTP controllers, gRPC handlers, CLI, SDK wrappers) **never** invent business outcomes; they map typed errors → wire format.

**Decision — sealed hierarchy with explicit mapping table**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Free-form `Error` + string codes everywhere | Fast to write | Unsearchable, untyped, leaks easily | Reject |
| One mega `JobinnError` with 50 flags | Simple import | God object; mixes layers | Reject |
| **Layered sealed types + public code registry** | Matches DDD; testable maps; SDK-friendly | Slight boilerplate | **Select** |
| RFC 7807 only (no domain types) | Good HTTP | Useless inside workers/SDK | Reject as sole model |

### 5.2 Public vs internal surfaces

| Surface | What is exposed |
|---------|-----------------|
| HTTP Problem+JSON | `type`, `title`, `status`, `detail`, `instance`, `code`, `request_id`, optional `errors[]` for field validation |
| SDK | Typed exception subclasses with `.code`, `.status`, `.requestId`, `.retryable` |
| Job attempt record | Sanitized `code`, `message`, `retryable`, `attempt`, timestamp — no stacks |
| Logs / OTel | Full cause chain, stack (where allowed), attributes; redacted per logging standards |
| Dashboard | Same as job attempt + UX copy; never raw infra messages |

### 5.3 Zero business logic in controllers

Controllers may:

- Parse/validate transport envelopes (delegating to validation module).
- Call one application use-case.
- Map result / thrown typed error → Problem+JSON.
- Propagate correlation headers.

Controllers must not:

- Decide retry policy.
- Implement tenancy checks beyond extracting authenticated principal (authZ lives in application/domain services with RBAC).
- Catch `any` and return generic 500 without classification.
- Construct domain aggregates.

---

## 6. Folder Structure

Illustrative target layout for the shared errors package (implementation deferred):

```text
packages/
  errors/
    src/
      taxonomy/
        domain-error.ts
        application-error.ts
        infrastructure-error.ts
        base.ts
      codes/
        registry.ts          # JOBINN-* catalog
        http-map.ts
        sdk-map.ts
      retry/
        classification.ts
        matrix.ts
      http/
        problem-json.ts
      otel/
        record-exception.ts
      index.ts
    docs/
      CODE_REGISTRY.md       # generated from registry
```

Workers and API services depend **inward** on `packages/errors`; never the reverse.

---

## 7. Component Hierarchy

N/A for UI. Logical component hierarchy:

```text
TransportAdapter (HTTP/gRPC/CLI)
  └── ErrorMapper
        ├── CodeRegistry (JOBINN-*)
        ├── HttpStatusMapper
        └── ProblemJsonSerializer
ApplicationUseCase
  └── throws ApplicationError | DomainError
DomainAggregate
  └── raises DomainError
InfrastructureAdapter
  └── wraps driver failures as InfrastructureError (+ cause)
RetryClassifier (worker)
  └── consumes retryable flag + matrix
OTelRecorder / StructuredLogger
  └── consumes full internal error
```

---

## 8. Data Flow

### 8.1 Enqueue failure path

1. Client calls `await jobs.enqueue(...)` (SDK) or `POST /v1/jobs`.
2. Transport validates DTO (fail-closed). Validation failure → `JOBINN-VALIDATION-*` → 400.
3. AuthN/AuthZ (RBAC + API key scopes). Failure → `JOBINN-AUTH-*` → 401/403.
4. Application use-case enforces quotas, idempotency, tenancy.
5. On success: 201/200 with job id. On conflict with same idempotency key + same body fingerprint: return original job (idempotent success). On conflict with different body: `JOBINN-CONFLICT-IDEMPOTENCY` → 409.
6. Infrastructure outage during persist: `InfrastructureError` retryable → `JOBINN-UNAVAILABLE-*` → 503 + `Retry-After` when known.

### 8.2 Worker execution failure path

1. Worker claims job; attempt N starts; OTel span created with `job_id`, `attempt`.
2. Handler throws or returns failure.
3. Runtime wraps unknown throws as `ApplicationError` or `InfrastructureError` per classification matrix.
4. RetryClassifier decides: schedule backoff, dead-letter, or cancel.
5. Attempt record stores sanitized public error; logs store full chain.
6. Metrics: `jobs.attempt.failed{retryable,code}`.

---

## 9. Mermaid / Sequence

### 9.1 Error mapping flow

```mermaid
flowchart TD
  A[Failure occurs] --> B{Origin layer?}
  B -->|Domain invariant| D[DomainError]
  B -->|Use-case / policy| E[ApplicationError]
  B -->|IO / network / deps| F[InfrastructureError]
  D --> G[Attach code JOBINN-*]
  E --> G
  F --> G
  G --> H{Public surface?}
  H -->|HTTP| I[Map to Problem+JSON + status]
  H -->|SDK| J[Map to typed SDK error]
  H -->|Job attempt| K[Sanitize message + retryable]
  I --> L[Emit OTel exception + structured log]
  J --> L
  K --> L
  L --> M{Retry relevant?}
  M -->|Yes| N[RetryClassifier matrix]
  M -->|No| O[Terminal / client handles]
  N --> P{retryable?}
  P -->|true| Q[Backoff / requeue]
  P -->|false| R[Dead-letter / failed]
```

### 9.2 Enqueue conflict / idempotency sequence

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant SDK as Jobinn SDK
  participant API as API Gateway / Controller
  participant UC as EnqueueUseCase
  participant Store as Job Store

  Dev->>SDK: await jobs.enqueue(payload, {idempotencyKey})
  SDK->>API: POST /v1/jobs + Idempotency-Key
  API->>UC: EnqueueCommand
  UC->>Store: lookup key within tenant+project
  alt first time
    Store-->>UC: miss
    UC->>Store: insert job
    Store-->>UC: ok
    UC-->>API: JobCreated
    API-->>SDK: 201 + job
  else same key + same fingerprint
    Store-->>UC: hit same body
    UC-->>API: JobAlreadyExists (idempotent success)
    API-->>SDK: 200 + original job
  else same key + different body
    Store-->>UC: hit different body
    UC-->>API: DomainError CONFLICT_IDEMPOTENCY
    API-->>SDK: 409 Problem+JSON JOBINN-CONFLICT-IDEMPOTENCY
  end
```

### 9.3 Worker retry classification sequence

```mermaid
sequenceDiagram
  participant W as Worker
  participant H as Handler
  participant C as RetryClassifier
  participant Q as Queue / Scheduler
  participant OTel as OpenTelemetry

  W->>H: execute(job, attempt)
  H-->>W: throw / fail
  W->>W: wrap as typed error + cause chain
  W->>OTel: recordException + setStatus ERROR
  W->>C: classify(error, attempt, policy)
  alt retryable && attempt < max
    C-->>W: RETRY
    W->>Q: schedule with backoff + jitter
  else non-retryable or exhausted
    C-->>W: DEAD_LETTER
    W->>Q: mark failed / DLQ
  end
```

---

## 10. Database

N/A for this standard’s primary concern. Persistence implications (contracts only):

| Concern | Rule |
|---------|------|
| Job attempt error columns | Store `code`, sanitized `message`, `retryable`, `http_status` (if any), `occurred_at`; never stack |
| Idempotency keys | Unique per `(tenant_id, project_id, idempotency_key)` with body fingerprint hash |
| Outbox failures | InfrastructureError retryable until poison threshold |

Schema details belong to Phase 3.

---

## 11. Interfaces

### 11.1 Base error shape (internal)

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `name` | string | yes | Class name |
| `code` | `JOBINN-*` | yes | Registry key |
| `message` | string | yes | Internal-safe; may be more detailed than public `detail` |
| `category` | enum | yes | `domain` \| `application` \| `infrastructure` |
| `retryable` | boolean \| null | yes | `null` only for pure client errors never retried by workers |
| `httpStatus` | number \| null | no | Suggested mapping |
| `cause` | Error \| null | no | Chain |
| `details` | object | no | Structured; must be redaction-safe before public map |
| `correlation` | object | yes | `request_id`, `trace_id`, `span_id`, `job_id?`, `attempt?`, `tenant_id?` |

### 11.2 Taxonomy definitions

#### DomainError

Raised when **domain invariants** fail: invalid state transitions (e.g., complete an already-cancelled job), aggregate conflicts, business rule violations expressed in ubiquitous language.

Examples: job already terminal; queue paused for tenant policy; schedule cron invalid at domain level after DTO parse.

#### ApplicationError

Raised by **application services / use-cases**: authorization failures after principal resolved, quota exceeded, validation of cross-field use-case rules, orchestration timeouts at app layer, feature gates.

#### InfrastructureError

Raised by **adapters**: database unavailable, Redis/broker timeout, disk full, DNS failure, clock skew detection, dependency 5xx, connection pool exhaustion.

### 11.3 Semantic categories (orthogonal to layer)

| Category | Typical layer | HTTP | Retryable (worker) | Example code |
|----------|---------------|------|--------------------|--------------|
| validation | application (DTO) | 400 | no | `JOBINN-VALIDATION-PAYLOAD` |
| unauthorized | application | 401 | no | `JOBINN-AUTH-UNAUTHENTICATED` |
| forbidden | application | 403 | no | `JOBINN-AUTH-FORBIDDEN` |
| not-found | domain/application | 404 | no | `JOBINN-NOT_FOUND-JOB` |
| conflict | domain | 409 | no* | `JOBINN-CONFLICT-STATE` |
| rate-limit | application | 429 | yes (client) / no (worker self) | `JOBINN-RATE_LIMIT-PROJECT` |
| unavailable | infrastructure | 503 | yes | `JOBINN-UNAVAILABLE-DATASTORE` |
| timeout | infrastructure/application | 504/408 | often yes | `JOBINN-UNAVAILABLE-TIMEOUT` |
| internal | unknown/infrastructure | 500 | cautious yes | `JOBINN-INTERNAL` |

\*Conflict on enqueue idempotency is **not** retried by the platform as a new insert; clients must not blindly retry with a new key.

---

## 12. API Design

### 12.1 Problem+JSON envelope

Content-Type: `application/problem+json`

| Field | Description |
|-------|-------------|
| `type` | URI under `https://docs.jobinn.dev/errors/{code-slug}` |
| `title` | Short stable summary |
| `status` | HTTP status |
| `detail` | Safe human explanation; no internals |
| `instance` | Request path or job URN |
| `code` | `JOBINN-*` |
| `request_id` | Echo of `X-Request-Id` |
| `trace_id` | When available (sampling-safe) |
| `errors` | Optional array of `{field, code, message}` for validation |
| `retryable` | Optional hint for clients |

**Decision — Problem+JSON as public HTTP error format**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Ad-hoc `{error: string}` | Simple | Not standard; poor tooling | Reject |
| gRPC-style only | Good for internal | REST clients dominate MVP | Defer as secondary |
| **RFC 7807 Problem+JSON + Jobinn extensions** | Industry standard; Stripe-like clarity | Slight verbosity | **Select** |

### 12.2 Code registry (initial catalog)

Format: `JOBINN-<AREA>-<NAME>` uppercase snake segments after prefix.

| Code | HTTP | Retryable | Meaning |
|------|------|-----------|---------|
| `JOBINN-VALIDATION-PAYLOAD` | 400 | no | Schema/DTO failure |
| `JOBINN-VALIDATION-IDEMPOTENCY_KEY` | 400 | no | Key format/length invalid |
| `JOBINN-AUTH-UNAUTHENTICATED` | 401 | no | Missing/invalid credentials |
| `JOBINN-AUTH-FORBIDDEN` | 403 | no | RBAC / scope denial |
| `JOBINN-AUTH-API_KEY_REVOKED` | 401 | no | Key revoked |
| `JOBINN-NOT_FOUND-JOB` | 404 | no | Job id unknown **in tenant** |
| `JOBINN-NOT_FOUND-QUEUE` | 404 | no | Queue unknown in tenant |
| `JOBINN-CONFLICT-STATE` | 409 | no | Illegal state transition |
| `JOBINN-CONFLICT-IDEMPOTENCY` | 409 | no | Same key, different body |
| `JOBINN-RATE_LIMIT-PROJECT` | 429 | client-yes | Project quota |
| `JOBINN-RATE_LIMIT-ORG` | 429 | client-yes | Org quota |
| `JOBINN-UNAVAILABLE-DATASTORE` | 503 | yes | Primary store down |
| `JOBINN-UNAVAILABLE-BROKER` | 503 | yes | Queue broker down |
| `JOBINN-UNAVAILABLE-DEPENDENCY` | 503 | yes | Required dependency |
| `JOBINN-UNAVAILABLE-TIMEOUT` | 504 | yes* | Downstream timeout |
| `JOBINN-JOB-HANDLER_FAILED` | n/a (attempt) | policy | Handler returned failure |
| `JOBINN-JOB-HANDLER_THROW` | n/a | classify | Uncaught throw |
| `JOBINN-JOB-PAYLOAD_TOO_LARGE` | 413 | no | Over configured max |
| `JOBINN-JOB-ATTEMPTS_EXHAUSTED` | n/a | no | Terminal |
| `JOBINN-WEBHOOK-DELIVERY_FAILED` | n/a | yes | Outbound webhook |
| `JOBINN-INTERNAL` | 500 | yes† | Unexpected |

\*Timeouts: retryable unless operation is known non-idempotent and lacks idempotency key.  
†Unknown internal: prefer retry with cap for infrastructure uncertainty; document poison threshold.

### 12.3 SDK error mapping

| HTTP / situation | SDK class (illustrative) | Properties |
|------------------|--------------------------|------------|
| 400 validation | `JobinnValidationError` | `fieldErrors` |
| 401/403 | `JobinnAuthenticationError` / `JobinnPermissionError` | `code` |
| 404 | `JobinnNotFoundError` | `resource` |
| 409 | `JobinnConflictError` | `code` |
| 429 | `JobinnRateLimitError` | `retryAfter` |
| 5xx / network | `JobinnAPIError` / `JobinnConnectionError` | `retryable: true` |
| Job terminal | `JobinnJobFailedError` | `jobId`, `attempts` |

SDK must preserve `request_id` for support. Client automatic retries: only when `retryable === true` and method is safe / idempotency key present — **retry safety** is mandatory.

### 12.4 Versioned APIs

Error `type` URLs and codes are version-stable within `/v1`. Breaking code removals require `/v2` or deprecation window per [`09-api-standards.md`](./09-api-standards.md).

---

## 13. Events

| Event | When | Payload must include |
|-------|------|----------------------|
| `job.attempt.failed` | Attempt fails | `job_id`, `attempt`, `code`, `retryable` |
| `job.failed` | Terminal failure | `job_id`, `final_code`, `attempts` |
| `job.dead_lettered` | DLQ | `job_id`, `code` |
| `api.error` (internal metric/event) | 4xx/5xx | `code`, `status`, `route` — no PII |

Domain events never embed raw exception stacks.

---

## 14. Security

| Rule | Detail |
|------|--------|
| Never leak internals | No SQL, Redis keys, hostnames of internal mesh, file paths, env vars |
| Never leak cross-tenant | Not-found vs forbidden: prefer **404 for cross-tenant resource ids** when enumeration risk exists; document per-resource (secure defaults) |
| Secrets | Error `details` must not include API keys, tokens, connection strings |
| RBAC | Forbidden errors must not reveal privileged resource shape beyond necessary |
| Cause chains | Public: omit. Logs: allow with redaction |
| Secure defaults | Unknown errors → `JOBINN-INTERNAL` publicly; full detail only in logs with correlation |

Threat modeling of error oracles is part of STRIDE cadence in security standards.

---

## 15. Performance

| Concern | Guidance |
|---------|----------|
| Mapping cost | O(1) registry lookup; no reflection in hot path |
| Stack capture | Capture stacks for 5xx and job failures; skip for expected 4xx in hot enqueue path if profiling shows pressure (config flag) |
| Cardinality | Metric labels: use `code` + `status`, not free-text `message` |
| Retry storms | Jittered backoff mandatory; classify non-retryable aggressively for validation/auth |

---

## 16. Testing

| Test type | Requirement |
|-----------|-------------|
| Unit | Every registry code has HTTP map + SDK map + retry flag test |
| Unit | Cause chain sanitizer strips stacks from public mapper |
| Contract | OpenAPI examples include Problem+JSON for major codes |
| Integration | Idempotency conflict returns 409 with correct code |
| Integration | Datastore down → 503 retryable |
| Worker | Matrix table encoded as table-driven tests |
| Fuzz | Random throws in handler → never infinite retry without cap |
| Security | Assert responses lack `stack`, `password`, `authorization` |

---

## 17. Future Expansion

| Expansion | Phase | Notes |
|-----------|-------|-------|
| gRPC `google.rpc.Status` details with same codes | Growth | Dual expose |
| Customer-defined failure codes for handlers | Growth | Namespaced `CUST-*` separate from `JOBINN-*` |
| Error budgets / SLO burn alerts by code family | Ops | |
| Localization of `title`/`detail` | Later | Codes stay English-stable |
| Automated CODE_REGISTRY.md publish to docs site | Phase 4+ | |

---

## 18. Implementation Order

1. Freeze taxonomy + registry tables in this doc (sign-off).
2. Align [`09-api-standards.md`](./09-api-standards.md) Problem+JSON section (cross-link only).
3. Align logging correlation fields ([`07-logging-standards.md`](./07-logging-standards.md)).
4. Phase 2: architecture references error boundaries in service templates.
5. Phase 4: implement `@jobinn/errors` + HTTP mapper; ban raw `throw new Error` in application code via lint.
6. Phase 6: SDK exception hierarchy generated from registry.
7. Phase 9: contract tests gate merges.

---

## 19. Review Checklist

- [x] Domain / Application / Infrastructure definitions unambiguous
- [x] Validation vs conflict vs not-found vs unauthorized vs rate-limit vs unavailable covered
- [x] Retryable vs non-retryable matrix complete for jobs (below)
- [x] `JOBINN-*` codes listed with HTTP + retry flags
- [x] Problem+JSON fields frozen
- [x] Cause chain policy: internal full / public none
- [x] “Never leak internals” explicit
- [x] Correlation IDs required
- [x] Controllers: mapping only (zero business logic)
- [x] Idempotency conflict behavior documented
- [x] OpenTelemetry exception recording required
- [x] Alternatives + tradeoffs present for major decisions
- [x] Cross-links to logging, validation, API, security docs
- [x] Product DX `await jobs.enqueue(...)` cited
- [x] No application code committed

---

## Appendix A — Job retry classification matrix

| Failure class | Examples | Retryable? | Notes |
|---------------|----------|------------|-------|
| Validation / schema | bad payload already stored (should be rare) | **No** | Fail closed; fix producer |
| AuthZ inside handler to third party (401/403) | SaaS API rejected key | **No** by default | Configurable override dangerous |
| Business conflict | duplicate order id in customer system | **No** | Idempotency of handler |
| Not found (expected) | soft-deleted user | **No** | |
| Rate limit (429 from dependency) | Stripe/Twilio 429 | **Yes** | Honor `Retry-After` |
| Timeout / network blip | ETIMEDOUT | **Yes** | Requires handler **idempotency** |
| Dependency 5xx | payment API 500 | **Yes** | Cap attempts |
| Dependency 400 | malformed request to dependency | **No** | Bug in handler |
| Datastore / broker unavailable | connection refused | **Yes** | Platform-level |
| OOM / process crash mid-job | worker killed | **Yes** | At-least-once redelivery |
| Explicit `NonRetryableError` from SDK helper | developer marked | **No** | |
| Explicit `RetryableError` | developer marked | **Yes** | Still subject to max attempts |
| Unknown / unclassified | bare `Error` | **Yes with caution** | Default retry + poison threshold; log `JOBINN-JOB-HANDLER_THROW` |
| Payload decryption failure | bad key | **No** | Security |
| SSRF blocked / deny-listed URL | webhook policy | **No** | Security |

**Poison threshold:** after `N` consecutive retries for the same unknown infrastructure class, dead-letter even if retryable flag true (config: `jobs.retry.poison_threshold`).

**Retry safety rule:** Platform retries are allowed only when either (a) the operation is side-effect free, or (b) the customer handler is documented as idempotent, or (c) Jobinn-provided idempotency keys / dedupe tokens wrap the side effect. Documentation and SDK warnings reinforce this; the platform does not magically provide exactly-once.

---

## Appendix B — Illustrative Problem+JSON (documentation snippet only)

```json
{
  "type": "https://docs.jobinn.dev/errors/conflict-idempotency",
  "title": "Idempotency key conflict",
  "status": 409,
  "detail": "The Idempotency-Key was reused with a different request body.",
  "instance": "/v1/jobs",
  "code": "JOBINN-CONFLICT-IDEMPOTENCY",
  "request_id": "req_01JABC...",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "retryable": false
}
```

---

## Appendix C — Decision log (summary)

| Decision | Selected | Rejected alternatives |
|----------|----------|----------------------|
| Error layers | Domain / Application / Infrastructure | Single Error type; HTTP-only model |
| Public HTTP format | Problem+JSON | Ad-hoc JSON; SOAP faults |
| Codes | `JOBINN-*` registry | UUID codes; message-as-code |
| Unknown worker errors | Retry with poison cap | Always fail; always infinite retry |
| Cross-tenant missing | Prefer 404 where enumeration risk | Always 403 |

---

## Appendix D — Controller mapping pseudocode (documentation only)

Illustrative flow — not implementation code to ship in this phase:

```text
onRequest(req):
  bindRequestIdAndOtel(req)
  principal = authenticate(req)            // may throw ApplicationError AUTH
  dto = schema.parse(req.body)             // may throw validation
  result = enqueueUseCase.execute(principal, dto, req.idempotencyKey)
  return json(result, status=201)

onError(err):
  typed = normalizeToTaxonomy(err)         // wrap unknowns as Infrastructure/Internal
  log.error({ code: typed.code, ...context }, typed)  // structured logging; redact
  otel.recordException(typed)
  if isHttpSurface:
    return problemJson(publicView(typed))  // no stack, no SQL, include request_id
  if isWorkerSurface:
    return attemptFailure(publicView(typed), retryable=classify(typed))
```

This encodes **zero business logic in controllers**, **OpenTelemetry** exception recording, **structured logging**, and safe public mapping in one place reviewers can cite.

---

## Appendix E — SDK error surface (developer-facing)

When `await jobs.enqueue(...)` fails, developers should experience:

| Condition | SDK expectation |
|-----------|-----------------|
| Offline / DNS | Connection error; `retryable=true` with backoff |
| 401 | Auth error; do not retry with same bad key |
| 400 validation | Field errors array; fix input |
| 409 idempotency | Distinct type; inspect conflicting job id if provided |
| 429 | Honor `retryAfter`; retryable |
| 503 | Retryable; jittered backoff |
| Job later fails in worker | Not thrown from `enqueue` (enqueue succeeded); observe via get/list/webhooks |

Enqueue success means **durably accepted**, not handler success — product truth from MVP scope. Error standards must not blur that distinction in messages.

---

## Appendix F — Metric & alert hooks (ops)

| Metric | Labels (low cardinality) | Alert idea |
|--------|--------------------------|------------|
| `jobinn_api_errors_total` | `code`, `status`, `route_template` | Spike in 5xx |
| `jobinn_job_attempt_failures_total` | `code`, `retryable` | Poison / dependency outage |
| `jobinn_jobs_dead_lettered_total` | `queue` | Customer impact |
| `jobinn_idempotency_conflicts_total` | `project` (careful) | Client bugs |

Never label with raw `message` or `tenant_id` at unlimited cardinality without an explicit observability ADR.

**End of JOBINN-P1-06**
