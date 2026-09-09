# P10-01 — Test Strategy & Pyramid Ownership

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-01` |
| **Phase** | 10 — Testing |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Staff Engineer / QA Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), [`JOBINN-P1-04`](../01-engineering/04-architecture-rules.md), [`JOBINN-P1-05`](../01-engineering/05-dependency-rules.md), Phase 0 **PC-01 / PC-07**, [`JOBINN-P2-03`](../02-architecture/03-data-plane.md), [`JOBINN-P4-00`](../04-backend/00-index.md), [`JOBINN-P7-09`](../06-sdk/09-testing.md), [`JOBINN-P8-12`](../07-cli/12-ux-ci-testing.md) |
| **Blocks** | All other Wave A testing playbooks; Phase 12 test placement prompts |
| **Rule** | **Documentation only.** Placement matrices and ownership — no test source trees. |

---

## 1. Purpose

This document **deepens** the Jobinn test pyramid defined in [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md) §5.1. It answers the Staff-level questions implementers actually fight over:

1. **What belongs where** — domain unit vs application unit vs adapter integration vs contract vs e2e?
2. **Who owns** each layer’s health, flake SLA, and coverage floor?
3. **When** is an e2e allowed vs required vs banned as a substitute for a cheaper test?
4. **How** Clean Architecture ports (`JOBINN-P1-04`, `JOBINN-P1-05`) map onto test seams so logic never “accidentally” lives only in adapters?

Jobinn’s product trust loop — **enqueue → execute → observe** (P0 MVP) — fails loudly when teams compensate for missing domain tests with Playwright sprawl, or when adapter authors skip integration because “the e2e covers it.” This playbook makes pyramid discipline **operational**.

It cites, does not renegotiate: domain ≥90% / overall ≥80% / adapters ≥70%; flake ≤48h; FakeClock / SeededRng; PC-07 isolation on every new path.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| PYR-G1 | Codify target % mix: unit 60–70 / integration 15–25 / contract 5–10 / e2e 5–10 | Quarterly audit |
| PYR-G2 | Publish ownership RACI for each layer | CODEOWNERS + this matrix |
| PYR-G3 | Define “belongs where” decision tree for new behavior | §8 flowchart |
| PYR-G4 | Map P4 / P7 / P8 / dashboard surfaces to layers | §11 matrices |
| PYR-G5 | Prevent e2e-as-unit antipattern via explicit bans | Review checklist |
| PYR-G6 | Preserve Clean Architecture: domain tests never import adapters | Boundary lint plan |
| PYR-G7 | Align CI job classes with pyramid layers | Path filters |

### 2.1 Non-goals

- Rewriting coverage numbers (P1-11 owns them).
- Specifying Testcontainers image pins (see [`03-integration-testing.md`](./03-integration-testing.md)).
- Listing every Playwright journey (see [`05-e2e-testing.md`](./05-e2e-testing.md)).
- Load/chaos placement (Wave B/C).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Pyramid weights & rationale | Binding citation of P1-11 + operational guidance |
| Layer definitions | Unit (domain/application), integration, contract, e2e |
| Ownership RACI | Write / review / flake / gate |
| Placement decision tree | New feature → test layer |
| Surface matrices | Queue, worker, scheduler, auth, SDK, CLI, dashboard |
| Anti-patterns | Sleep sync, shared DB, snapshot abuse, e2e substitution |
| CI mapping | Which jobs run when |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Factory API details | [`02-unit-testing.md`](./02-unit-testing.md), [`06-test-data-environments.md`](./06-test-data-environments.md) |
| OpenAPI consumer-driven mechanics | [`04-contract-testing.md`](./04-contract-testing.md) |
| Playwright env topology | [`05-e2e-testing.md`](./05-e2e-testing.md) |

### 3.3 Documentation-only constraint

Folder trees and package names are **illustrative** until P1-03 freezes them. Principles are normative.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| PYR-R01 | New domain rules ship with domain unit tests in the same PR | P0 | P1-11 FR-T-01/02 |
| PYR-R02 | Adapter I/O paths ship with integration tests | P0 | P1-11 FR-T-03 |
| PYR-R03 | Public HTTP/event/SDK/CLI shape changes ship with contracts | P0 | P1-11 FR-T-04 |
| PYR-R04 | Critical-path regressions caught by thin e2e on merge | P0 | P0 MVP, P1-11 FR-T-05 |
| PYR-R05 | E2E must not be the *only* test for retry math, idempotency, or RBAC | P0 | This ADR |
| PYR-R06 | Domain packages must not import adapter packages in tests | P0 | P1-05 |
| PYR-R07 | PC-07 negatives exist at the lowest layer that can express them | P0 | PC-07 |
| PYR-R08 | Flake ownership follows layer owner; SLA ≤48h | P0 | P1-11 |
| PYR-R09 | Coverage floors enforced per layer package type | P0 | P1-11 §5.3 |
| PYR-R10 | Behavior changes update tests in the same PR | P0 | P1-11 FR-T-10 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| PYR-NFR-01 | Median unit suite | < 60s local |
| PYR-NFR-02 | Unit+integration CI | < 10 min P50 |
| PYR-NFR-03 | Full required PR checks | < 15 min P50 |
| PYR-NFR-04 | E2E critical path wall clock | Prefer < 8 min P50; escalate if growing |

---

## 5. Architecture

### 5.1 Binding pyramid (selected in P1-11)

```text
                 /\
                /  \      E2E critical paths (thin)     5–10%
               /----\     Contract (OpenAPI/AsyncAPI/SDK) 5–10%
              /------\    Integration (adapters, DB, Redis) 15–25%
             /--------\   Unit — domain (+ thin application) 60–70%
            /----------\
