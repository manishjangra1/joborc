# P10-02 — Unit Testing (Domain Rules, Factories, Naming)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-02` |
| **Phase** | 10 — Testing |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Staff Engineer / QA Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-test-strategy-pyramid.md`](./01-test-strategy-pyramid.md), [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), [`JOBINN-P1-02`](../01-engineering/02-naming-conventions.md), [`JOBINN-P1-04`](../01-engineering/04-architecture-rules.md), [`JOBINN-P2-03`](../02-architecture/03-data-plane.md), Phase 0 **PC-07**, [`JOBINN-P4-00`](../04-backend/00-index.md) |
| **Blocks** | Phase 12 domain test scaffolds; factory kit design |
| **Rule** | **Documentation only.** Factory contracts and naming — no `*.test.ts` trees. |

---

## 1. Purpose

This document freezes **domain and application unit testing** for Jobinn: what must be unit-tested without I/O, how factories build tenant-safe fixtures, how tests are named, and how determinism (FakeClock / SeededRng / injectable IDs) is enforced so retry, idempotency, and job lifecycle bugs cannot hide behind flaky wall-clock timing.

Unit tests are the **base of the P1-11 pyramid** (60–70% of test count) and the primary instrument for meeting **domain ≥ 90% line / ≥ 85% branch** coverage. They protect the P0 MVP trust loop by proving lifecycle and retry rules *before* adapters and Playwright ever run.

Without this playbook, engineers invent static JSON fixtures with hard-coded org IDs, call `Date.now()` in domain code, name tests `works`, or push tenancy checks only to e2e — violating PC-07 and the flake ≤48h culture.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| UNIT-G1 | Domain logic testable with zero network/DB | Boundary lint green |
| UNIT-G2 | Factories preferred over static blobs | Test-kit ADR accepted |
| UNIT-G3 | Naming follows `<Unit>_<Condition>_<Result>` | Review checklist |
| UNIT-G4 | Deterministic clock/RNG/IDs mandatory in domain | No wall-clock in domain package |
| UNIT-G5 | PC-07 explicit in factory defaults and negatives | Isolation helpers used |
| UNIT-G6 | Table-driven tests for retry/backoff matrices | Shared vectors documented |
| UNIT-G7 | Application units stay thin with fakes | No shadow integration |

### 2.1 Non-goals

- Testcontainers patterns ([`03-integration-testing.md`](./03-integration-testing.md)).
- OpenAPI contract vectors ([`04-contract-testing.md`](./04-contract-testing.md)).
- Playwright ([`05-e2e-testing.md`](./05-e2e-testing.md)).
- 100% coverage theater (P1-11 rejects).

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| Domain unit rules | Job FSM, retry, idempotency, RBAC, scheduling math |
| Application unit rules | Use-cases with in-memory ports |
| Factories & builders | Org, Project, Job, Attempt, ApiKey, Queue |
| Naming & AAA structure | Behavior-focused |
| Determinism ports | Clock, Rng, IdGenerator |
| Assertion helpers | Job state, tenant isolation |
| Coverage expectations | Domain floors |
| SDK/CLI pure helper units | Cite P7-09 / P8-12; no server domain imports |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Adapter SQL tests | P10-03 |
| Dashboard component unit deep dive | Phase 5–6 + flake/naming from P1-11 |
| Mutation testing | Deferred post-GA |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| UNIT-R01 | Domain packages contain no `Date.now`, `new Date()`, `Math.random`, or UUID libs without injection | P0 |
| UNIT-R02 | Every state transition in P2-03 job lifecycle has unit coverage | P0 |
| UNIT-R03 | Retry policy matrix (max attempts, backoff, jitter) is table-driven with SeededRng | P0 |
| UNIT-R04 | Idempotency fingerprint equality/conflict cases unit-tested | P0 |
| UNIT-R05 | Factories always set `organization_id` and `project_id` explicitly or via typed builder requiring them | P0 |
| UNIT-R06 | Cross-tenant negative helpers exist and are used when query/policy code changes | P0 |
| UNIT-R07 | Test names follow P1-11 pattern; ban `test1` / `works` / `fix` | P0 |
| UNIT-R08 | Application units use fakes — not Testcontainers | P0 |
| UNIT-R09 | Behavior changes update units in the same PR | P0 |
| UNIT-R10 | Flaky unit tests quarantine ≤48h; units should almost never flake if deterministic | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| UNIT-NFR-01 | Full domain unit suite P50 | < 60s warm laptop |
| UNIT-NFR-02 | Single domain package suite | Prefer < 5s |
| UNIT-NFR-03 | Domain coverage | ≥ 90% line / ≥ 85% branch |
| UNIT-NFR-04 | No `sleep` / `setTimeout` in unit tests | Hard ban |

---

## 5. Architecture

### 5.1 Decision: factory kit over fixture files

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Checked-in JSON per scenario** | Easy copy | Drift, secret leakage, weak typing | Reject as primary |
| **B. Object mothers / factories** | Composable, typed, safe defaults | Upfront design | **Select** |
| **C. Always construct inline** | Explicit | Duplication; missed tenant fields | Reject as sole |

**Selected (ADR-P10-UNIT-001):** Primary = typed factories/builders in `tools/test` / `packages/test-kit`. Golden JSON allowed only for contract error envelopes (owned by P10-04), not for domain aggregates.

### 5.2 Decision: FakeClock semantics

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Freeze `Date` globally | Familiar | Leaks across parallel tests | Reject |
| Inject `Clock` port | CA-aligned, parallel-safe | Requires DI everywhere | **Select** |
| Real time + fuzzy asserts | Less code | Flake city | Reject |

**Selected:** `Clock.now()` / `clock.advance(duration)` only. Parallel workers must not share mutable global clock state.

### 5.3 Decision: jitter testing strategy

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Assert ranges only | Tolerant | Weak | Accept as secondary |
| Fixed seed → exact nextAttemptAt | Strong | Brittle if algorithm changes intentionally | **Select primary** |
| Disable jitter in tests | Easy | Misses bugs | Reject as default; allow explicit `jitter: 0` policy variant |

**Selected:** SeededRng with documented seed in test name or table row; assert exact timestamps for default seeds; additionally assert monotonicity and max-bound properties.

### 5.4 Clean Architecture seam

```text
Domain ← tests depend on domain + TestKit fakes
Application ← tests depend on application + fake ports
Adapters ← NOT imported by domain/application unit tests
```

Violation is a merge blocker (boundary lint in Phase 12).

---

## 6. Folder Structure

```text
tools/test/   # or packages/test-kit/
  clocks/fake-clock.md-contract
  rng/seeded-rng.md-contract
  ids/sequential-id.md-contract
  factories/
    organization.factory
    project.factory
    queue.factory
    job.factory
    attempt.factory
    api-key.factory
  asserts/
    job-state
    tenant-isolation

