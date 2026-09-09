# Phase 12 Prompt Pack — Testing Harness (Pyramid · FakeClock · Contracts)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-15` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / QA Architect |
| **Module auth phrase** | `Implement testing-harness` |
| **Depends on** | Monorepo scaffold; preferably early domain packages exist; Phase 10 Complete/Approved |
| **Quality bar** | P1-11 pyramid · FakeClock/SeededRng · OpenAPI contracts · flake ≤48h · coverage floors |

---

## Gate (binding)

> Implement strictly per `/docs/09-testing/` (especially `00-index.md`, `01-test-strategy-pyramid.md`, `02-unit-testing.md`, `03-integration-testing.md`, `04-contract-testing.md`, `05-e2e-testing.md`, `06-test-data-environments.md`, `12-flake-policy-quality-gates.md`, `13-sdk-cli-dashboard-test-matrix.md`), `/docs/01-engineering/11-testing-standards.md`, and surface-specific test docs in P4/P7/P8; if a gap exists, stop and open an RFC — do not invent. Do not replace the pyramid with e2e-heavy culture.

**Do not implement until a human says:** `Implement testing-harness`

Prepend universal rules.

---

## 1. Purpose

Scaffold the **shared verification harness** Jobinn modules plug into:

| Capability | SoT |
|------------|-----|
| Domain unit patterns + factories | P10-02 / P1-11 |
| **FakeClock** + SeededRng + injectable IDs | P10-02 § FakeClock; P1-11 determinism |
| Testcontainers Postgres/Redis | P10-03 |
| OpenAPI / AsyncAPI **contract tests** | P10-04 |
| E2E critical path hooks | P10-05 (enqueue→execute→observe) |
| Fixtures / ephemeral envs | P10-06 |
| Flake quarantine policy wiring | P10-12 |
| Cross-surface matrix tracking | P10-13 |

This pack builds **harness packages and CI hooks**, not every service’s full suite (those run inside module packs’ Tests stages). Load/chaos may be stubbed as job skeletons citing P10-07/08 — do not invent prod chaos without RFC.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TH-G1 | Shared `packages/testing` (or documented name) with FakeClock | Importable by domain packages |
| TH-G2 | Coverage gates wired in CI | domain ≥90% / overall ≥80% / adapters ≥70% |
| TH-G3 | Contract test runner vs OpenAPI | P10-04 |
| TH-G4 | Integration harness with Testcontainers | P10-03 |
| TH-G5 | E2E project skeleton for critical path | P10-05 |
| TH-G6 | Flake quarantine ≤48h process encoded | P10-12 |
| TH-G7 | Tenancy negative helpers (PC-07) | Cross-org assert utilities |

---

## 3. Scope

### 3.1 In scope

- Harness libraries, factories, clock/rng, container fixtures.
- CI job definitions for unit/integration/contract (coordinate with pack 14 — do not fork conflicting workflows; extend).
- Example “golden” unit test demonstrating FakeClock lease expiry pattern from P10-02.
- Pact/OpenAPI tooling choice **only** as P10-04 decides.

### 3.2 Out of scope

| Topic | Why |
|-------|-----|
| Full enterprise threat models | Phase 11 / `10-security` |
| Multi-region failover e2e | MVP single-region |
| Replacing module-owned tests | Modules still own domain suites |
| 100% line coverage mandates | Rejected P1-11 |
| Sleep-based “eventually” helpers as default | Forbidden — FakeClock / readiness |

---

## 4. Doc Citations

| Area | Path |
|------|------|
| Index / gates | `/docs/09-testing/00-index.md` |
| Pyramid | `01-test-strategy-pyramid.md` |
| Unit / FakeClock | `02-unit-testing.md` |
| Integration | `03-integration-testing.md` |
| Contracts | `04-contract-testing.md` |
| E2E | `05-e2e-testing.md` |
| Data / envs | `06-test-data-environments.md` |
| Flakes / gates | `12-flake-policy-quality-gates.md` |
| Matrix | `13-sdk-cli-dashboard-test-matrix.md` |
| Law | `/docs/01-engineering/11-testing-standards.md` |
| MVP path | `/docs/00-product/10-mvp-scope.md` |
| CI envs | `/docs/08-devops/04-cicd.md`, `01-environments.md` |