```

**Selected rationale (restated):** Durable jobs platforms have catastrophic failure modes in pure logic (retry, lease expiry math, idempotency fingerprints, tenancy predicates). Those modes are cheapest and most precise at the domain unit layer. E2E proves wiring and product journey only.

### 5.2 Decision: domain unit vs application unit

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Only domain units; application untested** | Pure | Misses use-case orchestration bugs | Reject |
| **B. Fat application tests with real DB** | Realistic | Slow; becomes shadow integration | Reject |
| **C. Domain heavy + thin application units with fakes** | Fast orchestration checks | Requires DI discipline | **Select** |

**Application unit** = use-case / interactor tests with in-memory ports. They assert transaction boundaries *logically* (e.g., outbox recorded with job) without Postgres. **Integration** proves the Postgres adapter + transaction manager actually commit atomically.

### 5.3 Decision: where PC-07 lives

| Layer | PC-07 test form |
|-------|-----------------|
| Domain / application unit | Predicate helpers: query filter builder rejects missing org/project; policy denies cross-tenant |
| Integration | Real SQL with two orgs; assert empty result / 404 mapping |
| Contract | Error envelope for missing scope; no leakage fields |
| E2E | Org A session cannot open Org B job detail URL |

**Selected:** All layers. Skipping any layer is a review defect for tenancy-touching PRs.

### 5.4 Decision: SDK and CLI on the pyramid

Per P7-09 and P8-12:

| Package | Unit | Contract | Integration | E2E |
|---------|------|----------|-------------|-----|
| SDK | Serialization, transport retry, error map | OpenAPI request shapes | Mock HTTP server only in CI | Optional smoke nightly against staging |
| CLI | Arg parse, exit codes, printers | JSON schema / golden help | Fake API / recorded | Smoke when CLI changes |

**Banned:** SDK/CLI CI calling production tenants (P7-09 FR-TST-01).

### 5.5 Alternatives considered for overall strategy

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| E2E-heavy | High demo confidence | Flake, slow, poor localization | Reject (P1-11) |
| Integration-only | Realistic | Cannot exhaust retry edge cases | Reject |
| Contract-first only | API stability | Misses domain bugs | Reject as sole |
| Domain-heavy pyramid | Fast, precise, CA-aligned | Needs discipline | **Select** |

---

## 6. Folder Structure

Illustrative placement principles:

```text
packages/
  domain-queue/
    src/
    tests/unit/                 # heavy — state machine, idempotency
  application-queue/
    tests/unit/                 # thin — use-cases + fakes
  adapter-postgres-queue/
    tests/integration/          # Testcontainers
  adapter-redis-lease/
    tests/integration/
  api/
    tests/unit/                 # controller mapping only (thin)
    tests/integration/          # HTTP + DB
    tests/contract/             # OpenAPI
  apps/dashboard/
    tests/unit/                 # presentational + hooks with MSW
  packages/sdk-node/
    tests/unit/
    tests/contract/
  packages/cli/
    tests/unit/
    tests/integration/
e2e/
  critical-path/                # thin — P0 journey only
  fixtures/                     # e2e-only seeds; prefer shared factories
tools/test/
  clocks/
  rng/
  factories/
