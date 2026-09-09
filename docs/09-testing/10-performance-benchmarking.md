# P10-10 — Performance Benchmarking

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-10` |
| **Phase** | 10 — Testing |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Engineer / Reliability Test Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) (NFR-01, NFR-04), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) (G-PERF-1), [`JOBINN-P2-06`](../02-architecture/06-queue-layer.md), [`JOBINN-P2-08`](../02-architecture/08-worker-runtime.md), [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`JOBINN-P9-05`](../08-devops/05-monitoring.md), [`07-load-testing.md`](./07-load-testing.md) |
| **Blocks** | Phase 12 microbench packages; regression bench CI jobs |
| **Related** | [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md), [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md) |
| **Rule** | **Documentation only.** Benchmark contracts and budgets — no shipped bench binaries in this phase. |

---

## 1. Purpose

Load testing ([`07-load-testing.md`](./07-load-testing.md)) answers: “Does the deployed system hold SLOs under concurrency?” **Performance benchmarking** answers a sharper engineering question: “Did this PR make enqueue ACK or claim/lease **intrinsically slower**?”

This document freezes:

1. **Latency budgets** for p99 enqueue ACK (G-PERF-1 / NFR-01) and claim/lease hot path (P2-06 / NFR-04).
2. **Regression benches** that run in CI with statistical discipline (not single-shot noise).
3. Separation between **microbenches** (domain/adapters in isolation) and **system benches** (staging profiles).
4. How benchmark failures relate to merge gates without turning CI into a flake factory ([`JOBINN-P1-11`](../01-engineering/11-testing-standards.md)).

Benchmarks defend the north-star DX — `await jobs.enqueue(...)` must stay fast after durable persist — without pretending Redis lease p99 equals end-to-end product latency.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| PB-G1 | Publish normative latency budgets | Engineers cite one table |
| PB-G2 | Detect enqueue p99 regressions before release | Bench gate or nightly bisect |
| PB-G3 | Detect claim/lease regressions on Redis hot path | Adapter benches + staging |
| PB-G4 | Statistical method frozen | Median of N runs; ignore warmup |
| PB-G5 | Budgets align with P0 SLOs and P9 dashboards | Same 500 ms / 200 ms lines |
| PB-G6 | Typed errors under overload still measured | `JOBINN-UNAVAILABLE-*` not counted as “fast success” |
| PB-G7 | Extensible to workflows later | Harness hooks only |

### 2.1 Non-goals

- Replacing soak/load profiles (those remain P10-07).
- Guaranteeing customer-region p99 from laptop microbenches.
- Exactly-once performance mythology.
- Gaming benches by disabling fsync or skipping persist-before-ACK.

---

## 3. Scope

### 3.1 In scope

| Class | What |
|-------|------|
| Budget tables | Enqueue ACK, lease Lua/path, claim API, heartbeat, complete |
| Microbench | Pure retry math, idempotency fingerprint, RBAC predicates (optional) |
| Adapter bench | Postgres enqueue TX; Redis lease |
| System bench | Staging fixed-hardware profile subset |
| Regression policy | % thresholds, baseline storage, flake handling |
| Reporting | JSON + PR comment summary |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Chaos-induced latency | [`08-chaos-testing.md`](./08-chaos-testing.md) |
| Error budget burn math | [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md) |
| Frontend LCP/INP | Phase 5–6 a11y/perf notes |

### 3.3 Acceptance criteria

- [x] p99 enqueue and claim budgets tabulated with P0/P2 cites.
- [x] Regression method (runs, warmup, compare %) defined.
- [x] Honesty rules: no bench that skips durable commit.
- [x] Gate matrix: which benches block PR vs nightly.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| PB-R01 | Normative budget table includes beta p99 ACK ≤ 500 ms and aspirational ≤ 200 ms | P0 | G-PERF-1, NFR-01 |
| PB-R02 | Claim/lease Redis hot-path budget p99 ≤ 50 ms regional (arch) documented separately from E2E claim lag | P0 | P2-06 |
| PB-R03 | E2E claim freshness light-load p50 ≤ 1 s remains NFR-04 system target | P0 | MVP |
| PB-R04 | Benches that measure enqueue MUST include durable Postgres commit path | P0 | G-REL-2 |
| PB-R05 | Regression compare uses stored baseline per `main` digest on reference runners | P0 | CI |
| PB-R06 | Failures emit structured report with before/after histograms | P0 | DX |
| PB-R07 | Overload benches classify `JOBINN-RATE_LIMIT-*` / `JOBINN-UNAVAILABLE-*` separately | P0 | P1-06 |
| PB-R08 | Microbenches never alone gate GA release | P0 | P1-11 §15 |
| PB-R09 | Staging system bench shares SLI names with P9-05 panels | P1 | P9-05 |
| PB-R10 | Clock/RNG deterministic in microbenches | P0 | P1-11 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| PB-NFR-01 | PR microbench job | ≤ 5 min |
| PB-NFR-02 | Nightly system bench | ≤ 30 min |
| PB-NFR-03 | Noise control | Warmup discarded; ≥ 30 iterations micro; ≥ 3 reps system |
| PB-NFR-04 | Regression threshold | Alert at +10% p99; fail at +20% on reference hardware (tunable) |

### 4.3 Decision ADR-PB-001 — Dual-track: microbench (PR signal) + system bench (release truth)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Only k6 load | Realistic | Slow; noisy for PR | Insufficient alone |
| B. Only microbench | Fast | Misses integration regressions | Insufficient alone |
| **C. Microbench PR + system bench nightly/pre-release** | Balanced | Two pipelines | **Select** |

### 4.4 Decision ADR-PB-002 — Budget honesty layers

| Layer | Metric | Binding? |
|-------|--------|----------|
| Product SLO | Enqueue ACK p99 (G-PERF-1) | **Yes** for release |
| Architecture | Redis lease p99 20–50 ms | Engineering budget |
| Product freshness | Claim lag p50 ≤ 1 s light (NFR-04) | **Yes** beta best-effort doc |
| Micro | Fingerprint hash ns | Informational |

Mixing layers in one gate causes false failures or false confidence.

### 4.5 Decision ADR-PB-003 — Reference runners, not developer laptops

Baselines captured on **pinned CI runner class** or staging node type. Laptop results are advisory only.

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph PR["PR"]
    MB[Micro / adapter benches]
    CMP[Compare to main baseline]
  end

  subgraph Nightly
    SYS[System bench profile]
    K6[Optional subset of P10-07]
  end

  subgraph Store
    BL[(Baseline store)]
    REP[Reports]
  end

  MB --> CMP
  CMP --> BL
  SYS --> BL
  CMP --> REP
  SYS --> REP
```

