# P10-00 — Phase 10 Testing Index & Catalog

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P10-00` |
| **Phase** | 10 — Testing |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Staff Engineer / QA Architect |
| **Last updated** | 2026-09-09 |
| **Quality bar** | Stripe reliability rigor · Temporal durability empathy · Playwright discipline · Pact/OpenAPI contract honesty |
| **Depends on** | [`JOBORC-P1-11`](../01-engineering/11-testing-standards.md), Phase 0 [`10-mvp-scope.md`](../00-product/10-mvp-scope.md) (enqueue→execute→observe), Phase 0 **PC-07**, [`JOBORC-P2-03`](../02-architecture/03-data-plane.md) job lifecycle, [`JOBORC-P4-00`](../04-backend/00-index.md), [`JOBORC-P7-00`](../06-sdk/00-index.md) / [`JOBORC-P7-09`](../06-sdk/09-testing.md), [`JOBORC-P8-12`](../07-cli/12-ux-ci-testing.md), [`JOBORC-P9-01`](../08-devops/01-environments.md), [`JOBORC-P9-04`](../08-devops/04-cicd.md) |
| **Blocks** | Phase 12 test harness scaffolds; merge/release quality gates |
| **Rule** | **Documentation only.** Test plans, matrices, fixture strategies, harness APIs as contracts — **no application test code trees** authored in this phase. |

---

## 1. Purpose

This index is the **catalog of truth** for JobOrc Phase 10 Testing. It freezes how the organization proves that the product trust loop remains intact:

```text
enqueue → persist → claim → execute → retry/observe → complete|fail
```

Phase 1 already locked binding standards in [`JOBORC-P1-11`](../01-engineering/11-testing-standards.md): domain-heavy pyramid, coverage floors (**domain ≥ 90%**, **overall ≥ 80%**, **adapters ≥ 70%**), flake quarantine **≤ 48h**, and **deterministic clock/RNG**. Phase 10 does not redefine those laws. It **operationalizes** them across P4 services, P7 SDK, P8 CLI, P2 job lifecycle, dashboard e2e, and PC-07 tenancy isolation — with quality gates, reading order, ownership, and exit criteria that Phase 12 prompts and CI must cite.

Without this catalog, implementers invent e2e-heavy suites, share mutable staging databases, skip cross-tenant negatives, or treat coverage theater as reliability. Phase 10 is the anti-fragmentation layer for **verification**.

**Documentation-only constraint:** Matrices, harness interfaces, Mermaid flows, and folder *principles* are contracts. No Vitest/Playwright/Testcontainers source trees until Phase 12 cites these docs.

Authorization date: **2026-09-09**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P10-G1 | Catalog every Phase 10 testing doc with ownership and exit criteria | This index + linked docs |
| P10-G2 | Preserve P1-11 pyramid and coverage gates without reinterpretation | Traceability table §8 |
| P10-G3 | Make P0 MVP critical path (enqueue→execute→observe) the e2e north star | Required suite list in [`05-e2e-testing.md`](./05-e2e-testing.md) |
| P10-G4 | Bind tests to P4 services, P7 SDK, P8 CLI, P2 lifecycle, PC-07 | Per-surface matrices |
| P10-G5 | Define merge/release quality gates and flake SLA | §9 gates |
| P10-G6 | Separate PR CI (fast) from nightly/load/chaos | Path filters + job classes |
| P10-G7 | Unblock Phase 12 test scaffolding with reviewable checklists | Exit criteria green |
| P10-G8 | Reliability wave (07–13) authorized; enterprise threat models remain Phase 11 | §3.2–3.3 |

### 2.1 Non-goals

- Authoring application test packages or CI YAML as source of truth (Phase 12 / P9 cite these specs).
- Redefining OpenAPI paths, domain state machines, or SDK verbs (owned by Phases 2–8).
- Mandating 100% line coverage or e2e-heavy culture (rejected in P1-11).
- Production penetration testing playbooks (later Phase 10/11 security wave).

---

## 3. Scope

### 3.1 In scope (this authorization wave)

| Area | Deliverable | Path |
|------|-------------|------|
| Phase catalog & exit criteria | This document | `00-index.md` |
| Pyramid ownership | Deepened strategy | `01-test-strategy-pyramid.md` |
| Domain unit testing | Rules, factories, naming | `02-unit-testing.md` |
| Integration / adapters | Postgres/Redis testcontainers | `03-integration-testing.md` |
| Contract testing | OpenAPI/AsyncAPI, SDK/CLI | `04-contract-testing.md` |
| E2E critical paths | Playwright + API e2e | `05-e2e-testing.md` |
| Test data & environments | Fixtures, seeds, isolation | `06-test-data-environments.md` |

### 3.2 Reliability / security / cross-surface wave (authorized 2026-09-09)

| Area | Deliverable | Path |
|------|-------------|------|
| Load / soak | k6 primary, enqueue RPS, worker lag | [`07-load-testing.md`](./07-load-testing.md) |
| Chaos | Pod kill, Redis flap, PG failover, lease storms | [`08-chaos-testing.md`](./08-chaos-testing.md) |
| Security testing | Tenancy/authz/secrets/SAST (not full threat models) | [`09-security-testing.md`](./09-security-testing.md) |
| Performance benches | p99 enqueue / claim budgets | [`10-performance-benchmarking.md`](./10-performance-benchmarking.md) |
| SLO / error budget | Verification + burn simulations | [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md) |
| Flake & gates | Quarantine SLA + merge/release matrix | [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md) |
| Cross-surface matrix | SDK · CLI · Dashboard map | [`13-sdk-cli-dashboard-test-matrix.md`](./13-sdk-cli-dashboard-test-matrix.md) |

### 3.3 Still deferred

| Topic | Why deferred |
|-------|--------------|
| Full enterprise threat models / pentest SoWs | Phase 11 / `docs/10-security/` |
| Multi-region failover e2e | MVP single-region (P2-15) |
| Workflow saga e2e | Workflow writers Growth-only (P4) |

### 3.4 Surfaces under test (binding citations)

| Surface | Citation | Test emphasis |
|---------|----------|---------------|
| MVP critical path | P0 [`10-mvp-scope.md`](../00-product/10-mvp-scope.md) | E2E + contracts |
| Job lifecycle | [`JOBORC-P2-03`](../02-architecture/03-data-plane.md) | Unit state machine + integration + e2e |
| Backend services | [`JOBORC-P4-00`](../04-backend/00-index.md) | Per-service unit/integration/contract |
| SDK | [`JOBORC-P7-09`](../06-sdk/09-testing.md) | Unit + OpenAPI contract; no live prod |
| CLI | [`JOBORC-P8-12`](../07-cli/12-ux-ci-testing.md) | Unit + fake API + smoke |
| Tenancy | Phase 0 **PC-07** | Mandatory cross-tenant negatives |
| Environments | [`JOBORC-P9-01`](../08-devops/01-environments.md) | Ephemeral / no shared mutable DB |

---

## 4. Requirements

### 4.1 Functional (documentation & process)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P10-00-01 | Every major doc includes mandatory sections from [`../README.md`](../README.md) Document Template | P0 |
| FR-P10-00-02 | Every decision includes alternatives + tradeoffs + selected rationale | P0 |
| FR-P10-00-03 | Cite P1-11 pyramid, coverage gates, flake ≤48h, deterministic clock/RNG | P0 |
| FR-P10-00-04 | Cite P0 MVP critical path enqueue→execute→observe as e2e north star | P0 |
| FR-P10-00-05 | Cite P4 / P7 / P8 / P2 lifecycle / PC-07 without redefinition | P0 |
| FR-P10-00-06 | Quality gates for merge and release are explicit and machine-checkable | P0 |
| FR-P10-00-07 | No application test code trees in Phase 10 docs | P0 |
| FR-P10-00-08 | Reading order and ownership matrix published | P0 |

### 4.2 Non-functional (verification system)

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| NFR-P10-00-01 | Unit suite P50 | < 60s local warm | P1-11 NFR-T-01 |
| NFR-P10-00-02 | Required CI P50 | < 15 min typical PR | P1-11 NFR-T-02 |
| NFR-P10-00-03 | Domain coverage | ≥ 90% line / ≥ 85% branch | P1-11 |
| NFR-P10-00-04 | Overall coverage | ≥ 80% line | P1-11 |
| NFR-P10-00-05 | Adapter coverage | ≥ 70% line | P1-11 |
| NFR-P10-00-06 | Flake quarantine SLA | ≤ 48h fix or delete | P1-11 |
| NFR-P10-00-07 | Determinism | FakeClock + SeededRng in domain | P1-11 |

---

## 5. Architecture

### 5.1 Phase 10 documentation system

Phase 10 docs form a layered verification specification that maps onto the P1-11 pyramid and CI job classes:

```mermaid
flowchart TB
  IDX[00-index catalog + gates]
  PYR[01 pyramid ownership]
  UNIT[02 unit]
  INT[03 integration]
  CTR[04 contract]
  E2E[05 e2e]
  DATA[06 test data / envs]
  LOAD[07 load]
  CHAOS[08 chaos]
  SEC[09 security testing]
  PERF[10 benches]
  SLO[11 SLO / burn]
  FLAKE[12 flake / gates]
  XSURF[13 SDK CLI UI matrix]

  IDX --> PYR
  PYR --> UNIT
  PYR --> INT
  PYR --> CTR
  PYR --> E2E
  DATA --> UNIT
  DATA --> INT
  DATA --> E2E
  CTR --> E2E
  FLAKE --> IDX
  LOAD --> SLO
  CHAOS --> SLO
  SEC --> FLAKE
  XSURF --> E2E
  PERF --> LOAD