packages/domain-queue/tests/unit/
packages/domain-retry/tests/unit/
packages/domain-worker/tests/unit/
packages/application-queue/tests/unit/
```

**Documentation note:** Filenames above are logical contracts for Phase 12 — not files to create in this phase.

---

## 7. Component Hierarchy

```text
TestKit
├── Clock (FakeClock)
├── Rng (SeededRng)
├── IdGenerator (SequentialId / FixedUuidV7)
├── Factories
│   ├── OrganizationFactory
│   ├── ProjectFactory
│   ├── QueueFactory
│   ├── JobFactory (queued | running | succeeded | failed | retrying | cancelled)
│   ├── AttemptFactory
│   └── ApiKeyFactory (active | revoked | scoped)
├── TenancyContextBuilder (orgA/orgB pairs)
├── InMemoryJobRepository
├── InMemoryLeaseStore
├── RecordingEventPublisher
└── AssertHelpers
    ├── assertJobState
    ├── assertNextAttemptAt
    └── assertTenantIsolation
```

---

## 8. Data Flow

### 8.1 Typical domain unit execution

```text
Arrange: FakeClock(t0) + SeededRng(42) + JobFactory.queued({ org, project })
Act:     domain.fail(job, error, policy)
Assert:  state=retrying, attemptCount++, nextAttemptAt == expected
```

### 8.2 Factory composition flow

```text
OrganizationFactory.create()
  → ProjectFactory.forOrg(org)
    → QueueFactory.inProject(project)
      → JobFactory.queued({ queue, overrides })
        → AttemptFactory.forJob(job)
