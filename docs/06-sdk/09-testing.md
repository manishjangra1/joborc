# P7-09 — SDK Testing Strategy

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P7-09` |
| **Phase** | 7 — SDK |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / DX Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`01-sdk-architecture.md`](./01-sdk-architecture.md), [`04-error-handling.md`](./04-error-handling.md), [`05-retry-and-idempotency.md`](./05-retry-and-idempotency.md), [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), OpenAPI contracts |
| **Blocks** | Phase 12 SDK test scaffolds; CI jobs for packages |
| **Rule** | **Documentation only.** **No live production API in CI.** |

---

## 1. Purpose

This document freezes how Jobinn SDKs are tested: **contract tests** against OpenAPI, **WireMock / MSW** (and language equivalents), **recording/replay** of HTTP fixtures, unit tests for pure helpers, and hard rules that **CI never calls live production**.

Thin clients fail when they drift from OpenAPI or mishandle Problem+JSON. Testing must catch that without coupling to Jobinn prod tenants.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TST-G1 | Contract coverage for MVP methods | enqueue/get/list/cancel/replay + worker |
| TST-G2 | Deterministic CI | mocks/fixtures only |
| TST-G3 | Error mapper fixtures for major status classes | golden JSON |
| TST-G4 | Idempotency header + retry behavior unit-tested | fake timers |
| TST-G5 | Recording workflow documented for regenerating fixtures | offline replay |
| TST-G6 | Import boundary / ban tests | no domain imports |
| TST-G7 | Language matrix plan | Node first; others follow |

---

## 3. Scope

### 3.1 In scope

Unit, contract, integration-with-mock, worker manager tests, CI rules, fixture governance.

### 3.2 Out of scope

Load testing Jobinn cloud; chaos on prod; full Phase 10 platform test strategy (cite only).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-TST-01 | CI uses mocks/fixtures only — **no live prod** | P0 |
| FR-TST-02 | Contract tests validate request shapes vs OpenAPI | P0 |
| FR-TST-03 | Problem+JSON fixtures map to typed errors | P0 |
| FR-TST-04 | Transport retry tests do not flake (fake clock) | P0 |
| FR-TST-05 | Recording against staging optional for humans — never default CI | P0 |
| FR-TST-06 | Worker Manager tested with mock claim/complete | P0 |
| FR-TST-07 | Redaction tests ensure secrets absent from logs | P0 |
| FR-TST-08 | Node LTS matrix in CI | P0 |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph CI["CI — allowed"]
    Unit[Unit tests]
    Contract[OpenAPI contract]
    MSW[MSW / WireMock / mockito]
    Fixtures[Recorded fixtures]
  end

  subgraph Forbidden["Forbidden in CI"]
    Prod[api.jobinn.dev prod]
    Customer[Customer tenants]
  end

  Unit --> Pure[retries / mapper / config]
  Contract --> OA[OpenAPI SoT]
  MSW --> SDK[SDK under test]
  Fixtures --> SDK
  SDK -.->|never| Prod
```

**Decision ADR-P7-TST-001 — MSW for Node; WireMock-class for JVM-less langs**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only nock/MSW | Great Node DX | Weak polyglot | Select for Node |
| B. Only WireMock standalone | Polyglot HTTP | Heavier Node DX | Select for integration optional |
| C. **Node MSW (+ undici MockAgent) primary; WireMock optional shared; Python `responses`/`httpx` mock; Go `httptest`** | Idiomatic | Multiple stacks | **Select** |
| D. Always hit shared staging in CI | Realistic | Flaky; secretful; cost | **Reject** |

**Decision ADR-P7-TST-002 — Contract tests vs pure recording**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Recording-only golden files | Fast authoring | Silent drift from OpenAPI | Reject sole |
| B. OpenAPI schema assert only | Strong contract | Weak behavior | Reject sole |
| C. **Both: OpenAPI validation + behavioral fixtures** | Drift + behavior | More setup | **Select** |