```

### 5.2 Decision: Phase 10 vs Phase 1 ownership

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Redefine standards in Phase 10** | Local convenience | Drift from P1-11; two sources of truth | Reject |
| **B. Phase 10 only cites P1-11; no new plans** | Thin docs | Insufficient for CI matrices, e2e envs, fixture strategy | Reject |
| **C. P1-11 = binding law; Phase 10 = operational playbooks** | Single law; deep how-to | Requires discipline to cite | **Select** |

**Selected (ADR-P10-000):** Phase 1 owns *principles and gates*; Phase 10 owns *plans, matrices, harness contracts, environment strategies, and exit criteria*. Numbers in Phase 10 that match P1-11 are **citations**, not renegotiations.

### 5.3 Decision: wave sequencing

| Wave | Content | When |
|------|---------|------|
| **Wave A** | Pyramid, unit, integration, contract, e2e, test data (`00`–`06`) | Authorized 2026-09-09 |
| **Wave B (this auth)** | Load, chaos, security *testing*, benches, SLO/burn, flake/gates, cross-surface (`07`–`13`) | Authorized 2026-09-09 |
| **Wave C** | Enterprise threat models / pentest packets | Phase 11 / `10-security/` |

**Tradeoff:** Wave B specs exist before Phase 12 harnesses; CI still path-filters heavy suites per [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md).


---

## 6. Folder Structure

Documentation layout (this phase):

```text
docs/09-testing/
├── README.md
├── 00-index.md
├── 01-test-strategy-pyramid.md
├── 02-unit-testing.md
├── 03-integration-testing.md
├── 04-contract-testing.md
├── 05-e2e-testing.md
├── 06-test-data-environments.md
├── 07-load-testing.md
├── 08-chaos-testing.md
├── 09-security-testing.md
├── 10-performance-benchmarking.md
├── 11-reliability-slo-testing.md
├── 12-flake-policy-quality-gates.md
└── 13-sdk-cli-dashboard-test-matrix.md
```

**Illustrative runtime layout** (Phase 12 creates; not authored here) — principles from P1-11 §6:

```text
packages/
  domain-*/tests/unit/
  adapter-*/tests/integration/
  api/tests/{unit,integration,contract}/
  sdk-*/tests/{unit,contract}/
  cli/tests/{unit,integration}/