```

Tenant IDs flow **downward**; a Job factory that invents a random org without project linkage is a defect.

### 8.3 Coverage data flow

```text
Unit run → LCOV per package → gate: domain ≥90/85 → PR annotation on uncovered lines
```

---

## 9. Mermaid

### 9.1 Deterministic retry unit

```mermaid
sequenceDiagram
  participant T as Test
  participant C as FakeClock
  participant R as SeededRng
  participant P as RetryPolicyEngine
  participant A as Assert

  T->>C: install t0
  T->>R: seed 42
  T->>P: computeNextAttempt(failCount=1)
  P->>C: now()
  C-->>P: t0
  P->>R: nextFloat()
  R-->>P: deterministic jitter
  P-->>T: nextAttemptAt
  T->>A: expect exact instant
```

### 9.2 Factory dependency graph

```mermaid
flowchart TB
  Org[OrganizationFactory] --> Proj[ProjectFactory]
  Proj --> Queue[QueueFactory]
  Proj --> Key[ApiKeyFactory]
  Queue --> Job[JobFactory]
  Job --> Att[AttemptFactory]
  Kit[FakeClock / SeededRng / Ids] --> Job
```

### 9.3 Job lifecycle unit coverage map

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running: claim
  running --> succeeded: complete
  running --> retrying: retryable fail
  running --> failed: terminal fail
  retrying --> running: reclaim
  queued --> cancelled: cancel
  running --> cancelled: cancel if allowed
  failed --> queued: manual replay
```

Each arrow requires at least one named unit test.

---

## 10. Database

**N/A for real databases in unit tests.**

| Rule | Detail |
|------|--------|
| In-memory fakes | Implement repository ports |
| No SQL | If SQL needed → integration |
| Schema assumptions | Encode as domain invariants, not DDL |
| Tenant columns | Represented on domain types; factories set them |

---

## 11. Interfaces

### 11.1 Clock

| Method | Semantics |
|--------|-----------|
| `now(): Instant` | Current fake time |
| `advance(d: Duration): void` | Move forward; never backward unless `set(instant)` explicit |
| `set(instant): void` | Jump for scenario setup |

### 11.2 Rng

| Method | Semantics |
|--------|-----------|
| `nextFloat(): number` in [0,1) | Jitter |
| `nextInt(min, max): number` | Inclusive/exclusive documented |
| `seed(n): void` | Reset sequence |

### 11.3 JobFactory (illustrative contract)

| Builder method | Effect |
|----------------|--------|
| `queued()` | State queued, attempts 0 |
| `running(leaseOwner)` | State running |
| `succeeded()` | Terminal success |
| `failed(terminal)` | Terminal failed/DLQ |
| `retrying(nextAt)` | Retry scheduled |
| `withAttempts(n)` | Attempt count |
| `withPayload(obj)` | Payload; redaction-safe defaults |
| `forProject(orgId, projectId)` | **Required** tenant scope |
| `build()` | Immutable test aggregate |

### 11.4 AssertHelpers

| Helper | Asserts |
|--------|---------|
| `assertJobState(job, state)` | Exact lifecycle state |
| `assertTenantIsolation(readFn, foreignId)` | Empty / not-found / deny — never foreign payload |
| `assertIdempotentReplay(a, b)` | Same job id + fingerprint rules |

---

## 12. API Design

**N/A for public HTTP.** Unit harness APIs are the TestKit interfaces above.

Controller/handler “unit” tests (thin) may assert mapping from domain errors to Problem+JSON codes using pure mappers — still without listening ports. Full HTTP belongs in integration/contract.

---

## 13. Events

