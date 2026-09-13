# JobOrc Logging Standards

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P1-07` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft for Staff Eng + Platform + Security sign-off |
| **Owner** | Staff Backend / Platform Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`06-error-handling-standards.md`](./06-error-handling-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) |
| **Blocks** | Phase 2 Architecture, Phase 4 Backend, Phase 8 DevOps, Phase 9 Testing |
| **Related** | [`08-validation-standards.md`](./08-validation-standards.md), [`09-api-standards.md`](./09-api-standards.md), [`10-security-standards.md`](./10-security-standards.md), [`../08-devops/`](../08-devops/) |
| **Quality bar** | Stripe request logs · Datadog / Honeycomb structured events · OpenTelemetry Logs ↔ Traces |

---

## 1. Purpose

This document defines **binding standards for structured logging** across JobOrc control plane, data plane, workers, schedulers, SDK edge (where applicable), CLI (local), and supporting services.

JobOrc’s product promise — durable, observable background work via `await jobs.enqueue(...)` — requires that every enqueue, claim, attempt, retry, and failure be **correlatable** without dumping secrets or PII into log sinks.

Logging is not a debugging dump. Logging is a **production interface** consumed by:

1. On-call engineers (ops retention)
2. Product job history / attempt summaries (product retention — sanitized)
3. Security / audit pipelines (immutable, separate stream)
4. OpenTelemetry backends (trace-aligned)

This standard mandates **structured JSON logs**, required fields, redaction, levels, sampling, correlation with **OpenTelemetry**, retention separation, and explicit **what NOT to log**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G-LOG-01 | Uniform JSON schema across services | One dashboard query works for API + worker |
| G-LOG-02 | Full correlation | From `request_id` → `trace_id`/`span_id` → `job_id`/`attempt` in ≤1 hop |
| G-LOG-03 | Zero secret leakage by default | Security review finds no API keys/tokens in sample prod logs |
| G-LOG-04 | Cost-controlled volume | Sampling + level policy prevent unbounded DEBUG in prod |
| G-LOG-05 | Clear product vs ops vs audit streams | Three sinks with distinct retention and access RBAC |
| G-LOG-06 | Align with error taxonomy | Failed requests log `code=JOBORC-*` not free text only |

### 2.1 Non-goals

- Choosing a vendor (Datadog vs Honeycomb vs CloudWatch) — Phase 8 DevOps.
- Implementing the logger package — Phase 4.
- Full SIEM product — Enterprise Phase 11.
- Replacing metrics or traces; logs complement **OpenTelemetry** traces and metrics.

---

## 3. Scope

### 3.1 In scope

| Component | Logging expectations |
|-----------|---------------------|
| HTTP API / gateways | Access + application logs with request correlation |
| Workers | Per-attempt lifecycle logs |
| Schedulers / cron kickers | Tick + enqueue outcome |
| Outbox / webhook dispatchers | Delivery attempts (redacted bodies) |
| SDK (optional debug) | Local opt-in only; never default-print payloads |
| CLI | Human or JSON mode; secrets never echoed |
| Infra sidecars | Follow same redaction if JobOrc-operated |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Metrics golden signals | Phase 2/8 |
| Trace sampling algorithms detail | Phase 8 (cite OTel here at policy level) |
| Customer-facing log search product UX | Phase 5 dashboard |

### 3.3 Documentation-only constraint

Snippets are schematic contracts, not shipping code.

---

## 4. Requirements

### 4.1 Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-LOG-01 | All production services emit **newline-delimited JSON** (JSONL) to stdout/stderr as primary | P0 |
| FR-LOG-02 | Required fields present on every log line (see §11) or explicitly null with reason | P0 |
| FR-LOG-03 | Levels: `trace`, `debug`, `info`, `warn`, `error`, `fatal` with policy per environment | P0 |
| FR-LOG-04 | Redaction middleware applied before serialize | P0 |
| FR-LOG-05 | Correlation: propagate and log `request_id`, `trace_id`, `span_id`, `tenant_id`, `job_id`, `attempt` when in context | P0 |
| FR-LOG-06 | Audit logs are a **separate channel** from debug/application logs | P0 |
| FR-LOG-07 | Job payloads logged only as **hashes / size / declared safe fields**, never raw by default | P0 |
| FR-LOG-08 | Error logs include `code` from error standards when available | P0 |

### 4.2 Non-functional requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-LOG-01 | Serialize overhead | p99 < 1ms typical line |
| NFR-LOG-02 | Volume | Prod default `info+`; debug sampled or flag-gated |
| NFR-LOG-03 | Clock | Prefer interval-synced UTC ISO-8601 timestamps |
| NFR-LOG-04 | Integrity (audit) | Append-only sink; restricted RBAC |

---

## 5. Architecture

### 5.1 Logging architecture overview

```text
Application / Worker
  → Context binder (AsyncLocalStorage / equivalent)
  → Structured logger API
  → Redactor
  → Level + sampler gate
  → JSON encoder
  → stdout (node/runtime)
       ├─→ Ops agent → Ops log store (short/medium retention)
       ├─→ Product pipeline → Job attempt summaries (product retention)
       └─→ Audit forwarder → Immutable audit store (long retention)