---

## 5. Target Layout (cite P10 folder principles)

```text
packages/testing/                 # or name from P1-03 / P10
  src/clock/FakeClock.ts
  src/rng/SeededRng.ts
  src/factories/
  src/tenancy/
  src/containers/
apps/dashboard-e2e/               # Playwright — if P10 specifies path
contracts/                        # OpenAPI consumer/provider artifacts
```

If P10 names different folders, **those win** — do not invent parallel harnesses.

---

## 6. Pipeline Stage Prompts

### Stage 1 — Architecture

```text
Implement strictly per /docs/09-testing/01-test-strategy-pyramid.md, 00-index.md, /docs/01-engineering/11-testing-standards.md; gap → RFC — do not invent.

Module: testing-harness. Authorization: Implement testing-harness.

Plan only:
1. Pyramid ownership: domain unit vs integration vs contract vs e2e
2. FakeClock semantics (advance, freeze, mono vs wall) from P10-02
3. Coverage gate enforcement points in CI
4. Contract testing approach from P10-04 (OpenAPI truth)
5. How module packs consume harness (public API of packages/testing)
6. Flake quarantine workflow ≤48h
Cite paths. Stop.
```

### Stage 2 — Folder Structure

```text
Implement strictly per P10 Folder Structure + P1-03; gap → RFC — do not invent.

Scaffold packages/testing, contract dirs, e2e app/project as documented.
Wire turborepo tasks: test:unit, test:integration, test:contract, test:e2e.
Do not place tests only inside random /tmp scripts.
```

### Stage 3 — Interfaces

```text
Implement strictly per P10 Interfaces / harness API sections; gap → RFC — do not invent.

Define:
- ClockPort + FakeClock API
- SeededRng API
- IdGenerator for deterministic UUIDv7-like test ids if docs require
- JobFactory / OrgFactory / ApiKeyFactory interfaces (tenant-safe)
- ContractTestCase type
No production Clock hidden global Date monkeypatch as primary design.
```

### Stage 4 — Entities

```text
Implement strictly per 06-test-data-environments.md factories; gap → RFC — do not invent.

Implement fixture entities builders with safe defaults (non-secret payloads, synthetic tenants).
Support dual-tenant fixtures for PC-07 negatives.
```

### Stage 5 — Repositories

```text
Implement strictly per 03-integration-testing.md; gap → RFC — do not invent.

Implement Testcontainers modules / fixture repos:
- Postgres migrate-up helper citing pack 03 migrations
- Redis ephemeral
Isolation: schema or DB per suite as docs select — do not share mutable staging DB for parallel PR CI.
```

### Stage 6 — Services

```text
Implement strictly per 04-contract-testing.md + 12-flake-policy; gap → RFC — do not invent.

Implement:
- Contract runner service loading OpenAPI from packages/contracts-* or apps/api export
- Quarantine manifest reader (list flaky tests with expiry timestamp)
- Coverage report aggregator gate
Do not invent “skip all integration on Tuesdays” policies.
```

### Stage 7 — Controllers

```text
Implement strictly per 05-e2e-testing.md + matrix 13; gap → RFC — do not invent.

Scaffold e2e “controllers” = Playwright test files skeletons for critical path only:
- signup/login (or seeded session)
- observe job
- retry/replay
Mark @smoke. Dashboard selectors stable. No full UI coverage mania.
```

### Stage 8 — Tests

```text
Implement strictly per P10 — meta: harness must test itself; gap → RFC — do not invent.

- Unit: FakeClock advance triggers lease-expiry helper demo
- Unit: SeededRng determinism
- Integration: containers start + migrate smoke
- Contract: at least one enqueue response schema assert
Prove no sleep() in unit examples.
```

### Stage 9 — Implementation

```text
Implement strictly per Phase 10; gap → RFC — do not invent.

Wire CI jobs with coverage floors and flake quarantine fail-on-expiry.
Document how service packs should import FakeClock.
Align with devops pack workflows — single SoT for CI.
Ensure PC-01 critical path e2e is scheduled on main.
```

### Stage 10 — Review

```text
Review against P10-00 exit criteria + P1-11.
Confirm pyramid not inverted; FakeClock present; contracts exist; tenancy helpers exist.
List must-fix.
```