```

**Rules:**

1. Colocate unit tests with the package under test.
2. Shared factories live in `tools/test` / `packages/test-kit` — not copied JSON per package.
3. Never place domain tests under `e2e/`.
4. Snapshot goldens for API errors live under `tests/contract/` and require human review.

---

## 7. Component Hierarchy

```text
Test Strategy Program
├── Layer Policies
│   ├── DomainUnitPolicy
│   ├── ApplicationUnitPolicy
│   ├── IntegrationPolicy
│   ├── ContractPolicy
│   └── E2EPolicy
├── Ownership
│   ├── CODEOWNERS mapping
│   ├── FlakeOnCall (per layer)
│   └── GateOwners (coverage / merge)
└── Seams (TestKit)
    ├── Clock / Rng / IdGenerator
    ├── InMemory repositories & leases
    ├── Recording EventPublisher
    └── TenancyContextBuilder
```

Every domain test constructs dependencies via TestKit ports — never global `Date.now()` or `Math.random()` (P1-11 §7, §16.3).

---

## 8. Data Flow

### 8.1 “Belongs where” decision tree

```text
New behavior proposed
  ├─ Pure rule / state transition / math / policy?
  │    → Domain unit (mandatory)
  ├─ Use-case orchestration across ports?
  │    → Application unit with fakes (mandatory) + maybe integration if TX semantics critical
  ├─ SQL / Redis / HTTP driver / filesystem / S3?
  │    → Integration (mandatory)
  ├─ Wire shape (REST, event, SDK method, CLI JSON)?
  │    → Contract (mandatory)
  └─ Product journey spanning UI/API/worker?
       → E2E only if on critical-path list OR release smoke; else prefer lower layers
```

### 8.2 Anti-substitution rule

If a reviewer asks “why no unit test?” and the answer is “e2e covers it,” the PR **fails** review for retry, idempotency, tenancy, lease, and billing meter logic.

### 8.3 PR validation flow (layer-aware)

```text
Changed files
  → classify package type (domain / adapter / api / sdk / cli / dashboard / docs)
  → select CI jobs
  → run lowest layers first (fail fast)
  → contracts if surface touched
  → e2e if runtime path touched
  → coverage gate by package type
```

---

## 9. Mermaid

### 9.1 Pyramid ownership

```mermaid
flowchart TB
  subgraph E2E["E2E — QA Architect + FE + BE"]
    E1[enqueue→execute→observe]
    E2[retry from dashboard]
    E3[revoke API key]
    E4[PC-07 cross-tenant UI]
  end
  subgraph CTR["Contract — API + DX"]
    C1[OpenAPI]
    C2[AsyncAPI]
    C3[SDK ↔ API]
    C4[CLI ↔ API]
  end
  subgraph INT["Integration — Adapter CODEOWNERS"]
    I1[Postgres]
    I2[Redis lease]
    I3[HTTP server]
    I4[Outbox relay sync]
  end
  subgraph UNIT["Unit — Domain CODEOWNERS"]
    U1[Job lifecycle FSM]
    U2[Retry backoff jitter]
    U3[Idempotency]
    U4[RBAC / PC-07 predicates]
  end
  E2E --> CTR --> INT --> UNIT
```

### 9.2 Placement sequence for a new retry rule

```mermaid
sequenceDiagram
  participant Eng as Engineer
  participant Dom as Domain unit
  participant App as Application unit
  participant Int as Integration
  participant E2E as Critical e2e

  Eng->>Dom: assert nextAttemptAt with FakeClock + SeededRng
  Eng->>App: fail use-case records attempt + schedules retry via ports
  Eng->>Int: Postgres attempt row + Redis ready score
  Eng->>E2E: only if observe path / dashboard copy changes
```

### 9.3 RACI overview

```mermaid
flowchart LR
  D[Domain owner] -->|writes| U[Unit tests]
  A[Adapter owner] -->|writes| I[Integration]
  API[API owner] -->|writes| C[Contracts]
  QA[QA Architect] -->|owns| E[E2E suite health]
  PL[Platform Eng] -->|owns| G[Coverage gates CI]