OpenTelemetry SDK (parallel)
  → Traces / metrics / log signals (where enabled)
  → Same trace_id/span_id as logs
```

**Decision — JSON to stdout + collectors (Twelve-Factor)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| App writes directly to Datadog API | Fewer moving parts | Vendor lock; backpressure in app | Reject |
| Syslog RFC3164 text | Legacy friendly | Unstructured; hard cardinality | Reject |
| **JSONL stdout + DaemonSet/agent** | Cloud-native; testable locally | Need collector config | **Select** |
| Embedded DB for logs | Nice DX | Ops nightmare at scale | Reject |

### 5.2 Correlation with OpenTelemetry

| Concern | Rule |
|---------|------|
| Trace context | W3C `traceparent` / baggage propagated on HTTP and job envelopes |
| Log fields | Always copy `trace_id`, `span_id` from active span when present |
| Exceptions | Use OTel `recordException` **and** log `error` with `code` |
| Dual write | Prefer OTel Logs bridge when mature; until then, JSON logs + traces share IDs |
| Sampling | Trace sampling must not silently drop **error** logs; errors always emit |

**Decision — Shared correlation IDs, not “logs instead of traces”**

Traces answer latency topology; logs answer discrete events and payloads metadata; metrics answer aggregates. All three required for platform-quality ops.

### 5.3 Product vs ops vs audit

| Stream | Purpose | Examples | Access |
|--------|---------|----------|--------|
| **Ops / debug** | Incident response | handler timing, infra errors, retry decisions | Eng on-call |
| **Product** | Customer job history | sanitized attempt error, state transitions | Tenant-scoped dashboard |
| **Audit** | Security & compliance | API key create/revoke, RBAC changes, login | Security + enterprise admins |

Mixing audit into debug indexes is forbidden (retention and tamper requirements differ).

---

## 6. Folder Structure

Illustrative (implementation later):

```text
packages/
  logging/
    src/
      logger.ts
      context.ts          # request/job context
      redaction/
        rules.ts
        patterns.ts
      levels.ts
      sampling.ts
      sinks/
        stdout-json.ts
        audit-bridge.ts
      otel/
        correlate.ts
      schema/
        required-fields.ts
    test/
      redaction.test.ts