---

## 6. Folder Structure

```text
packages/sdk/
  tests/
    unit/
      idempotency.test.ts
      retries.test.ts
      map-problem-json.test.ts
      config.test.ts
    contract/
      enqueue.contract.test.ts
      jobs.list.contract.test.ts
      worker.claim.contract.test.ts
    integration/
      msw/
        handlers.ts
        enqueue.integration.test.ts
        worker.manager.integration.test.ts
    fixtures/
      problem/
        rate-limit.json
        validation.json
        not-found.json
      http/
        enqueue-201.json
        enqueue-replayed.json
    recording/
      README.md          # how to record against staging
```

---

## 7. Component Hierarchy

Test layers:

1. Pure unit (no HTTP)  
2. Transport with MockAgent  
3. Resource + MSW  
4. Contract validator (openapi-response-validator / schemathesis offline)  
5. Optional manual recording  

---

## 8. Data Flow

```text
Author changes wrapper
  → unit tests green
  → update MSW handlers if wire shape changed
  → contract test vs OpenAPI package version
  → CI blocks merge on fail

Recording (human):
  staging + test project
  → capture HAR/fixtures
  → scrub secrets
  → commit fixtures
  → CI replays fixtures only
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant T as Test
  participant SDK
  participant MSW as MSW mock
  T->>SDK: enqueue
  SDK->>MSW: POST /v1/projects/P/jobs
  MSW-->>SDK: 201 fixture
  SDK-->>T: JobHandle
```

```mermaid
sequenceDiagram
  participant Dev as Engineer
  participant Stg as Staging
  participant Scrub as Scrubber
  participant Repo as fixtures/
  Dev->>Stg: record (manual)
  Stg-->>Dev: raw traffic
  Dev->>Scrub: remove keys / PII
  Scrub->>Repo: commit
  Note over Repo: CI reads fixtures only
```

---

## 10. Database

**N/A.** Mocks must not require Postgres. If a “local mock Jobinn” exists later (CLI), it is still not prod.

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY — test helper ports

interface MockJobinnServer {
  onEnqueue(handler: (req) => ResponseFixture): void;
  onClaim(handler: (req) => ResponseFixture): void;
}