```

---

## 10. Database

Pyramid implications for DB testing:

| Concern | Layer | Rule |
|---------|-------|------|
| Schema correctness | Integration | Migrations from scratch |
| Query tenancy predicates | Integration + domain predicate unit | Both |
| Transaction + outbox atomicity | Integration | Sync relay in-test (no background flake) |
| Large datasets | Not PR pyramid | Wave B load |
| Shared staging DB | **Banned** for automated layers | P1-11 NFR-T-03 |

Domain unit tests **must not** open Postgres connections. If a “unit” test needs SQL, it is misclassified — move to integration.

---

## 11. Interfaces

### 11.1 Layer policy interface (documentation contract)

Each layer policy exposes:

| Field | Meaning |
|-------|---------|
| `allowed_dependencies` | What the SUT may import |
| `forbidden_dependencies` | e.g., domain → `pg`, `ioredis` |
| `max_runtime_guidance` | Soft budgets |
| `coverage_floor` | From P1-11 |
| `flake_owner` | Role |
| `required_on` | Path filters / always |

### 11.2 Surface × layer matrix (MVP)

| Surface (P4 / product) | Domain unit | App unit | Integration | Contract | E2E |
|------------------------|-------------|----------|-------------|----------|-----|
| Queue service | Heavy FSM, idempotency | Enqueue/cancel/replay use-cases | PG + Redis | OpenAPI jobs/queues | Critical path |
| Worker runtime | Lease/heartbeat rules | Claim/complete orchestration | Redis + HTTP delivery adapter | Worker API | Critical path |
| Scheduler | Tick/backoff math (when enabled) | Fire→enqueue ACL | PG schedules | OpenAPI schedules (Growth) | Deferred MVP if feature deferred |
| Workflow engine | Pure reducer (allowed MVP) | Disabled writer gates | Growth tagged | Growth | Growth |
| Auth / API keys | RBAC predicates | Session/key use-cases | PG | OpenAPI keys | Revoke e2e |
| Organizations | Membership rules | Invite flows | PG | OpenAPI orgs | Signup subset |
| SDK (P7) | Helpers only | N/A server | Mock HTTP | OpenAPI consumer | Nightly smoke |
| CLI (P8) | Parse/exit | N/A | Fake API | JSON goldens | Smoke on change |
| Dashboard | Pure UI utils | Hook logic + MSW | BFF integration optional | N/A OpenAPI via BFF | Playwright critical |

### 11.3 Job lifecycle mapping (P2-03)

| Lifecycle concern | Primary layer | Secondary |
|-------------------|---------------|-----------|
| State transitions queued→running→succeeded/failed/retrying/cancelled | Domain unit | E2E observe |
| Persist-before-ACK | Integration | E2E crash injection later (chaos) |
| Lease exclusivity | Domain + Redis integration | Chaos Wave C |
| Retry backoff + jitter | Domain unit (FakeClock/SeededRng) | E2E one happy retry |
| DLQ terminal | Domain + integration | E2E attempt history |
| Manual replay | Application + contract + e2e | — |

---

## 12. API Design

**N/A for product API.** Harness-facing “strategy APIs”:

| API | Purpose |
|-----|---------|
| `classifyChange(paths) → JobSet` | CI selects pyramid jobs |
| `assertLayerBudget(suiteStats)` | Quarterly pyramid drift report |
| `requireLowerLayer(evidence)` | Review bot: e2e-only PRs for domain logic blocked |

---

## 13. Events

Event testing placement:

| Concern | Layer |
|---------|-------|
| Event payload schema | Contract (AsyncAPI) |
| Outbox write with aggregate | Application unit (recording fake) + integration (real outbox table) |
| Consumer idempotency | Domain unit |
| Relay publish-after-commit | Integration; **run relay synchronously in test** to avoid flake |

Background relays in CI are a leading flake cause — banned as the default (P1-11 guidance restated).

---

## 14. Security

| Control | Pyramid placement |
|---------|-------------------|
| PC-07 isolation | All layers (§5.3) |
| Secret redaction helpers | Unit |
| AuthZ denial | Domain predicates + API integration + e2e |
| No coverage exemption | auth / tenancy / billing packages |
| Dependency audit | CI job (P9) — not a pyramid layer substitute |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Prefer moving tests **down** the pyramid when CI slows | Fix root cause, don’t only shard e2e |
| Domain tests never sleep | `clock.advance` |
| Integration parallelization | Isolated schemas/containers |
| E2e count growth | Requires QA Architect approval if >10% of suite count |

**Decision — drift control:**

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| No e2e cap | Freedom | Sprawl | Reject |
| Hard cap N scenarios | Simple | Arbitrary | Reject |
| Soft cap: e2e ≤10% count + required approval to add | Balanced | Process overhead | **Select** |

---

## 16. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Quarterly pyramid audit | Count + runtime per layer vs targets |
| Boundary lint | Domain packages cannot import adapters (tests included) |
| Example PR templates | Checklist: which layers updated |
| Flake taxonomy | Infra vs logic; only infra may use single CI retry |

### 16.1 Naming (cross-link)

Pattern from P1-11: `<UnitOfWork>_<Condition>_<ExpectedResult>`. Deep rules in [`02-unit-testing.md`](./02-unit-testing.md).

### 16.2 Ownership RACI

| Activity | Domain owner | Adapter owner | API/DX | QA Architect | Platform Eng |
|----------|--------------|---------------|--------|--------------|--------------|
| Write unit | R | C | C | I | I |
| Write integration | C | R | C | I | C |
| Write contract | C | C | R | C | I |
| Write e2e | C | C | C | R | C |
| Flake ≤48h | R (unit) | R (integ) | R (contract) | R (e2e) | C |
| Coverage gate config | C | C | C | C | R |
| Pyramid policy change | C | C | C | R | C |

R=Responsible, A implied Staff Eng for policy, C=Consulted, I=Informed.

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Wave B | Load suites as a **sibling** of pyramid — not a fifth pyramid layer in PR CI |
| Wave C | Chaos as scheduled; uses MVP injectable transports |
| Mutation testing | Optional on domain cores post-GA (P1-11 §5.4) |
| Multi-language SDK matrix | Expand contract row per language wave (P7-14) |
| Workflow Growth | Add reducer-heavy unit; tagged integration |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve this pyramid ownership doc | Staff Eng + QA Architect |
| 2 | CODEOWNERS reflect RACI | Before Phase 12 packages |
| 3 | Boundary lint rules documented for Phase 12 | With first domain package |
| 4 | CI job class names match layers | P9-04 cite this |
| 5 | Quarterly audit dashboard | After first month of CI |
| 6 | Child docs 02–06 follow placement rules | Wave A complete |

---

## 19. Review Checklist

- [x] Pyramid weights match P1-11 (60–70 / 15–25 / 5–10 / 5–10)
- [x] Domain ≥90 / overall ≥80 / adapters ≥70 restated as citations
- [x] Placement decision tree accepted
- [x] E2E-as-unit substitution banned for core logic
- [x] PC-07 multi-layer requirement accepted
- [x] P4 / P7 / P8 / dashboard matrices present
- [x] P2-03 lifecycle mapped to layers
- [x] RACI and flake ownership ≤48h clear
- [x] Clean Architecture boundary (domain tests no adapter I/O) stated
- [x] Decisions include alternatives and tradeoffs
- [x] No application test code trees authored
- [x] Cross-links to 00-index, P1-11, P4-00, P7-09, P8-12 valid

---

## 20. Decisions Summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Strategy | Domain-heavy pyramid | E2E-heavy / integration-only |
| Application tests | Thin units with fakes | Skip or always hit DB |
| PC-07 | All layers | E2E-only tenancy |
| E2e growth | Soft ≤10% + approval | Unlimited sprawl |
| SDK/CLI CI | Mocks/fixtures | Live prod |

### 20.1 Worked examples (belongs where)

**Example A — change exponential backoff base**

- Domain unit: table-driven `nextAttemptAt` with FakeClock + fixed SeededRng.
- Application unit: fail path schedules retry using policy port.
- Integration: optional if persistence of `next_run_at` column mapping changes.
- Contract: only if API exposes retry policy fields.
- E2E: **not required** for math-only change.

**Example B — add `POST /v1/jobs/{id}/replay`**

- Domain/application: replay eligibility rules.
- Integration: HTTP + DB state transition.
- Contract: OpenAPI + Problem+JSON.
- SDK/CLI contracts: method/flag added.
- E2E: dashboard Retry button → succeeded (on critical list).

**Example C — fix Redis ZSET score encoding**

- Domain: if pure score function exists, unit it.
- Integration: **mandatory** Redis testcontainer.
- E2E: insufficient alone (poor localization).

**Example D — dashboard column rename**

- Component unit / Playwright assertion update.
- No domain tests unless status enum mapping changed.

---

## 21. Appendix — CI job class names (normative labels)

| Label | Layer | Default trigger |
|-------|-------|-----------------|
| `test-unit` | Unit | Always on code PRs |
| `test-integration` | Integration | Adapters, migrations, api wiring |
| `test-contract` | Contract | OpenAPI, AsyncAPI, sdk, cli |
| `test-e2e-critical` | E2E | Runtime/schema/api/sdk/cli/dashboard |
| `test-nightly` | Mixed heavy | Schedule — not merge-blocking unless promoted |

Path filters are specified in P9-04 citing these labels; Phase 10 owns the **semantics**, DevOps owns the **YAML**.

---

---

## 21. Appendix — Reviewer playbook (what to demand)

When reviewing a PR that claims “tests added,” ask:

1. **Lowest layer?** If only e2e/API smoke covers retry or tenancy math, request domain/integration units.
2. **Determinism?** Any `sleep`, wall-clock `Date`, or unseeded jitter in domain packages?
3. **PC-07?** New read/write path → show the negative test link.
4. **Ownership?** Flake label assignee set to layer RACI owner?
5. **Coverage?** Domain package still ≥90/85? Adapter ≥70? Do not accept “overall still 80” if domain dropped.
6. **Contracts?** OpenAPI/SDK/CLI surface touched without contract job?
7. **Pyramid drift?** Adding e2e — is it on the critical list or approved exception?

### 21.1 Merge comment templates (documentation)

**Approve with note:** “Domain units cover FSM; integration covers PG predicate; e2e not required for math-only.”

**Request changes:** “Please add `JobQuery_forOrgA_doesNotReturnOrgBJobs` (or integration equivalent). E2E-05 is not sufficient alone for this SQL change.”

---

## 22. Appendix — Package taxonomy depth (logical)

| Logical package | Unit weight | Integration | Contract | E2E role |
|-----------------|-------------|-------------|----------|---------|
| `domain/queue` | Very high | None | None | Indirect |
| `domain/retry` | Very high | None | None | Indirect |
| `domain/worker` | High | None | None | Indirect |
| `application/queue` | Medium | Optional TX | None | Indirect |
| `adapter-postgres-*` | Low (mappers) | High | None | Indirect |
| `adapter-redis-*` | Low | High | None | Indirect |
| `api` controllers | Thin map tests | HTTP+DB | OpenAPI | Critical path |
| `dashboard` | Component/hooks | BFF optional | N/A | Playwright thin |
| `sdk-*` | Helpers | Mock HTTP | OpenAPI consumer | Nightly smoke |
| `cli` | Parse/exit | Fake API | JSON goldens | Path-filtered smoke |

This taxonomy is the testing view of Clean Architecture packages (P1-03/P1-05). Names illustrative until folder standards freeze.

---

## 23. Appendix — CI path-filter semantics

| Changed paths (illustrative) | Jobs |
|------------------------------|------|
| `docs/**` only | lint/docs; skip e2e |
| `packages/domain-*/**` | `test-unit` + coverage domain |
| `packages/adapter-*/**` | `test-unit` + `test-integration` |
| `openapi/**` or `packages/api/openapi/**` | `test-contract` + provider |
| `packages/sdk-*/**` | unit + contract; e2e if worker client semantics change |
| `packages/cli/**` | unit + contract/golden + CLI smoke |
| `apps/dashboard/**` | unit + `test-e2e-critical` playwright subset |
| `packages/api/**` + worker | unit + integration + contract + e2e |

Platform Eng implements filters in P9-04 citing these semantics; changing semantics requires P10-01 revision.

---

## 24. Appendix — Failure localization expectations

| Layer failure | Expected debugging time | Typical root cause class |
|---------------|-------------------------|--------------------------|
| Domain unit | Minutes | Rule bug |
| Application unit | Minutes–tens | Orchestration / forgotten outbox |
| Integration | Tens of minutes | SQL, migrations, Redis encoding |
| Contract | Minutes | Shape drift |
| E2E | Hours possible | Env, selector, timing, wiring |

Therefore: **never** skip lower layers to “save time” — it shifts cost to e2e firefighting.

---

## 25. Appendix — Alignment with P0 MVP cut line

MVP **MUST** verification (merge-blocking):

- Enqueue persist-before-ACK (integration + e2e)
- Worker claim/execute/complete (integration + e2e)
- Observe status + attempts (API e2e + Playwright)
- Retry + DLQ (domain + one e2e)
- Manual replay (contract + e2e)
- API key revoke (integration + e2e)
- PC-07 isolation (all layers)

MVP **WON’T** verification (do not block on):

- Workflow saga e2e
- Multi-region
- Cron scheduler product journeys (if deferred in P0)
- Full billing automation

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Pyramid ownership & placement deep-dive |