```

Services depend on `packages/logging`; workers share the same schema version field `log_schema_version`.

---

## 7. Component Hierarchy

N/A for UI. Logical:

```text
Logger
├── ContextProvider (tenant_id, request_id, trace_id, span_id, job_id, attempt)
├── Redactor
│   ├── SecretPatterns
│   ├── PiiFields
│   └── PayloadPolicy
├── LevelFilter
├── Sampler
└── JsonSink
AuditLogger (separate API; stricter fields; no debug helpers)
```

---

## 8. Data Flow

1. Request enters API → middleware assigns `request_id` (or honors inbound) → starts OTel span → binds logging context including `tenant_id` from auth.
2. Use-case runs; **info** logs for state transitions only (not every line of business logic).
3. On error: mapper produces `JOBORC-*`; logger.error with code + redacted details; OTel exception recorded.
4. Enqueue persisted → product pipeline writes attempt/job events (not full ops debug).
5. Worker picks job → context rebound with `job_id`, `attempt`, propagated `trace_id` (linked or new child span).
6. Handler runs; platform logs lifecycle; handler’s own logs (if any) inherit context via SDK logging helpers.
7. Collectors ship to sinks; PII scrubbers re-apply defense-in-depth.

---

## 9. Mermaid / Sequence

### 9.1 Correlation flow

```mermaid
flowchart LR
  Client["Client / SDK\nawait jobs.enqueue"] --> GW["API Gateway"]
  GW -->|"X-Request-Id\ntraceparent"| API["API Service"]
  API --> CTX["Log Context Binder"]
  API --> OTEL["OTel Span"]
  CTX --> LOG["JSON Log Line"]
  OTEL --> LOG
  API --> Q["Job Store / Queue"]
  Q --> W["Worker"]
  W --> CTX2["Bind job_id + attempt"]
  CTX2 --> LOG2["Attempt logs"]
  W --> OTEL2["Child / link span"]
  OTEL2 --> LOG2
  LOG --> OPS["Ops Sink"]
  LOG2 --> OPS
  LOG2 --> PROD["Product Job History"]
  API --> AUD["Audit Sink\n(key events only)"]
```

### 9.2 Redaction pipeline sequence

```mermaid
sequenceDiagram
  participant App as Application
  participant Log as Logger
  participant Red as Redactor
  participant Sink as JSON Sink

  App->>Log: info("job.enqueued", fields)
  Log->>Log: merge context fields
  Log->>Red: redact(fields)
  Red->>Red: strip secrets / PII / raw payloads
  Red-->>Log: safe fields
  Log->>Log: level + sample gate
  Log->>Sink: write JSONL