interface ResponseFixture {
  status: number;
  headers?: Record<string, string>;
  body: unknown;
}
```

---

## 12. API Design — Test cases catalog

### 12.1 Unit

| Area | Cases |
|------|-------|
| Idempotency | omit key → generated; empty string → generated; provided preserved |
| Retries | 503 then 201; same key; maxRetries exhausted throws |
| Retry-After | 429 delays |
| Config | env resolution precedence; missing key fails create |
| Redaction | Authorization scrubbed |
| Mapper | each problem fixture → class + retryable |

### 12.2 Contract

| Method | Assert |
|--------|--------|
| enqueue | path, required header Idempotency-Key, body schema |
| list | query cursor/limit; response page schema |
| claim | body schema; 200 empty jobs allowed |
| fail | required leaseToken fields |

Use OpenAPI from `packages/contracts-*` version pinned in SDK.

### 12.3 Integration (MSW)

| Scenario | Expect |
|----------|--------|
| enqueue → get | id round-trip |
| idempotent replay header | `idempotencyReplayed=true` |
| validation 400 | ValidationError |
| worker handler success | complete called |
| worker handler throw | fail called with retryable |
| cancel 409 | ConflictError |

### 12.4 Recording rules

| Rule | Detail |
|------|--------|
| Target | Staging / local mock only |
| Scrub | `Authorization`, cookies, PII emails in payloads optional replace |
| Store | Fixtures committed; raw HAR gitignored if contains secrets |
| CI | `RECORD=1` must be disabled; fail if prod host detected |

**Host allowlist for recording scripts:** localhost, explicit staging host env `JOBINN_RECORD_BASE_URL`. Refuse `api.jobinn.dev` production unless `--i-know-what-im-doing` **and** still scrub — prefer hard-ban prod hostname list in tooling.

### 12.5 CI matrix

| Runtime | Versions |
|---------|----------|
| Node | Active LTS + current |
| Python | 3.11+ when W2 |
| Go | last two majors when W3 |
| Rust | stable when W3 |

---

## 13. Events

**N/A.** Optionally assert telemetry hooks fired in unit tests with fake hooks — no external exporters in CI.

---

## 14. Security

| Rule | Detail |
|------|--------|
| No prod CI | Hard requirement |
| No real keys in fixtures | Use `jk_test_…` placeholders |
| Scrub recordings | Mandatory review |
| PR secrets scanning | Enable |

---

## 15. Performance

| Topic | Guidance |
|-------|----------|
| Fake timers | Retry tests |
| Parallel MSW | Isolate servers per file |
| Avoid | Multi-second real sleeps in CI |

---

## 16. Testing (meta)

This document *is* the testing strategy. Phase 10 may add cross-package gates; SDK package CI must remain self-contained with pinned OpenAPI.

**Decision ADR-P7-TST-003 — Pin OpenAPI contract version in SDK**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Always test against main OpenAPI | Latest | Breaks SDK CI randomly | Reject |
| B. **Pin contracts version; bump deliberately** | Stable | Lag | **Select** |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Schemathesis fuzz optional nightly | Non-blocking |
| Compat tests old SDK vs new API in staging | Release engineering |
| Mutation testing on ErrorMapper | Growth |

---

## 18. Implementation Order

1. Fixtures for Problem+JSON  
2. Unit mapper + idempotency + retry  
3. MSW handlers for jobs  
4. Contract pin + enqueue contract  
5. Worker manager integration  
6. Recording README + scrubber  
7. CI workflow docs (Phase 9 implements)  

---

## 19. Review Checklist

- [x] No live prod in CI stated as hard rule  
- [x] MSW/WireMock/lang mocks decided  
- [x] Contract + fixtures dual approach  
- [x] Recording scrub workflow  
- [x] Worker tests included  
- [x] OpenAPI pin ADR  
- [x] Secret redaction tests  
- [x] Decisions + alternatives  
- [x] Mermaid diagrams  
- [x] Database N/A  
- [x] Implementation order clear  
- [x] Documentation only  

---

## 20. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-P7-TST-001 | Idiomatic mocks per language; MSW for Node |
| ADR-P7-TST-002 | OpenAPI contract + behavioral fixtures |
| ADR-P7-TST-003 | Pin OpenAPI version in SDK |

---

## 21. Traceability

P1-11 testing standards · P2-10 testing sketch · P7 architecture layers · OpenAPI SoT P1-09 · P4 tests.md patterns.

<!-- P7-EXP-09-testing.md-1 -->

---

## 22. Failure modes & edge cases (testing)

| Failure | Impact | Mitigation |
|---------|--------|------------|
| CI points at prod | Secrets/cost/flake | Host deny-list |
| Fixtures contain live keys | Leak | Scrubber + scan |
| OpenAPI unpinned | Random breaks | Pin contracts |
| Real sleeps in retry tests | Slow CI | Fake timers |
| Shared MSW state across files | Flakes | Isolate |
| Recording committed raw HAR | PII/secrets | gitignore + scrub |
| Contract tests only | Miss behavior | Dual approach |
| Behavior fixtures only | Drift wire | Dual approach |
| Skipping redaction tests | Log leaks | Required unit |
| Worker tests without fail path | Blind spot | Both success/fail |

---

## 23. Anti-patterns / reject list

1. Default CI job with `JOBINN_BASE_URL=https://api.jobinn.dev`.  
2. Checking in `jk_live_` fixtures.  
3. `await sleep(3000)` for backoff tests.  
4. Hitting shared staging without scrub from PR CI.  
5. Asserting on English `detail` strings.  
6. Importing server domain packages in SDK tests “for builders.”  
7. Golden files updated without OpenAPI bump review.  
8. Disabling TLS verification globally in tests.

