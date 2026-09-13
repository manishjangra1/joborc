# P7-05 — Retry and Idempotency

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P7-05` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`04-error-handling.md`](./04-error-handling.md), [`JOBORC-P2-10`](../02-architecture/10-sdk-boundary.md) ADR-SDK-003, [`JOBORC-P1-09`](../01-engineering/09-api-standards.md), [`queue-service/api.md`](../04-backend/queue-service/api.md) |
| **Blocks** | Transport implementation prompts; enqueue safety defaults |
| **Rule** | **Documentation only.** |

---

## 1. Purpose

This document separates two concepts that destroy DX when conflated:

1. **HTTP transport retries** — SDK re-sends a request after network blips or select HTTP statuses.  
2. **Job retries** — JobOrc server re-runs a handler after `fail` / timeout per `RetryPolicyEngine` (not in SDK).

It also freezes **Idempotency-Key** behavior for enqueue (and schedule create): auto-generation defaults, opt-out, and safe retry rules so `await jobs.enqueue(...)` is safe under at-least-once client behavior.

Cite P4: `Idempotency-Key` is **required** on `POST .../jobs`. SDK must always send a key in default mode.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RID-G1 | Developers never think transport retry = job retry | Explicit dual tables |
| RID-G2 | Default auto Idempotency-Key on enqueue | ADR-SDK-003 preserved |
| RID-G3 | Safe defaults: retry only when idempotent/safe | Policy table |
| RID-G4 | Honor `Retry-After` on 429 | Bounded wait |
| RID-G5 | Opt-out documented without encouraging foot-guns | Config flags |
| RID-G6 | No RetryPolicyEngine in SDK | Architecture ban |

---

## 3. Scope

### 3.1 In scope

Transport retry policy, idempotency key lifecycle, interaction with long-poll claim, documentation of job retries as server-only.

### 3.2 Out of scope

Server backoff curves, DLQ policy, webhook delivery retries (notifications service).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-RID-01 | Distinguish transport vs job retry in docs and code comments | P0 |
| FR-RID-02 | Auto-generate Idempotency-Key for enqueue when omitted (`autoIdempotencyKey` default true) | P0 |
| FR-RID-03 | Same key reused across transport retries of the same logical call | P0 |
| FR-RID-04 | Do not auto-retry non-idempotent POSTs without a key | P0 |
| FR-RID-05 | Cap transport attempts; exponential backoff with jitter | P0 |
| FR-RID-06 | Respect `Retry-After` (seconds or HTTP-date) when reasonable | P0 |
| FR-RID-07 | Claim long-poll: do not blindly stack full retry budget on every empty poll | P0 |
| FR-RID-08 | User-provided keys passed unmodified (length/charset validated lightly) | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph SDK["SDK — allowed"]
    Call[Logical SDK call]
    Key[Idempotency key helper]
    TR[Transport retry loop]
    Call --> Key --> TR
  end

  subgraph Server["Server — forbidden to reimplement in SDK"]
    Dedup[Idempotency store]
    RPE[RetryPolicyEngine]
    Attempts[job attempts]
  end

  TR -->|POST + Idempotency-Key| API[Public API]
  API --> Dedup
  API --> RPE
  RPE --> Attempts
```

**Decision ADR-P7-RID-001 — Default auto-generate Idempotency-Key**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Require user always pass key | Explicit | Breaks PC-01 brevity; missing keys fail P4 | Reject |
| B. **Auto UUID/ULID if omitted** | Safe retries; PC-01 | Duplicate enqueue if user retries whole call without storing key | **Select** — document app-level key for business idempotency |
| C. Auto only when transport retry enabled | Clever | Still fails P4 required header on first try | Reject |

**Tradeoff:** Auto keys make *transport* safe. *Business* idempotency (e.g. “charge order 42 once”) still needs a stable user key: `idempotencyKey: \`order-42-charge\``.

