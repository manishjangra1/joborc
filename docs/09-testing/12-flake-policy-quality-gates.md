# P10-12 — Flake Policy & Quality Gates

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-12` |
| **Phase** | 10 — Testing |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Engineer / Engineering Manager |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md) (§16.4 flake policy, coverage gates), [`JOBINN-P1-13`](../01-engineering/13-branch-strategy.md), [`JOBINN-P1-15`](../01-engineering/15-review-process.md), [`JOBINN-P9-04`](../08-devops/04-cicd.md), [`JOBINN-P9-05`](../08-devops/05-monitoring.md), [`09-security-testing.md`](./09-security-testing.md), [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md), [`07-load-testing.md`](./07-load-testing.md) |
| **Blocks** | Merge queue required checks list; release gate automation |
| **Related** | [`13-sdk-cli-dashboard-test-matrix.md`](./13-sdk-cli-dashboard-test-matrix.md), [`08-chaos-testing.md`](./08-chaos-testing.md), [`10-performance-benchmarking.md`](./10-performance-benchmarking.md) |
| **Rule** | **Documentation only.** Policy + gate matrices — workflow YAML is normative spec for Phase 12, not authored here as real CI. |

---

## 1. Purpose

Flaky tests destroy trust in the enqueue→execute→observe loop. [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md) already mandates: **quarantine ≤ 48h**, no infinite CI retries as culture. This document **operationalizes** that law for Phase 10 surfaces (load, chaos, security, benches, SLO verify) and freezes the **merge / release quality-gates matrix** that P9-04 pipelines must implement.

Without this pack, teams:

- Quarantine tenancy tests “temporarily” for months (PC-07 regression risk).
- Treat soak failures as flaky instead of capacity truth.
- Ship while `reliability_freeze` is set.
- Confuse infrastructure flakes with product flakes.

**Goal culture:** zero known-flaky tests on `main` required suites; gates encode risk, not convenience.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| FQ-G1 | Quarantine SLA ≤ 48h enforced with owners | Dashboard of open flakes |
| FQ-G2 | Merge vs release gate matrix frozen | P9-04 cites this table |
| FQ-G3 | Security isolation suites non-quarantinable by default | Exception log empty or executive |
| FQ-G4 | Retry policy bounded | ≤ 1 infra retry; never for logic |
| FQ-G5 | Flake budget tracked | < 0.5% suite runs (P1-11) |
| FQ-G6 | Release gates include soak + SLO + SCA | Promote cannot skip silently |
| FQ-G7 | Docs-only PRs path-filtered safely | No runtime skip abuse |

### 2.1 Non-goals

- Replacing human code review (P1-15).
- Perfect determinism on third-party SaaS outages.
- Blocking all merges on nightly chaos (wrong layer).

---

## 3. Scope

### 3.1 In scope

| Area | Detail |
|------|--------|
| Flake taxonomy | Logic / timing / infra / env pollution / load noise |
| Quarantine workflow | Label, issue, owner, SLA, re-entry tests |
| Retry rules | When CI may retry |
| Merge gates | Required checks on PR → `main` |
| Release gates | Staging → prod promote |
| Hotfix | Expedited path still preserves P0 gates |
| Metrics | Flake rate, MTTQ (mean time to quarantine), MTTF (fix) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact GH Actions YAML | P9-04 + Phase 12 |
| Product QA exploratory | Em/PM |

### 3.3 Acceptance criteria

- [x] 48h quarantine SLA with escalation.
- [x] Merge/release matrix table complete.
- [x] Security / durability exceptions documented.
- [x] Retry policy explicit.
- [x] Decisions/tradeoffs recorded.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| FQ-R01 | Known flake on required suite ⇒ quarantine or fix before merge continues | P0 | P1-11 |
| FQ-R02 | Quarantined test tracked by issue with owner; due ≤ 48h | P0 | P1-11 |
| FQ-R03 | Auto CI retry ≤ 1 and only for classified infra failures | P0 | P1-11 |
| FQ-R04 | Tenancy/security isolation tests require Staff Sec exception to quarantine | P0 | P10-09 |
| FQ-R05 | G-REL-2 durability oracle failures never quarantined as “flake” | P0 | P10-11 |
| FQ-R06 | Merge gate matrix implemented as required checks | P0 | P9-04 |
| FQ-R07 | Release gate includes staging soak (P10-07) + SLO verify + SCA | P0 | P10-07/11, P9-04 |
| FQ-R08 | `reliability_freeze` blocks prod promote | P0 | P9-05 / P10-11 |
| FQ-R09 | Path filters may skip e2e for docs-only; cannot skip if `**/runtime**` touched | P0 | P1-11 |
| FQ-R10 | Weekly flake report published | P1 | EngMgr |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| FQ-NFR-01 | PR required checks P50 | < 15 min (P1-11 NFR-T-02) |
| FQ-NFR-02 | Quarantine backlog | 0 items > 48h |
| FQ-NFR-03 | Flake rate | < 0.5% of suite runs |
| FQ-NFR-04 | Escalation | > 24h open flake → ping owner; > 48h → EngMgr |

### 4.3 Decision ADR-FQ-001 — Quarantine is a **time-boxed debt instrument**, not a parking lot

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Infinite skip | Unblocks | Rot | Reject |
| B. Delete immediately | Clean | Loses signal | Sometimes OK if obsolete |
| **C. Quarantine ≤ 48h with issue + owner + reheat test** | Balances | Discipline needed | **Select** |

### 4.4 Decision ADR-FQ-002 — Gate by **risk class**, not by suite name alone

Security + durability + contract breaks are higher risk than visual snapshot flakes.

### 4.5 Decision ADR-FQ-003 — Load/chaos noise ≠ unit flake policy

Load/soak failures default to **investigate capacity/regression**, not quarantine. Chaos expected alerts are not flakes. Only harness infra crashes may quarantine the *harness*, not the product assertion.

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Detect
    CI[CI failure]
    CLAS[Classifier: infra vs logic vs security]
  end

  subgraph Act
    RETRY[Single infra retry]
    QUAR[Quarantine + issue]
    BLOCK[Block merge]
    FIX[Fix in PR]
  end

  subgraph Gates
    MERGE[Merge matrix]
    REL[Release matrix]
  end

  CI --> CLAS
  CLAS -->|infra| RETRY
  CLAS -->|logic| FIX
  CLAS -->|known intermittent| QUAR
  CLAS -->|security/durability| BLOCK
  MERGE --> CI
  REL --> CI
```