e2e/critical-path/
tools/test/{clocks,rng,factories}/
```

**Rule:** Docs describe placement *principles*. Exact monorepo paths remain owned by [`JOBORC-P1-03`](../01-engineering/03-folder-structures.md).

---

## 7. Component Hierarchy

Testing “components” are harness layers, not UI:

```text
Quality Gates (merge / release)
└── Test Pyramid Program
    ├── Domain Unit Suite (heavy)
    ├── Adapter Integration Suite
    ├── Contract Suite (OpenAPI / AsyncAPI / SDK / CLI)
    ├── E2E Critical Path Suite (thin)
    └── Test Data Plane
        ├── Factories & Builders
        ├── Seeds & Scenarios
        ├── Ephemeral Environments
        └── Isolation Controllers (org/project)
```

Ownership defaults:

| Layer | Primary owner | Secondary |
|-------|---------------|-----------|
| Domain unit | Package CODEOWNER (domain) | Staff Eng |
| Integration | Adapter CODEOWNER | Platform QA |
| Contract | API + DX (SDK/CLI) | Staff Backend |
| E2E | QA Architect + Frontend + Backend | Platform SRE |
| Test data | QA Architect | All package owners |
| Coverage gates | Platform Eng (CI) | Staff Eng |

---

## 8. Data Flow

### 8.1 How a change is validated (binding)

```text
Developer commit
  → pre-commit: format / lint / typecheck (P1-12)
  → CI unit (touched packages + dependents)
  → CI integration (adapter / migration paths)
  → CI contract (OpenAPI / AsyncAPI / SDK / CLI surface)
  → CI e2e critical path (required for runtime changes)
  → Coverage gates (domain 90 / overall 80 / adapters 70)
  → Merge queue required checks