### Stage 11 — Refactor

```text
Apply must-fix. Remove duplicate clock utilities in modules (centralize). Re-run harness self-tests.
```

---

## 7. Acceptance / Definition of Done

- [x] `FakeClock` + `SeededRng` exported and documented for domain tests
- [x] Factories create tenant-scoped fixtures
- [x] Testcontainers Postgres/Redis harness works in CI
- [x] OpenAPI contract test job exists and fails on breaking response drift
- [x] E2E skeleton covers enqueue→execute→observe
- [x] Coverage gates match P1-11 floors
- [x] Flake quarantine file + ≤48h policy enforced in CI or bot docs
- [x] No default `sleep` helpers for units
- [x] Cross-tenant assert helper available
- [x] Matrix doc linked from README for SDK/CLI/dashboard ownership

---

## 8. Review Checklist (pack)

- [x] Gate forbids inventing pyramid replacements
- [x] FakeClock called out in purpose + stages
- [x] Contract tests setup explicit
- [x] Cites Phase 10 + P1-11
- [x] Hold: `Implement testing-harness`
- [x] DoD `- [ ]`
- [x] Docs-only

---

## 9. Explicit Hold

**Do not implement until a human says:** `Implement testing-harness`

---


---

## 11. Architecture Snapshot

```mermaid
flowchart LR
  DomainTests --> FakeClock
  DomainTests --> SeededRng
  Integration --> TC[Testcontainers PG/Redis]
  Contracts --> OpenAPI[OpenAPI truth]
  E2E --> Stage[staging/local env]
  CI --> Gates[coverage + flake policy]
```

Harness is shared infrastructure, not a replacement for module-owned tests. It standardizes determinism and contracts.

---

## 12. Anti-Patterns

| Anti-pattern | Reject |
|--------------|--------|
| `sleep(5000)` in unit tests | FakeClock exists |
| Shared mutable staging DB for PR tests | Isolation docs reject |
| 100% line coverage theater | P1-11 rejects |
| E2E for every branch edge case | Pyramid inversion |
| Quarantine with no expiry | P10-12 forbids |

---

## 13. Shared Utilities Checklist

- [x] FakeClock advance/freeze
- [x] SeededRng deterministic outputs
- [x] deterministic id generator helpers
- [x] Org/Project/Job factories
- [x] cross-tenant negative assertion helpers
- [x] OpenAPI contract loader
- [x] Testcontainers boot helpers

---

## 14. Session Opener

```text
GATE: Implement strictly per /docs/09-testing/** and /docs/01-engineering/11-testing-standards.md ; gap → RFC — do not invent.

I authorize: Implement testing-harness
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/15-testing-harness.md

FakeClock and contracts are mandatory. Do not invert the pyramid.

Start Stage 1 — Architecture only.
```

---

## 15. Acceptance Scenarios

1. Queue domain retry tests advance FakeClock instead of sleeping.
2. Integration helper boots PG+Redis and applies migrations.
3. Contract test catches an OpenAPI response drift.
4. Cross-tenant helper proves 404/deny for foreign project reads.
5. Quarantine manifest entry older than 48h fails CI.

---


---

## 16. Review Questions For Human Approvers

Before saying `Implement testing-harness`, confirm:
1. Is there one approved shared harness package name/location?
2. Are coverage floors being enforced repository-wide immediately or phased by package?
3. Which contract-testing tool is selected in `04-contract-testing.md`?
4. Is Playwright the definitive dashboard e2e tool for MVP?
5. Are flaky tests allowed to merge only under the quarantine policy, not by silent ignore?

---

## 17. Recommended PR Breakdown

| PR | Scope |
|----|-------|
| PR-1 | FakeClock / SeededRng / factories |
| PR-2 | Testcontainers harness |
| PR-3 | contract runner + schema loading |
| PR-4 | e2e skeleton + CI tasks |
| PR-5 | quality gates + flake policy enforcement |

---

## 18. RFC Triggers

Open an RFC if:
- coverage policy conflicts with monorepo incremental rollout realities,
- contract-testing tool choice is still ambiguous,
- a module needs nondeterministic timing the docs do not justify,
- e2e environment strategy conflicts with DevOps environment definitions.


## 10. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B testing harness prompts |