---

## 6. Folder Structure

```text
tests/quality/
  flake/
    taxonomy.md
    quarantine_template.md
    weekly_report_template.md
  gates/
    merge_matrix.md              # mirrors §12
    release_matrix.md
  ci/
    required_checks.json.md      # normative list
ops/engineering/
  flake-board.md                 # process
```

---

## 7. Component Hierarchy

| Role | Responsibility |
|------|----------------|
| Authoring engineer | Fix or quarantine with issue |
| Reviewer | Reject silent skips |
| On-call CI | Classify infra outages |
| Staff Eng | Approve security quarantine exceptions |
| EngMgr | 48h escalation + weekly report |
| SRE | Release gate soak/SLO ownership |

---

## 8. Data Flow — Quarantine lifecycle

1. Test fails intermittently ≥ 2 times in 24h on `main` or merge queue with no code cause.
2. Engineer opens issue `flake: <test>` with repro, logs, owner, due date = now+48h.
3. Move test to `quarantine` suite (still runs nightly **non-gating** to gather signal).
4. Required suite green without it.
5. Within 48h: fix, delete obsolete test, or rewrite deterministic.
6. Re-entry: PR that un-quarantines must show 20 consecutive green runs or equivalent evidence.
7. If overdue: EngMgr assigns swarm; merge queue may soft-fail team KPI but **does not** auto-delete security tests.

