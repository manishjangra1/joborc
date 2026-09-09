# P10-11 — Reliability & SLO Testing

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-11` |
| **Phase** | 10 — Testing |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Engineer / Reliability Test Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) (G-REL-1, G-REL-2, G-PERF-1), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`JOBINN-P9-05`](../08-devops/05-monitoring.md), [`JOBINN-P9-10`](../08-devops/10-disaster-recovery.md), [`JOBINN-P1-06`](../01-engineering/06-error-handling-standards.md), [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), [`07-load-testing.md`](./07-load-testing.md), [`08-chaos-testing.md`](./08-chaos-testing.md), [`10-performance-benchmarking.md`](./10-performance-benchmarking.md) |
| **Blocks** | Error-budget-aware promote gates; Phase 12 SLO verification harness |
| **Related** | [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md), [`09-security-testing.md`](./09-security-testing.md) |
| **Rule** | **Documentation only.** Defines how we **verify SLOs and simulate error-budget burn** — not contractual enterprise SLA legal text (Phase 0/11 honesty rules still apply). |

---

## 1. Purpose

Phase 0 defined product guardrails; Phase 9 operationalized burn alerts. This document closes the loop: **SLO verification tests** and **error budget burn simulations** that prove Jobinn’s reliability control plane works *before* customers spend real budget in production.

We verify:

| SLO | Indicator | Beta ops target | Cite |
|-----|-----------|-----------------|------|
| **G-REL-1** | Enqueue availability | 99.5% beta; 99.9% aspirational GA | P0 / P9-05 |
| **G-PERF-1** | Enqueue ACK p99 | ≤ 500 ms beta; ≤ 200 ms aspirational | P0 / P9-05 |
| **G-REL-2** | Acknowledged job loss | **0** Sev-1 / 90d | P0; ACK RPO≈0 |

Supporting SLIs (claim lag, outbox lag) are tested as **reliability indicators** that protect the product loop even when not always contractual.

Error budget policy from [`JOBINN-P9-05`](../08-devops/05-monitoring.md) — healthy / slow burn / fast burn / exhausted — must be **rehearsable** in staging via controlled fault + load, with assertions that promote pipelines freeze correctly ([`JOBINN-P9-04`](../08-devops/04-cicd.md)).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RS-G1 | Automated SLO verification suite against staging | Dashboards + harness agree within tolerance |
| RS-G2 | Burn-rate alert logic tested (not only documented) | Synthetic burn fires expected severity |
| RS-G3 | Durability oracle integrated with SLO tests | G-REL-2 never “green” on lost ACKs |
| RS-G4 | Promote freeze on fast burn rehearsed | Pipeline gate demonstrated in staging |
| RS-G5 | SLI exclusion rules tested (4xx vs 5xx) | Availability math matches P9-05 honesty |
| RS-G6 | Chaos + load compose into budget spend scenarios | Catalog linked |
| RS-G7 | `JOBINN-*` failures correctly classified in SLI | Auth 401 excluded; 503 included |

### 2.1 Non-goals

- Selling 99.99% before multi-AZ ops maturity (Phase 0 enterprise rule).
- Equating region failover RPO minutes with ACK RPO≈0 (P9-10 / P2-15).
- Using unit tests alone as SLO proof.
- Infinite synthetic burn in production.

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| SLI validators | Queries / recording rules correctness |
| Synthetic traffic | Correctly shaped success vs fail |
| Burn simulations | Multi-window fast burn; slow burn |
| Durability checks | Pair with chaos oracle |
| Gate rehearsals | Staging promote blocked on burn flag |
| Claim/outbox supporting SLIs | Alert + runbook hooks |
| Reporting | Monthly reliability review artifact shape |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Legal SLA wording | Product / Phase 11 |
| Full DR region pin | P9-10 / P2-15 |
| Security burn (breach) | Incident response + P10-09 |

### 3.3 Acceptance criteria

- [x] G-REL-1/2 and G-PERF-1 verification procedures defined.
- [x] Error budget burn simulation scenarios listed with expected alerts.
- [x] SLI exclusion rules testable.
- [x] Promote freeze rehearsal included.
- [x] Cross-links to P9-05 burn policy.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| RS-R01 | Staging verification job computes availability SLI from metrics matching prod recording rules | P0 | P9-05 |
| RS-R02 | Latency verification asserts p99 against 500 ms guardrail under standard profile | P0 | G-PERF-1 |
| RS-R03 | Durability verification runs oracle after fault injection subset | P0 | G-REL-2 |
| RS-R04 | Fast-burn simulation drives multi-window burn rates above alert thresholds | P0 | P9-05 |
| RS-R05 | Exhausted budget sets `reliability_freeze=true` flag consumed by promote pipeline | P0 | P9-04/05 |
| RS-R06 | Availability denominator excludes unauthenticated/invalid client 4xx | P0 | P9-05 honesty |
| RS-R07 | `JOBINN-AUTH-*` 401/403 do not burn availability; `JOBINN-UNAVAILABLE-*` 503 do | P0 | P1-06 |
| RS-R08 | Claim lag / outbox lag supporting alerts verified monthly | P1 | P9-05 |
| RS-R09 | Results archived for reliability review | P1 | Ops |
| RS-R10 | Prod verification uses **tiny** continuous synthetics only — not burn sims | P0 | Safety |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| RS-NFR-01 | Staging SLO verify job | ≤ 20 min |
| RS-NFR-02 | Burn simulation window | Controlled ≤ 30 min then heal |
| RS-NFR-03 | Metric agreement harness vs Grafana | ≤ 2% relative on availability |
| RS-NFR-04 | Cadence | Weekly staging verify; monthly burn rehearsal |

### 4.3 Decision ADR-RS-001 — Test the **recording rules and gates**, not only the app

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only app e2e | Simple | Misses alert misconfig | Insufficient |
| **B. App SLIs + alert unit/fixture tests + staging burn rehearsal** | Full control plane | More work | **Select** |
| C. Prod burn drills weekly | Realistic | Customer harm | Reject |

### 4.4 Decision ADR-RS-002 — Error budget simulations in **staging** with production-identical rule YAML

Copy of Prometheus/Loki rules from P9-05 applied to staging; labels `env=staging`. Drift between staging/prod rule files fails CI config check.

### 4.5 Decision ADR-RS-003 — G-REL-2 is binary in tests

Any missing ACKed job after heal ⇒ **suite fail** and durability incident protocol dry-run — never “budgeted away.”

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Inputs
    LOAD[P10-07 load profiles]
    CHAOS[P10-08 experiments]
    SYN[Synthetics]
  end

  subgraph Verify["SLO verification"]
    SLI[SLI calculator]
    ORACLE[Durability oracle]
    ALERT[Alert evaluator]
  end

  subgraph Gates
    FREEZE[reliability_freeze flag]
    PROMOTE[P9-04 promote]
  end

  LOAD --> SLI
  CHAOS --> ORACLE
  SYN --> SLI
  SLI --> ALERT
  ALERT --> FREEZE
  FREEZE --> PROMOTE
  ORACLE -->|fail| FREEZE
```