```

Docs-only PRs may path-filter e2e **only if** no runtime code, schema, OpenAPI, or SDK/CLI surface changes (P1-11 §16).

### 8.2 Critical path under test (P0 + P2-03)

```text
SDK/CLI/Dashboard client
  → API enqueue (Idempotency-Key)
  → Persist job (Postgres SoR, persist-before-ACK)
  → Worker claim (lease)
  → Execute handler
  → Heartbeat / complete / fail
  → Retry scheduler if fail
  → Observe via API + dashboard (status + attempts)
```

Assertions must include durability before ACK, PC-07 tenant scoping on read, and attempt history visibility.

### 8.3 Traceability (Phase 10 → prior law)

| Phase 10 concern | Prior doc |
|------------------|-----------|
| Pyramid weights | P1-11 §5.1 |
| Coverage floors | P1-11 §5.3 |
| Flake ≤48h | P1-11 §16.4 |
| Clock/RNG | P1-11 §16.3 |
| MVP journey | P0 MVP scope |
| Job states | P2-03 |
| Service packs | P4-00 |
| SDK tests | P7-09 |
| CLI tests | P8-12 |
| Env ladder | P9-01 |

---

## 9. Mermaid

### 9.1 Reading order

```mermaid
flowchart LR
  A[00-index] --> B[01-pyramid]
  B --> C[02-unit]
  B --> D[03-integration]
  B --> E[04-contract]
  C --> F[06-test-data]
  D --> F
  E --> G[05-e2e]
  F --> G
```

### 9.2 Quality gate pipeline

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant CI as CI
  participant Cov as Coverage Gate
  participant MQ as Merge Queue

  Dev->>CI: push PR
  CI->>CI: unit + integration + contract
  CI->>CI: e2e critical path
  CI->>Cov: publish LCOV + gate JSON
  alt gates green
    Cov-->>MQ: allow merge
  else domain less than 90 OR flake quarantine stale
    Cov-->>Dev: block + annotate
  end
```

### 9.3 Pyramid ↔ product surfaces