---

## 9. Sequence Diagrams

### 9.1 Infra retry

```mermaid
sequenceDiagram
  participant G as GH Actions
  participant T as Test runner
  participant R as Retry policy

  G->>T: run suite
  T-->>G: fail (TCP to Testcontainers)
  G->>R: classify
  R-->>G: infra=true retries_left=1
  G->>T: rerun once
  alt pass
    T-->>G: green
  else fail
    T-->>G: red — no second retry
  end
```

### 9.2 Illegal quarantine attempt

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant CI as Gate
  participant Sec as Staff Sec

  Dev->>CI: skip TEN-01 isolation
  CI-->>Dev: rejected — security suite
  Dev->>Sec: exception request
  Sec-->>Dev: deny or time-boxed written approval
```

---

## 10. Mermaid — Flake taxonomy

```mermaid
flowchart LR
  F[Failure]
  F --> L[Logic bug]
  F --> T[Timing / sleep / clock]
  F --> I[Infra / containers / network]
  F --> E[Env pollution / shared state]
  F --> N[Load noise / capacity]
  F --> S[Security signal]

  L --> Fix
  T --> FakeClock
  I --> Retry_or_fix_harness
  E --> Isolate_fixtures
  N --> Investigate_capacity
  S --> Never_quarantine
```

---

## 11. Database

Flake policy applies to DB integration tests:

| Rule | Detail |
|------|--------|
| Isolated schemas / Testcontainers | Mandatory (P1-11 NFR-T-03) |
| Shared staging DB for PR tests | Banned |
| Migration flake | Fail closed; never skip migrate job |

---

## 12. Interfaces — Gate matrices

### 12.1 Merge gates (PR → `main`)

| Check | Required? | On fail | Notes |
|-------|-----------|---------|-------|
| Lint / typecheck | Yes | Block | |
| Domain unit + coverage gates | Yes | Block | P1-11 thresholds |
| Adapter integration | Yes if adapters touched; else path | Block | |
| OpenAPI/AsyncAPI contract | Yes if API/events/SDK touched | Block | |
| E2E critical path | Yes unless docs-only path filter | Block | Includes tenancy e2e |
| Security tenancy suite | Yes if data plane/auth touched; **recommended always** | Block | P10-09 |
| SAST + secret scan | Yes | Block | P9-04 |
| SCA Critical | Yes | Block | |
| SCA High | Policy | Block or warn | P9-04 |
| SDK/CLI suites | Yes if those packages touched | Block | P10-13 |
| Microbench compare | Warn default; fail if enqueue/lease hot paths +20% | Soft/Hard | P10-10 |
| Load `pr_smoke` | Optional | Warn | P10-07 |
| Chaos CI subset | Nightly not PR | — | P10-08 |
| Docs link check | Yes for docs PRs | Block | |

### 12.2 Release gates (staging → prod promote)

| Check | Required? | On fail |
|-------|-----------|---------|
| Same digest as staging | Yes | Block |
| Migrate job success | Yes | Block |
| Synthetic enqueue canary | Yes | Block |
| Staging soak (profile `soak_4h` or abbreviated pre-patch soak) | Yes for minor+; hot fix abbreviated with SRE | Block |
| SLO verify staging green | Yes | Block |
| `reliability_freeze` clear | Yes | Block |
| Image scan CVSS policy | Yes | Block |
| SBOM present | Yes | Block |
| Chaos catalog drift | No | Report |
| Manual approval | Yes prod | Block |

### 12.3 Hotfix overlay

Allowed to shorten soak with **SRE + Staff Eng** written approval; **cannot** skip: synthetics, migrate, security scans, freeze check, durability-related suites if worker/queue touched.

### 12.4 Machine-readable check IDs (normative names)

```ts
type MergeCheckId =
  | "lint"
  | "unit-coverage"
  | "integration"
  | "contracts"
  | "e2e-critical"
  | "security-tenancy"
  | "sast-secrets"
  | "sca"
  | "sdk-cli"
  | "bench-compare";