| Unit concern | Approach |
|--------------|----------|
| Domain raised event | Recording publisher fake; assert event type + tenant ids |
| Payload PII | Redacted fixtures; never log API keys |
| Ordering | Assert list order on recording fake; outbox TX is integration |

---

## 14. Security

| Control | Unit requirement |
|---------|------------------|
| PC-07 | `TenancyContextBuilder` produces orgA/orgB; negatives mandatory |
| API key material | Factories store hashes/prefixes only — never raw secrets in asserts |
| RBAC predicates | Table-driven allow/deny |
| Coverage exemptions | **None** for auth/tenancy/billing domain packages |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| No sleeps | Advance clock |
| Avoid giant fixture graphs | Build only needed entities |
| Parallel safe | No shared mutable statics |
| Prefer table-driven | One runner, many rows — faster than hundreds of files |

---

## 16. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Test the factories | Smoke that defaults include tenant ids |
| Canary | Package that fails if Clock not injected (architecture test) |
| Naming lint | Optional CI regex for `_[A-Za-z]+_` pattern encouragement |
| Flake | Unit flake → treat as logic bug first; ≤48h |

### 16.1 Naming convention (deep)

**Pattern:** `<UnitOfWork>_<Condition>_<ExpectedResult>`

Good:

- `RetryPolicy_whenMaxAttemptsExceeded_movesJobToDeadLetter`
- `Enqueue_withDuplicateIdempotencyKey_returnsSameJobId`
- `JobQuery_forOrgA_doesNotReturnOrgBJobs`
- `Claim_whenLeaseHeldByOther_rejectsClaim`
- `Replay_whenJobSucceeded_rejectsReplay`

Bad:

- `test1`, `works`, `retryTestFixed`, `should_succeed`

**AAA comments** allowed:

```text
// given: job retrying with attempt 2
// when: policy evaluates
// then: nextAttemptAt is t0 + backoff(seed)
```

Describe **behavior**, not private method names alone (P1-11 §16.1). Align identifiers with [`JOBINN-P1-02`](../01-engineering/02-naming-conventions.md) for domain terms (`Job`, `Attempt`, `Queue` — not inventing `Task` as primary).

### 16.2 Factory rules (deep)

| Rule | Detail |
|------|--------|
| Prefer factories | Over static JSON |
| Explicit overrides | Tenant IDs, timestamps, attempts when relevant |
| Builder fluency | `JobFactory.queued().withAttempts(2).forProject(o,p).build()` |
| Safe defaults | Non-secret payloads; deterministic ids from IdGenerator |
| No shared mutable fixtures | Each test gets fresh build |
| Partner builders | `twoOrgs()` helper for isolation tests |

### 16.3 Table-driven matrices (normative subjects)

| Subject | Columns (examples) |
|---------|-------------------|
| Backoff | attempt, base, factor, jitterSeed, expectedDelay |
| Idempotency | key, bodyFingerprint, existingFingerprint, outcome |
| RBAC | role, action, resource, allow |
| Lifecycle | fromState, event, toState, errorCode? |

### 16.4 Application unit specifics

- Construct use-case with in-memory repos + recording outbox.
- Assert **commands** to ports (save job + append outbox), not SQL.
- Do not start HTTP servers.
- Keep file count smaller than domain — orchestration, not every branch of pure policy.

### 16.5 SDK / CLI unit notes

- SDK: header injection, error mapping, transport retry with fake timers (P7-09).
- CLI: parse, `--json`, exit codes, `NO_COLOR` (P8-12).
- Neither imports server `domain-*` packages.

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Mutation testing | Stryker on domain-retry/queue/idempotency |
| Property-based tests | Optional for backoff monotonicity |
| Shared vectors repo | Cross-language SDK error fixtures (Growth) |
| Workflow reducers | Already unit-first per P4 workflow tests.md |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve unit playbook | Staff Eng |
| 2 | Specify TestKit ports in Phase 12 prompts | Before domain code |
| 3 | Ship factories with first domain package | Same PR as first domain |
| 4 | Lifecycle + retry matrices complete | Before private beta |
| 5 | Boundary lint enabled | Before main hard gates |
| 6 | Coverage gate domain 90/85 | With CI gates |