```mermaid
flowchart TB
  subgraph E2E["E2E thin"]
    CP[enqueue→execute→observe]
    TEN[PC-07 cross-tenant]
  end
  subgraph CTR["Contract"]
    OA[OpenAPI]
    AA[AsyncAPI]
    SDK[P7 SDK]
    CLI[P8 CLI]
  end
  subgraph INT["Integration"]
    PG[Postgres adapters]
    RD[Redis leases]
    P4[P4 HTTP wiring]
  end
  subgraph UNIT["Domain unit heavy"]
    SM[Job state machine]
    RT[Retry / backoff]
    ID[Idempotency]
    RBAC[RBAC predicates]
  end
  E2E --> CTR --> INT --> UNIT
```

---

## 10. Database (test DB strategy — index view)

| Rule | Detail | Owner doc |
|------|--------|-----------|
| Ephemeral only | Testcontainers or isolated schemas; **no shared mutable staging DB** | P1-11 §10, [`06-test-data-environments.md`](./06-test-data-environments.md) |
| Migrations | Cold-start apply from scratch ≥ once per CI job | [`03-integration-testing.md`](./03-integration-testing.md) |
| Tenant factories | Always set `organization_id` + `project_id` | PC-07, [`06-test-data-environments.md`](./06-test-data-environments.md) |
| Prod data | Never copy into CI without scrub + legal | P9-01 |
| Load-sized data | Nightly/Wave B — not PR CI | Deferred |

Physical schema remains Phase 3; Phase 10 only constrains **how tests obtain and isolate** databases.

---

## 11. Interfaces

### 11.1 Catalog interfaces (documentation)

| Interface | Consumer |
|-----------|----------|
| Quality gate JSON | Merge queue / release bot |
| Coverage artifact (LCOV/cobertura) | Codecov / CI summary |
| Required-check list | Branch protection (P1-13) |
| Suite tags (`@unit`, `@integration`, `@contract`, `@e2e`, `@nightly`) | CI path filters |

### 11.2 Harness ports (cited; detailed in child docs)

| Port | Purpose |
|------|---------|
| `Clock` / `FakeClock` | Deterministic time |
| `Rng` / `SeededRng` | Deterministic jitter |
| `IdGenerator` | Stable IDs in snapshots |
| `JobRepository` fake | Domain unit without I/O |
| `LeaseStore` fake | Claim/lease unit tests |
| Recording `EventPublisher` | Outbox assertions |

---

## 12. API Design

**N/A for public product API** (P1-09 / P4). Phase 10 defines **test harness APIs** only:

| Harness API | Purpose |
|-------------|---------|
| Scenario runner | `givenOrg().withProject().enqueueJob().claim().fail().advance(clock)` |
| Isolation assert | `assertCannotRead(orgA, jobIdOfOrgB)` |
| Contract fixture loader | Load OpenAPI + golden request/response vectors |
| E2E env bootstrap | Provision ephemeral stack credentials for Playwright |

Public `/v1` shapes are validated via contract suites — not redesigned here.

---

## 13. Events

**N/A for event catalog design** (P2-04 / P4). Testing obligations:

| Obligation | Detail |
|------------|--------|
| AsyncAPI contracts | Producer/consumer compatibility in [`04-contract-testing.md`](./04-contract-testing.md) |
| Outbox ordering | Integration: publish-after-commit |
| At-least-once | Domain consumer idempotency tests |
| Fixture redaction | No PII/secrets in event snapshots |

---

## 14. Security

| Control | Phase 10 requirement |
|---------|----------------------|
| PC-07 isolation | Mandatory negatives on every new read/write path |
| API key revoke | E2E + contract denial |
| Secrets in fixtures | Banned; factories + redaction helpers |
| Coverage exemptions | **None** for `auth`, `tenancy`, `billing` |
| Non-prod data | Synthetic only unless scrubbed + approved |

Security testing deep catalogs (threat models) are Phase 11; **how we TEST** security is [`09-security-testing.md`](./09-security-testing.md). Isolation tests remain **Wave A+B mandatory**.

---

## 15. Performance