**Decision ADR-P7-RID-002 — Transport retry eligibility**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Retry all methods aggressively | Resilient | Duplicate side effects | Reject |
| B. **Retry GET always; retry POST only if idempotent flagged / has Idempotency-Key; never retry unknown** | Safe | Slightly less resilient cancel/replay | **Select** |
| C. User middleware only | Flexible | Unsafe defaults | Reject |

---

## 6. Folder Structure

```text
src/http/retries.ts
src/http/idempotency.ts
```

Pure functions preferred for testability.

---

## 7. Component Hierarchy

`HttpTransport.request` owns the retry loop. Resources set `idempotent: true` on GET and on enqueue/schedule-create with key. `idempotency.ts` exports `ensureIdempotencyKey(options, config)`.

---

## 8. Data Flow

### 8.1 Enqueue with auto key

```text
enqueue(...)
  → key = options.idempotencyKey ?? newKey()
  → attempt = 0
  → loop:
      POST with Idempotency-Key: key
      if success → return
      if retryable && attempt < max → backoff → continue
      else throw
```

### 8.2 Job failure after accept (not SDK)

```text
Worker fail / timeout
  → server RetryPolicyEngine
  → status retrying | failed
  → SDK not involved unless watching get()
```

---

## 9. Sequence Diagrams

### 9.1 Transport retry with same key

```mermaid
sequenceDiagram
  participant SDK
  participant API
  SDK->>API: POST /jobs Key=abc
  API--xSDK: timeout
  Note over SDK: backoff
  SDK->>API: POST /jobs Key=abc
  API-->>SDK: 201 same jobId Idempotency-Replayed
```

### 9.2 Business key vs auto key

```mermaid
sequenceDiagram
  participant App
  participant SDK
  participant API
  App->>SDK: enqueue(..., { idempotencyKey: "order-42" })
  SDK->>API: Key=order-42
  Note over App,API: App retries whole enqueue later with same key → same job
```

### 9.3 Unsafe world without key (forbidden default)

```mermaid
sequenceDiagram
  participant SDK
  participant API
  Note over SDK: autoIdempotencyKey=false and no key
  SDK->>API: POST without key
  API-->>SDK: 400 missing Idempotency-Key
```

---

## 10. Database

**N/A** in SDK. Server idempotency store is authoritative (fingerprint of enqueue fields per P4).

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY

interface TransportRetryPolicy {
  maxRetries: number;          // default 3 (attempts after first = 3 → 4 total tries?) — define: maxRetries = additional tries
  baseDelayMs: number;         // default 100
  maxDelayMs: number;          // default 2000
  jitterRatio: number;         // default 0.2
  retryOnStatuses: number[];   // default [408, 429, 500, 502, 503, 504]
}

interface IdempotencyConfig {
  autoIdempotencyKey: boolean; // default true
  keyGenerator: () => string;  // default UUIDv4/v7
}

function ensureIdempotencyKey(
  provided: string | undefined,
  cfg: IdempotencyConfig
): string;

function computeDelay(
  attempt: number,
  policy: TransportRetryPolicy,
  retryAfterSeconds?: number
): number;
```

**Semantics of `maxRetries`:** number of *retries after the first attempt*. Default **3** → up to 4 HTTP attempts.

---

## 12. API Design — Policy tables

### 12.1 Method eligibility

| SDK method | Default transport retry | Condition |
|------------|-------------------------|-----------|
| `jobs.enqueue` | Yes | Always has key in default mode |
| `jobs.get` / `list` | Yes | GET |
| `queues.list` / `get` | Yes | GET |
| `schedules.create` | Yes | When Idempotency-Key sent |
| `jobs.cancel` | No | POST without key |
| `jobs.replay` | No | POST without key |
| `queues.create/update` | No unless key supported + sent | |
| `workers.claim` | Special | See §12.3 |
| `workers.complete/fail/heartbeat` | Limited | Retry only transport disconnect before response ambiguity — prefer **no** retry on unknown outcome; lease fencing protects some cases — **Select: retry heartbeat/complete/fail at most once only on clear connect failure before any bytes; else no** |

**Decision ADR-P7-RID-003 — Worker mutating calls retry conservatism**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Retry complete like enqueue | Simple | Double-complete risk (usually ok) / confusing | Reject aggressive |
| B. **No retry on ambiguous POST; single retry only on pre-response transport fail** | Safer | More handler failovers to lease timeout | **Select** |

### 12.2 Backoff algorithm (normative sketch)

```text
delay = min(maxDelayMs, baseDelayMs * 2^attempt)
delay = delay * (1 ± jitterRatio random)
if Retry-After present:
  delay = max(delay, retryAfterMs) but cap by maxDelayMs * 2 (document cap)