---

## 24. Observability in tests

Assert telemetry hooks receive `requestId` and never Authorization. Example:

```ts
// DOCUMENTATION ONLY
const seen: string[] = [];
const transport = /* mock */;
const client = createJobinn({
  /* … */
  telemetry: { onRequest: ({ requestId }) => seen.push(requestId) },
});
await client.jobs.enqueue("t", {});
expect(seen[0]).toBeTruthy();
```

---

## 25. Detailed mapping — tests ↔ P4 endpoints

| Test suite | Endpoints exercised (mock) |
|------------|----------------------------|
| enqueue.contract | POST /jobs + Idempotency-Key |
| jobs.list.contract | GET /jobs cursor |
| jobs.cancel.integration | POST /cancel |
| jobs.replay.integration | POST /replay |
| worker.claim.contract | POST /worker/claim |
| worker.manager.integration | claim/complete/fail |
| map-problem-json.unit | synthetic Problem bodies |
| retries.unit | simulated 503/429 |

---

## 26. Worked scenarios

### 26.1 Regenerating a fixture safely

1. Engineer sets `JOBINN_RECORD_BASE_URL` to staging.  
2. Runs recording script with test project.  
3. Scrubber removes Authorization and replaces emails.  
4. PR shows fixture diff; reviewer checks scrub.  
5. CI replays only.

### 26.2 Catching OpenAPI drift

Wrapper adds field not in OpenAPI → contract test fails → either update pin+OpenAPI or remove field.

### 26.3 Flaky retry test before fake timers

Wall-clock backoff caused intermittent timeouts → migrate to fake timers; assert delay calculations pure.

---

## 27. Implementer FAQ

| Q | A |
|---|---|
| Can Nightly hit staging? | Optional separate non-blocking job with secrets; never required merge gate |
| Schemathesis in PR? | Prefer nightly |
| Minimum Node versions? | Active LTS + current |
| Snapshot full HTTP dumps? | Prefer structured fixtures |
| Must Python use MSW? | No — httpx mock / respx / pytest-httpx |
| Go httptest vs WireMock? | httptest unit; WireMock optional cross-lang |

---

## 28. Cross-language testing matrix

| Concern | Node | Python | Go | Rust |
|---------|------|--------|----|------|
| HTTP mock | MSW / MockAgent | httpx mock | httptest | wiremock-rs / mokito |
| Fake time | jest/vi timers | freezegun / pytest | clock inject | tokio time pause |
| Contract | openapi validator | schemathesis/schematools | go-swagger validate | utoipa/openapiv3 checks |
| CI prod ban | shared script | shared | shared | shared |

---

## 29. Validation rules

| ID | Rule |
|----|------|
| V-TST-01 | No prod hosts in CI |
| V-TST-02 | Contracts pinned |
| V-TST-03 | Fixtures scrubbed |
| V-TST-04 | Fake timers for retries |
| V-TST-05 | Worker success+fail paths |
| V-TST-06 | Redaction tests |
| V-TST-07 | Import boundary tests |
| V-TST-08 | Idempotency header tests |

---

## 30. Additional ADRs

### ADR-P7-TST-004 — Fail CI if prod hostname detected in env

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Trust developers | Simple | Accidents | Reject |
| B. **Hard fail on known prod hosts in test bootstrap** | Safe | List maintenance | **Select** |

### ADR-P7-TST-005 — Fixture review required on recording PRs

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Auto-merge fixtures | Fast | Secret risk | Reject |
| B. **Human review checklist for scrub** | Safer | Slower | **Select** |

### ADR-P7-TST-006 — Pure functions for retry delay

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only integration timing tests | Realistic | Flaky | Reject sole |
| B. **Unit-test computeDelay pure** | Stable | Must keep pure | **Select** |

---