---

## 6. Folder Structure

```text
tests/bench/
  micro/
    idempotency_fingerprint.bench.md
    retry_backoff.bench.md
    rbac_predicate.bench.md
  adapter/
    pg_enqueue_tx.bench.md
    redis_lease.bench.md
  system/
    enqueue_ack_p99.bench.md
    claim_lag_light.bench.md
  baselines/
    README.md                    # how baselines update
  scripts/
    compare_thresholds.md        # normative algorithm
```

---

## 7. Component Hierarchy

| Component | Owner |
|-----------|-------|
| Domain microbenches | Domain package owners |
| Adapter benches | Infra adapter owners |
| System benches | SRE + API/worker |
| Baseline store | Platform CI |
| Budget table changes | RFC + Staff Eng (affects G-PERF-1 narrative) |

---

## 8. Data Flow — Regression compare

1. On `main` green: publish baseline artifact `{git_sha, p50, p95, p99, n, runner_label}`.
2. On PR: run same bench harness with same `runner_label`.
3. Discard warmup iterations.
4. Compute relative delta: `(pr_p99 - base_p99) / base_p99`.
5. If delta > fail threshold → CI fail with histogram plot in report.
6. If between warn and fail → comment warning; merge allowed unless path is hot (`enqueue`, `lease`).
7. Baseline updates only from `main`, never from PR branches.