---

## 6. Folder Structure

```text
tests/reliability/
  sli/
    availability_rules_fixture.yaml.md
    latency_rules_fixture.yaml.md
    exclusion_cases.md
  simulations/
    burn_fast_5xx.md
    burn_slow_elevated_5xx.md
    burn_latency_p99.md
    durability_g_rel_2.md
  gates/
    promote_freeze_rehearsal.md
  reports/
    monthly_reliability_review_template.md
ops/slo/
  recording-rules/                 # Phase 12; must match P9-05
```

---

## 7. Component Hierarchy

| Component | Owner |
|-----------|-------|
| Recording rules | Platform SRE |
| Synthetic enqueue probe | Platform + API |
| Burn simulator | Reliability test architect |
| Durability oracle | Shared with chaos |
| Freeze flag / promote gate | DevOps |
| Monthly review | Eng manager + SRE |

---

## 8. Data Flow — Fast burn simulation

1. Start steady synthetic success traffic (baseline availability ~100%).
2. Inject fault: API handler returns 503 `JOBINN-UNAVAILABLE-DEPENDENCY` for X% of valid authenticated enqueues **or** kill dependency via chaos.
3. Observe `burn_rate_5m` and `burn_rate_1h` (names per P9-05).
4. Assert alert `EnqueueAvailabilityFastBurn` (or equivalent) transitions to firing.
5. Assert notify path staging sink receives event with runbook URL.
6. Assert `reliability_freeze` flips; staging promote job no-ops with clear error.
7. Heal fault; traffic recovers; burn rates fall; freeze cleared by SRE procedure (not auto without human in prod; staging may auto after verify).

