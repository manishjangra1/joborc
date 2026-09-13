# JobOrc API Standards

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P1-09` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft for Staff Eng + Platform + DX sign-off |
| **Owner** | Staff Backend / Platform Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`06-error-handling-standards.md`](./06-error-handling-standards.md), [`07-logging-standards.md`](./07-logging-standards.md), [`08-validation-standards.md`](./08-validation-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) |
| **Blocks** | Phase 2 Architecture, Phase 4 Backend, Phase 6 SDK, Phase 7 CLI, Dashboard data layer |
| **Related** | [`10-security-standards.md`](./10-security-standards.md), [`../06-sdk/`](../06-sdk/) |
| **Quality bar** | Stripe versioning & idempotency · GitHub pagination · OpenAPI-first platforms |

---

## 1. Purpose

This document freezes **JobOrc public and internal HTTP API standards**: versioning, resource naming, pagination, filtering, sorting, idempotency, rate-limit headers, error envelopes, authentication schemes, request IDs, deprecation, OpenAPI governance, and high-level webhook signature rules.

The north-star developer experience remains:

```text
await jobs.enqueue(...)
```

The TypeScript/Node SDK is a thin, delightful client over these **versioned APIs**. Controllers expose transport only — **zero business logic in controllers**; use-cases own behavior. APIs must be **idempotent-friendly**, **RBAC-aware**, observable with **OpenTelemetry**, and aligned with error/logging/validation standards.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G-API-01 | Stable `/v1` contract for MVP beta | SDK ships against OpenAPI without breaking weekly |
| G-API-02 | Predictable resource model | Jobs, queues, workers, schedules navigable by convention |
| G-API-03 | Safe retries | `Idempotency-Key` semantics documented and tested |
| G-API-04 | Fair use transparency | Rate limit headers on constrained responses |
| G-API-05 | One error shape | Problem+JSON everywhere |
| G-API-06 | OpenAPI as source of truth | CI breaks on drift |
| G-API-07 | Deprecations humane | Minimum window + Sunset headers |

### 2.1 Non-goals

- Full endpoint catalog for every future enterprise admin API (skeleton only).
- GraphQL as primary (explicit non-goal for MVP).
- Implementing gateway config (Phase 8).

---

## 3. Scope

### 3.1 In scope

| API class | Notes |
|-----------|-------|
| Public REST | Customer-facing `/v1` |
| Dashboard BFF (if any) | Prefer public API reuse; if BFF exists, same standards |
| Worker control APIs | Claim/heartbeat/complete — versioned; may be separate host |
| Webhooks outbound | Signature + version headers |
| Future gRPC | Naming + error code parity notes |
| Future inbound webhooks | Verification order |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact Postgres schema | Phase 3 |
| Concrete route handlers code | Phase 4 |
| SDK method names beyond mapping | Phase 6 |

---

## 4. Requirements

### 4.1 Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-API-01 | All public HTTP APIs are versioned (`/v1`, …) | P0 |
| FR-API-02 | Resources use plural nouns and consistent path patterns | P0 |
| FR-API-03 | List endpoints support cursor pagination by default | P0 |
| FR-API-04 | Mutations that create jobs accept `Idempotency-Key` | P0 |
| FR-API-05 | Errors use Problem+JSON + `JOBORC-*` codes | P0 |
| FR-API-06 | Auth supports API keys and Bearer session/JWT as specified | P0 |
| FR-API-07 | Every response includes `X-Request-Id` (echo or generate) | P0 |
| FR-API-08 | Rate-limited responses include standard rate limit headers | P0 |
| FR-API-09 | OpenAPI 3.1 document is mandatory SoT for public REST | P0 |
| FR-API-10 | Deprecation follows documented policy | P0 |

### 4.2 Non-functional requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-API-01 | Enqueue p99 latency budget | Set in architecture; API overhead minimal |
| NFR-API-02 | TLS 1.2+ only | Secure defaults |
| NFR-API-03 | Stateless API services | Horizontal scale |
| NFR-API-04 | Trace propagation | W3C `traceparent` accepted/emitted |

---

## 5. Architecture

### 5.1 API layering

```text
Client (SDK / CLI / Dashboard / User agent)
  → Edge (TLS, WAF, global rate limit)
    → API Service (authn, validate, map)
      → Application use-cases (RBAC, idempotency, quotas)
        → Domain
        → Infrastructure adapters