---

## 9. Sequence Diagrams

### 9.1 Enqueue ACK system bench sample

```mermaid
sequenceDiagram
  participant B as Bench harness
  participant API as api
  participant PG as Postgres

  loop iterations after warmup
    B->>API: POST /v1/jobs
    API->>PG: durable TX
    PG-->>API: commit
    API-->>B: 201
    B->>B: record ACK latency
  end
  B->>B: compute p50/p95/p99
```

### 9.2 Claim lease adapter bench

```mermaid
sequenceDiagram
  participant B as Bench
  participant Lease as RedisLeaseStore
  participant RD as Redis

  B->>Lease: lease(batch=N)
  Lease->>RD: Lua pop+inflight
  RD-->>Lease: jobs+tokens
  Lease-->>B: result
  B->>B: record lease latency only
```

---

## 10. Mermaid — Budget stack

```mermaid
flowchart TB
  subgraph Product["Product-visible"]
    ACK["Enqueue ACK p99 ≤ 500ms beta / 200ms aspirational"]
    LAG["Claim lag p50 ≤ 1s light load"]
  end

  subgraph Internal["Internal engineering"]
    PG["PG commit component"]
    RL["Redis lease p99 ≤ 50ms"]
    NET["ALB/network overhead"]
  end

  ACK --> PG
  ACK --> NET
  LAG --> RL
  LAG --> NET
```

---

## 11. Database

| Concern | Bench rule |
|---------|------------|
| Isolation | Use dedicated bench schema/tenant on staging |
| Vacuum/stats | Stabilize before system bench windows |
| Connection pool | Measure pool wait as secondary signal |
| Size | Seed realistic row counts; empty DB benches are invalid for release |

---

## 12. Interfaces

```ts
interface LatencyBudget {
  name: "enqueue_ack" | "redis_lease" | "claim_lag_e2e" | "complete_ack";
  p50Ms?: number;
  p99Ms: number;
  binding: "slo" | "arch" | "informational";
  cite: string;
}

interface BenchResult {
  name: string;
  runnerLabel: string;
  gitSha: string;
  warmupIters: number;
  iters: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  errorCounts: Record<string, number>; // JOBINN-* 
}

interface BenchComparePolicy {
  warnDeltaP99: 0.10;
  failDeltaP99: 0.20;
  minIters: number;
  requireRunnerLabelMatch: true;
}
```

### 12.1 Normative budgets (beta)

| Name | p50 | p99 | Binding | Cite |
|------|-----|-----|---------|------|
| `enqueue_ack` | ≤ 50 ms aspirational | ≤ **500 ms** beta; ≤ 200 ms aspirational | SLO | G-PERF-1, NFR-01 |
| `redis_lease` | ≤ 10–20 ms | ≤ **50 ms** regional | Arch | P2-06 |
| `claim_lag_e2e` | ≤ **1 s** light | Document under load | Product NFR | NFR-04 |
| `complete_roundtrip` | — | Track regression | Eng | P2-08 |
| `idempotency_fingerprint` | — | Informational micro | Info | P1-11 |

---

## 13. API Design

Benches use public `/v1` for system measurements. No “fast path” benchmark endpoint that skips auth, tenancy, or durable write — such an endpoint would falsify G-PERF-1 and is **forbidden**.

Admin-only reconciler triggers may appear in setup, not in timed sections.

---

## 14. Events

System benches should not assert AsyncAPI. They may assert **metric names** stable with P2-13 / P9-05:

- `enqueue_ack_latency` histogram
- `lease_latency` histogram
- `claim_lag` histogram

Drift between bench harness timers and OTel histograms > 15% warrants investigation (clock skew or sampling bias).

---

## 15. Security

| Rule | Detail |
|------|--------|
| Keys | Synthetic staging credentials |
| Payloads | Non-sensitive lorem; never customer exports |
| Cross-tenant | Benches must still set tenant scope (no God-mode timer API) |
| Results | Public PR comments show numbers only — no secrets |