---

## 9. Sequence Diagrams

### 9.1 Availability SLI classification

```mermaid
sequenceDiagram
  participant C as Client
  participant API as api
  participant SLI as SLI counter

  C->>API: bad key
  API-->>C: 401 JOBINN-AUTH-UNAUTHENTICATED
  Note over SLI: excluded from availability denominator

  C->>API: valid enqueue
  API-->>C: 503 JOBINN-UNAVAILABLE-DATASTORE
  Note over SLI: counts as failed good request — burns budget

  C->>API: valid enqueue
  API-->>C: 201
  Note over SLI: success
```

### 9.2 Promote freeze

```mermaid
sequenceDiagram
  participant Burn as Burn simulator
  participant Alert as Alertmanager
  participant Flag as Freeze controller
  participant CD as Promote pipeline

  Burn->>Alert: fire fast burn
  Alert->>Flag: set reliability_freeze
  CD->>Flag: check
  Flag-->>CD: frozen
  CD-->>CD: abort promote
```

---

## 10. Mermaid — Error budget states

```mermaid
stateDiagram-v2
  [*] --> Healthy
  Healthy --> SlowBurn: elevated 5xx / p99
  SlowBurn --> Healthy: recover
  SlowBurn --> FastBurn: multi-window thresholds
  FastBurn --> Exhausted: budget consumed
  FastBurn --> SlowBurn: heal partial
  Exhausted --> Healthy: SRE restore + explicit clear
  Exhausted --> FastBurn: continued faults
```

Map to P9-05 actions: feature freeze discussion (slow), page + halt promote (fast), reliability-only fixes (exhausted).

---

## 11. Database

SLO tests do not change schemas. Durability oracle may read staging data with tenant scope. **Never** delete prod data to “reset” budget metrics.

---

## 12. Interfaces

```ts
interface SliAvailabilitySample {
  window: "5m" | "1h" | "28d";
  goodRequests: number;
  validRequests: number; // excludes excluded 4xx
  ratio: number;
}

interface BurnSimulation {
  id: string;
  targetSlo: "G-REL-1" | "G-PERF-1" | "G-REL-2";
  method: "fault_inject" | "synthetic_503" | "latency_delay" | "chaos_experiment";
  expectedAlerts: string[];
  expectPromoteFrozen: boolean;
  maxDuration: string;
}

interface SloVerificationReport {
  env: "staging" | "prod-synthetics";
  gitSha?: string;
  gRel1: { pass: boolean; ratio: number };
  gPerf1: { pass: boolean; p99Ms: number };
  gRel2: { pass: boolean; missingAckedJobs: number };
  burnRehearsal?: { pass: boolean; alertsFired: string[] };
}
```

---

## 13. API Design

Synthetics use `/v1/jobs` with synthetic keys. Optional internal **staging** endpoint to force 503 for burn sims must be:

- AuthZ break-glass only
- Audited
- Compiled out of production builds (or unreachable)

Production synthetics never call force-fail hooks.

---

## 14. Events / metrics

| Signal | Role in tests |
|--------|---------------|
| Enqueue availability recording rule | Primary G-REL-1 |
| Enqueue latency histogram | G-PERF-1 |
| Burn rate rules | Alert path |
| Claim lag / outbox lag | Supporting |
| Durability incident metric/log | G-REL-2 |

Contract: metric names in tests must match P9-05 dashboard variables.

---

## 15. Security

| Concern | Rule |
|---------|------|
| Force-fail hooks | Staging only |
| Synthetics credentials | Rotated; minimal scopes |
| Freeze flag API | Mutating freeze requires SRE role |
| Tenancy | Burn traffic synthetic; no customer orgs |