```

**Decision — Versioned REST as MVP primary; gRPC optional internal/growth**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **REST `/v1` JSON** | Universal; OpenAPI; matches Stripe/GitHub mental model | Chatty for high-volume claim loops | **Select public primary** |
| gRPC primary public | Efficient | Poor browser story; harder casual curl | Defer public; allow internal later |
| GraphQL | Flexible queries | Complexity; caching/authz hard | Reject primary |
| Unversioned `/api` | Fast | Breaking customers | Reject |

### 5.2 OpenAPI as source of truth

**Decision — OpenAPI 3.1 is the source of truth for public HTTP**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Code-first annotations only | DRY in one language | Weak multi-lang; drift in reviews | Reject as sole SoT |
| **OpenAPI SoT + codegen/checks** | Contract reviews; SDK gen; CI | Discipline required | **Select** |
| Hand-written Markdown API only | Readable | Not machine-checkable | Reject |

Validation standards allow Zod at runtime; CI must prove Zod ↔ OpenAPI compatibility (one-way generation TBD in Phase 4 ADR).

### 5.3 Controller rules

Allowed: auth extract, schema validate, use-case call, map result/errors, emit metrics.

Forbidden: SQL, retry policy decisions, pricing math, ad-hoc RBAC ifs duplicated — use shared policy services.

---

## 6. Folder Structure

```text
apps/api/
  openapi/
    openapi.yaml              # SoT
    paths/
    components/
  src/
    transport/http/
      routes/                 # thin
      middleware/
        request-id.ts
        auth.ts
        rate-limit-headers.ts
        otel.ts
    application/
    domain/
packages/
  api-types/                  # generated from OpenAPI
  schemas/                    # runtime validation (see P1-08)
```

---

## 7. Component Hierarchy

N/A (UI). HTTP stack:

```text
Router
├── RequestIdMiddleware
├── OtelMiddleware
├── AuthMiddleware (API key | Bearer)
├── RateLimitMiddleware
├── SchemaValidation
├── Controller (thin)
└── ProblemJsonErrorMapper
```

---

## 8. Data Flow

1. Client sends `POST /v1/projects/{project_id}/jobs` with API key, optional `Idempotency-Key`, body, `X-Request-Id`.
2. Middleware binds request id, starts span, authenticates, authorizes project scope.
3. Validation fail-closed.
4. Use-case enforces quotas + idempotency (**idempotency**, **retry safety**).
5. Persist job; return 201 with job resource.
6. Worker APIs claim job; complete/fail with lease tokens.
7. Lists use cursors; filters applied server-side under tenant scope.
8. Outbound webhooks signed; include event id for consumer idempotency.

---

## 9. Mermaid / Sequence

### 9.1 Enqueue via versioned REST

```mermaid
sequenceDiagram
  participant SDK as SDK
  participant Edge as Edge
  participant API as API Controller
  participant UC as EnqueueUseCase
  participant DB as Store

  SDK->>Edge: POST /v1/projects/{id}/jobs\nAuthorization: Bearer jk_…\nIdempotency-Key: …\nX-Request-Id: …
  Edge->>API: forward + rate limit
  API->>API: authn/authz + validate
  API->>UC: EnqueueCommand
  UC->>DB: idempotent insert
  DB-->>UC: job
  UC-->>API: Job
  API-->>SDK: 201 application/json\nX-Request-Id\nRateLimit headers
```

### 9.2 Cursor pagination

```mermaid
sequenceDiagram
  participant C as Client
  participant API as API
  C->>API: GET /v1/projects/{id}/jobs?limit=50
  API-->>C: {data:[...], next_cursor:"cur_a"}
  C->>API: GET .../jobs?limit=50&cursor=cur_a
  API-->>C: {data:[...], next_cursor:null}