```

Stop if total elapsed exceeds optional `timeoutMs` budget for the logical call.

### 12.3 Long-poll claim

Claim with `waitSeconds=20` already blocks. Transport retry on timeout must not multiply into minutes unnoticed.

| Rule | Detail |
|------|--------|
| Empty `jobs: []` with 200 | Success — not an error; no retry |
| Connection drop during wait | Retry claim with same workerId; **new** wait — OK |
| 429 on claim | Honor Retry-After; apply transport policy |
| Do not | Treat long-poll expiration as failure requiring job retry engine |

### 12.4 Opt-out

```ts
createJobOrc({
  autoIdempotencyKey: false, // discouraged
  maxTransportRetries: 0,    // disable transport retries
});
```

When `autoIdempotencyKey: false`, enqueue **requires** user key or fails fast client-side with ValidationError before HTTP (better DX than server 400).

### 12.5 What SDK must never do

- Sleep/backoff based on job `attemptCount`  
- Re-enqueue automatically on handler failure  
- Implement dead-letter logic  
- Change `maxAttempts` locally to “fix” failures  

---

## 13. Events

**N/A.** Idempotency replay may set response header; not an event subscription.

---

## 14. Security

| Topic | Rule |
|-------|------|
| Key content | May contain business IDs; still don’t log full keys if they embed secrets |
| Key entropy | Auto keys must be high entropy (UUID) |
| Key length | Follow API limits; validate client-side max length |
| Cross-tenant | Keys scoped server-side to project; SDK must not reuse keys across projects |

---

## 15. Performance

| Concern | Guidance |
|---------|----------|
| Retry storms | Jitter + caps; respect 429 |
| Enqueue latency | First attempt no artificial delay |
| Claim | Avoid retry amplification |
| Key gen | Cheap CSPRNG UUID |

---

## 16. Testing

| Test | Expect |
|------|--------|
| Enqueue omits key | Header present |
| Timeout then 201 | Single job id; same key both attempts (mock) |
| cancel POST | No automatic second POST on 503 (default) |
| 429 Retry-After: 1 | Delay ≥ 1s (fake timers) |
| autoIdempotencyKey false without key | Client ValidationError |
| Claim 200 empty | No retry |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Idempotent cancel with key | If API adds |
| Adaptive retries | Heuristics later; keep defaults simple |
| Hedging requests | Out of scope MVP |

---

## 18. Implementation Order

1. Key helper + config flag  
2. Retry policy defaults  
3. Wire into transport  
4. Enqueue integration  
5. Claim special cases  
6. Conservative worker mutators  
7. Tests with fake timers  

---

## 19. Review Checklist

- [x] Transport vs job retry dual model clear  
- [x] Auto Idempotency-Key default true  
- [x] Eligibility table reviewed  
- [x] Backoff + Retry-After specified  
- [x] Claim long-poll rules  
- [x] Opt-out foot-gun documented  
- [x] Forbidden server engine reimplementation  
- [x] Decisions + alternatives  
- [x] Mermaid sequences  
- [x] Database N/A  
- [x] Security of keys  
- [x] Tests listed  
- [x] Documentation only  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-RID-001 | Auto Idempotency-Key default |
| ADR-P7-RID-002 | Safe method eligibility |
| ADR-P7-RID-003 | Conservative worker POST retries |
| (cite) ADR-SDK-003 | HTTP ≠ job retries |

---

## 21. Traceability

P2-10 ADR-SDK-003 · P1-09 Idempotency-Key · P4 QS required header + fingerprint · P1-06 retryable flags for HTTP.

<!-- P7-EXP-05-retry-and-idempotency.md-1 -->

---

## 22. Failure modes & edge cases

| Scenario | Correct behavior |
|----------|------------------|
| Timeout before any response bytes on enqueue | Retry with **same** key |
| 201 then app crashes before reading body | App re-enqueue with **business** key; auto UUID would duplicate |
| `autoIdempotencyKey: false` without key | Client ValidationError |
| User key exceeds max length | Client validation or server 400 |
| 429 with Retry-After HTTP-date | Parse; clamp delay |
| 429 with garbage Retry-After | Ignore; exponential backoff |
| Claim wait 20s then connection drop | New claim request; not job retry engine |
| Claim 200 empty | Return success; no retry |
| cancel 503 | Do **not** auto POST again by default |
| complete unknown outcome mid-response | Prefer no retry; lease timeout path |
| Clock skew affecting runAt | Server authority |
| Double SDK client instances same business key | Server dedup still works per project |

---

## 23. Anti-patterns / reject list

1. Implementing exponential backoff based on `attemptCount` from Job payloads.  
2. Auto `jobs.enqueue` again when handler fails.  
3. Generating a **new** Idempotency-Key on each transport retry.  
4. Retrying cancel/replay POSTs aggressively.  
5. Treating long-poll expiration as a hard failure requiring DLQ logic in SDK.  
6. Sleeping in WorkerManager to “spread job retries.”  
7. Documenting auto UUID as sufficient for payment/charge business idempotency.  
8. Storing idempotency keys in local SQLite inside the SDK package.

---

## 24. Observability

| Event | Correlate with |
|-------|----------------|
| Transport retry attempt N | Same `X-Request-Id` **or** new per attempt? **Select: same logical requestId across retries; optional `X-Retry-Attempt` Growth** |
| Idempotency replay success | `idempotencyReplayed` + job id |
| Exhausted retries | Final error `requestId` + code |

```mermaid
sequenceDiagram
  participant SDK
  participant API
  Note over SDK: requestId=R1 key=K1
  SDK->>API: attempt 1
  API--xSDK: reset
  SDK->>API: attempt 2 same K1
  API-->>SDK: 201 replayed