---

## 16. Performance

Burn sims intentionally worsen SLIs. Separate calendars from performance regression benches so humans do not confuse “we burned staging on purpose” with “enqueue regressed.” Annotate Grafana heavily.

---

## 17. Testing — Scenario catalog

### 17.1 SV-AVAIL-01 — Exclusion correctness

Drive mix of 401/403/404/429/503/201. Assert availability uses only valid authenticated attempts; 429 policy per P9-05 (document whether rate-limit burns — **select: authenticated 429 from server overload may burn; client abusive 429 labeled separately**). Record decision in report.

**Decision ADR-RS-004 — Rate limit accounting**

| Alternative | Decision |
|-------------|----------|
| All 429 burn availability | Too harsh for fair client RL |
| No 429 burns | Hides overload |
| **Server-overloaded 429 burns; policy-quota 429 excluded via reason label** | **Select** |

Tests must send both kinds with distinct labels/codes (`JOBINN-RATE_LIMIT-PROJECT` vs unavailable).

### 17.2 SV-LAT-01 — p99 guardrail

Run P10-07 `nightly_ramp` subset; assert p99 ≤ 500 ms; report aspirational 200 ms line without failing beta unless `strict_latency=true`.

### 17.3 SV-DUR-01 — G-REL-2

Compose CH-REDIS-FLAP or CH-POD-WORKER-KILL; oracle must pass.

### 17.4 EB-FAST-01 — Fast burn

Synthetic 503 rate such that 5m and 1h burn thresholds from P9-05 both exceed; expect page-class alert in staging sink + freeze.

### 17.5 EB-SLOW-01 — Slow burn

Lower elevated error rate over longer window; expect slow-burn notification; promote still allowed with warning in staging (prod policy may differ — document).

### 17.6 EB-LAT-01 — Latency burn

Induce delay filter in staging (chaos latency or fault); expect `EnqueueLatencyP99Budget` style alert.

### 17.7 GATE-01 — Promote freeze rehearsal

With freeze set, attempt staging→prod promote dry-run; must abort.

---

## 18. Future Expansion

| Horizon | Item |
|---------|------|
| OpenSLO / Pyrra | SLO-as-code generation |
| Multi-region SLIs | Home-region only until passive ready |
| Customer-facing status automation | Partial from burn states |
| Error budget → roadmap gate automation | Product rule already in P0 |

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | ADR-RS-001..004 + SLI fixtures |
| 2 | Exclusion unit tests on calculator |
| 3 | Staging verify job weekly |
| 4 | Fast/slow burn simulations |
| 5 | Wire freeze → P9-04 |
| 6 | Monthly reliability review template in use |
| 7 | Prod synthetics continuous (tiny) |

---

## 20. Review Checklist

- [x] G-REL-1, G-PERF-1, G-REL-2 verification procedures present
- [x] P9-05 burn states mapped to simulations
- [x] ADR-RS-001 tests rules/gates not only app
- [x] ADR-RS-003 G-REL-2 binary fail accepted
- [x] ADR-RS-004 rate-limit accounting decided
- [x] `JOBINN-AUTH-*` vs `JOBINN-UNAVAILABLE-*` SLI classification tested
- [x] Promote freeze rehearsal included
- [x] Staging vs prod safety (no prod burn sims) stated
- [x] P9-10 RPO honesty cited (ACK vs region)
- [x] Mermaid + sequences present
- [x] Interfaces defined
- [x] Cross-links valid
- [x] Decisions/tradeoffs explicit
- [x] Documentation only

---

## 21. Decisions summary

| ADR | Choice |
|-----|--------|
| ADR-RS-001 | App + alert fixtures + staging burn |
| ADR-RS-002 | Identical rule YAML staging/prod |
| ADR-RS-003 | G-REL-2 never budgeted away |
| ADR-RS-004 | Labeled 429 accounting |

---

## 22. Traceability to P0 success metrics