| Rule | Detail |
|------|--------|
| PR CI budget | Stay within NFR-P10-00-02; move heavy suites to nightly |
| No sleep in unit | Advance `FakeClock` |
| Integration parallelization | Isolated DBs/schemas |
| Load/chaos | Wave B/C — hooks required from MVP (P1-11 §17.1) |

---

## 16. Testing (meta)

How we validate the verification system itself:

| Practice | Requirement |
|----------|-------------|
| Canary coverage package | Gate fails if reporter misconfigured |
| Flake budget | Weekly flake rate; target < 0.5% suite runs |
| Doc lint | Links from this catalog resolve |
| Pyramid drift review | Quarterly: e2e count must not dominate |
| Exemption audit | Time-boxed ≤14 days; security packages never exempt |

---

## 17. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Wave B | Load: enqueue RPS, claim latency, soak |
| Wave C | Chaos: worker kill mid-heartbeat, Redis partition, leader failover |
| Wave D | Security testing + compliance evidence packs |
| Post-GA | Mutation testing on `domain/retry`, `domain/queue`, `domain/idempotency` |
| Growth | Workflow step e2e; schedule tick e2e; multi-language SDK contract matrix expansion |
| Enterprise | Evidence export for SOC2 control mapping |

---

## 18. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve this index + Wave A docs | Staff Eng / QA Architect sign-off |
| 2 | Update parent [`../README.md`](../README.md) Phase 10 status when Wave A complete | Docs gate |
| 3 | Phase 12 scaffolds `tools/test` TestKit ports | Before first domain package |
| 4 | Integration Testcontainers pattern | Before first adapter merge |
| 5 | OpenAPI/AsyncAPI contract pipeline | Before public API freeze |
| 6 | E2E critical path suite | Before private beta |
| 7 | Coverage gates wired in CI | Before full `main` protection |
| 8 | Wave B/C docs | After staging baselines |

**Phase gate:** No implementation PRs until Phase 12 prompts cite approved docs.

---

## 19. Review Checklist

- [x] Catalog lists all Wave A docs with owners and status
- [x] P1-11 pyramid, coverage (90/80/70), flake ≤48h, clock/RNG cited — not redefined
- [x] P0 MVP critical path enqueue→execute→observe is e2e north star
- [x] P4 / P7 / P8 / P2 lifecycle / PC-07 cited with matrices pointers
- [x] Quality gates for merge and release are explicit
- [x] Reading order published and mirrored in Mermaid
- [x] Load/chaos deferred with MVP hooks acknowledged
- [x] Documentation-only constraint stated; no app test code trees
- [x] Decisions include alternatives and tradeoffs
- [x] Exit criteria below are actionable
- [x] Cross-links to P1-11, P0 MVP, P2-03, P4-00, P7-09, P8-12, P9-01 valid
- [x] Parent `09-testing/README.md` updated to point at catalog

---

## 20. Exit Criteria

Phase 10 **Wave A** is exit-ready when:

1. All seven Wave A documents exist with mandatory sections and unchecked review checklists for dual sign-off.
2. Quality gates (§21) are accepted by Staff Eng + Platform Eng.
3. Critical-path e2e list matches P1-11 §16.7 and P0 MVP journey.
4. Fixture/environment strategy forbids shared mutable staging DBs.
5. SDK/CLI contract obligations cite P7-09 and P8-12 without inventing second APIs.
6. PC-07 isolation tests are mandatory in unit, integration, and e2e matrices.
7. Reliability wave docs 07–13 authorized; load/chaos/security **tests** are specified — not silently required on every PR CI (see P10-12 gates). Enterprise threat models remain Phase 11.
8. Parent docs README Phase 10 row can move to **Complete / Approved** after checklist greens.

---

## 21. Quality Gates (merge / release)

### 21.1 Merge gates (every runtime PR)