---

## 19. Review Checklist

- [x] Domain I/O ban and Clock/Rng/Id injection accepted
- [x] Factory-over-JSON decision accepted with tenant-required builders
- [x] Naming pattern and bad examples accepted
- [x] P2-03 lifecycle arrows mapped to unit coverage
- [x] PC-07 helpers and negatives mandatory
- [x] Coverage floors cited (domain ≥90/85)
- [x] Flake ≤48h and no-sleep rules stated
- [x] Application vs domain unit distinction clear
- [x] SDK/CLI unit boundaries cite P7-09 / P8-12
- [x] Alternatives/tradeoffs recorded
- [x] No application test code trees
- [x] Mermaid diagrams present

---

## 20. Decisions Summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Fixtures | Typed factories | JSON-primary |
| Time | Injected FakeClock | Global Date mock / real time |
| Jitter | Seeded exact + properties | Jitter always off |
| Naming | Behavior triple | Method-only / vague names |
| Application tests | Thin + fakes | DB in unit |

### 20.1 Minimum domain unit catalog (MVP)

| ID | Test theme | Package focus |
|----|------------|---------------|
| U-JOB-01 | enqueue accepts → queued | domain-queue |
| U-JOB-02 | duplicate idempotency key same fingerprint → same id | domain-queue |
| U-JOB-03 | duplicate key different fingerprint → conflict | domain-queue |
| U-JOB-04 | claim queued → running with lease owner | domain-worker |
| U-JOB-05 | claim when leased → reject | domain-worker |
| U-JOB-06 | heartbeat extends lease expiry | domain-worker |
| U-JOB-07 | complete → succeeded | domain-queue |
| U-JOB-08 | retryable fail → retrying + nextAttemptAt | domain-retry |
| U-JOB-09 | max attempts → failed/DLQ | domain-retry |
| U-JOB-10 | cancel from queued | domain-queue |
| U-JOB-11 | replay from failed → queued | domain-queue |
| U-JOB-12 | orgA cannot authorize orgB job actions | domain + RBAC |
| U-TEN-01 | query filter requires org+project | PC-07 |
| U-KEY-01 | revoked key predicate denies enqueue | api-keys domain |

This catalog is **necessary but not sufficient**; package CODEOWNERS expand with features.

### 20.2 Anti-patterns (ban list)

| Anti-pattern | Why banned | Replace with |
|--------------|------------|--------------|
| `await delay(500)` in unit | Flake | `clock.advance` |
| Reading `process.env` secretly | Hidden coupling | Explicit config object |
| Shared module-level `let job` | Order dependence | Per-test factory |
| Asserting on error `.message` English only | Brittle i18n | Stable `JOBINN-*` codes |
| Snapshot entire job aggregate | Noisy diffs | Field asserts + state helper |
| Creating jobs without project id | PC-07 footgun | Required builder args |

### 20.3 Relationship to coverage theater

High coverage is a **gate**, not a goal. Prefer:

1. Behavior names and table matrices.
2. Branch coverage on state machines and policy.
3. Avoid tautological getters.

Staff Eng may reject PRs that add meaningless asserts solely to chase the 90% number while leaving retry branches untested.

---

---

## 21. Appendix — Domain invariant catalog (unit-enforced)

| Invariant ID | Statement | Test style |
|--------------|-----------|------------|
| INV-U-01 | Job always belongs to exactly one org + project | Factory + construct rejects missing |
| INV-U-02 | Terminal states are absorbing except explicit replay | Table transitions |
| INV-U-03 | Attempt count monotonic non-decreasing | Property-like loop |
| INV-U-04 | `nextAttemptAt` strictly > now for retrying | FakeClock |
| INV-U-05 | Idempotency fingerprint stable for equivalent bodies | Hash vectors |
| INV-U-06 | Lease owner required while running | Claim tests |
| INV-U-07 | Revoked key cannot authorize enqueue policy | Predicate table |
| INV-U-08 | Cross-tenant action denied before persistence | Policy unit |

