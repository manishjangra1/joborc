# JobOrc Testing Standards

**Document ID:** `01-engineering/11-testing-standards`  
**Phase:** 1 — Engineering Standards  
**Status:** Draft — pending dual sign-off  
**Owner:** Staff Engineer / Engineering Manager  
**Last updated:** 2026-09-09  
**Related:** [`12-git-standards.md`](./12-git-standards.md) · [`13-branch-strategy.md`](./13-branch-strategy.md) · [`14-commit-rules.md`](./14-commit-rules.md) · [`15-review-process.md`](./15-review-process.md) · [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) · [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) · [`../09-testing/`](../09-testing/) · [`../MASTER_PROMPT.md`](../MASTER_PROMPT.md)

---

## 1. Purpose

This document defines **binding testing standards** for JobOrc — the easiest background job platform for developers (`await jobs.enqueue(...)`).

JobOrc’s product trust loop is:

```text
enqueue → persist → claim → execute → retry/observe → complete|fail
```

A single flaky test, non-deterministic clock, or missing contract assertion can ship a regression that silently drops jobs, double-executes handlers, or breaks tenancy isolation. Testing is therefore a **reliability control plane**, not a checkbox.

This standard:

1. Locks a **test pyramid** biased to domain unit tests, with adapter integration, OpenAPI/AsyncAPI contracts, and a thin e2e critical-path suite.
2. Sets **coverage gates** with explicit numbers, tradeoffs, and exemption rules.
3. Requires **deterministic** time, randomness, and I/O seams.
4. Defines naming, fixtures, flake policy, SDK/CLI requirements, and hooks for Phase 10 load/chaos work.
5. Defers mutation testing and full performance/chaos suites to later phases while reserving extension points.

**Documentation only.** No application test harness code is authored here; Phase 9/10/12 implement these contracts.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G11-1 | Make regressions in the enqueue→execute→observe loop detectable before merge | Critical-path e2e + domain unit suites green on every PR |
| G11-2 | Prefer fast feedback (domain units) over expensive e2e sprawl | Median unit suite < 60s locally; CI unit+integration < 10 min P50 |
| G11-3 | Prevent tenancy/auth regressions via mandatory tests | Every PR touching auth/tenancy includes isolation tests; CI gate |
| G11-4 | Keep contracts honest between API, events, SDK, CLI | OpenAPI/AsyncAPI contract suites fail on incompatible changes |
| G11-5 | Eliminate flake as a cultural accept | Zero known-flaky tests in `main`; quarantine SLA ≤ 48h |
| G11-6 | Enable Phase 10 load/chaos without rewriting harnesses | Deterministic clocks, injectable transports, seedable fixtures exist from MVP |

### 2.1 Non-goals

- Full load, soak, chaos, and multi-region failover matrices (Phase 10 — `docs/09-testing/`).
- Product QA scripts for marketing demos.
- Mandating a single test framework forever (frameworks may evolve; principles do not).
- 100% line coverage theater.

---

## 3. Scope

### 3.1 In scope

| Area | Applies to |
|------|------------|
| Unit / domain tests | Queue core, retry engine, scheduling math, idempotency, RBAC predicates, billing meters (when present) |
| Integration / adapter tests | Postgres/Redis adapters, HTTP servers, worker runtime adapters, object storage, email/webhook sinks |
| Contract tests | Public REST OpenAPI, internal AsyncAPI/event schemas, SDK surface vs API, CLI vs API |
| E2E critical paths | Signup→API key→enqueue→worker→dashboard observe→retry (and documented variants) |
| Coverage gates | Per-package and monorepo aggregates |
| Determinism | Clocks, RNG, UUIDs, network, filesystem |
| Naming & fixtures | All first-party packages |
| Flake policy | CI + local |
| SDK & CLI test bars | `packages/sdk*`, `packages/cli` (names illustrative until P1-03) |
| Hooks for Phase 10 | Load/chaos extension points |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Chaos mesh / fault injection catalogs | Phase 10 |
| Synthetic monitoring production probes | Phase 9 DevOps |
| Penetration testing | Phase 10/11 Security |
| Visual regression for design system | Phase 5–6 (cite this doc’s flake + naming rules) |
| Customer-contributed job handler tests | SDK docs guidance only |