```

---

## 10. Database

N/A for wire format. API implications:

| Need | Store support |
|------|---------------|
| Cursor stability | Sort key + id tiebreaker opaque cursor |
| Idempotency | Dedicated keys table/partition |
| Rate limits | Redis/counter or equivalent (Phase 2/8) |

---

## 11. Interfaces

### 11.1 Resource naming

| Resource | Collection path | Item path |
|----------|-----------------|-----------|
| Jobs | `/v1/projects/{project_id}/jobs` | `/v1/projects/{project_id}/jobs/{job_id}` |
| Job attempts | `.../jobs/{job_id}/attempts` | `.../attempts/{attempt_id}` |
| Queues | `/v1/projects/{project_id}/queues` | `.../queues/{queue_name}` |
| Workers | `/v1/projects/{project_id}/workers` | `.../workers/{worker_id}` |
| Schedules | `/v1/projects/{project_id}/schedules` | `.../schedules/{schedule_id}` |
| API keys | `/v1/projects/{project_id}/api-keys` | `.../api-keys/{key_id}` |

Rules:

- Plural nouns; kebab-case path segments.
- IDs opaque prefixed strings (`job_`, `prj_`, …) — naming conventions doc elaborates.
- Prefer nest under `project_id` for tenancy clarity.
- Avoid verbs in paths (`/cancel` as POST to `{job_id}/cancel` actions OK sparingly; prefer state POST `/actions` only when needed).

**Decision — Project-scoped resources over global `/v1/jobs`**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Global `/v1/jobs` + body project | Shorter | Easy tenant mistakes | Reject |
| **Project-scoped paths** | Explicit isolation | Verbose | **Select** |

### 11.2 Pagination — cursor preferred

**Decision — Cursor-based pagination as default; offset discouraged**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Offset/limit | Simple UX | Drift under inserts; expensive deep pages | Allow only for tiny admin tables |
| **Cursor (opaque)** | Stable; scalable | Harder random page access | **Select default** |
| Keyset documented fields | Transparent | Couples clients to sort schema | Prefer opaque cursor wrapping keyset |

Contract:

```json
{
  "data": [ { "...": "..." } ],
  "next_cursor": "cur_...",
  "has_more": true
}
```

Query params: `limit` (1–100, default 25), `cursor` (optional).

Cursors are tenant-scoped, signed or HMAC’d payloads (implementation Phase 4) to prevent tampering — **secure defaults**.

### 11.3 Filtering & sorting

| Rule | Detail |
|------|--------|
| Filter params | Explicit allowlist: `status`, `queue`, `name`, `created_after`, `created_before` |
| Operators | Prefer discrete params over free expression languages in MVP |
| Sort | `sort=created_at:desc` allowlisted fields only |
| Default sort | `created_at:desc` for jobs |
| Injection | Never pass raw sort to SQL; map to enum |

### 11.4 Idempotency-Key

| Rule | Detail |
|------|--------|
| Header | `Idempotency-Key` |
| Methods | Required-recommended on `POST` create job; supported on other creates |
| Retention | Configurable (e.g. 24h–72h MVP) |
| Response | Replay original status + body for same fingerprint |
| Conflict | 409 `JOBORC-CONFLICT-IDEMPOTENCY` |
| Concurrent | Second in-flight request waits or returns 409 conflict-in-progress — pick in Phase 4; document |

SDK should auto-generate keys for `jobs.enqueue` retries when user does not supply one (DX), while still sending deterministic keys for explicit user keys.

### 11.5 Rate limit headers

On responses (especially 429 and normal when limited):

| Header | Meaning |
|--------|---------|
| `X-RateLimit-Limit` | Max units in window |
| `X-RateLimit-Remaining` | Remaining |
| `X-RateLimit-Reset` | Unix seconds when window resets |
| `Retry-After` | Seconds (on 429) |

Optional IETF `RateLimit-Policy` later. Scopes: per API key, per project, per org — most restrictive applies.

### 11.6 Error envelope

Per [`06-error-handling-standards.md`](./06-error-handling-standards.md): `application/problem+json` with `code`, `request_id`, optional `errors[]`, optional `retryable`.

Success envelopes: raw resource JSON or `{data}` collection — **Decision: collections wrapped; single resources unwrapped** (Stripe-like hybrid). Document in OpenAPI per route.

### 11.7 Auth interfaces

| Scheme | Use |
|--------|-----|
| API key | Server-to-server; `Authorization: Bearer jk_live_...` or `JobOrc-Key` header (pick one in OpenAPI — **prefer single Bearer** to simplify SDK) |
| Bearer session/JWT | Dashboard users; short-lived |
| Future mTLS | Enterprise private connectivity |

**Decision — Prefer `Authorization: Bearer` for both API keys and user tokens; distinguish by token format/prefix**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Separate `X-Api-Key` | Clear | Two auth styles in SDK | Acceptable alt |
| **Unified Bearer** | One SDK path | Need careful prefix parsing | **Select** |

Keys hashed at rest (security standards). RBAC scopes on keys: e.g. `jobs:enqueue`, `jobs:read`, `workers:run`.

### 11.8 Request IDs

| Rule | Detail |
|------|--------|
| Inbound | Honor `X-Request-Id` if valid (length/charset); else generate `req_...` |
| Outbound | Always return `X-Request-Id` |
| Logs/traces | Same value in structured logs; relate to `trace_id` |

---

## 12. API Design

### 12.1 Versioning policy

| Rule | Detail |
|------|--------|
| Path version | `/v1` |
| Breaking change | New `/v2` or new major field with migration guide |
| Additive | Optional fields OK in `/v1` |
| Header versioning | Not primary (avoid dual mechanisms) |

### 12.2 Deprecation policy

| Step | Requirement |
|------|-------------|
| Announce | Changelog + docs; `Deprecation: true` header on deprecated routes |
| Sunset | `Sunset` HTTP date; **minimum 90 days** for GA; shorter OK for beta with notice |
| SDK | Methods marked deprecated; removed on next major SDK |
| Monitor | Metric on deprecated route usage before removal |

### 12.3 Representative endpoints (MVP skeleton)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/v1/projects/{project_id}/jobs` | Enqueue (`jobs.enqueue`) |
| GET | `/v1/projects/{project_id}/jobs` | List/filter |
| GET | `/v1/projects/{project_id}/jobs/{job_id}` | Get |
| POST | `/v1/projects/{project_id}/jobs/{job_id}/retry` | Manual retry |
| POST | `/v1/projects/{project_id}/jobs/{job_id}/cancel` | Cancel if supported |
| GET | `/v1/projects/{project_id}/queues` | List queues |
| GET | `/v1/projects/{project_id}/workers` | List workers |
| POST | `/v1/projects/{project_id}/schedules` | Create schedule |
| POST | `/v1/worker/claims` (or project-scoped) | Worker claim — may live on worker API host |
| POST | `/v1/worker/jobs/{job_id}/heartbeat` | Lease extend |
| POST | `/v1/worker/jobs/{job_id}/complete` | Success |
| POST | `/v1/worker/jobs/{job_id}/fail` | Failure + retryable hint |