```

**Decision ADR-P7-RID-004 — Stable X-Request-Id across transport retries**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. New request id each attempt | Unique spans | Harder support join | Reject |
| B. **Stable id for logical call** | Support-friendly | Less per-try uniqueness | **Select** |
| C. Both parent + attempt headers | Best | Extra complexity | Growth |

---

## 25. Mapping to P4 idempotency store

P4 queue-service requires Idempotency-Key and fingerprints enqueue body fields. SDK must:

- Send key on every enqueue attempt.  
- Keep body bytes stable across retries (same serialization).  
- Not reshuffle JSON key order if it would change fingerprint — use deterministic serializer.

Cite [`queue-service/api.md`](../04-backend/queue-service/api.md).

---

## 26. Worked scenarios

### 26.1 Business idempotency for payments

```ts
// DOCUMENTATION ONLY
await jobs.enqueue("billing.charge", { orderId }, {
  idempotencyKey: `charge:${orderId}:v1`,
});
```

Retrying the application action after crash remains safe.

### 26.2 Unsafe auto key misuse

App calls enqueue twice for same order without business key → two jobs (two auto UUIDs). This is expected; document prominently.

### 26.3 Claim long-poll math

waitSeconds=20, maxRetries=3 if misapplied naively could block ~80s+. Policy: empty 200 is success; connection errors retry with fresh wait; do not multiply as if short requests.

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| UUID version for keys? | v4 or v7 acceptable; CSPRNG required |
| Can users disable transport retries only? | `maxTransportRetries: 0` |
| Should GET retries honor Retry-After? | Yes when 429 |
| Is idempotency for complete needed? | Not MVP; fencing via leaseToken |
| Python sync client retries? | Same policy; block on sleep |
| Go context cancel mid-backoff? | Stop retrying; return ctx error |

---

## 28. Cross-language notes

| Concern | Guidance |
|---------|----------|
| Sleep / backoff | Use language timers; fake in tests |
| Key generator | Inject for tests |
| Default maxRetries | 3 across languages |
| Jitter | Required to avoid herds |

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-RID-01 | Auto key default true |
| V-RID-02 | Same key across retries |
| V-RID-03 | Non-idempotent POST no auto retry |
| V-RID-04 | Claim empty 200 no retry |
| V-RID-05 | No RetryPolicyEngine code |
| V-RID-06 | Deterministic body serialization on retry |

---

## 30. Additional ADR — Serialization stability

**Decision ADR-P7-RID-005 — Deterministic JSON for idempotent retries**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Native JSON.stringify only | Simple | Key order variance risk | Accept if runtime stable; document |
| B. **Canonical stringify for enqueue body** | Fingerprint safe | Extra code | **Select** where runtime nondeterministic |
| C. Hash body client-side | — | Server owns fingerprint | Reject duplicate hashing as SoT |

---

## 31. Default policy constants (normative sketch)

| Constant | Default | Override |
|----------|---------|----------|
| `maxRetries` | 3 | config |
| `baseDelayMs` | 100 | config |
| `maxDelayMs` | 2000 | config |
| `jitterRatio` | 0.2 | config |
| `retryOnStatuses` | 408,429,500,502,503,504 | config careful |
| `autoIdempotencyKey` | true | config |

Changing defaults toward less safety (e.g. auto key false) is MAJOR ([`07-versioning.md`](./07-versioning.md)).

---

## 32. Security

| Topic | Rule |
|-------|------|
| Keys with PII | Avoid; hash business ids if needed |
| Logging keys | Redact or hash in debug |
| Cross-project key reuse | Don't share clients; server scopes |

---

## 33. Testing catalog expansion

| Test id | Description |
|---------|-------------|
| RID-T1 | Auto header present |
| RID-T2 | Retry same key |
| RID-T3 | Body identical across retry |
| RID-T4 | cancel no retry on 503 |
| RID-T5 | Retry-After honored |
| RID-T6 | Claim empty no retry |
| RID-T7 | opt-out requires user key |
| RID-T8 | context cancel aborts backoff |

---

## 34. Mermaid — eligibility decision

```mermaid
flowchart TD
  M[Method] --> G{GET?}
  G -->|yes| R[Retry allowed]
  G -->|no| P{POST with Idempotency-Key?}
  P -->|yes| R
  P -->|no| C{clear pre-response transport fail on worker mutator?}
  C -->|yes| R1[At most one retry]
  C -->|no| N[No retry]