### 3.3 Package taxonomy (testing view)

Until `03-folder-structures.md` freezes names, treat these **logical packages** as coverage and ownership units:

| Logical package | Primary test weight |
|-----------------|---------------------|
| `domain/queue` | Unit (heavy) |
| `domain/worker` | Unit (heavy) |
| `domain/retry` | Unit (heavy) |
| `adapters/*` | Integration |
| `api` | Contract + integration + thin e2e |
| `dashboard` | Component unit + critical e2e |
| `sdk` | Unit + contract + publish smoke |
| `cli` | Unit + integration + smoke |
| `docs` | Link/lint only (no coverage gate) |

---

## 4. Requirements

### 4.1 Functional requirements (testing process)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-T-01 | Every mergeable change includes tests at the lowest appropriate pyramid layer | P0 |
| FR-T-02 | Domain logic must be unit-tested without I/O | P0 |
| FR-T-03 | Adapters that touch Postgres/Redis/network must have integration tests | P0 |
| FR-T-04 | Public API and event schemas must have contract tests generated from OpenAPI/AsyncAPI | P0 |
| FR-T-05 | Critical path e2e (enqueue→execute→observe) must run on every PR to `main` or as a required merge queue check | P0 |
| FR-T-06 | Tests must be deterministic given fixed seed/clock | P0 |
| FR-T-07 | Coverage gates must fail CI when below thresholds (§5.3) | P0 |
| FR-T-08 | Flaky tests must be quarantined or fixed within 48 hours; never silenced with retries alone as permanent policy | P0 |
| FR-T-09 | SDK and CLI packages must ship with automated suites meeting §12 | P0 |
| FR-T-10 | Behavior changes require test updates in the same PR | P0 |

### 4.2 Non-functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-T-01 | Unit suite target: < 60s P50 on developer laptop (warm cache) | P1 |
| NFR-T-02 | Required CI checks complete in < 15 minutes P50 for typical PRs | P1 |
| NFR-T-03 | Integration tests use ephemeral containers or isolated schemas; no shared mutable staging DB | P0 |
| NFR-T-04 | Secrets never appear in fixtures; use factories + redaction | P0 |
| NFR-T-05 | Multi-tenant fixtures always set org/project IDs explicitly | P0 |

---

## 5. Architecture

### 5.1 Decision: JobOrc test pyramid (selected)

```text
                 /\
                /  \      E2E critical paths (thin)
               /----\     Contract (OpenAPI / AsyncAPI / SDK)
              /------\    Integration (adapters, DB, Redis, HTTP)
             /--------\   Unit — domain (heavy)
            /----------\
```

| Layer | % of test count (target) | What it proves | Speed |
|-------|--------------------------|----------------|-------|
| Domain unit | 60–70% | Business rules, state machines, retry math, idempotency, RBAC | ms |
| Integration | 15–25% | Adapters honor ports; migrations; transactions; locks | seconds |
| Contract | 5–10% | Wire compatibility across services/SDK/CLI | seconds |
| E2E | 5–10% | Product journey still works | minutes |

**Selected:** Domain-heavy pyramid optimized for a durable jobs platform.

### 5.2 Alternatives considered

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **E2E-heavy** (many Playwright journeys) | High confidence in UI | Slow, flaky, poor failure localization; blocks velocity | Reject |
| **Integration-only** | Realistic | Slow feedback; hard to unit-test retry/backoff edge cases | Reject |
| **Domain-heavy pyramid (selected)** | Fast, precise, maps to Clean Architecture ports | Requires discipline to keep logic out of adapters | **Select** |
| **Contract-first only** | Great for API stability | Misses internal domain bugs | Reject as sole strategy |

### 5.3 Coverage gates (decision)

| Gate | Threshold | Measurement | Enforcement |
|------|-----------|-------------|-------------|
| **Domain packages** (`domain/*`) | **≥ 90%** line + **≥ 85%** branch | Per-package | Hard fail CI |
| **Overall monorepo (excl. generated, stories, e2e harness)** | **≥ 80%** line | Aggregated | Hard fail CI |
| **Adapters** | **≥ 70%** line | Per-package | Hard fail CI |
| **API handlers / controllers** | **≥ 75%** line | Per-package | Hard fail CI |
| **Dashboard UI** | **≥ 70%** statements for business logic modules; presentational may be lower with justification | Package | Soft warn → hard after GA |
| **SDK public surface** | **≥ 85%** line on exported modules | Package | Hard fail |
| **CLI** | **≥ 80%** line on command handlers | Package | Hard fail |