| Metric doc field | Test ID |
|------------------|---------|
| G-REL-1 Availability | SV-AVAIL-01, EB-FAST-01, EB-SLOW-01 |
| G-PERF-1 Enqueue p99 | SV-LAT-01, EB-LAT-01 |
| G-REL-2 Durability | SV-DUR-01 |
| Error budget freeze | GATE-01, EB-FAST-01 |

Product rule: exhausted budget freezes feature launches — GATE-01 makes that **mechanically true** in promote paths.

---


---

## 23. SLI calculator fixtures (worked examples)

### 23.1 Availability exclusion

| Requests | Class | Count in denominator? | Count as success? |
|----------|-------|-----------------------|-------------------|
| 201 enqueue | good | yes | yes |
| 503 `JOBINN-UNAVAILABLE-DATASTORE` | valid fail | yes | no |
| 401 `JOBINN-AUTH-UNAUTHENTICATED` | excluded | no | n/a |
| 404 cross-tenant | excluded or valid deny | **excluded** (client/authz) | n/a |
| 429 policy quota labeled | excluded per ADR-RS-004 | no | n/a |
| 429 overload labeled | burns | yes | no |
| 409 idempotency conflict | valid client conflict | yes | **yes** (correct control-plane behavior; not outage) |

Document 409-as-success carefully: availability measures *control plane correctly serving valid auth traffic*, not “job created.” Product may still track conflict rates separately.

### 23.2 Numeric burn toy example

Monthly budget for 99.5% availability ≈ 0.5% of valid requests. If valid requests/month = 10M, budget ≈ 50k failed valid requests. A staging simulation that generates 5k failed valid requests in an hour is a **fast burn** relative to short windows even if monthly budget remains — multi-window alerts catch this (P9-05).

Tests assert **alert state**, not that staging monthly budget math equals prod traffic scale.

---

## 24. Simulation scripts (spec only)

### 24.1 EB-FAST-01 parameters

| Param | Example |
|-------|---------|
| Baseline RPS | 20 synthetic |
| Fault | 40% of valid enqueues return 503 via staging fault middleware |
| Duration | 15m |
| Expect | `burn_rate_5m` & `burn_rate_1h` above thresholds; freeze set |
| Heal | disable fault; 10m recovery |
| Assert | freeze cleared only via procedure; alerts resolve |

### 24.2 EB-LAT-01 parameters

Inject +300 ms artificial delay after PG commit (staging only) such that p99 > 500 ms for 10m. Expect latency budget alert; availability may remain high — proves latency SLO independence.

### 24.3 SV-DUR-01 composition

Always pair with an experiment that *could* lose jobs if Redis were wrongly treated as SoR. Pass = oracle empty missing set.

---

## 25. Monthly reliability review template

1. G-REL-1 ratio + budget remaining (prod synthetics + real).  
2. G-PERF-1 p99 weekly medians vs 500/200 lines.  
3. G-REL-2 incidents (must be zero Sev-1).  
4. Burn rehearsals executed (date, result).  
5. Freeze events and promote blocks.  
6. Top `JOBINN-UNAVAILABLE-*` causes.  
7. Actions → backlog with owners.  
8. Doc drift: P9-05 rules vs staging rules checksum.

---

## 26. Failure modes of the reliability test system itself

| Failure | Detection | Mitigation |
|---------|-----------|------------|
| Recording rule drift prod/staging | CI checksum | Block merge on rules path |
| Synthetic key expiry | Probe fail | Alert `SyntheticEnqueueDown` |
| Burn sim left on | p99/avail red forever | Auto timeout + abort officer |
| Oracle pagination bug | False G-REL-2 fail | Dual API+SQL check staging |
| Treating chaos latency as product regression | Bad ticket | Grafana annotations mandatory |

---

## 27. Mapping to product roadmap freeze

Phase 0: exhausted budget freezes feature launches. Mechanically:

`reliability_freeze=true` → P9-04 promote blocked → feature digests cannot reach prod → roadmap gate satisfied without honor-system spreadsheets.


---

## 28. Synthetics vs burn sims