```

---

## 10. Database

N/A for log transport. Related persistence:

| Store | What is stored | Not stored |
|-------|----------------|------------|
| Job attempt table | Sanitized error message, code, timings | Raw handler stdout dumps by default |
| Audit tables | Actor, action, resource, request_id | Debug breadcrumbs |
| Ops log indexes | Full structured lines (redacted) | — |

Customer “logs” product feature may project from attempt events, not from ops Elasticsearch clones.

---

## 11. Interfaces

### 11.1 Required fields (every production log line)

| Field | Type | Description |
|-------|------|-------------|
| `timestamp` | string (ISO-8601 UTC) | Event time |
| `level` | string | `trace`\|`debug`\|`info`\|`warn`\|`error`\|`fatal` |
| `message` | string | Stable event name preferred (`job.attempt.started`) |
| `service` | string | e.g. `api`, `worker`, `scheduler` |
| `env` | string | `dev`\|`staging`\|`prod`\|… |
| `version` | string | Service git SHA or semver |
| `log_schema_version` | number | Schema evolutions |
| `tenant_id` | string \| null | Null only if truly pre-auth |
| `request_id` | string \| null | HTTP/SDK correlation |
| `trace_id` | string \| null | OTel |
| `span_id` | string \| null | OTel |
| `job_id` | string \| null | When in job context |
| `attempt` | number \| null | 1-based attempt index |
| `project_id` | string \| null | When known |
| `code` | string \| null | `JOBORC-*` on errors |
| `duration_ms` | number \| null | When completing an operation |

### 11.2 Recommended optional fields

| Field | Use |
|-------|-----|
| `queue` | Queue name |
| `worker_id` | Worker instance |
| `route` | HTTP route template (`POST /v1/jobs`) |
| `status` | HTTP status |
| `actor_id` | User or key id (not secret material) |
| `idempotency_key_hash` | Hash only |
| `payload_bytes` | Size |
| `payload_sha256` | Content fingerprint |
| `retryable` | Boolean from error standards |
| `region` | Deployment region |

### 11.3 Logger API (contract)

| Method | Usage |
|--------|-------|
| `logger.trace` | Extremely verbose; never default prod |
| `logger.debug` | Dev diagnostics; sampled in staging/prod |
| `logger.info` | Lifecycle milestones |
| `logger.warn` | Recoverable anomalies |
| `logger.error` | Failures with `code` |
| `logger.fatal` | Process cannot continue; then exit |
| `audit.emit` | Separate; see §11.5 |

**Secure defaults:** logger must refuse to attach keys named like secrets unless explicitly wrapped in `unsafeRaw` (lint-banned in app code).

### 11.4 Redaction rules

| Class | Action | Examples |
|-------|--------|----------|
| Secrets | Remove / replace `[REDACTED]` | `authorization`, `api_key`, `password`, `cookie`, `private_key`, `connection_string` |
| Tokens | Redact | JWT, session, OAuth refresh |
| PII | Hash or drop | email, phone, name, IP (policy: hash IP for ops if needed) |
| Job payloads | Default **omit**; log size + hash | User `data` object in enqueue |
| Headers | Allowlist | Log `user-agent`, `content-length`; drop `cookie` |
| Query strings | Scrub tokenish params | `?access_token=` |
| Card / bank | Never log | PCI scope avoidance |
| Free-text messages | Pattern scrub | Regex for `sk_live`, `Bearer `, PEM blocks |

**Decision — deny-by-default field allowlist for `data` / `payload` / `body`**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Allow all fields, redact known bad | Easy DX | Inevitable leaks | Reject |
| **Deny payload/body; allowlist metadata** | Secure defaults | Slightly less debug info | **Select** |
| Encrypt payloads in logs | Recoverable | Key management hell; still PII risk | Reject for MVP |

### 11.5 Audit vs debug separation

| Attribute | Audit | Debug / ops |
|-----------|-------|-------------|
| API | `audit.emit(action, resource, meta)` | `logger.*` |
| Mutability | Immutable | Mutable indexes OK |
| Retention | Long (enterprise-configurable) | Short–medium |
| Content | Who/what/when/where; success/fail | Stacks, timings, infra |
| Examples | `api_key.created`, `member.role_changed`, `job.cancelled_by_user` | `datastore.slow_query`, `worker.heartbeat_miss` |

---

## 12. API Design

N/A for customer HTTP API design (see API standards). Logging-related HTTP headers:

| Header | Log field |
|--------|-----------|
| `X-Request-Id` / generate | `request_id` |
| `traceparent` | `trace_id`, `span_id` |
| `Idempotency-Key` | `idempotency_key_hash` only |

Public error responses may include `request_id` / `trace_id` per error standards — that is response design, not logging, but values must match log context.

---

## 13. Events

Internal logging should prefer **event-shaped messages**:

| Message | Level | When |
|---------|-------|------|
| `http.request.completed` | info | After response |
| `job.enqueued` | info | Persist OK |
| `job.attempt.started` | info | Worker start |
| `job.attempt.completed` | info | Success |
| `job.attempt.failed` | warn/error | Failure; include `code`, `retryable` |
| `job.retry.scheduled` | info | Backoff |
| `job.dead_lettered` | error | Terminal |
| `authn.failed` | warn | Bad credentials (no raw secrets) |
| `rate_limit.exceeded` | warn | Quota |

Avoid logging inside tight loops at info.

---

## 14. Security

| Rule | Detail |
|------|--------|
| Secrets never in logs | Align with security standards; includes job payloads by default |
| Tenant isolation in access | Ops tools must filter by tenant; prevent cross-tenant log browse without break-glass |
| RBAC | Audit log read is privileged; debug log access role-separated |
| Secure defaults | Production level `info`; debug requires flag + sampling |
| SSRF / injection | Do not log full outbound webhook URLs with credentials in query |
| Supply chain | Logger dependencies pinned; no `eval` of log formats from user input |

---

## 15. Performance

### 15.1 Level policy

| Environment | Default min level | Debug |
|-------------|-------------------|-------|
| local | debug | on |
| CI | info | on for failing tests |
| staging | info | sampled 1–5% or header-gated |
| production | info | off unless break-glass |

### 15.2 Sampling

| Signal | Policy |
|--------|--------|
| `http.request.completed` 2xx | Optional sample at extreme QPS (config) |
| 4xx validation | Sample if flood; always keep auth failures capped |
| 5xx / job failures | **Never sample out** |
| Worker heartbeats | Aggregate metrics preferred; log on miss only |
| Debug | Probabilistic sampler + explicit `X-JobOrc-Debug-Log: 1` for support sessions (audited) |

### 15.3 Cardinality & cost

- Do not put unbounded IDs into **metric** labels; logs may contain high cardinality IDs.
- Prefer stable `message` event names for faceting.
- Cap logged string fields (e.g., 2 KiB) with truncation marker.

### 15.4 Backpressure

If sink blocks, prefer drop **debug/trace** first; never block job ACK path on debug logging. Errors attempt best-effort emit.

---

## 16. Testing

| Test | Requirement |
|------|-------------|
| Unit | Redaction removes bearer tokens, PEMs, `sk_` prefixes |
| Unit | Required fields schema validator |
| Unit | Context inheritance across async boundaries |
| Integration | Enqueue path produces correlatable API + worker lines with same `job_id` |
| Integration | OTel `trace_id` matches log `trace_id` |
| Security | Golden fixtures assert payloads absent |
| Load | Logging overhead within NFR budget |
| Contract | `log_schema_version` bump process documented |

---

## 17. Future Expansion

| Item | Phase | Notes |
|------|-------|-------|
| OTel Logs signal as primary | Growth | Bridge JSON → OTLP |
| Customer-exported log drains | Enterprise | Per-tenant sinks |
| Automatic PII ML redaction | Later | Defense in depth |
| Handler stdout capture product | Growth | Size-capped, opt-in, redacted |
| Tiered retention UI | Enterprise | Align pricing |

---

## 18. Implementation Order

1. Approve required field list + redaction deny rules.
2. Implement context + JSON logger package (Phase 4).
3. Wire API middleware + worker runtime.
4. Configure collectors / retention (Phase 8).
5. Split audit emitter + sink.
6. Dashboard product history reads sanitized store, not ops logs.
7. Add CI redaction tests as merge gate.

---

## 19. Review Checklist

- [x] Structured JSON mandated
- [x] Required fields: timestamp, level, service, env, tenant_id, request_id, trace_id, span_id, job_id, attempt
- [x] Redaction rules for secrets, PII, payloads
- [x] Level policy per environment
- [x] Sampling policy; errors never dropped
- [x] OTel correlation rules
- [x] What NOT to log explicit
- [x] Retention: product vs ops vs audit separated
- [x] Idempotency keys hashed only
- [x] RBAC for log access called out
- [x] Secure defaults (prod info, no raw payloads)
- [x] Alternatives + tradeoffs documented
- [x] Cross-link error codes
- [x] No application code in repo from this doc

---

## Appendix A — What NOT to log (normative)

| Forbidden | Reason |
|-----------|--------|
| Raw job payload / `data` | PII + secrets risk |
| API keys, Bearer tokens, cookies | Credential theft |
| Password / hash / salt | Credential theft |
| Full credit card / bank account | Compliance |
| Private keys / PEM | Credential theft |
| Session IDs in clear if reusable | Account takeover |
| Cross-tenant identifiers in another tenant’s product logs | Isolation |
| SQL with bound secrets | Leak |
| Entire HTTP headers bag | Inevitably includes auth |
| Multipart file contents | Size + PII |
| Customer webhook signing secrets | Credential theft |
| Environment variable dumps | Often contain secrets |
| Stack traces in **product** stream | Internals leak; OK in ops with redaction |

---

## Appendix B — Retention guidance (policy-level)

| Stream | MVP default (indicative) | Notes |
|--------|--------------------------|-------|
| Ops debug/info | 14–30 days | Cost-driven; config |
| Ops error | 30–90 days | Incidents |
| Product job history | Per tier / pricing doc | User-visible |
| Audit | ≥1 year or enterprise contract | Immutable |

Exact numbers live in pricing + enterprise docs; engineering must **parameterize** retention — never hardcode in app logic.

---

## Appendix C — Example ops log line (documentation only)

```json
{
  "timestamp": "2026-09-09T09:41:12.345Z",
  "level": "info",
  "message": "job.attempt.failed",
  "service": "worker",
  "env": "prod",
  "version": "1.4.2+gitdeadbeef",
  "log_schema_version": 1,
  "tenant_id": "ten_01J...",
  "project_id": "prj_01J...",
  "request_id": null,
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "job_id": "job_01J...",
  "attempt": 3,
  "code": "JOBORC-UNAVAILABLE-DEPENDENCY",
  "retryable": true,
  "queue": "default",
  "payload_bytes": 2048,
  "payload_sha256": "a1b2…",
  "duration_ms": 812
}
```

---

## Appendix D — Decision log

| Decision | Selected | Alternatives rejected |
|----------|----------|----------------------|
| Format | JSONL stdout | Text syslog; direct vendor API |
| Payloads | Hash/size only by default | Full payload encrypt-in-logs |
| Audit | Separate API + sink | Single stream with `audit=true` flag |
| Correlation | OTel trace_id + request_id + job_id | Proprietary only IDs |
| Sampling | Never drop errors | Uniform sample all levels |

---

## Appendix E — Context propagation contract (async / workers)

JobOrc runtimes must preserve logging context across async boundaries so that `await jobs.enqueue(...)` on the API side and attempt execution on the worker side remain joinable in ops tools.

| Context key | Set by | Propagated via |
|-------------|--------|----------------|
| `request_id` | API middleware | Response header; optional job envelope metadata (`joborc.request_id`) |
| `trace_id` / `span_id` | OpenTelemetry SDK | W3C `traceparent` on HTTP; stored on job for worker child/link spans |
| `tenant_id` / `project_id` | AuthN binding | Auth context object; job row; never from untrusted body |
| `job_id` | Persist/enqueue | Job primary key |
| `attempt` | Worker runtime | Attempt counter on claim |
| `actor_id` | AuthN | User id or API key id (not secret) |

**Rules:**

1. Workers create a **child span** or **span link** to the enqueue trace when `traceparent` / stored trace id is present; either is acceptable if documented per service, but logs must still emit `trace_id`.
2. Missing context fields are logged as `null`, never invented tenant ids.
3. SDK debug mode may print `request_id` locally; it must not print API keys or payloads.
4. Context binders must be tested under concurrent requests (no global mutable singleton without isolation).

**Decision — Prefer AsyncLocalStorage-style context (or language equivalent) over manual argument drilling**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Pass logger fields on every call | Explicit | Easy to forget; noisy APIs | Reject as sole approach |
| **Context-local storage + explicit bind at boundaries** | Ergonomic; hard to drop | Requires runtime support | **Select** |
| Thread-global map | Simple | Unsafe under concurrency | Reject |

---

## Appendix F — Level policy examples (normative intent)

| Scenario | Level | Rationale |
|----------|-------|-----------|
| Successful enqueue | `info` (`job.enqueued`) | Lifecycle milestone |
| Validation failure on enqueue | `warn` | Client issue; may sample under flood |
| Auth failure | `warn` | Security-relevant; cap cardinality |
| Datastore timeout | `error` + OTel exception | Ops actionable |
| Retry scheduled | `info` | Needed for attempt timeline |
| Dead-letter | `error` | Terminal; never sample out |
| Slow handler (> threshold) | `warn` | Perf signal |
| Heartbeat OK | metrics only | Avoid log spam |
| Config load at boot | `info` once | Startup inventory (redact secrets) |
| Panic / fatal exit | `fatal` | Process dying |

Developers must not use `error` for expected control flow (e.g., “job not found” on user lookup inside a handler)—handlers should use application-level failure results; platform logs attempt failure once with `JOBORC-*` code.

---

## Appendix G — Product vs ops field projection

| Field | Ops logs | Product job history | Audit |
|-------|----------|---------------------|-------|
| `code` / sanitized message | yes | yes | if security event |
| Stack trace | yes (redacted) | no | no |
| `payload_sha256` | yes | optional | no |
| Raw payload | no | no (unless future opt-in encrypted export) | no |
| `actor_id` | yes | sometimes | yes |
| Infra host / pod | yes | no | no |
| RBAC deny reason code | yes | no | yes |

This projection table is binding for Phase 4/5 implementations: dashboard must not become a thin UI over ops Elasticsearch with privileged fields.

**End of JOBORC-P1-07**