#### Why these numbers

| Choice | Rationale | Tradeoff |
|--------|-----------|----------|
| Domain 90% | Retry/backoff/idempotency/tenancy bugs are catastrophic; domain is pure and cheap to cover | Slightly slower PRs; temptation to test implementation detail — mitigated by behavior-focused naming |
| Overall 80% | Leaves room for thin glue, generated clients, UI chrome without fake tests | Can hide under-tested adapters — mitigated by per-package floors |
| Adapters 70% | Integration tests cover happy + failure paths; full branch coverage of every driver is diminishing returns | Risk of untested error mapping — require explicit tests for error taxonomy mapping |
| Avoid 100% | Encourages tautological tests and blocks pragmatic glue | Some lines untested by design — must be justified in CODEOWNERS review if security-sensitive |

**Exemption policy:** Only Staff Eng + package CODEOWNER may grant time-boxed exemptions (≤ 14 days) recorded in the PR description with a tracking issue. Security-sensitive packages (`auth`, `tenancy`, `billing`) have **no** coverage exemptions.

### 5.4 Mutation testing (deferred, optional)

| Decision | Detail |
|----------|--------|
| Phase 1–MVP | **Not required** |
| Post-GA / Phase 10 | Optional quarterly mutation runs on `domain/retry`, `domain/queue`, `domain/idempotency` |
| Tooling candidates | Stryker (JS/TS), mutants for other languages if added |
| Gate | Informational until mutation score baseline is established; then consider ≥ 60% on named domain packages |

**Tradeoff:** Mutation testing finds weak assertions but is expensive and noisy early. Prefer strong domain tests + contract suites first.

---

## 6. Folder Structure

Illustrative until `03-folder-structures.md` is approved:

```text
packages/
  domain-queue/
    src/
    tests/
      unit/
      fixtures/
  adapter-postgres/
    src/
    tests/
      integration/
  api/
    src/
    tests/
      unit/
      integration/
      contract/          # OpenAPI-driven
  worker/
    tests/
      unit/
      integration/
  sdk-node/
    tests/
      unit/
      contract/
  cli/
    tests/
      unit/
      integration/
e2e/
  critical-path/
    enqueue-execute-observe.spec.ts
  fixtures/
tools/
  test/
    clocks/
    rng/
    factories/
```

**Rules:**

- Colocate unit tests next to package; shared factories live in `tools/test` or `packages/test-kit`.
- Never put production secrets in `fixtures/`.
- Snapshot files must be reviewed; prefer assert-on-structure over giant snapshots for API errors.

**N/A note:** Exact monorepo layout is owned by P1-03; this section is normative for *testing placement principles*.

---

## 7. Component Hierarchy

**N/A for product UI components.** Testing “components” mean **test layers and harnesses**:

```text
TestKit
├── Clock (FakeClock / SystemClock)
├── RNG (SeededRng)
├── IdGenerator (Sequential / UuidV7Fake)
├── Factories (Org, Project, Job, Attempt, ApiKey)
├── TenancyContextBuilder
├── TransportFakes (InMemoryQueue, InMemoryBus)
└── AssertHelpers (assertJobState, assertTenantIsolation)
```

Every domain test constructs dependencies via TestKit ports — never global `Date.now()` or `Math.random()`.

---

## 8. Data Flow

### 8.1 How a PR change is validated

```text
Developer commit
  → pre-commit: format/lint/typecheck (see 12-git-standards)
  → CI: unit (all packages touched + dependents)
  → CI: integration (packages with adapter changes)
  → CI: contract (if OpenAPI/AsyncAPI/SDK surface touched)
  → CI: e2e critical path (always for main; optionally path-filtered for docs-only)
  → Coverage gate
  → Merge queue / required checks
```

### 8.2 Critical path under test

```text
Client/SDK
  → API enqueue (idempotency key)
  → Persist job (durable)
  → Worker claim
  → Execute handler
  → Heartbeat / complete / fail
  → Retry scheduler (if fail)
  → Dashboard/API observe status + attempts
```