---

## 16. Performance — Methodology

### 16.1 Warmup

Discard first W iterations (default W=10% or fixed 50 for micro). JIT/connection pools skew cold starts.

### 16.2 Statistics

Report p50/p95/p99; do not gate on mean alone. For microbenches, prefer library support (Benchmark.js / Criterion / Go testing benchstat-class). Cross-language SDKs are out of scope for server benches.

### 16.3 Avoiding false regressions

| Cause | Mitigation |
|-------|------------|
| Noisy neighbors on shared CI | Pinned runner / larger machine for system bench |
| Baseline from different shape | `runner_label` must match |
| Payload size change | Fix payload bytes in profile |
| Parallel PR contention on staging | Serialize system bench namespace |

### 16.4 Relationship to load tests

| | Benchmark | Load |
|--|-----------|------|
| Goal | Regression vs baseline | Capacity + SLO under concurrency |
| Concurrency | Low–moderate | High |
| Duration | Minutes | Up to soak hours |
| Gate | PR warn/fail micro; release system | Promote soak |

---

## 17. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Harness tests | Compare algorithm unit-tested |
| Canary slowdown | Inject sleep in CI self-test to prove gate fires |
| Flake | Infra noise → rerun once; persistent → quarantine bench with SRE owner ([`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md)) |
| Honesty canary | Bench that mocks PG commit must not be labeled `enqueue_ack` SLO |

---

## 18. Future Expansion

| Horizon | Item |
|---------|------|
| Continuous profiling | Pyroscope/Parca on staging during benches |
| Multi-region RTT budgets | After P2-15 |
| Workflow step benches | Fan-out scheduling cost |
| Customer-published SLOs | Contractual p99 only after ops maturity (P0 enterprise rule) |

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve budgets + ADR-PB-001/002/003 |
| 2 | Adapter benches PG enqueue + Redis lease |
| 3 | Baseline store on `main` |
| 4 | PR compare comments |
| 5 | System enqueue p99 nightly |
| 6 | Claim lag light profile |
| 7 | Wire release gate to system bench + P10-07 soak |
| 8 | Optional continuous profiling |

---

## 20. Review Checklist

- [x] G-PERF-1 / NFR-01 enqueue p99 budgets tabulated
- [x] NFR-04 claim lag and P2-06 lease budgets separated (ADR-PB-002)
- [x] Persist-before-ACK honesty required for enqueue benches
- [x] Dual-track micro vs system selected
- [x] Regression deltas (+10% warn / +20% fail) defined
- [x] Reference runners required
- [x] `JOBINN-*` overload codes separated from success latency
- [x] Mermaid + sequences present
- [x] Interfaces for BenchResult / budgets specified
- [x] Cross-links to P1-11, P0, P2-06/08, P9-05, P10-07
- [x] Decisions/tradeoffs explicit
- [x] Documentation only

---

## 21. Decisions summary

| ADR | Choice |
|-----|--------|
| ADR-PB-001 | Micro PR + system nightly/release |
| ADR-PB-002 | Layered budgets (SLO vs arch vs info) |
| ADR-PB-003 | Pinned reference runners for baselines |
| ADR-PB-004 | No fast-path API that skips durability |

---

## 22. Worked example — Interpreting a regression

Suppose `main` baseline `enqueue_ack` p99 = 180 ms on `runner=staging-bench-m5`. PR reports p99 = 240 ms (+33%).

| Check | Action |
|-------|--------|
| Runner label match? | If no → invalid result |
| Payload/profile identical? | If no → fix harness |
| PG pool wait up? | Likely infra; check RDS |
| Code path added sync Redis on ACK? | **Architecture violation** vs P2-06 (ACK must not wait Redis) → fail PR |
| Only +12% | Warn; require justification in PR |

This example teaches reviewers that budget breaches are **investigation triggers**, not vanity.

---


---

## 23. Bench profiles (normative)

### 23.1 `micro/idempotency_fingerprint`

Measures hashing/canonicalization cost for idempotency keys + body fingerprints. Informational only — must not gate releases. Ensures pathological payloads (large JSON) are bounded or rejected before hash blowups (`JOBINN-JOB-PAYLOAD_TOO_LARGE`).

### 23.2 `adapter/pg_enqueue_tx`

Times a realistic enqueue TX: insert job, queue message, outbox row, commit. Uses Testcontainers Postgres sized like staging parameter group **or** dedicated bench DB. **Includes fsync semantics of the environment** — do not run with `fsync=off` and call it G-PERF-1 evidence.

**Budgets:** Track p99 regression vs baseline; absolute numbers vary by runner. Compare only same `runner_label`.

### 23.3 `adapter/redis_lease`

Times Lua lease of batch size 1 and 10 against Redis. Budget p99 ≤ 50 ms regional on staging-class hosts. Empty-queue lease should be cheaper; report separately to avoid skew.

### 23.4 `system/enqueue_ack_p99`

End-to-end `/v1` ACK through authenticated path. This is the **SLO-adjacent** bench. Concurrency modest (e.g., 10 VUs) — not a load test. Iterations ≥ 200 after warmup.

**Fail:** +20% p99 vs `main` baseline on same runner; or p99 > 500 ms absolute on staging bench host under nominal RDS.

### 23.5 `system/claim_lag_light`

Enqueue 100 jobs with workers warm; measure enqueue→claim p50. Expect ≤ 1s (NFR-04). If fail, triage Redis projector lag vs worker count before blaming API.

---

## 24. Baseline store semantics

| Event | Action |
|-------|--------|
| `main` green with bench job | Upload baseline JSON artifact keyed by `(bench_name, runner_label)` |
| PR compare | Download latest `main` baseline; if missing, warn and skip hard fail once |
| Runner label change | Require new baseline establishment PR labeled `bench-baseline` |
| Deliberate budget change | RFC updating this doc + P0 narrative if G-PERF-1 shifts |

Baseline files are not customer data; still avoid embedding API keys.

---

## 25. Interpreting layered regressions

| Symptom | Likely layer | Action |
|---------|--------------|--------|
| Micro fingerprint +30% | Pure CPU change | Accept if justified; no SLO fail |
| Redis lease +30% | Lua/network/Redis CPU | Hot path owners |
| PG enqueue TX +30% | SQL/index/TX shape | Danger for G-PERF-1 |
| System ACK +30% but adapters flat | Gateway/auth/middleware | API path review |
| System ACK +30% and PG TX +30% | Datastore | Infra + query plan |

Never “fix” system ACK by removing auth or tenancy checks.

---

## 26. Concurrency & isolation for benches

Benches must not share tenants with soak jobs. Use `bench-*` project prefix. Serialize system benches via CI concurrency group `staging-bench`. Microbenches parallelize freely.

---

## 27. FAQ

**Q: Can we gate merge on absolute 200 ms aspirational?**  
A: Not for beta (ADR with G-PERF-1). Use 500 ms absolute + relative regression.

**Q: Why not Linux `perf` alone?**  
A: Great for investigation; poor PR UX; keep as follow-up tooling.

**Q: Do SDK client benches count?**  
A: Client RTT ≠ product ACK SLO. Optional DX benches live under P7; do not conflate.


---

## 28. Environment sizing for honest benches

Staging bench namespace should approximate prod **ratio** of API:worker:RDS size classes even if absolute smaller. Under-sized staging that cannot reproduce p99 (P9-01 warning) invalidates system benches — treat as infra defect before app bisect.

Local microbenches remain useful for algorithmic changes; always re-confirm on reference runners.

---

## 29. Payload size matrix

| Payload | Purpose |
|---------|---------|
| 1 KiB JSON | Default SLO bench |
| 32 KiB inline threshold | Near product inline limit (P2-12) |
| > max | Expect `JOBINN-JOB-PAYLOAD_TOO_LARGE` — not latency success |

Do not mix payload sizes in one baseline without renaming the bench.

---

## 30. Auth & tenancy cost accounting

G-PERF-1 includes authN/Z and tenant-scoped writes. Benches that cache infinitely across iterations may understate key verification cost — reset or vary keys realistically per P2-02 cache notes. Document cache hit ratio in report.

---

## 31. Regression communication template

```text
Bench: enqueue_ack p99
Baseline: 172ms @ sha abc / runner staging-bench-m5
PR: 218ms (+26.7%) @ sha def
Hypothesis: added sync Redis wait on ACK path
Next: revert or move projection async per P2-06
```

PR descriptions for hot-path changes should paste this block when warn/fail triggers.


---

## 32. End-to-end claim latency budget decomposition

When `claim_lag_e2e` regresses, decompose:

| Segment | How measured | Typical share (illustrative) |
|---------|--------------|------------------------------|
| Outbox/projector delay | outbox lag metric | variable |
| Redis ready visibility | ready ZSET add → readable | low ms |
| Worker poll interval | config | often dominant under light load |
| Lease Lua | adapter bench | ≤ 50 ms p99 |
| Network API↔worker | tracing | low tens ms |

NFR-04 p50 ≤ 1s is a **product freshness** budget, not a promise that Lua alone is 1s. Benches must label which segment they time. Mislabeling causes wrong ownership pages.

---

## 33. Statistical notes for reviewers

- Prefer reporting confidence intervals when tooling supports it; otherwise require N≥30 micro / N≥200 system.
- Do not compare p99 from N=5 runs.
- Outliers from GC pauses: allow one rerun on reference runner; persistent outliers are real.
- Changing Go/Node runtime versions requires baseline refresh PR.

---

## 34. Tie-in to HPA and scaling docs

Benchmark and load results feed [`JOBINN-P9-06`](../08-devops/06-scaling.md). If lease p99 healthy but claim lag high, scale workers — not API. If ACK p99 unhealthy with high PG commit, scale RDS/pool — not worker replicas. Performance docs exist so teams stop scaling the wrong dimension.


---

## 35. Worked capacity narrative (non-normative numbers)

After first staging baseline week, Reliability publishes a short memo:

1. Safe steady enqueue RPS at p99≤500ms with headroom.  
2. Redis lease p99 observed vs 50ms budget.  
3. Claim lag p50 under light and 50% peak.  
4. Recommended HPA signals confirmed (RPS + lag).  
5. Open regressions (+10–20% warnings accepted with owners).

This memo is an **output** of P10-07 + P10-10, not a substitute for either. Numbers change; process does not.

---

## 36. Forbidden optimizations

| Optimization | Why forbidden |
|--------------|---------------|
| ACK before Postgres commit | Breaks G-REL-2 / NFR-02 |
| Skip AuthZ on bench endpoint | False G-PERF-1 |
| Disable tenancy predicates in bench build | Security false green |
| `fsync=off` Postgres for “fair” compare | Dishonest durability |
| Comparing laptop to staging baselines | Invalid runner_label |

PR reviewers should reject benches that advertise SLO compliance while using forbidden optimizations.


---

## 37. Reviewer checklist (perf PRs)

- [x] Bench name matches budget layer (SLO vs arch vs info)
- [x] `runner_label` documented
- [x] Warmup discarded
- [x] Persist-before-ACK honored for enqueue_ack
- [x] `JOBINN-*` errors not counted as fast successes
- [x] Baseline comparison attached or explained if first run
- [x] No forbidden optimizations (§36)


---

## 38. Closing note

Performance benchmarking exists so regressions in `await jobs.enqueue(...)` ACK latency and claim freshness are caught as engineering facts—layered budgets, pinned runners, and honesty about Postgres commit—before customers burn G-PERF-1 error budget in production. Pair with load (P10-07) for capacity and SLO tests (P10-11) for burn policy; never conflate the three.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 10 performance-benchmarking draft |

**End of JOBINN-P10-10**