type ReleaseCheckId =
  | "digest-match"
  | "migrate"
  | "synthetic-enqueue"
  | "soak"
  | "slo-verify"
  | "reliability-freeze-clear"
  | "image-scan"
  | "sbom"
  | "manual-approval";
```

---

## 13. API Design

N/A for product API. CI status API must expose check IDs above for merge queue.

---

## 14. Events

| Event | Use |
|-------|------|
| `flake_quarantined` | Eng metric |
| `flake_overdue` | Page EngMgr business hours |
| `gate_blocked_freeze` | SRE |

---

## 15. Security

| Rule | Detail |
|------|--------|
| Skipping secret scan | Forbidden |
| Quarantining TEN-* | Executive exception only |
| Docs path filter abuse | CODEOWNERS review on `.github` path filters |

---

## 16. Performance

Gates must honor NFR-T-02. Move heavy suites to nightly but **do not** remove them from release. Parallelize shards; avoid global locks.

---

## 17. Testing — Policy verification

| Test | Purpose |
|------|---------|
| Canary flake detector | Intentionally flaky sandbox job ensures classifier works in non-prod CI playground |
| Freeze gate test | P10-11 GATE-01 |
| Path filter unit tests | Docs-only vs code touch fixtures |

---

## 18. Future Expansion

| Horizon | Item |
|---------|------|
| Autodetect flake via stats | Flakytest tools |
| Merge queue dynamic required checks | Per-path |
| Error budget coupled flake budget | Experimental |

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve matrices + ADR-FQ-001..003 |
| 2 | Quarantine label + issue template |
| 3 | Required checks in branch protection |
| 4 | Release promote gate wiring |
| 5 | Weekly flake report automation |
| 6 | Security exception audit log |

---

## 20. Review Checklist

- [x] 48h quarantine SLA + escalation defined
- [x] Merge matrix complete (units→security→SCA)
- [x] Release matrix includes soak, SLO, freeze, scan
- [x] Security/durability non-quarantine rules explicit
- [x] Retry ≤ 1 infra only
- [x] ADR-FQ-003 load/chaos noise handling stated
- [x] Hotfix cannot skip P0 safety
- [x] Path filter rules safe
- [x] Mermaid + sequences present
- [x] Cross-links P1-11, P9-04/05, P10-07/09/11
- [x] Decisions/tradeoffs recorded
- [x] Documentation only

---

## 21. Decisions summary

| ADR | Choice |
|-----|--------|
| ADR-FQ-001 | Quarantine ≤ 48h debt |
| ADR-FQ-002 | Risk-class gates |
| ADR-FQ-003 | Load/chaos ≠ unit flake parking |
| ADR-FQ-004 | Hotfix preserves P0 safety checks |

---

## 22. Worked examples

### 22.1 Timing flake

`RetryPolicy_whenMaxAttemptsExceeded_*` fails 10% due to `setTimeout`. **Action:** rewrite with `FakeClock`; do not quarantine more than hours needed for PR.

### 22.2 Soak p99 breach

`soak_4h` fails G-PERF-1. **Action:** treat as release blocker / capacity issue — **not** a flake quarantine.

### 22.3 Tenancy false positive

TEN-01 fails due to shared fixture bug. **Action:** fix fixture; temporary skip requires Staff Sec note ≤ 24h with paired monitoring.

---


---

## 23. Quarantine issue template (normative fields)

```text
Title: flake: <suite>::<test_name>
Owner: @user
First seen: ISO-8601
Repro rate: e.g. 3/20 on main
Classifier: timing | infra | pollution | unknown
Required suite impacted: yes/no
Security/durability related: yes/no
Due: now+48h
Links: CI runs, logs
Exit criteria: fix PR / delete with rationale / rewrite
```

Issues missing Owner or Due are invalid; CI bot should reject quarantine PRs without issue URL.

---

## 24. Escalation ladder

| Age | Action |
|-----|--------|
| 0h | Quarantine + issue |
| 24h | Slack nudge owner + reviewer |
| 48h | EngMgr assigns pair; flake counts against team WIP |
| 72h | Staff Eng reviews whether test deleted or emergency rewrite; security exceptions re-approved |

---

## 25. Merge queue interaction

On merge queue, a flake in required check blocks landing. Engineers may:

1. Fix forward on the PR.  
2. Quarantine via follow-up PR **only if** policy allows.  
3. Cancel queue entry — not silent `--no-verify`.

Rebase retries that hit the same logic failure do not consume the infra retry token.

---

## 26. Gate matrix rationale (selected debates)

### 26.1 Why microbench is soft on merge

Absolute laptop noise is high; relative +20% on pinned runners for hot paths is enough signal without tanking velocity. Release system bench remains hard.

### 26.2 Why soak is release-not-merge

4h soak cannot gate every PR (NFR-T-02). Abbreviated soak for hotfixes still required with SRE attestation.

### 26.3 Why contracts gate on API touch

Breaking OpenAPI without version bump silently breaks SDK/CLI — P10-13 depends on this gate.

### 26.4 Docs-only filter

Allowed to skip e2e when diff touches only `docs/**` and `.md`. If `docs/**` + `packages/**`, full gates. Path filter tests prevent `docs/foo.md` smuggling code via crafty renames — rely on CODEOWNERS for CI config.

---

## 27. Metrics & dashboards

| Metric | Target |
|--------|--------|
| flake_rate | < 0.5% |
| quarantine_open | trend to 0 |
| quarantine_overdue | 0 |
| mtt_fix_flake | ≤ 48h p50 |
| gate_block_freeze_count | informational |

Publish weekly in eng notes.

---

## 28. Anti-patterns

| Pattern | Ban |
|---------|-----|
| `it.skip` without issue | Yes |
| Retry=3 on logic tests | Yes |
| Quarantine TEN-* casually | Yes |
| Marking soak fail as flake | Yes |
| Disabling coverage gate locally in CI | Yes |
| Using `continue-on-error: true` on required jobs | Yes |


---

## 29. Classification playbook

1. Re-run locally with FakeClock / seed.  
2. Re-run CI once if error shows connection reset / docker pull.  
3. If fails deterministically → product bug, not flake.  
4. If intermittent with shared state → pollution; fix factories.  
5. If only under load → capacity; use P10-07 language.  
6. If tenancy → security path; no quarantine.

Document classifier outcome on the issue within 4 business hours.

---

## 30. Required evidence to un-quarantine

- Link to fix PR.  
- 20 consecutive greens on quarantine nightly **or** 5 consecutive on merge queue after re-enable.  
- Acknowledgement that timing sleeps were removed if that was root cause.

---

## 31. Release train coupling

If release gate soak fails:

| Cause class | Action |
|-------------|--------|
| Capacity | Scale / tune; re-soak |
| Regression | Bisect; block digest |
| Harness infra | Fix harness; do not promote on waive without SRE+Staff |
| Intentional burn same day | Reschedule promote |

Promoting with known G-PERF-1 breach requires executive exception logged — default deny.

---

## 32. Alignment with P1-11 coverage gates

Coverage thresholds (domain ≥ 90%, overall ≥ 80%, adapters ≥ 70%) remain merge gates. Flake policy does not allow dropping coverage to hide untested tenancy branches. Diff coverage on security packages must not decrease without explicit tests added.


---

## 33. Check ownership map

| Check ID | Primary owner | Backup |
|----------|---------------|--------|
| unit-coverage | package CODEOWNERS | Staff Eng |
| integration | adapter owners | Platform |
| contracts | API platform | DX |
| e2e-critical | Fullstack/QA | Staff Eng |
| security-tenancy | Security + API | Staff Sec |
| sast-secrets | Platform | Sec |
| sca | Platform | Sec |
| sdk-cli | DX | Staff Eng |
| bench-compare | Reliability | SRE |
| soak | SRE | Reliability |
| slo-verify | SRE | Reliability |
| reliability-freeze-clear | SRE | EngMgr |

Unowned red checks escalate to EngMgr within one business day.

---

## 34. Examples of acceptable vs unacceptable skips

| Skip | OK? |
|------|-----|
| Docs-only path filter skips e2e | Yes |
| Skip visual snapshot for copy change with issue | Yes short |
| Skip TEN-01 because “CI slow” | **No** |
| Skip soak because “we’ll watch prod” | **No** |
| Skip SCA Critical with Sec waiver + upgrade plan | Conditional |
| Skip migrate job | **No** |

---

## 35. Relationship to branch protection

P1-13 trunk-based development requires these checks on `main`. This document is the **content** of protection rules; P9-04 is the pipeline mechanics; GitHub branch protection must list the merge check IDs from §12.4.


---

## 36. Tooling wishlist (non-blocking)

| Tool | Purpose | Priority |
|------|---------|----------|
| Flaky test detector | Auto-open quarantine issues | P2 |
| Merge queue per-path required checks | Speed | P1 |
| Coverage diff bot | Review aid | P1 |
| Gate simulation in staging | Rehearse release matrix | P0 (manual OK) |

Wishlist items must not delay adopting the matrices in §12.

---

## 37. Sign-off

| Role | Signs |
|------|-------|
| Staff Eng | Matrices + quarantine SLA |
| SRE | Release soak/SLO/freeze gates |
| Staff Sec | Security non-quarantine rule |
| EngMgr | Escalation ladder |

Without sign-off, Phase 12 must not weaken gates in generated CI.


---

## 38. Narrative summary for implementers

Flakes are reliability defects in the *verification* system. Quarantine buys ≤48 hours of honesty, not permanent blindness. Merge gates keep `main` trustworthy for enqueue→execute→observe. Release gates keep production trustworthy for G-REL-1/G-PERF-1/G-REL-2. Security and durability failures are never “just flakes.” Load and chaos reds are usually capacity or design truths. Path filters exist for docs velocity, not for smuggling risk. When unsure, fail closed and ask Staff Eng.

This policy exists so Jobinn can move fast on trunk without normalizing a red CI culture that ships silent job loss or tenancy holes.


---

## 39. Appendix — Suggested CI job naming

```text
ci/lint
ci/unit-coverage
ci/integration
ci/contracts
ci/e2e-critical
ci/security-tenancy
ci/sast-secrets
ci/sca
ci/sdk
ci/cli
ci/bench-compare
nightly/chaos-ci-subset
nightly/load-ramp
release/soak
release/slo-verify
release/image-scan
```

Names should match §12.4 IDs so branch protection and human runbooks stay synchronized. Renames require updating this doc, P9-04, and branch protection in one change set.


---

## 40. Binding reminder

P1-11 §16.4 is the constitutional flake law; this document is the statute for Phase 10 surfaces and CI gates. If they conflict, P1-11 wins on quarantine duration and retry limits; this document wins on merge/release matrix content and security/durability non-quarantine rules. Update both in one RFC if changing the 48h SLA.


---

## 41. Hotfix attestation fields

| Field | Required |
|-------|----------|
| Digest | Yes |
| SRE approver | Yes |
| Staff Eng approver | Yes |
| Skipped soak rationale | Yes if abbreviated |
| Security scans green | Yes |
| Freeze clear | Yes |
| Synthetic enqueue green | Yes |

Attestations stored with promote audit logs (P9-04); absence blocks promote.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 10 flake/gates draft |

**End of JOBINN-P10-12**