```

---

## 35. Review additives

- [x] ADR-P7-RID-004/005 accepted  
- [x] Default constants table reviewed  
- [x] Business vs transport idempotency taught  
- [x] Claim amplification forbidden

<!-- P7-EXP-05-retry-and-idempotency.md-2 -->

---

## 36. Interaction with authentication failures

401/403 are never transport-retried. Refreshing keys is out of MVP scope; fail fast to AuthenticationError/PermissionError.

---

## 37. Interaction with versioning

Flipping `autoIdempotencyKey` default to false is a **MAJOR** breaking change. Raising `maxRetries` default is MINOR if still safe; lowering to 0 by default is MAJOR (behavior surprise).

---

## 38. Worked scenario — multi-step saga without workflow sugar

App enqueues `order.reserve` then `order.charge` with keys `reserve:OID` and `charge:OID`. Transport retries safe. Compensating cancel is app/server logic — not SDK saga engine.

---

## 39. Reject list reminder (short)

No local DLQ, no attempt-based sleep, no re-enqueue-on-fail, no new keys per transport attempt, no cancel auto-retry storms.

---

## 40. Cross-link checklist for implementers

- [x] Read P2-10 ADR-SDK-003  
- [x] Read P1-09 Idempotency-Key  
- [x] Read P4 fingerprint behavior  
- [x] Wire ensureIdempotencyKey before POST  
- [x] Mark resource `idempotent` hints correctly  
- [x] Special-case claim  
- [x] Unit tests RID-T1…T8

<!-- P7-EXP-05-retry-and-idempotency.md-3 -->

---

## 41. Support playbook — duplicate jobs

If customer sees duplicates: ask whether they passed a stable business `idempotencyKey`. Auto UUID only protects transport retries within one logical call, not separate application calls.

---

## 42. Numeric policy rationale

Defaults (100ms base, 2s cap, 3 retries) bias toward fast recovery for blips without hammering a sick API. 429 paths defer to Retry-After within caps. These are client transport knobs — unrelated to server attempt backoff curves.

---

## 43. Final validation gate

Eligibility table reviewed by Staff DX; claim special cases reviewed with worker-runtime owners; forbidden server engine list explicit; tests RID-T1–T8 listed.

<!-- P7-EXP-05-retry-and-idempotency.md-4 -->

---

## EXP.A Failure mode encyclopedia (P7-05)


| ID | Failure | Mitigation |
|----|---------|------------|
| R1 | New key each retry | Reuse key variable in loop |
| R2 | Busy-poll claim | waitSeconds > 0 |
| R3 | Retry cancel | eligibility table |
| R4 | Infinite Retry-After | cap delay |
| R5 | Nondeterministic JSON | canonical serialize |


## EXP.B Edge-case matrix (P7-05)


| Edge | Behavior |
|------|----------|
| maxRetries=0 | Single attempt |
| Negative config | Reject at config validate |
| Concurrent enqueue same business key | Server serializes; both get same job or conflict per P4 |
| Partial write timeout | Same key retry |


## EXP.C Anti-patterns deep list (P7-05)


Local DLQ; attemptCounter sleeps; regenerate keys; saga engine; shadow Redis idempotency cache in SDK.


## EXP.D Observability & correlation (P7-05)


Stable requestId across retries (ADR-P7-RID-004). Optional future attempt header. Log retry count only via hooks.


## EXP.E P4 / standards mapping tables (P7-05)


P1-09 Idempotency-Key required semantics. P4 fingerprint. P2-10 ADR-SDK-003 HTTP≠job. Worker WR lease fencing reduces need for complete idempotency keys.


## EXP.F Worked scenarios (P7-05)


### Mobile flaky network enqueue

SDK transport retries with auto key — OK for single call. App must persist business key if UI can double-submit.

### Worker complete after network blip

Conservative retry policy: only clear pre-response failure; else rely on lease timeout / server fencing.


## EXP.G Implementer FAQ (P7-05)


| Q | A |
|---|---|
| Jitter crypto strength? | Math.random OK for jitter; keys need CSPRNG |
| Shared retry policy object mutate? | Treat as immutable after create |


## EXP.H Cross-language notes (P7-05)


Same defaults across languages. Tests use fake clocks appropriately (tokio, asyncio, Go timers).


## EXP.I Validation rules (P7-05)


V-RID-10 Cap Retry-After. V-RID-11 Config validation. V-RID-12 Document business key guidance in README.


## EXP.J Additional ADRs (P7-05)


### ADR-P7-RID-006 — Cap Retry-After to policy bound

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Honor any Retry-After | Spec purity | Can sleep hours | Reject |
| B. **Cap e.g. max(delay, retryAfter) ≤ maxDelayMs * K** | Safety | Slight spec deviation | **Select** document K=5 or similar |


## EXP.K Mermaid supplements (P7-05)


```mermaid
sequenceDiagram
  participant S as SDK
  participant A as API
  S->>A: enqueue key=K
  A-->>S: 429 Retry-After=120
  Note over S: cap wait
  S->>A: retry key=K
```


## EXP.L Review additives (P7-05)


- [x] Retry-After cap ADR accepted  
- [x] Encyclopedia complete  