Exact worker host split is Phase 2; standards still apply.

### 12.4 Status codes (summary)

| Code | Use |
|------|-----|
| 200 | OK / idempotent replay |
| 201 | Created |
| 202 | Accepted (async admin ops) |
| 204 | No content |
| 400 | Validation |
| 401 | Unauthenticated |
| 403 | Forbidden (RBAC) |
| 404 | Not found (tenant-safe) |
| 409 | Conflict |
| 413 | Payload too large |
| 415 | Unsupported media type |
| 429 | Rate limit |
| 500 | Internal |
| 503 | Unavailable |
| 504 | Timeout |

### 12.5 Future gRPC notes

- Package `joborc.v1`; same resource nouns.
- Map `JOBORC-*` into `google.rpc.ErrorInfo` reason.
- Pagination via `page_token` ≡ cursor.
- Not required for MVP public DX.

### 12.6 Webhook signature standards (high level)

Outbound webhooks (job events):

| Element | Rule |
|---------|------|
| Headers | `JobOrc-Signature`, `JobOrc-Timestamp`, `JobOrc-Event-Id`, `JobOrc-Webhook-Id` |
| Scheme | HMAC-SHA256 over `timestamp.payload` (Stripe-like) |
| Tolerance | Reject if timestamp outside skew window (e.g. 5 minutes) |
| Version | `v1=<hex>` signature version prefix |
| Retries | Platform retries with backoff; consumers must be **idempotent** on `JobOrc-Event-Id` |
| Secrets | Per-endpoint secret; never logged |
| SSRF | Customer URLs validated on register (security standards) |

Inbound webhooks (billing, IdP) verify provider signatures **before** schema parse.

---

## 13. Events

API emits / records:

| Event | Emitter |
|-------|---------|
| `job.enqueued` | API use-case → bus/outbox |
| `job.cancelled` | API |
| HTTP audit | Key management routes |

Webhook event names mirror domain events with versioning (`job.failed.v1`).

---

## 14. Security