| Gate | Threshold / rule | Blocking? |
|------|------------------|-----------|
| Unit | All required unit jobs green | Yes |
| Integration | Required when adapters/migrations touched; otherwise path-filter | Yes when applicable |
| Contract | Required when OpenAPI/AsyncAPI/SDK/CLI touched | Yes when applicable |
| E2E critical path | Required for runtime/schema/API/SDK/CLI/dashboard changes | Yes |
| Domain coverage | ≥ 90% line / ≥ 85% branch | Yes |
| Overall coverage | ≥ 80% line | Yes |
| Adapter coverage | ≥ 70% line | Yes |
| Flake quarantine | No `flake` label older than 48h in required suites | Yes |
| Tenancy | New query paths include PC-07 negatives | Yes (review + tests) |
| Secrets | Fixture scan clean | Yes |

### 21.2 Release gates (staging → prod)

| Gate | Rule |
|------|------|
| Staging soak | Synthetic canary enqueue→execute→observe green (P9-01) |
| Contract freeze | Published OpenAPI/AsyncAPI digest matches release candidate |
| SDK/CLI smoke | Against staging ephemeral or recorded+contract hybrid |
| Known flake budget | Zero known flakes in required suites |
| Coverage | No regression below floors on release branch |
| Change freeze exceptions | Staff Eng + on-call only |

### 21.3 Decision: hard vs soft gates

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Soft coverage forever | Velocity | Silent decay | Reject |
| Hard coverage day one before TestKit | High quality | Blocks scaffolding | Reject |
| Hard gates once TestKit + first packages land; soft warn during scaffold week | Pragmatic | Needs explicit date | **Select** |

---

## 22. Reading Order

| Order | Document | Audience |
|-------|----------|----------|
| 1 | This index | Everyone |
| 2 | [`01-test-strategy-pyramid.md`](./01-test-strategy-pyramid.md) | Staff Eng, package owners |
| 3 | [`02-unit-testing.md`](./02-unit-testing.md) | Domain authors |
| 4 | [`03-integration-testing.md`](./03-integration-testing.md) | Adapter authors |
| 5 | [`04-contract-testing.md`](./04-contract-testing.md) | API / SDK / CLI |
| 6 | [`06-test-data-environments.md`](./06-test-data-environments.md) | All (before writing fixtures) |
| 7 | [`05-e2e-testing.md`](./05-e2e-testing.md) | QA + FE + BE |
| 8 | [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md) | EngMgr + CI owners |
| 9 | [`13-sdk-cli-dashboard-test-matrix.md`](./13-sdk-cli-dashboard-test-matrix.md) | DX + Frontend |
| 10 | [`09-security-testing.md`](./09-security-testing.md) | Security + API |
| 11 | [`07-load-testing.md`](./07-load-testing.md) / [`10-performance-benchmarking.md`](./10-performance-benchmarking.md) | Reliability |
| 12 | [`08-chaos-testing.md`](./08-chaos-testing.md) / [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md) | SRE |

**Prerequisite reading:** [`JOBORC-P1-11`](../01-engineering/11-testing-standards.md) in full before any Phase 10 child doc review.

---

## 23. Decisions Summary

| Decision | Choice | Rejected |
|----------|--------|----------|
| Law vs playbook | P1-11 law; Phase 10 operationalize | Redefine in P10 |
| Waves | A (`00`–`06`) + B (`07`–`13`) authorized 2026-09-09 | Threat models in Wave A |
| E2E north star | P0 enqueue→execute→observe | Broad UI journey sprawl |
| Shared staging DB | Forbidden for automated tests | “Just use staging” |
| Coverage | 90 / 80 / 70 hard | Soft forever / 100% theater |
| Load tool | k6 primary (P10-07) | Locust primary |
| Security testing vs threat models | P10-09 vs Phase 11 | Mixing packs |

---

## 24. Appendix — Ownership & CODEOWNERS mapping