Tests must assert **durability before ACK**, **tenant scoping on read**, and **attempt history** visibility.

---

## 9. Mermaid

### 9.1 Test pyramid and ownership

```mermaid
flowchart TB
  subgraph E2E["E2E — critical paths"]
    E1[enqueue→execute→observe]
    E2[retry from dashboard]
    E3[API key revoke blocks enqueue]
  end
  subgraph CONTRACT["Contract"]
    C1[OpenAPI request/response]
    C2[AsyncAPI job events]
    C3[SDK methods ↔ API]
  end
  subgraph INTEG["Integration"]
    I1[Postgres repository]
    I2[Redis / lease adapter]
    I3[HTTP server wiring]
  end
  subgraph UNIT["Domain unit"]
    U1[Job state machine]
    U2[Retry / backoff / jitter]
    U3[Idempotency]
    U4[RBAC predicates]
  end
  E2E --> CONTRACT
  CONTRACT --> INTEG
  INTEG --> UNIT
```

### 9.2 Deterministic test execution

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant Runner as Test Runner
  participant Clock as FakeClock
  participant Dom as Domain Service
  participant Assert as Assertions

  Dev->>Runner: run unit suite seed=42
  Runner->>Clock: install FakeClock(t0)
  Runner->>Dom: enqueue / claim / fail
  Dom->>Clock: now()
  Clock-->>Dom: t0 + configured delta
  Dom-->>Runner: nextAttemptAt
  Runner->>Assert: expect exact timestamp
  Assert-->>Dev: pass (deterministic)
```

### 9.3 Flake handling workflow

```mermaid
stateDiagram-v2
  [*] --> Green
  Green --> Suspect: intermittent fail
  Suspect --> Quarantined: reproduce < 3 runs OR flake label
  Quarantined --> Fixed: root cause + test harden
  Quarantined --> Deleted: obsolete / bad assertion
  Fixed --> Green
  Deleted --> Green
  Quarantined --> Escalated: > 48h open
  Escalated --> Fixed