| Topic | Standard |
|-------|----------|
| TLS | Required |
| Auth | API keys hashed; Bearer validated |
| RBAC | Scope checks on every route |
| Tenancy | Project path + auth binding |
| CORS | Dashboard origins allowlist; APIs default non-browser |
| Secure headers | Follow security standards |
| OpenTelemetry | No sensitive attrs in spans |
| Input | Validation standards fail-closed |

---

## 15. Performance

| Topic | Guidance |
|-------|----------|
| Pagination | Hard max limit |
| Payload | Size caps |
| Compression | HTTPS gzip/br for large lists |
| Caching | `Cache-Control: private, no-store` for job payloads by default |
| Conditional GET | Future `ETag` for job get |
| Worker claim | Designed for high QPS; separate from dashboard API if needed |

---

## 16. Testing

| Type | Focus |
|------|-------|
| Contract | Schemathesis/Dredd/OpenAPI tests |
| Integration | Idempotency replay & conflict |
| Integration | Cursor integrity under concurrent inserts |
| Security | AuthZ negative tests per role |
| Compatibility | SDK golden against OpenAPI |
| Load | Enqueue + list under rate limits |

---

## 17. Future Expansion

| Item | Phase |
|------|-------|
| `/v2` with breaking improvements | When needed |
| Public gRPC | Growth |
| Batch enqueue | Growth |
| GraphQL gateway | Only if strong demand — not default |
| Partner APIs | Enterprise |
| OpenAPI overlays per tier | Enterprise feature gates |

---

## 18. Implementation Order

1. Approve naming + pagination + idempotency + auth header decisions.
2. Author skeleton `openapi.yaml` in Phase 4 kickoff.
3. Implement middleware trio: request-id, auth, problem+json mapper.
4. Implement jobs enqueue/list/get.
5. Worker APIs.
6. Generate SDK types from OpenAPI.
7. Webhook signer.
8. Deprecation tooling.

---

## 19. Review Checklist

- [x] Versioned REST `/v1` decided
- [x] Resource naming for jobs/queues/workers/schedules
- [x] Cursor pagination selected with tradeoffs
- [x] Filtering/sorting allowlists
- [x] Idempotency-Key semantics
- [x] Rate limit headers
- [x] Problem+JSON error envelope
- [x] Auth: API keys + Bearer
- [x] Request IDs
- [x] Deprecation policy (≥90d GA)
- [x] OpenAPI SoT decision
- [x] Webhook signatures high-level
- [x] Future gRPC notes
- [x] Controllers thin; RBAC; OTel; secure defaults cited
- [x] DX maps to `await jobs.enqueue(...)`
- [x] Documentation only

---

## Appendix A — Collection response example (docs only)

```json
{
  "data": [
    {
      "id": "job_01J...",
      "project_id": "prj_01J...",
      "name": "email.send",
      "queue": "default",
      "status": "queued",
      "attempt": 0,
      "created_at": "2026-09-09T12:00:00.000Z"
    }
  ],
  "next_cursor": "cur_01J...",
  "has_more": true
}
```

---

## Appendix B — Header checklist

| Header | Direction | Required |
|--------|-----------|----------|
| `Authorization` | req | yes (except health) |
| `Content-Type: application/json` | req (bodies) | yes |
| `Idempotency-Key` | req | recommended on create |
| `X-Request-Id` | both | resp always |
| `traceparent` | both | recommended |
| `X-RateLimit-*` | resp | when limited / always if cheap |
| `Retry-After` | resp | on 429/503 when known |
| `Deprecation` / `Sunset` | resp | when deprecated |

---

## Appendix C — Decision log

| Decision | Selected | Rejected |
|----------|----------|----------|
| Style | REST `/v1` | Unversioned; GraphQL primary |
| Pagination | Opaque cursor | Offset default |
| Auth header | Bearer unified | Only X-Api-Key |
| Contract SoT | OpenAPI 3.1 | Markdown-only; code-annotations-only |
| Collections | `{data, next_cursor}` | Bare arrays |
| Webhooks | HMAC timestamped | Shared static IP alone |

---

## Appendix D — Idempotency & retry safety (API normative)

Idempotency is central to trustworthy `await jobs.enqueue(...)` under at-least-once networks.

| Client behavior | Server behavior | Outcome |
|-----------------|-----------------|---------|
| First POST + key K + body B | Insert job; store fingerprint(B) | 201 + job |
| Retry POST + key K + body B | Return stored job | 200 + same job |
| POST + key K + body B′ ≠ B | Conflict | 409 `JOBORC-CONFLICT-IDEMPOTENCY` |
| POST without key | Always new job | 201 (duplicates possible) |
| Concurrent POST same K | Serialize or conflict-in-progress | Documented single winner |