| Path / concern | Owner | Reviewers |
|----------------|-------|-----------|
| `docs/09-testing/00-index.md` | QA Architect | Staff Eng |
| Pyramid policy | Staff Eng | QA Architect |
| Domain unit health | Domain CODEOWNERS | Staff Eng |
| Adapter integration | Adapter CODEOWNERS | Platform Eng |
| OpenAPI contracts | API CODEOWNER | DX Eng |
| SDK contracts | DX Eng | API CODEOWNER |
| CLI contracts | DX Eng | QA Architect |
| E2E critical path | QA Architect | FE + BE leads |
| Coverage CI gates | Platform Eng | Staff Eng |
| Flake SLA enforcement | Layer owner | QA Architect escalation at 24h |

Escalation: if a quarantined flake remains open at **24 hours**, QA Architect pings the layer owner; at **48 hours**, the test is removed from required suites or deleted with a tracking issue — never left silent (P1-11 §16.4).

---

## 25. Appendix — Traceability matrix (requirements → docs)

| Requirement theme | Primary doc | Supporting |
|-------------------|-------------|------------|
| Pyramid weights | P1-11, P10-01 | P10-00 |
| Domain ≥90 / overall ≥80 / adapters ≥70 | P1-11 | P10-00 gates, P10-02/03 |
| Deterministic clock/RNG | P1-11, P10-02 | P10-01 |
| Flake ≤48h | P1-11 | All Wave A |
| MVP enqueue→execute→observe | P0 MVP, P10-05 | P10-00, P2-03 |
| P4 service packs | P4-00 | P10-01 matrix, P10-03 |
| P7 SDK tests | P7-09 | P10-04 |
| P8 CLI tests | P8-12 | P10-04, P10-05 smoke |
| PC-07 tenancy | Phase 0 PC-07 | P10-01/02/03/05/06 |
| Ephemeral envs | P9-01, P10-06 | P10-03, P10-05 |
| Job lifecycle FSM | P2-03 | P10-02, P10-05 |

---

## 26. Appendix — Anti-patterns catalog (phase-level)

| Anti-pattern | Symptom | Corrective |
|--------------|---------|------------|
| E2E-heavy culture | CI >30 min; flake storms | Move assertions down pyramid (P10-01) |
| Shared staging DB | Cross-PR data races | Ephemeral only (P10-03/06) |
| Coverage theater | Getters tested; retry branches not | Behavior matrices (P10-02) |
| Live prod in SDK CI | Secretful flake | Mocks only (P7-09 / P10-04) |
| Sleep sync | Intermittent pass | FakeClock / readiness waits |
| Skipping PC-07 | Cross-tenant leaks | Mandatory negatives |
| Background outbox in CI | Order flake | Sync `drainOnce()` |
| Inventing SDK verbs | DX drift from PC-01 | Contract fail |

---

## 27. Appendix — Communication & training

Wave A authorization implies:

1. Staff Eng presents pyramid + gates in eng all-hands (≤30 min).
2. Package CODEOWNERS acknowledge RACI in P10-01.
3. Phase 12 prompt authors must cite P10-00 exit criteria before scaffolding tests.
4. New hires read P1-11 then P10-00 reading order (§22) in week one.

---

## 28. Appendix — Relationship to Wave B / Phase 11

Wave B (`07`–`13`) is **authorized 2026-09-09** and defines load, chaos, security *testing*, benches, SLO/burn, flake/gates, and cross-surface coverage. Enterprise threat models / pentest SoWs remain Phase 11 (`docs/10-security/`).

Hooks Wave A required so Wave B does not rewrite harnesses:

| Hook | Why Wave B needs it |
|------|---------------------|
| Injectable transports | Fault injection (P10-08) |
| Clock control in worker testbed | Lease expiry without wall wait |
| Seedable scenario runner | Load/soak scenarios (P10-07) |
| Metrics export in test mode | SLO verify (P10-11) |
| Kill switches / SIGTERM hooks | Chaos shutdown |

Cited from P1-11 §17.1 — keep hooks visible in review checklists of P10-01/03/05/06.

---

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave A authorization — catalog, gates, exit criteria |
| 0.2 | 2026-09-09 | Wave B (`07`–`13`) authorized; catalog/README linked |