```

---

## 10. Database

**Testing-specific DB rules** (schema design remains Phase 3):

| Rule | Detail |
|------|--------|
| Integration DB | Ephemeral (Testcontainers / CI service) or transactional rollback per test |
| Migrations | Integration suite applies migrations from scratch on cold start at least once per CI job |
| Tenant data | Factories always set `org_id` / `project_id`; cross-tenant asserts mandatory when queries change |
| No shared staging | Developers must not point integration tests at shared cloud DBs |
| Performance | DB integration tests may use reduced indexes only if documented; prefer production-like |

If a test needs production-sized data, it belongs in Phase 10 load suites — not PR CI.

---

## 11. Interfaces

### 11.1 Required test ports (domain)

| Interface | Responsibility | Production impl | Test impl |
|-----------|----------------|-----------------|-----------|
| `Clock` | Current instant | System | `FakeClock` |
| `Rng` | Random floats/ints | Crypto/system | `SeededRng` |
| `IdGenerator` | Job IDs, attempt IDs | ULID/UUIDv7 | Sequential / fixed |
| `JobRepository` | Persistence port | Postgres adapter | In-memory fake |
| `LeaseStore` | Worker leases | Redis/Postgres | In-memory |
| `EventPublisher` | Domain/integration events | Outbox/bus | Recording fake |

### 11.2 Coverage reporter contract

CI must publish:

| Artifact | Format | Consumer |
|----------|--------|----------|
| Per-package LCOV / cobertura | Standard | Codecov/Datadog/CI summary |
| Diff coverage on PR | Lines changed | Reviewers |
| Gate result JSON | Pass/fail + % | Merge queue |

### 11.3 Contract suite inputs

| Input | Interface |
|-------|-----------|
| OpenAPI document | Frozen artifact from `api` package build |
| AsyncAPI document | Event catalog artifact |
| SDK golden requests | Recorded fixtures versioned with schema |

---

## 12. API Design

**N/A for public product API design** (owned by P1-09 / Phase 4). Testing implications:

| API concern | Test obligation |
|-------------|-----------------|
| Idempotency-Key | Contract + domain unit + e2e replay |
| Error envelope | Contract snapshots / schema asserts |
| Pagination | Contract + integration |
| Versioning | Contract must fail on breaking response shape without version bump |
| Auth | Integration + e2e negative paths |

---

## 13. Events

**N/A for event catalog design** (Phase 2/4). Testing obligations when events exist:

| Requirement | Detail |
|-------------|--------|
| AsyncAPI contract tests | Producer and consumer schemas compatible |
| Outbox integration | Publish-after-commit ordering tested |
| At-least-once | Consumer idempotency tests in domain |
| No PII in event fixtures | Redact payloads in snapshots |

---

## 14. Security

| Control | Testing requirement |
|---------|---------------------|
| Tenancy isolation | Mandatory tests: org A cannot read/update org B jobs |
| API keys | Revoked key rejected; scoped key cannot cross project |
| AuthZ / RBAC | Unit predicates + API integration denial cases |
| Secrets in logs/fixtures | Static scan + test that redaction helpers work |
| Dependency vulnerabilities | CI audit job (Phase 9); not a substitute for tests |
| SSRF / webhook sinks | Integration tests for allowlists when webhooks ship |

Security-sensitive packages: **no coverage exemptions**, **no skipped isolation tests**.

---

## 15. Performance

| Rule | Detail |
|------|--------|
| PR CI | Must stay within NFR-T-02; move heavy suites to nightly |
| Unit purity | Domain tests must not sleep; advance `FakeClock` instead |
| Integration | Prefer parallelization with isolated DBs; avoid global locks |
| Load/chaos | **Phase 10** — see §17 hooks |
| Benchmarks | Optional microbench for retry scheduler; never gate MVP on microbench alone |

---

## 16. Testing

This section is meta: **how we test the testing system**.

| Practice | Requirement |
|----------|-------------|
| CI self-test | Coverage gate fails if reporter misconfigured (canary package) |
| Flake budget | Track flake rate weekly; target < 0.5% of suite runs |
| Required checks | Listed in `13-branch-strategy.md` |
| Mutation (later) | Optional; see §5.4 |
| Docs-only PRs | May skip e2e via path filter **only if** no runtime code/schema changes |

### 16.1 Test naming convention

**Pattern:**

```text
<UnitOfWork>_<Condition>_<ExpectedResult>
```

Examples (good):

- `RetryPolicy_whenMaxAttemptsExceeded_movesJobToDeadLetter`
- `Enqueue_withDuplicateIdempotencyKey_returnsSameJobId`
- `JobQuery_forOrgA_doesNotReturnOrgBJobs`

Examples (bad):

- `test1`
- `works`
- `retryTestFixed`

Describe **behavior**, not method names alone. Prefer Given/When/Then structure in AAA comments when helpful.

### 16.2 Fixtures & factories

| Rule | Detail |
|------|--------|
| Prefer factories over static JSON blobs | Composable, typed, defaults safe |
| Explicit overrides | Tenant IDs, timestamps, attempt counts always set when relevant |
| Builder pattern | `JobFactory.queued().withAttempts(2).build()` |
| Golden files | Allowed for OpenAPI errors; must be human-reviewed |
| Shared mutable fixtures | Banned |

### 16.3 Deterministic time & random

| Concern | Rule |
|---------|------|
| Time | Inject `Clock`; tests use `FakeClock`. Ban `Date.now()` / `new Date()` in domain |
| Delays | `clock.advance(duration)` — never `setTimeout` in unit tests |
| Random / jitter | Seeded RNG; assert ranges or exact values with fixed seed |
| UUIDs | Injectable generator; snapshots use stable IDs |
| Parallelism | Tests must not depend on wall-clock ordering |

### 16.4 No-flake policy

| Severity | Action |
|----------|--------|
| New flake introduced by PR | Block merge until fixed |
| Existing intermittent | Label `flake`, quarantine from required suite, file issue, **fix or delete in ≤ 48h** |
| Retry-in-CI | At most 1 automatic retry for infrastructure failures; **not** a permanent bandage for logic flakes |
| Sleep-based sync | Banned; use polling with fake clock or explicit readiness hooks |
| Order-dependent suites | Banned; each test independent |

### 16.5 SDK test requirements

| Layer | Requirement |
|-------|-------------|
| Unit | Serialization, retry helpers, idempotency header injection |
| Contract | SDK request shapes match OpenAPI; breaking changes fail CI |
| Smoke | Against ephemeral API in CI (or recorded + contract hybrid for PRs; live smoke nightly) |
| Versioning | Semver tests / changelog enforcement for public exports |
| Types | Type tests (`expectTypeOf` / `tsd`) for public TypeScript SDK |

### 16.6 CLI test requirements

| Layer | Requirement |
|-------|-------------|
| Unit | Arg parsing, config resolution, exit codes |
| Integration | CLI → API with fake/ephemeral server |
| Smoke | `joborc jobs list` / enqueue happy path in CI when CLI changes |
| No network by default | Unit tests offline; mark network tests explicitly |
| Golden stdout | Careful — prefer structured asserts; goldens only for help text stability |

### 16.7 E2E critical paths (MVP minimum)

Must exist before GA beta:

1. Enqueue via SDK → worker executes → dashboard/API shows `succeeded`
2. Handler fails → retry schedule → eventually `failed` / dead-letter with attempt history
3. Manual retry from dashboard/API recovers job
4. Revoked API key cannot enqueue
5. Cross-tenant job ID returns 404/403 (not leakage)

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Phase 10 | Load tests (enqueue RPS, claim latency), soak, chaos (kill worker mid-heartbeat), multi-region failover |
| Phase 10 | Synthetic probes in production (SLIs from `14-success-metrics.md`) |
| Post-GA | Mutation testing on domain cores |
| Enterprise | Compliance evidence packs from test artifacts |
| Workflows | Step-level e2e and saga compensation tests when workflows ship |
| Multi-language SDKs | Per-SDK contract matrix |

### 17.1 Phase 10 hooks (must exist from MVP)

Even though load/chaos are Phase 10, MVP harnesses must expose:

| Hook | Purpose |
|------|---------|
| Injectable transports | Swap real queue for fault-injecting transport |
| Clock control in worker | Simulate lease expiry without waiting |
| Seedable scenario runner | Replay “10k jobs, 10% fail” locally later |
| Metrics export in test mode | Assert counters without full APM |
| Kill switches in worker testbed | SIGTERM mid-job for graceful shutdown tests (can start as integration) |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve this doc + coverage numbers | Staff Eng sign-off |
| 2 | `TestKit` ports (`Clock`, `Rng`, `IdGenerator`) specified in architecture | Phase 2 cites this |
| 3 | Domain unit harness + factories | Before first domain package implementation |
| 4 | Integration Testcontainers pattern | Before first adapter merge |
| 5 | OpenAPI/AsyncAPI contract pipeline | Before public API freeze |
| 6 | E2E critical path suite | Before private beta |
| 7 | Coverage gates in CI | Before `main` protection fully enforced |
| 8 | SDK/CLI suites | With Phase 7–8 docs/impl |
| 9 | Phase 10 load/chaos | After DevOps baselines |

**Phase gate:** No implementation PRs until Phase 12 prompts cite approved docs (`15-review-process.md`).

---

## 19. Review Checklist

- [x] Pyramid weights match §5.1; no e2e-heavy proposals without RFC
- [x] Coverage gates: domain ≥ 90%, overall ≥ 80%, adapters ≥ 70% understood and accepted
- [x] Deterministic clock/RNG requirements accepted for domain packages
- [x] Naming + factory rules accepted
- [x] Flake quarantine ≤ 48h SLA accepted
- [x] SDK and CLI test bars accepted
- [x] Phase 10 hooks listed; load/chaos not mistakenly required for MVP CI
- [x] Mutation testing deferred with optional later path
- [x] Security isolation tests mandatory for tenancy/auth
- [x] Alternatives/tradeoffs recorded for pyramid and coverage
- [x] Cross-links to git, branch, commit, review standards present
- [x] Product MVP critical path covered by e2e list

---

## 20. Decisions summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Pyramid | Domain-heavy | E2E-heavy, integration-only |
| Domain coverage | 90% line / 85% branch | 100%, or “no gates” |
| Overall coverage | 80% line | 60% (too weak), 95% (theater) |
| Flakes | Quarantine + 48h fix | Infinite CI retries |
| Mutation | Optional later | Mandatory for MVP |
| Load/chaos | Phase 10 with MVP hooks | Full chaos in Phase 1 |

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 1 draft |
