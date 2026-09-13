# JobOrc Validation Standards

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P1-08` |
| **Phase** | 1 — Engineering Standards |
| **Status** | Draft for Staff Eng + Platform sign-off |
| **Owner** | Staff Backend / Platform Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`06-error-handling-standards.md`](./06-error-handling-standards.md), [`07-logging-standards.md`](./07-logging-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md) |
| **Blocks** | Phase 2 Architecture, Phase 4 Backend, Phase 6 SDK, Phase 7 CLI |
| **Related** | [`09-api-standards.md`](./09-api-standards.md), [`10-security-standards.md`](./10-security-standards.md) |
| **Quality bar** | Stripe request validation · Zod/io-ts rigor · OWASP input validation |

---

## 1. Purpose

This document defines **fail-closed validation** at every JobOrc trust boundary so that `await jobs.enqueue(...)` accepts only well-formed, authorized, size-bounded, tenant-safe inputs.

Validation is the first line of **secure defaults**: unknown fields, oversized payloads, malformed idempotency keys, and client-supplied tenant identifiers must never silently pass into domain services.

This standard separates:

1. **Input DTO / schema validation** (shape, types, ranges) at the edge
2. **Domain invariant validation** inside aggregates / domain services
3. **Authorization & tenancy binding** (never trust client `tenant_id`)

It selects a **schema-first** approach for TypeScript with recorded tradeoffs, and defines payload limits, idempotency key rules, sanitization, and multi-tenant field injection bans.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G-VAL-01 | Fail-closed at all ingress boundaries | No “best effort parse”; invalid → `JOBORC-VALIDATION-*` |
| G-VAL-02 | Schema-first contracts | OpenAPI ↔ TS schemas generated or checked in CI |
| G-VAL-03 | Clear DTO vs domain split | Aggregates do not parse HTTP JSON; controllers do not enforce deep invariants |
| G-VAL-04 | Configurable limits | Payload max bytes from config, not hardcoded |
| G-VAL-05 | Idempotency key hygiene | Keys validated before store lookup |
| G-VAL-06 | Tenant injection impossible | Client cannot set `tenant_id` / `project_id` to escalate |
| G-VAL-07 | Workers validate claim envelopes | Poison messages rejected without infinite retry when non-retryable |

### 2.1 Non-goals

- Full JSON Schema marketing docs site (Phase 6/docs).
- Enterprise DLP classifiers (Phase 11).
- Validating customer business logic inside job handlers (customer responsibility; JobOrc validates platform envelope).

---

## 3. Scope

### 3.1 In scope — boundaries that MUST validate

| Boundary | Ingress examples |
|----------|------------------|
| **API** | REST `/v1/*`, future gRPC |
| **SDK** | Client-side checks before network (UX) + server remains source of truth |
| **Worker ingress** | Dequeued job envelope, attempt headers, heartbeat bodies |
| **CLI** | Flags/args → same schemas as API where applicable |
| **Webhooks inbound** (future) | Signature verified **before** schema parse of body |
| **Scheduler** | Cron expressions, schedule payloads |
| **Admin/internal** | Same rigor; no “internal = trusted” without mTLS + schema |

### 3.2 Out of scope

| Topic | Doc |
|-------|-----|
| HTTP error envelope shape | [`06-error-handling-standards.md`](./06-error-handling-standards.md) |
| Pagination query grammar | [`09-api-standards.md`](./09-api-standards.md) |
| Threat model cadence | [`10-security-standards.md`](./10-security-standards.md) |

### 3.3 Documentation-only constraint

No runtime validators shipped in this phase — contracts only.

---

## 4. Requirements

### 4.1 Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-VAL-01 | Every external input decoded through a schema; unknown fields rejected or stripped per explicit policy (default: **reject**) | P0 |
| FR-VAL-02 | Validation failures map to `JOBORC-VALIDATION-*` with field paths | P0 |
| FR-VAL-03 | Domain invariants enforced in domain layer even if DTO valid | P0 |
| FR-VAL-04 | Job payload size ≤ configured `jobs.payload.max_bytes` | P0 |
| FR-VAL-05 | Idempotency-Key validated for length, charset, and uniqueness scope | P0 |
| FR-VAL-06 | `tenant_id`, `org_id`, `project_id`, `actor_id` never accepted from untrusted body for authorization binding | P0 |
| FR-VAL-07 | SDK and CLI use shared schema packages where language allows | P0 |
| FR-VAL-08 | Worker envelope validation failures classified non-retryable when data is corrupt | P0 |
| FR-VAL-09 | All limits and schemas versioned with **versioned APIs** | P0 |

### 4.2 Non-functional requirements

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-VAL-01 | Enqueue validation p99 | Sub-millisecond to low ms for typical payloads |
| NFR-VAL-02 | Schema evolution | Additive optional fields via API version policy |
| NFR-VAL-03 | Security | Fail closed; no parse-exception stack in responses |

---

## 5. Architecture

### 5.1 Validation planes

```text
┌─────────────────────────────────────────────────────────────┐
│ Transport (HTTP/gRPC/CLI)                                   │
│  - Content-Type check                                       │
│  - Body size limit (bytes) before parse                     │
│  - Schema parse (DTO)                                       │
│  - Normalize (trim where safe, canonical JSON for hash)     │
└───────────────────────────┬─────────────────────────────────┘
                            │ validated DTO
                            ▼
┌─────────────────────────────────────────────────────────────┐
│ Application use-case                                        │
│  - Bind tenant from auth context (RBAC)                     │
│  - Cross-field rules, quotas, feature flags                 │
│  - Idempotency fingerprint                                  │
└───────────────────────────┬─────────────────────────────────┘
                            │ command
                            ▼
┌─────────────────────────────────────────────────────────────┐
│ Domain                                                      │
│  - Invariants, state machines, aggregate consistency        │
└─────────────────────────────────────────────────────────────┘
```

**Zero business logic in controllers:** controllers call schema validate + use-case only.

### 5.2 Schema-first decision (TypeScript)

**Decision — Zod (or Zod-equivalent) as primary TS runtime schema, with OpenAPI as HTTP source of truth**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **Zod** | DX, refine/transform, ecosystem, TypeScript inference | Runtime cost; need OpenAPI bridge | **Select for TS services/SDK** |
| io-ts | Pure FP | Steeper learning; slower team ramp | Reject as default |
| Yup | Familiar | Weaker TS; less precise | Reject |
| class-validator + class-transformer | Nest-like | Decorator reflection; harder tree-shake | Reject as default |
| JSON Schema only | Language-neutral | Poor TS DX; awkward transforms | Use as **interchange**, not primary authoring |
| TypeBox | JSON Schema + types | Smaller ecosystem than Zod | Alternative if OpenAPI-first generation preferred later |
| Manual parsers | Fast | Drift; insecure | Reject |

**Companion decision — OpenAPI is the public HTTP contract source of truth** (detailed in API standards). Implementation path:

1. Author OpenAPI for public routes **or** generate OpenAPI from Zod via approved library — pick one direction in Phase 4 ADR; **no dual hand-edited drift**.
2. CI gate: schema package ↔ OpenAPI compatibility check.
3. Other languages generate clients from OpenAPI; server TS may use Zod for runtime.

**Tradeoff accepted:** slight tooling complexity to prevent dual sources of truth.

### 5.3 Domain invariants vs DTO validation

| Layer | Validates | Example |
|-------|-----------|---------|
| DTO schema | Types, required keys, string length, enum membership, max items | `name` 1–128 chars; `payload` is object |
| Application | Quotas, RBAC, idempotency conflicts, project membership | Project over enqueue rate |
| Domain | State transitions, aggregate rules | Cannot `complete` a `cancelled` job |

DTO success never implies domain success.

### 5.4 Fail-closed policy

| Situation | Behavior |
|-----------|----------|
| Missing Content-Type on JSON APIs | 415 / validation error |
| Body > max bytes | 413 `JOBORC-JOB-PAYLOAD_TOO_LARGE` (or generic payload too large) |
| JSON parse error | 400 validation |
| Unknown properties | **Reject** (default secure) |
| AdditionalProperties in internal evolving DTOs | Opt-in allowlist via schema version — documented exception |
| Partial success | Forbidden |

---

## 6. Folder Structure

```text
packages/
  schemas/
    src/
      common/
        ids.ts              # job_id, tenant_id formats
        idempotency.ts
        pagination.ts
      jobs/
        enqueue.ts          # DTO for enqueue
        job.ts
      queues/
      workers/
      schedules/
      openapi/
        fragments/          # if codegen direction requires
    test/
      enqueue.test.ts
apps/
  api/src/transport/http/
    validate.ts             # adapter only
  worker/src/ingress/
    envelope-schema.ts
```

Shared schemas are the dependency; apps do not redefine enqueue shapes.

---

## 7. Component Hierarchy

N/A (UI). Logical:

```text
BoundaryAdapter
├── SizeLimiter (config)
├── SchemaValidator (Zod)
├── Sanitizer / Canonicalizer
└── UseCase
      └── DomainAggregate.invariants()
AuthContextBinder ──► forbids body tenant override
```

---

## 8. Data Flow

### 8.1 Enqueue validation

1. TLS terminated; request size capped at gateway and app.
2. AuthN → principal + **tenant/project from key/session**, not body.
3. Parse JSON; Zod `EnqueueJobRequest`.
4. Reject unknown keys; validate payload byte size of canonical serialization.
5. Validate `Idempotency-Key` header (see §11.4).
6. Application: RBAC `jobs:enqueue`; quota; fingerprint body.
7. Domain: create Job aggregate.
8. Persist; return DTO response validated by response schema (optional but recommended).

### 8.2 Worker ingress

1. Dequeue raw bytes.
2. Validate envelope schema (job id, attempt, lease, trace headers).
3. If corrupt → non-retryable dead-letter + `JOBORC-VALIDATION-*`.
4. Payload already stored; re-check size against **current** config only for new enqueues (old jobs grandfathered with metric warning if over new limit).

### 8.3 SDK pre-validation

SDK runs the same Zod schema when possible to fail fast in DX; **server remains authoritative**. Never skip server validation because SDK checked.

---

## 9. Mermaid / Sequence

### 9.1 Fail-closed enqueue

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant SDK as SDK (Zod)
  participant API as HTTP Adapter
  participant Sch as SchemaValidator
  participant UC as EnqueueUseCase
  participant Dom as Job Aggregate

  Dev->>SDK: await jobs.enqueue(input)
  SDK->>SDK: client schema validate
  alt client invalid
    SDK-->>Dev: JobOrcValidationError
  else client ok
    SDK->>API: POST /v1/jobs + Idempotency-Key
    API->>API: size limit + Content-Type
    API->>Sch: parse DTO (reject unknown)
    alt invalid
      Sch-->>API: ValidationError
      API-->>SDK: 400 Problem+JSON
    else valid
      API->>UC: command + auth context
      UC->>UC: RBAC + quota + idempotency
      UC->>Dom: create / transition
      alt invariant fail
        Dom-->>UC: DomainError
        UC-->>API: map error
      else ok
        Dom-->>UC: Job
        UC-->>API: result
        API-->>SDK: 201 Job
      end
    end
  end
```

### 9.2 Tenant field injection ban

```mermaid
flowchart TD
  Body["Request body\n{tenant_id, project_id, ...}"] --> Strip["Strip / reject\ntenancy fields"]
  Auth["API key / Bearer session"] --> Bind["Bind tenant_id\nproject_id from auth"]
  Strip --> DTO["Validated DTO\nwithout tenant override"]
  Bind --> UC["UseCase context"]
  DTO --> UC
  UC --> Dom["Domain under bound tenant"]
```

---

## 10. Database

N/A for validator implementation. Persistence-related validation contracts:

| Concern | Rule |
|---------|------|
| Idempotency store key | `(tenant_id, project_id, idempotency_key)` — tenant from auth |
| Payload storage | Enforce max bytes at write; column/type per Phase 3 |
| Fingerprint | Hash canonical JSON of validated body (stable key order) |

---

## 11. Interfaces

### 11.1 Enqueue DTO (illustrative contract)

| Field | Type | Rules |
|-------|------|-------|
| `name` / `job` | string | Required; pattern `^[a-zA-Z][a-zA-Z0-9._:-]{0,127}$` |
| `queue` | string | Optional; default `default`; charset + length limits |
| `payload` / `data` | object | Required object (not array/top-level scalar unless version says); max bytes |
| `options.delay_seconds` | int | ≥0; max configured |
| `options.max_attempts` | int | 1..config max |
| `options.timeout_ms` | int | Positive; max configured |
| `options.priority` | int | Bounded enum/range |
| `metadata` | object | Optional; size-bounded; no reserved keys |
| `tenant_id` | — | **Forbidden in body** |
| `project_id` | — | **Forbidden in body** (path or auth context only) |

Exact field names freeze in OpenAPI; this table constrains intent.

### 11.2 Job payload size limits (config)

| Config key | Meaning | MVP guidance |
|------------|---------|--------------|
| `jobs.payload.max_bytes` | Max serialized payload | e.g. 256 KiB default (config) |
| `jobs.payload.warn_bytes` | Soft warn metric | e.g. 128 KiB |
| `http.request.max_bytes` | Entire body | ≥ payload max + envelope |
| `jobs.metadata.max_bytes` | Metadata object | Smaller, e.g. 8 KiB |

**Never hardcode** limits in domain logic without reading config/feature flags.

**Decision — relatively small default payload, encourage object storage references**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Multi-MB payloads in queue | Convenient | Cost, latency, log risk | Reject as default |
| **Hundreds of KiB + external refs** | Durable, cheap, safer | Extra customer step for large blobs | **Select** |
| Unlimited | Max DX claim | Platform abuse | Reject |

### 11.3 Idempotency key validation

| Rule | Value |
|------|-------|
| Header name | `Idempotency-Key` (API standards) |
| Min length | 8 |
| Max length | 256 |
| Charset | `A–Z, a–z, 0–9, _-:.` |
| Required | Optional on enqueue for MVP; **recommended** in SDK docs |
| Scope | Per tenant + project |
| Fingerprint | Hash of canonical validated body; conflict → `JOBORC-CONFLICT-IDEMPOTENCY` |
| Retry safety | Clients may retry same key safely; platforms return original job |

Invalid key → `JOBORC-VALIDATION-IDEMPOTENCY_KEY` (400), non-retryable.

### 11.4 Sanitization rules

| Input | Sanitization |
|-------|--------------|
| Strings for names | NFC normalize; reject control chars |
| HTML in strings | Do not accept HTML; store opaque text; encode on render in dashboard |
| Null bytes | Reject |
| Unicode whitespace | Trim ends on identifiers only; **do not** trim payload values |
| Cron expressions | Parse with allowlisted library; reject unbounded exotic forms if unsafe |
| URLs (webhooks) | SSRF policy in security standards; scheme allowlist `https` |

Sanitization ≠ validation alone; both required.

### 11.5 Multi-tenant field injection bans (normative)

Forbidden from client body / query for binding:

- `tenant_id`, `org_id`, `organization_id`
- `project_id` when not in path **and** checked against membership
- `user_id` / `actor_id` as authority
- `roles`, `permissions`, `scopes`
- `is_admin`, `price`, `plan`, `billing_*` overrides
- Internal `shard`, `region_override` (unless explicit enterprise API with RBAC)

Path parameters like `/v1/projects/{project_id}/jobs` must still be **authorized** against the authenticated tenant.

### 11.6 Worker envelope schema (illustrative)

| Field | Rules |
|-------|-------|
| `job_id` | Platform id format |
| `attempt` | Positive int |
| `lease_id` / `visibility_token` | Required opaque |
| `traceparent` | Optional W3C |
| `enqueued_at` | ISO timestamp |

Corrupt envelope → non-retryable.

---

## 12. API Design

Validation errors use Problem+JSON:

```json
{
  "code": "JOBORC-VALIDATION-PAYLOAD",
  "status": 400,
  "title": "Validation failed",
  "detail": "One or more fields are invalid.",
  "errors": [
    {"field": "payload", "code": "too_large", "message": "Payload exceeds configured maximum."},
    {"field": "name", "code": "pattern", "message": "Must match job name pattern."}
  ],
  "request_id": "req_..."
}
```

Response schemas should also be validated in CI against OpenAPI for **versioned APIs**.

---

## 13. Events

| Event | Validation relevance |
|-------|----------------------|
| `job.enqueue.rejected_validation` | Metric + ops log (no payload) |
| `job.envelope.invalid` | Worker dead-letter |
| `config.payload_limit_changed` | Audit when admins change limits |

---

## 14. Security

| Topic | Rule |
|-------|------|
| Secure defaults | Reject unknown fields; size caps; HTTPS URLs only for callbacks |
| Injection | Parameterized DB; never build queries from job names without allowlist |
| SSRF | Validate webhook URLs per security standards before persist |
| RBAC | AuthZ after authN; validation does not replace permission checks |
| Prototype pollution | Use JSON parse + schema libs that don’t merge `__proto__` |
| Log redaction | Validation errors log field paths, not values if sensitive |

---

## 15. Performance

| Technique | Guidance |
|-----------|----------|
| Byte limit before JSON parse | Prevents CPU JSON bombs |
| Schema compile once | Reuse Zod parsers at module load |
| Canonicalization cost | Only for idempotency fingerprint paths |
| Avoid giant refine graphs | Keep hot-path schemas flat |
| Streaming | Not required for MVP payload sizes |

---

## 16. Testing

| Type | Cases |
|------|-------|
| Unit | Each DTO: valid, missing, extra keys, boundary lengths |
| Unit | Idempotency charset and length |
| Unit | Tenant fields in body rejected |
| Property | Random JSON → never throws uncaught; always mapped error |
| Contract | OpenAPI examples validate against schema |
| Integration | Oversize payload → 413 |
| Worker | Corrupt envelope → DLQ non-retryable |
| Security | `__proto__` / `constructor` payloads rejected |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| JSON Schema export for all languages | Multi-SDK |
| Customer payload JSON Schema registration | Optional strong typing per job name |
| Binary payloads / content-addressed blobs | Growth |
| Field-level encryption markers | Enterprise |
| gRPC protobuf validation | `protovalidate` / buf lint |

---

## 18. Implementation Order

1. Freeze forbidden tenancy fields + payload config keys.
2. Choose OpenAPI↔Zod direction in Phase 4 ADR (this doc prefers Zod runtime + OpenAPI SoT).
3. Implement `packages/schemas` with enqueue + envelope.
4. Wire API size limits + fail-closed middleware.
5. SDK imports shared schemas for DX.
6. CLI reuses schemas.
7. CI compatibility gate.

---

## 19. Review Checklist

- [x] Fail-closed stated for API, SDK, worker, CLI
- [x] Schema-first decision with Zod tradeoffs
- [x] Domain invariants vs DTO validation split
- [x] Payload size limits via config
- [x] Idempotency key validation rules
- [x] Sanitization rules
- [x] Multi-tenant injection bans
- [x] Controllers thin; no business logic
- [x] Errors map to `JOBORC-VALIDATION-*`
- [x] Retry classification for corrupt envelopes
- [x] OpenTelemetry/logging: no raw invalid payloads logged
- [x] Alternatives documented
- [x] Documentation only

---

## Appendix A — Reserved metadata keys

Clients must not set metadata keys prefixed with `joborc.` or `x-joborc-`. Platform may inject:

- `joborc.trace_id`
- `joborc.enqueued_by`
- `joborc.sdk_version`

Attempts to set reserved keys → validation error.

---

## Appendix B — Canonical JSON for idempotency fingerprint

Rules (normative intent):

1. UTF-8 JSON
2. Object keys sorted lexicographically at each level
3. No insignificant whitespace
4. Arrays preserve order
5. Reject numbers outside safe integer range if JS intermediate (prefer string decimals later if needed)

Fingerprint = SHA-256 of canonical bytes. Stored alongside idempotency key for conflict detection (**idempotency** + **retry safety**).

---

## Appendix C — Decision log

| Decision | Selected | Rejected |
|----------|----------|----------|
| TS runtime schemas | Zod | io-ts, Yup, class-validator as default |
| Unknown fields | Reject | Silently strip (insecure drift) |
| Tenant binding | Auth context only | Trust body project_id |
| Large data | Refs + size cap | Multi-MB inline default |
| Dual SoT | Forbidden; CI gate | Hand-maintained Zod + OpenAPI |

---

## Appendix D — Boundary validation matrix

| Boundary | Size limit | Schema | Auth bind | Unknown fields | On failure | Retryable? |
|----------|------------|--------|-----------|----------------|------------|------------|
| Public REST enqueue | `http.request.max_bytes` + payload max | Zod/OpenAPI enqueue DTO | API key / Bearer → tenant/project | Reject | 400/413 Problem+JSON | no |
| SDK preflight | same schemas (client copy) | Zod in TS SDK | n/a (local) | Reject | SDK `JobOrcValidationError` | n/a |
| CLI | flags → same DTO | shared package | user login / key flag | Reject | nonzero exit + JSON error | n/a |
| Worker claim envelope | small fixed max | envelope schema | worker key scopes | Reject | DLQ / non-retryable | **no** |
| Worker heartbeat | small | heartbeat schema | lease token | Reject | 400; lease may expire | no |
| Complete/fail | small + error DTO | result schema | lease + RBAC `workers:run` | Reject | 400 | no |
| Schedule create | body max | schedule schema | `schedules:write` | Reject | 400 | no |
| Webhook URL register | URL length cap | URL + SSRF | `webhooks:manage` | Reject | 400 | no |
| Internal admin | same rigor | admin schemas | elevated RBAC | Reject | 400 | no |

**Fail-closed reminder:** a boundary that “mostly parses” and fills defaults for attacker-controlled fields is a defect. Defaults are allowed only for documented optional fields with safe platform defaults (e.g., `queue=default`).

---

## Appendix E — Domain invariant catalog (illustrative, non-exhaustive)

These pass DTO validation but must still be enforced in domain/application layers:

| Invariant | Layer | Error code family |
|-----------|-------|-------------------|
| Cannot complete a cancelled job | domain | `JOBORC-CONFLICT-STATE` |
| Cannot enqueue to paused queue when policy forbids | domain/application | `JOBORC-CONFLICT-STATE` or validation |
| `max_attempts` ≤ plan/tier ceiling | application | `JOBORC-VALIDATION-*` or quota code |
| Schedule timezone must be IANA | domain/application | validation |
| Job name immutable after create | domain | conflict |
| Lease token must match active claim | application | unauthorized/conflict |
| Project must belong to authenticated tenant | application | forbidden / not-found |
| Idempotency fingerprint mismatch | application | `JOBORC-CONFLICT-IDEMPOTENCY` |

Engineers must not “fix” these in HTTP controllers; map domain/application outcomes only (**zero business logic in controllers**).

---

## Appendix F — Payload & metadata threat cases

| Attack / mistake | Validation response |
|------------------|---------------------|
| 50 MB JSON body | Reject at gateway/app size limit before parse |
| Nested depth bomb | Cap depth (e.g., 32) in schema refine |
| Billion laughs / entity expansion | JSON only; no XML entities |
| `__proto__` keys | Reject unknown / forbidden keys |
| `tenant_id` spoof in body | Reject field entirely |
| Idempotency key with spaces/emoji | `JOBORC-VALIDATION-IDEMPOTENCY_KEY` |
| Payload with embedded PEM private key | Allowed at schema level (customer data) but **never logged**; docs warn; future DLP optional |
| Array as top-level payload | Reject unless version explicitly allows |
| Cron `* * * * * * * * *` exotic | Reject via allowlisted parser |
| Webhook `http://169.254.169.254/` | Reject SSRF (security standards) |

---

## Appendix G — Config knobs (must be injectable)

| Key | Purpose | Secure default posture |
|-----|---------|------------------------|
| `jobs.payload.max_bytes` | Hard max payload | Conservative (hundreds of KiB) |
| `jobs.payload.warn_bytes` | Metric threshold | Below max |
| `http.request.max_bytes` | Entire HTTP body | ≥ payload + envelope |
| `jobs.metadata.max_bytes` | Metadata cap | Small |
| `jobs.idempotency.key_min_len` / `max_len` | Key bounds | 8 / 256 |
| `jobs.idempotency.retention` | Replay window | Finite (e.g. 24–72h) |
| `validation.unknown_keys` | `reject` \| `strip` | **`reject`** |
| `validation.json_max_depth` | Depth cap | Finite |

All knobs are configuration-driven — **never hardcode** magic numbers in domain services without reading config. Tier-specific overrides belong in plan/entitlement services, not scattered literals.

---

## Appendix H — OpenAPI ↔ Zod ownership (Phase 4 ADR stub)

Until the Phase 4 ADR freezes direction, teams must not invent a third schema language.

**Preferred path A:** OpenAPI authored → codegen Zod / validators + TS types.  
**Preferred path B:** Zod authored for internal + SDK → generate OpenAPI for public docs/clients.

Either is acceptable; **dual hand-editing is not**. CI must fail if public routes lack schema coverage or if examples in OpenAPI do not validate.

This preserves **versioned APIs**, SDK generation for `jobs.enqueue`, and fail-closed runtime checks simultaneously.

**End of JOBORC-P1-08**