## 31. Mermaid — CI pipeline

```mermaid
flowchart TB
  PR[Pull request] --> Unit
  PR --> Contract
  PR --> Integ[MSW integration]
  Unit --> Gate{all green?}
  Contract --> Gate
  Integ --> Gate
  Gate -->|yes| Merge
  Gate -->|no| Block
  Nightly[Nightly optional] --> StagingRecord[manual/staging]
  StagingRecord -.->|never merge gate| PR
```

---

## 32. Fixture catalog (normative minimum)

| Path | Purpose |
|------|---------|
| `fixtures/problem/rate-limit.json` | 429 mapping |
| `fixtures/problem/validation.json` | 400 mapping |
| `fixtures/problem/not-found.json` | 404 mapping |
| `fixtures/problem/unauthorized.json` | 401 |
| `fixtures/problem/conflict.json` | 409 |
| `fixtures/http/enqueue-201.json` | happy enqueue |
| `fixtures/http/enqueue-replayed.json` | Idempotency-Replayed |
| `fixtures/http/claim-empty.json` | empty claim 200 |
| `fixtures/http/claim-one.json` | single job claim |

---

## 33. Security testing extras

| Test | Expect |
|------|--------|
| Redact Authorization | no raw key |
| Recording scrub | no Bearer |
| Prod host bootstrap | throws |
| allowInsecureHttp in CI | should not be set |

---

## 34. Performance testing guidance

SDK unit/contract CI is not a load test harness. Throughput tests against local mock optional Growth; still not prod. Fake timers keep PR CI under seconds for retry suites.

---

## 35. Worker Manager test script (logical)

1. MSW: claim returns one job.  
2. Handler resolves → expect complete called with leaseToken.  
3. Reset: claim returns job; handler throws → expect fail with retryable true by default.  
4. Handler throws WorkerError retryable false → expect fail retryable false.  
5. stop() interrupts loop without hanging test (fake wait).  

---

## 36. Import boundary test

```text
// DOCUMENTATION ONLY — dependency-cruiser / eslint
forbid:
  - from: packages/sdk/**
    to: packages/domain-**
  - from: packages/sdk/**
    to: packages/application-**
  - from: packages/sdk/**
    to: "pg|ioredis|kafkajs"
```

---

## 37. Recording README outline

```markdown
# Recording fixtures
1. Export JOBINN_RECORD_BASE_URL (staging/local only)
2. Export test API key from secrets manager
3. npm run record:fixtures
4. npm run scrub:fixtures
5. Manually review diff
6. Commit fixtures only (not raw HAR)
```

---

## 38. Future expansion testing

| Item | Notes |
|------|-------|
| Nightly schemathesis | Non-blocking |
| Compat old SDK vs new API | Release eng |
| Mutation testing ErrorMapper | Growth |
| Browser bundle test ensuring no node:fs | Growth |

---

## 39. Events / DB in tests

N/A — mocks only. No Postgres testcontainers for SDK package CI.

---

## 40. Review additives

- [x] ADR-P7-TST-004..006 accepted  
- [x] Fixture catalog minimum listed  
- [x] CI mermaid present  
- [x] Worker script logical steps  
- [x] Cross-language mock table  
- [x] Prod hostname hard fail

<!-- P7-EXP-09-testing.md-2 -->

---

## 41. Test case encyclopedia (expanded)