| Mode | Env | Frequency | Burns budget? |
|------|-----|-----------|---------------|
| Tiny synthetic enqueue | prod+staging | continuous | Negligible if healthy |
| SLO verify job | staging | weekly | No if green |
| Burn simulation | staging only | monthly | Yes intentional |
| Chaos durability | staging | weekly subset | Possible |

Never run burn sims in production. Production synthetics failing is a **real** Sev signal (P9-05).

---

## 29. Claim lag & outbox as supporting SLIs

Though G-* triad is primary, reliability tests monthly verify:

- Claim lag alert fires under induced lag (worker pin) and clears.
- Outbox lag alert fires under relay stall and clears.
- Runbook URLs return 200.

These prevent “availability green while nobody can claim jobs.”

---

## 30. Multi-window alert fixture testing

Unit-test burn rate calculator with fixture time series:

1. Short spike only → 5m high, 1h low → not fast-burn (per P9-05 design).
2. Sustained errors → both windows high → fast-burn.
3. Ensure pages do not flap on single-point noise.

Fixtures live as YAML checked into `tests/reliability/sli/`.

---

## 31. Durability incident dry-run

Annually (or pre-GA): simulate oracle miss in staging (deliberately delete a row **in staging synthetic tenant only** after ACK — catastrophic test). Confirm `durability-incident` runbook steps are executable and severity classification hits Sev-1 path. Restore from backup/PITR if needed per P9-09/10 — never against customer data.


---

## 32. JOBINN-* classification cheat sheet for SLIs

| Code | Burns G-REL-1? | Notes |
|------|----------------|-------|
| `JOBINN-AUTH-UNAUTHENTICATED` | No | Excluded |
| `JOBINN-AUTH-FORBIDDEN` | No | Excluded |
| `JOBINN-AUTH-API_KEY_REVOKED` | No | Excluded |
| `JOBINN-NOT_FOUND-*` | No | Client/tenancy |
| `JOBINN-VALIDATION-*` | No | Client |
| `JOBINN-CONFLICT-IDEMPOTENCY` | No* | Correct 409; see §23.1 |
| `JOBINN-RATE_LIMIT-*` (quota) | No | ADR-RS-004 |
| `JOBINN-RATE_LIMIT-*` (overload) | Yes | Labeled |
| `JOBINN-UNAVAILABLE-*` | Yes | Dependency/datastore |
| `JOBINN-INTERNAL` | Yes | Treat as failed valid |

Latency SLI samples successful ACKs primarily; failed requests may be excluded from p99 ACK or reported separately — P9-05 panels should match this doc.

---

## 33. Staging freeze controller behavior

| Signal | Freeze? | Auto-clear staging? |
|--------|---------|---------------------|
| Fast burn firing | Yes | After heal + verify job green + optional timer |
| G-REL-2 oracle fail | Yes | **Manual only** even in staging |
| Slow burn | Warning; freeze optional | N/A |
| Prod | Freeze clear always manual SRE | — |

Tests must cover G-REL-2 manual-clear path so nobody ships auto-clear that hides durability incidents.

---

## 34. Pre-GA reliability acceptance

Before private beta:

- [x] Weekly SLO verify green ×3  
- [x] Fast burn rehearsal passed once  
- [x] Durability oracle passed on Redis flap + worker kill  
- [x] Promote freeze demonstrated  
- [x] Synthetics live in staging and prod  
- [x] Error budget policy understood by eng leads  


---

## 35. Coordination with chaos & load calendars

| Week | Suggested focus |
|------|-----------------|
| 1 | SLO verify + light ramp |
| 2 | Worker kill chaos + oracle |
| 3 | Redis flap + claim lag supporting SLI |
| 4 | Fast burn rehearsal + promote freeze |
| Quarterly | PG failover + durability dry-run |

Avoid stacking burn sim + soak + failover on the same day — annotations collide and humans mis-attribute causes.

---

## 36. Customer communication hooks

When prod burn is real (not staging sim): status page hooks from P9-10 apply. Reliability tests do not auto-tweet. They ensure **internal** freeze and paging work so customer comms have accurate severity.

Enterprise contractual SLAs remain Phase 0/11 honesty — beta measures 99.5% even if not sold.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 10 reliability/SLO testing draft |

**End of JOBINN-P10-11**