**Retry safety rules for SDK authors:**

1. Automatic HTTP retries allowed for GET and for POST **only** when `Idempotency-Key` present or method is otherwise safe.
2. Honor `retryable` on Problem+JSON and `Retry-After`.
3. Do not rotate idempotency keys on transport retry.
4. Map 409 idempotency conflicts to a typed SDK error — do not enqueue a second job silently.

Workers completing jobs use lease tokens as compare-and-swap credentials; completing twice is a conflict, not a duplicate side effect inside JobOrc control plane. Customer handler side effects remain customer-idempotent.

---

## Appendix E — Filtering / sorting allowlist (jobs list)

| Param | Type | Notes |
|-------|------|-------|
| `status` | enum csv | `queued,running,succeeded,failed,retrying,cancelled` |
| `queue` | string | Exact match; charset validated |
| `name` | string | Exact or prefix — pick one in OpenAPI; document |
| `created_after` | ISO-8601 | Inclusive lower bound |
| `created_before` | ISO-8601 | Exclusive upper bound preferred |
| `cursor` | opaque | Mutually exclusive with offset if offset ever appears |
| `limit` | int | 1–100 |
| `sort` | enum | `created_at:asc`, `created_at:desc` only in MVP |

Unknown query params → 400 validation (fail-closed), not silently ignored — prevents clients thinking a filter applied when it did not.

---

## Appendix F — Rate limiting scopes & headers

| Scope | Typical unit | Example header semantics |
|-------|--------------|--------------------------|
| API key | requests / minute | Remaining for that key |
| Project | enqueues / minute | Protect noisy neighbors |
| Organization | aggregate | Enterprise fairness |
| IP (edge) | coarse | Abuse pre-auth |

When multiple scopes apply, return headers for the **most restrictive** scope that constrained the request, and include an optional `X-RateLimit-Scope: project|key|org` (JobOrc extension) so SDKs can display accurate UX.

429 bodies use Problem+JSON with `JOBORC-RATE_LIMIT-*` and `retryable: true` for clients.

---

## Appendix G — Mapping SDK DX to REST

| DX | HTTP |
|----|------|
| `await jobs.enqueue({ name, data, queue, options })` | `POST /v1/projects/{project_id}/jobs` |
| `await jobs.get(id)` | `GET /v1/projects/{project_id}/jobs/{job_id}` |
| `await jobs.list({ status, cursor })` | `GET .../jobs?...` |
| `await jobs.retry(id)` | `POST .../jobs/{job_id}/retry` |
| Worker runtime claim loop | Worker API host routes under `/v1/worker/...` |

SDK must propagate `X-Request-Id`, `traceparent`, and idempotency keys; must surface `JOBORC-*` codes; must not implement business rules beyond client validation and retries (**thin client** mirroring thin controllers).

---

## Appendix H — Breaking vs non-breaking change examples

| Change | Class | Action |
|--------|-------|--------|
| Add optional response field | Non-breaking | Ship in `/v1` |
| Add optional request field | Non-breaking | Ship in `/v1` |
| Make optional field required | Breaking | `/v2` or long deprecate |
| Remove enum value | Breaking | Deprecate then remove |
| Change error `code` string | Breaking | Avoid; add parallel code if needed |
| Tighten validation rejected previously accepted | Breaking-ish | Treat as breaking; version or flag |
| New permission required on old route | Breaking for keys | Migrate keys; document |
| Cursor format internal change | Non-breaking if opaque | OK if old cursors rejected gracefully |

Deprecation headers and changelog entries are mandatory for removals. **Versioned APIs** protect the enqueue contract that customers build businesses on.

---

## Appendix I — OpenTelemetry on the API path

| Signal | Requirement |
|--------|-------------|
| HTTP server span | Route template attribute (low cardinality) |
| Propagation | Accept/emit W3C `traceparent` |
| Errors | `recordException` on 5xx and unexpected |
| Baggage | Do not put secrets/PII in baggage |
| Span attribute allowlist | `http.method`, route, `job.id` when present, `tenant.id` if policy allows, never Authorization |

Logs and traces share ids per logging standards; metrics use `code`/`status` not free text.

**End of JOBORC-P1-09**