| ID | Layer | Assertion |
|----|-------|-----------|
| T-ENQ-01 | contract | POST path and Idempotency-Key required |
| T-ENQ-02 | integration | 201 maps to JobHandle fields |
| T-ENQ-03 | integration | replayed header sets flag |
| T-ENQ-04 | unit | auto key generated |
| T-LIST-01 | contract | cursor + limit query |
| T-LIST-02 | integration | empty data page OK |
| T-CAN-01 | integration | 409 → ConflictError |
| T-REP-01 | integration | replay body resetAttempts |
| T-ERR-01 | unit | each problem fixture class |
| T-ERR-02 | unit | redaction |
| T-RID-01 | unit | same key on retry |
| T-RID-02 | unit | Retry-After cap |
| T-RID-03 | unit | cancel not retried |
| T-CLM-01 | contract | empty jobs 200 |
| T-CLM-02 | integration | long-poll mock |
| T-WM-01 | integration | complete on resolve |
| T-WM-02 | integration | fail on throw |
| T-AUTH-01 | unit | env precedence |
| T-AUTH-02 | unit | fail create missing key |
| T-AUTH-03 | unit | reject prod host in test bootstrap |
| T-VER-01 | unit | UA matches version |
| T-BND-01 | lint | no domain imports |

---

## 42. Worked scenario — PR that should fail CI

Developer sets `.env.test` to production URL and commits. Bootstrap detects prod host → CI fails before any test network call. They switch to MSW; green.

---

## 43. Worked scenario — flaky claim test

Claim mock used real 20s wait. Fix: mock transport resolves immediately with empty jobs; separately unit-test that Manager passes waitSeconds=20 in body.

---

## 44. Cross-link to Phase 10

Phase 10 platform testing may add end-to-end clouds. SDK package CI remains self-contained per this document and must not depend on Phase 10 runners to merge SDK PRs.

---

## 45. Final review gate

- [x] Encyclopedia IDs cover enqueue→worker  
- [x] Prod fail scenario documented  
- [x] Phase 10 boundary clear  
- [x] Word depth sufficient for Staff DX review  
- [x] No live prod rule restated as hard

<!-- P7-EXP-09-testing.md-3 -->

---

## 46. Contract pin workflow

```text
1. SDK package.json / Cargo / go.mod references contracts version X
2. CI downloads OpenAPI for X
3. Contract tests validate requests/responses against X
4. To adopt X+1: PR bumps pin + updates wrappers + fixtures together
```

Never “float to latest main” on merge gates (ADR-P7-TST-003).

---

## 47. Mock claim empty vs timeout

| Case | Mock | Expect |
|------|------|--------|
| Empty success | 200 `{ jobs: [] }` after “wait” | resolve; continue loop |
| Transport drop | network error | retry policy special-case |
| 429 | Problem rate limit | backoff |

Do not use real multi-second waits in PR CI.

---

## 48. Redaction test vectors

| Input | Output contains | Output must not contain |
|-------|-----------------|-------------------------|
| `Bearer jk_live_secret` | `Bearer jk_***` or similar | `secret` |
| config dump | projectId ok | apiKey raw |
| error inspect | code | Authorization |

---

## 49. Parallelism guidance

Run unit files in parallel. Serialize integration suites that bind fixed ports. Prefer ephemeral ports / MSW in-process to avoid collisions.

---

## 50. Definition of done for SDK test scaffold (Phase 12)

- [x] All T-* encyclopedia IDs implemented or explicitly deferred with ticket  
- [x] Prod host guard active  
- [x] Fixtures scrubbed  
- [x] Node LTS matrix green  
- [x] Boundary lint green  
- [x] No live network in default `npm test`  

---

## 51. Final depth / review

Testing strategy is complete when Staff DX can implement CI without inventing host policy, fixture governance, or the dual contract+behavior approach. Cite P1-11 for general testing culture; this doc owns SDK-specific rules.

<!-- P7-EXP-09-testing.md-4 -->

---

## 52. Closing guidance for test authors

SDK tests exist to prove the thin client stays honest to OpenAPI, maps Problem+JSON correctly, honors Idempotency-Key defaults, and never phones production from CI. Prefer pure unit tests for retry math and redaction; prefer MSW or language-idiomatic mocks for resource behavior; prefer pinned contracts for schema drift. Recording is a human tool with mandatory scrubbing—not a merge-gate dependency. If a test requires the job-retry-engine, it belongs on the server, not in `@jobinn/sdk`.