These reinforce P2-03 / PC-07 without redefining schema (P3).

---

## 22. Appendix — Example table-driven backoff vectors (documentation)

Illustrative only — Phase 12 encodes exact policy numbers from domain docs:

| attempt | base_ms | factor | seed | jitter_frac | expected_delay_ms |
|---------|---------|--------|------|-------------|-------------------|
| 1 | 1000 | 2 | 42 | 0.1 | <computed in impl> |
| 2 | 1000 | 2 | 42 | 0.1 | <computed> |
| 3 | 1000 | 2 | 42 | 0.1 | <computed> |
| N=max | — | — | — | — | terminal DLQ path |

Reviewers verify tests **name the seed** and **assert exact values** for that seed, plus a separate property: `delay >= base*factor^(attempt-1)*(1-jitter)` and `delay <= base*factor^(attempt-1)*(1+jitter)`.

---

## 23. Appendix — In-memory fake fidelity rules

| Fake | Must simulate | Must NOT simulate |
|------|---------------|-------------------|
| InMemoryJobRepository | Tenant filters, idempotency map, state checks | SQL locking subtleties |
| InMemoryLeaseStore | NX semantics, TTL via FakeClock | Redis cluster failover |
| RecordingEventPublisher | Order append | Network partitions |

When a bug is only reproducible on real Redis/Postgres, add integration — do not overfit the fake to every infra quirk.

---

## 24. Appendix — Parallelism & isolation in unit runners

| Rule | Detail |
|------|--------|
| No shared static mutable clock | Per-test instance |
| No order dependence | Shuffle mode enabled in CI weekly |
| File-level parallel OK | Default |
| Contaminating module cache | Reset config singletons in `afterEach` |

Weekly shuffle failing → treat as flake root-cause within 48h.

---

## 25. Appendix — Mapping errors to unit asserts

Prefer stable codes from P1-06:

- `expect(error.code).toBe("JOBINN-CONFLICT-IDEMPOTENCY")`
- Not `expect(error.message).toMatch(/idempotency/i)` alone

SDK mapper units consume the same codes — shared vocabulary across pyramid layers.

---

## 26. Appendix — Staff Eng acceptance for domain PRs

Checklist excerpt:

- [x] New transitions covered
- [x] FakeClock/SeededRng used
- [x] Factory tenant fields set
- [x] Naming pattern followed
- [x] No adapter imports
- [x] Coverage floor held
- [x] PC-07 negative if query/policy touched

---

---

## 27. Appendix — Worked unit scenarios (narrative)

### 27.1 Idempotency conflict

An application receives two enqueue commands with the same `Idempotency-Key` but different body fingerprints. The domain unit constructs the first job via `JobFactory` and records the fingerprint in an in-memory idempotency map. The second call must raise `JOBINN-CONFLICT-IDEMPOTENCY` without creating a second aggregate. The test name: `Enqueue_withDuplicateIdempotencyKeyDifferentBody_conflicts`. No Postgres is opened. Clock is irrelevant; IdGenerator ensures stable ids for readability.

### 27.2 Lease expiry via FakeClock

A running job holds a lease expiring at `t0+30s`. The test advances FakeClock to `t0+31s` and asserts reclaim eligibility. Wall-clock waiting is forbidden. Integration tests later prove Redis TTL; the unit proves the **policy** of expiry.

### 27.3 PC-07 list filter

`JobQuery_forOrgA_doesNotReturnOrgBJobs` builds two jobs through factories, invokes a pure filter or in-memory repo list with orgA context, and asserts only orgA ids. This does not replace SQL integration but catches missing predicate composition early.

---

## 28. Appendix — Alignment with coverage exemptions

Security-sensitive packages (`auth`, `tenancy`, `billing`) have **no** coverage exemptions (P1-11). Time-boxed exemptions elsewhere require Staff Eng + CODEOWNER, ≤14 days, tracking issue in PR body. Unit playbook authors must not invent local exemption culture.

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Domain unit rules, factories, naming |
