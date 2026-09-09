# P10-07 — Load Testing

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P10-07` |
| **Phase** | 10 — Testing |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Engineer / Reliability Test Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P1-11`](../01-engineering/11-testing-standards.md), [`JOBINN-P1-06`](../01-engineering/06-error-handling-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) (NFR-01/03/04), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) (G-REL-1, G-PERF-1, G-REL-2), [`JOBINN-P2-06`](../02-architecture/06-queue-layer.md), [`JOBINN-P2-08`](../02-architecture/08-worker-runtime.md), [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`JOBINN-P9-01`](../08-devops/01-environments.md), [`JOBINN-P9-05`](../08-devops/05-monitoring.md), [`JOBINN-P9-06`](../08-devops/06-scaling.md) |
| **Blocks** | Phase 12 load harness scaffolds; staging soak gates in CI/CD promote |
| **Related** | [`08-chaos-testing.md`](./08-chaos-testing.md), [`10-performance-benchmarking.md`](./10-performance-benchmarking.md), [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md), [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md) |
| **Rule** | **Documentation only.** Scenario specs, thresholds, and harness contracts — no runnable load scripts as phase deliverables. |

---

## 1. Purpose

This document freezes Jobinn’s **load-testing strategy** for the durable jobs path:

```text
await jobs.enqueue(...) → persist (Postgres SoR) → ACK → project → claim/lease → execute → complete|fail
```

Load testing exists to prove that **enqueue RPS**, **ACK latency**, and **worker/claim lag** remain inside Phase 0 SLOs under controlled concurrency — before chaos ([`08-chaos-testing.md`](./08-chaos-testing.md)) and before production error-budget burn ([`JOBINN-P9-05`](../08-devops/05-monitoring.md)).

It selects a primary load tool (**k6**), defines scenario classes (ramp, spike, soak), ties pass/fail to **G-PERF-1** / **G-REL-1** / **NFR-04**, and forbids “load theater”: green RPS charts that hide `JOBINN-UNAVAILABLE-*` storms or silent claim lag.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| LT-G1 | Prove enqueue path sustains target RPS with durable ACK | Staging soak meets G-PERF-1 p99 guardrail |
| LT-G2 | Measure worker lag under enqueue pressure | Claim freshness vs NFR-04 documented |
| LT-G3 | Soak detects memory/connection leaks | ≥ 4h soak without SLO breach trend |
| LT-G4 | Tooling decision frozen (k6 primary) | One harness language; Gatling optional JVM lane |
| LT-G5 | Tenancy-safe load identities | Synthetic orgs never cross-contaminate prod |
| LT-G6 | Errors remain typed `JOBINN-*` under pressure | Problem+JSON codes asserted in load assertions |
| LT-G7 | Results feed HPA / capacity ([`JOBINN-P9-06`](../08-devops/06-scaling.md)) | Capacity memo after each major soak |

### 2.1 Non-goals

- Chaos fault injection (pod kill, Redis flap) — [`08-chaos-testing.md`](./08-chaos-testing.md).
- Microbenchmarks of pure domain functions — [`10-performance-benchmarking.md`](./10-performance-benchmarking.md).
- Production customer-traffic replay without scrubbing.
- Exactly-once delivery proofs (product is at-least-once + idempotency).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Tooling ADR | k6 vs Gatling vs Locust |
| Enqueue RPS scenarios | Ramp, constant, spike |
| Worker lag scenarios | Concurrent workers vs backlog |
| Soak | Long-duration staging |
| Environments | Local capped; preview optional; **staging required**; prod forbidden for destructive load |
| Assertions | Latency, availability SLI, error-code mix, lag histograms |
| Artifacts | HTML/JSON reports; Prometheus scrape during run |
| Gates | Pre-GA soak; optional PR smoke load (tiny) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Chaos mesh scenarios | [`08-chaos-testing.md`](./08-chaos-testing.md) |
| Security abuse / authz fuzz | [`09-security-testing.md`](./09-security-testing.md) |
| SLO burn-rate *simulation* semantics | [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md) |
| Dashboard visual load (Lighthouse) | Frontend Phase 5–6 + e2e |

### 3.3 Acceptance criteria

- [x] ADR-LT-001 tool selection recorded with tradeoffs.
- [x] Enqueue RPS profiles map to G-PERF-1 / G-REL-1.
- [x] Worker lag profile maps to NFR-04 / P2-06 lease budgets.
- [x] Soak duration + abort criteria defined.
- [x] Tenancy + secret rules for load credentials documented.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| LT-R01 | Primary harness is k6 (JS) with shared scenario modules | P0 | ADR-LT-001 |
| LT-R02 | Scenarios hit `/v1` enqueue with `Idempotency-Key` where required | P0 | P1-09, PC-01 |
| LT-R03 | Pass/fail includes p99 ACK ≤ 500 ms beta (G-PERF-1) under profiled RPS | P0 | P0 / P9-05 |
| LT-R04 | Availability SLI during run ≥ 99.5% of valid requests (exclude deliberate 4xx) | P0 | G-REL-1 |
| LT-R05 | Worker lag scenario records queue→claim p50/p99 | P0 | NFR-04 |
| LT-R06 | Error responses must be Problem+JSON with `JOBINN-*` codes | P0 | P1-06 |
| LT-R07 | Soak ≥ 4h on staging before GA beta promote | P0 | P9-01 |
| LT-R08 | Load never targets production customer tenants | P0 | P9-01, P1-10 |
| LT-R09 | Results publish to CI artifact store + optional Grafana annotation | P1 | P9-05 |
| LT-R10 | Backpressure (`JOBINN-RATE_LIMIT-*`, `JOBINN-UNAVAILABLE-*`) counted separately from hard failures | P0 | P1-06 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| LT-NFR-01 | PR smoke load | ≤ 2 min; ≤ 50 RPS; non-blocking unless regression flag | P1-11 NFR-T-02 |
| LT-NFR-02 | Nightly staging ramp | 15–30 min profile | Ops |
| LT-NFR-03 | Pre-release soak | ≥ 4h; abort on fast burn | P9-05 |
| LT-NFR-04 | Harness overhead | Does not inflate ACK p99 by > 10% vs synthetic probe | Honesty |
| LT-NFR-05 | Cardinality | Load metrics tagged `run_id`, `profile`, `env=staging` only | P2-13 |

### 4.3 Decision ADR-LT-001 — Load tool: **k6 primary**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. k6** | JS scenarios; first-class thresholds; cloud/local; lightweight; OTel/Prometheus exporters | Less “enterprise JVM” heritage | **Select primary** |
| B. Gatling | Excellent reports; Scala/Java DSL; strong HTTP | Heavier JVM ops; weaker fit for JS monorepo DX | **Optional** for JVM-heavy org integrations later |
| C. Locust | Python DX; distributed | Weaker threshold DSL; more custom glue | Reject as primary |
| D. Artillery | YAML simple | Weaker complex workflow + worker lag orchestration | Reject |
| E. Custom Go bombardier only | Ultra fast | No scenario lifecycle / thresholds | Reject as sole tool |

**Rationale:** Jobinn’s DX north-star is TypeScript-first (SDK/CLI/dashboard). k6 keeps load scenarios reviewable by the same engineers who own `/v1` contracts. Gatling remains an **approved secondary** if an enterprise customer demands JVM-native reports — scenarios must still assert the same SLIs.

**Tradeoff accepted:** Team learns k6 JS APIs; Scala talent not required for MVP.

### 4.4 Decision ADR-LT-002 — Enqueue ACK is the primary load SLI (not raw HTTP RPS)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Maximize RPS only | Marketing charts | Hides durability/latency | Reject |
| **B. RPS subject to p99 ACK + availability + typed errors** | Matches product promise | Harder to “always green” | **Select** |
| C. Only worker throughput | Interesting | Misses G-PERF-1 / persist-before-ACK | Reject as sole |

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Harness["Load harness (k6)"]
    SCR[Scenario modules]
    TH[Thresholds / checks]
    ID[Synthetic identities]
  end

  subgraph Staging["Staging EKS"]
    API[api]
    WRK[worker]
    SCH[scheduler]
    OUT[outbox-relay]
    PG[(RDS Postgres SoR)]
    RD[(Redis lease hot path)]
  end

  subgraph Obs["Observability"]
    PROM[Prometheus]
    GRAF[Grafana enqueue-slo]
    ART[CI artifacts]
  end

  SCR --> API
  TH --> SCR
  ID --> SCR
  API --> PG
  API --> RD
  WRK --> RD
  WRK --> PG
  API --> PROM
  WRK --> PROM
  SCR --> ART
  PROM --> GRAF
```

**Invariant:** Load must exercise **persist-before-ACK** (G-REL-2 / ACK RPO≈0). A harness that ACKs before Postgres commit is invalid and must fail CI self-checks.

---

## 6. Folder Structure

```text
tests/load/                         # Phase 12 scaffold (normative layout)
  k6/
    lib/
      auth.js                       # synthetic API key injection
      idempotency.js
      thresholds.js                 # G-PERF-1 / G-REL-1 helpers
      errors.js                     # assert JOBINN-* codes
    scenarios/
      enqueue_ramp.js
      enqueue_spike.js
      enqueue_soak.js
      worker_lag.js
      mixed_read_write.js
    profiles/
      pr_smoke.json
      nightly.json
      pre_release_soak.json
  gatling/                          # optional secondary
    README.md                       # parity note vs k6 SLIs
  reports/                          # gitignored outputs
ops/load/
  runbooks/
    abort-soak.md
    interpret-p99-regression.md
```

---

## 7. Component Hierarchy

| Component | Owner | Responsibility |
|-----------|-------|----------------|
| Scenario modules | Reliability + API owners | VU logic, checks |
| Threshold library | SRE | Maps to P0 SLOs |
| Synthetic tenant factory | Platform | Org/project/keys in staging only |
| Worker fleet under test | Worker runtime owners | Scale knobs for lag tests |
| Grafana annotation hook | Platform SRE | Mark soak windows |
| Gate job in promote pipeline | DevOps (P9-04) | Block prod on soak fail |

---

## 8. Data Flow

### 8.1 Enqueue ramp (happy path)

1. Harness authenticates with **staging synthetic project** API key (hashed at rest per P1-10 / P3-03).
2. Each VU issues `POST /v1/jobs` with unique `Idempotency-Key` (or controlled collision subset).
3. API persists job + queue message in Postgres TX → ACK.
4. Outbox projector hydrates Redis ready-set ([`JOBINN-P2-06`](../02-architecture/06-queue-layer.md)).
5. Workers claim via lease; complete with no-op or short handler.
6. Harness records HTTP timing **and** scrapes/exports `enqueue_ack` histograms if available.
7. Thresholds evaluate p99, error rate, and code mix.

### 8.2 Worker lag path

1. Enqueue at rate `E`.
2. Cap workers / concurrency to induce controlled lag **or** flood then scale workers.
3. Measure `enqueued_at → claimed_at` from API/metrics (not only HTTP round-trip).
4. Compare to NFR-04 (p50 ≤ 1s light load) and document beta “best effort” under heavy load.

---

## 9. Sequence Diagrams

### 9.1 Enqueue load VU

```mermaid
sequenceDiagram
  participant VU as k6 VU
  participant API as api
  participant PG as Postgres
  participant RD as Redis
  participant W as worker

  VU->>API: POST /v1/jobs + Idempotency-Key
  API->>PG: BEGIN persist job+message
  PG-->>API: COMMIT
  API-->>VU: 201 jobId (ACK)
  Note over VU: Record ACK latency for G-PERF-1
  API->>RD: project ready (async/outbox)
  W->>API: claim/lease
  API->>RD: lease Lua
  RD-->>API: leaseToken
  API-->>W: jobs[]
  W->>API: complete(leaseToken)
```

### 9.2 Soak abort on fast burn

```mermaid
sequenceDiagram
  participant Soak as Soak controller
  participant Prom as Prometheus
  participant Page as Pager/Slack

  loop every 1m
    Soak->>Prom: query burn_rate + p99
    alt fast burn or p99 > 500ms sustained
      Soak->>Soak: abort profile
      Soak->>Page: annotate Sev-2 style alert (staging)
    else healthy
      Soak->>Soak: continue
    end
  end
```

---

## 10. Mermaid Diagrams — Scenario matrix

```mermaid
flowchart LR
  subgraph Profiles
    P1[pr_smoke]
    P2[nightly_ramp]
    P3[spike]
    P4[soak_4h]
    P5[worker_lag]
  end

  subgraph SLIs
    A[G-REL-1 availability]
    L[G-PERF-1 p99 ACK]
    C[NFR-04 claim lag]
    E[JOBINN-* mix]
  end

  P1 --> A & L & E
  P2 --> A & L & E
  P3 --> A & L & E
  P4 --> A & L & E
  P5 --> C & A & E
```

---

## 11. Database

Load tests **must not** invent schemas. They use staging schemas from Phase 3.

| Concern | Rule |
|---------|------|
| Tenant rows | Synthetic `organization_id` / `project_id` only |
| Cleanup | TTL GC + explicit soak teardown job; never truncate shared staging blindly |
| Connection pressure | Monitor `pg_stat_activity` / pool wait — correlates with ACK p99 ([`JOBINN-P9-05`](../08-devops/05-monitoring.md)) |
| Redis | Non-SoR; eviction during load is a **signal**, not proof of job loss — reconcile must heal ([`JOBINN-P2-06`](../02-architecture/06-queue-layer.md)) |

---

## 12. Interfaces

### 12.1 Threshold contract (normative)

```ts
interface LoadThresholds {
  /** G-PERF-1 beta guardrail */
  enqueueAckP99Ms: 500;
  /** aspirational line — report, do not hard-fail beta unless flagged */
  enqueueAckP99AspirationalMs: 200;
  /** G-REL-1 beta ops target during controlled load */
  availabilityMin: 0.995;
  /** fraction of responses that must be success or expected backpressure codes */
  unexpectedErrorMaxRate: 0.001;
  /** NFR-04 light-load claim freshness */
  claimLagP50MsLight: 1000;
}

type ExpectedBackpressureCode =
  | "JOBINN-RATE_LIMIT-PROJECT"
  | "JOBINN-RATE_LIMIT-ORG"
  | "JOBINN-UNAVAILABLE-DATASTORE"
  | "JOBINN-UNAVAILABLE-BROKER"
  | "JOBINN-UNAVAILABLE-DEPENDENCY"
  | "JOBINN-UNAVAILABLE-TIMEOUT";
```

### 12.2 Scenario profile JSON

```ts
interface LoadProfile {
  name: string;
  env: "local" | "staging";
  vus: number;
  rpsTarget?: number;
  duration: string; // e.g. "30m", "4h"
  stages?: Array<{ duration: string; target: number }>;
  handlerMode: "noop" | "short_cpu" | "fail_10pct";
  abortOn: {
    p99Ms: number;
    availabilityMin: number;
    unexpectedErrorRate: number;
  };
}
```

### 12.3 Result artifact

| Field | Meaning |
|-------|---------|
| `run_id` | UUID for Grafana annotation |
| `git_sha` | Digest under test |
| `profile` | Name |
| `sli` | Measured p50/p95/p99, availability, lag |
| `error_histogram` | Counts by `JOBINN-*` |
| `pass` | Boolean vs thresholds |

---

## 13. API Design

Load harnesses are **clients** of public `/v1` (and worker claim APIs as applicable). They do not add product endpoints.

| Call | Load use |
|------|----------|
| `POST /v1/jobs` | Primary enqueue RPS |
| `GET /v1/jobs/{id}` | Optional read mix (20%) |
| `POST /v1/workers/claims` (or equiv.) | Direct claim pressure tests |
| `POST complete/fail` | Drain leased work |

Admin-only projector triggers are **not** load targets for MVP customer SLIs.

---

## 14. Events

Load runs should increase volume of:

| Event | Expectation under healthy load |
|-------|--------------------------------|
| `jobinn.jobs.job.enqueued.v1` | Roughly tracks successful ACKs |
| `jobinn.queues.message.leased.v1` | Tracks claims |
| `jobinn.queues.message.reclaimed.v1` | Should stay near baseline unless lag/VT stress |
| Outbox lag metric | Must not diverge unboundedly during soak |

AsyncAPI contract tests remain Phase 1/4; load validates **operational** event/metric health, not schema.

---

## 15. Security

| Control | Load-testing rule |
|---------|-------------------|
| Tenancy (PC-07) | Synthetic keys scoped to load org/project; never reuse customer keys |
| Secrets | API keys from staging Secrets Manager / sealed CI OIDC — never committed |
| Log/redaction | Harness must not print Authorization headers in artifacts |
| AuthZ | Optional negative VU: revoked key → `JOBINN-AUTH-API_KEY_REVOKED` |
| Prod | **Hard ban** on destructive or high-RPS load against production |
| Isolation proof | Spot-check: load org A job IDs never appear in org B list samples |

Deep security suites: [`09-security-testing.md`](./09-security-testing.md). Threat models: Phase 11 / `10-security/`.

---

## 16. Performance

### 16.1 Target profiles (beta)

| Profile | Enqueue RPS (illustrative) | Duration | Hard gates |
|---------|----------------------------|----------|------------|
| `pr_smoke` | ≤ 50 | ≤ 2 min | No crash; error rate sanity |
| `nightly_ramp` | Ramp 100 → target capacity | 20–30 min | p99 ≤ 500 ms; avail ≥ 99.5% |
| `spike` | 3× nightly peak for 2–5 min | short | Recover within 10 min; typed backpressure OK |
| `soak_4h` | 50–70% of nightly peak steady | ≥ 4h | No upward p99 trend; no FD/mem leak |
| `worker_lag` | Enqueue > claim capacity | 15–30 min | Lag metrics emit; no ACK durability loss |

Exact numeric RPS ceilings are **capacity-derived** after first staging baseline ([`JOBINN-P9-06`](../08-devops/06-scaling.md)); this doc freezes *how* to gate, not a fake absolute RPS marketing number.

### 16.2 Worker lag budgets

| Condition | Expectation |
|-----------|-------------|
| Light load | Claim lag p50 ≤ 1s (NFR-04) |
| Redis lease hot path | Architecture budget p99 ≤ 20–50 ms regional ([`JOBINN-P2-06`](../02-architecture/06-queue-layer.md)) |
| Heavy backlog | Lag may grow; **jobs must remain durable**; reconciler heals Redis loss |
| Lease reclaim rate | Elevated OK under intentional VT stress; correlate with chaos doc |

### 16.3 Correlation with HPA

Load reports must include CPU/RPS/lag panels so SRE can validate HPA signals (queue lag + RPS) from [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md) / P9-06.

---

## 17. Testing (meta)

| Practice | Requirement |
|----------|-------------|
| Harness unit tests | Threshold helpers + error parsers tested without network |
| Dry-run | `pr_smoke` against ephemeral compose in CI optional |
| Determinism | Idempotency keys from seeded counter — not wall clock alone |
| Flake | Load flake ≠ unit flake; infra aborts use quarantine rules in [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md) |
| Self-check | Fail if ACK returned without observing durable metric / commit path health |

---

## 18. Future Expansion

| Horizon | Expansion |
|---------|-----------|
| Multi-region | Load home region only until P2-15 passive ready; never dual-write load |
| Workflows | Step fan-out load when workflows GA |
| Gatling lane | Enterprise report pack parity |
| Prod continuous | Tiny synthetic probes only (P9-05) — not this soak harness |
| Fairness | Multi-tenant noisy-neighbor load profiles |

---

## 19. Implementation Order

| Step | Deliverable | Gate |
|------|-------------|------|
| 1 | Approve ADR-LT-001/002 | Staff + SRE |
| 2 | Synthetic staging tenant + keys | Platform |
| 3 | k6 lib + `pr_smoke` | CI optional job |
| 4 | `nightly_ramp` + Grafana annotation | Green 3 consecutive nights |
| 5 | `worker_lag` profile | Lag dashboard validated |
| 6 | `soak_4h` before private beta | Required promote gate |
| 7 | Capacity memo → HPA tune | P9-06 update if needed |
| 8 | Optional Gatling parity spike | Only if demanded |

---

## 20. Review Checklist

- [x] ADR-LT-001 selects k6 primary; Gatling optional with rationale
- [x] ADR-LT-002 prioritizes ACK SLIs over vanity RPS
- [x] G-PERF-1 (≤ 500 ms beta p99) and G-REL-1 (99.5% beta) wired into thresholds
- [x] G-REL-2 / persist-before-ACK invariant stated
- [x] NFR-04 worker/claim lag profile defined
- [x] P2-06 Redis non-SoR + reconciler called out under load
- [x] `JOBINN-*` backpressure vs unexpected errors separated
- [x] Staging-only high RPS; prod banned
- [x] Soak ≥ 4h + abort on fast burn (P9-05)
- [x] Mermaid architecture + sequences present
- [x] Folder structure and interfaces specified for Phase 12
- [x] Security/tenancy for synthetic keys documented
- [x] Cross-links to P1-11, P0 SLOs, P9 monitoring/scaling valid
- [x] No implementation code presented as shipped harness
- [x] Decisions/tradeoffs explicit

---

## 21. Decisions summary

| ADR | Choice | Rejected |
|-----|--------|----------|
| ADR-LT-001 | **k6 primary** | Locust/Artillery primary; Gatling-only |
| ADR-LT-002 | **RPS gated by p99 ACK + availability** | RPS-maximization theater |
| ADR-LT-003 | **Staging soak required pre-GA** | Prod soak; PR-only load |
| ADR-LT-004 | **Synthetic tenants only** | Customer traffic replay without scrub |

---


---

## 22. Scenario runbooks (normative detail)

### 22.1 `enqueue_ramp` — capacity discovery

**Hypothesis:** Under a controlled ramp, enqueue ACK p99 stays ≤ 500 ms (G-PERF-1) and availability ≥ 99.5% (G-REL-1) until a discoverable saturation cliff (pool wait, CPU, lock contention).

**Setup**

1. Deploy digest under test to staging; confirm synthetics green.
2. Seed synthetic org with elevated but finite rate limits (avoid accidental hard quota walls unless testing `JOBINN-RATE_LIMIT-*`).
3. Scale workers so claim lag is not the bottleneck for *enqueue* SLI discovery (separate `worker_lag` profile).
4. Annotate Grafana `enqueue-slo` with `run_id`.

**Stages (illustrative — tune after baseline)**

| Stage | Duration | Target RPS |
|-------|----------|------------|
| Warm | 3m | 20 |
| Climb A | 5m | 50 |
| Climb B | 5m | 100 |
| Climb C | 5m | 200 |
| Hold | 5m | peak-found |
| Cool | 2m | 20 |

**Assertions**

- HTTP successes are 2xx with job IDs.
- p99 ACK ≤ 500 ms on Hold; record aspirational 200 ms line.
- Unexpected error rate ≤ 0.1% excluding labeled backpressure.
- During saturation, prefer `JOBINN-UNAVAILABLE-*` / `JOBINN-RATE_LIMIT-*` over timeouts without body.
- Postgres commit latency correlation panel reviewed; if ALB healthy but PG commit p99 high, classify as datastore — not “k6 bug.”

**Abort**

- Fast burn on availability (P9-05 multi-window).
- p99 > 500 ms sustained ≥ 5 minutes on Climb before Hold.
- CrashLoop on `api` / OOM.

**Outputs:** JSON summary, HTML k6 report, Grafana screenshot links, capacity memo bullet (“safe steady RPS = X with headroom Y”).

### 22.2 `enqueue_spike` — elasticity

**Hypothesis:** A short 3× spike produces typed backpressure or brief p99 elevation that **recovers within 10 minutes**, without ACK durability loss.

**Method:** Steady baseline 5m → spike 3–5m → observe 10m recovery. Workers may lag; that is OK if enqueue SLI recovers and oracle (sample of job IDs) remains durable.

**Pass/fail:** Recovery clock starts at spike end; if p99 still > 500 ms after 10m, fail. Missing ACKed jobs ⇒ hard fail (G-REL-2).

### 22.3 `enqueue_soak` — leak & drift

**Hypothesis:** At 50–70% of nightly peak steady RPS for ≥ 4h, there is no upward drift in p99 ACK, FD counts, goroutine/async handles, Redis memory without reclaim, or outbox lag.

**Watchlist**

| Signal | Fail if |
|--------|---------|
| p99 ACK | Linear upward trend > 20% vs first hour median |
| RSS / container working set | Unbounded growth without deploy |
| PG connections | Approaching `max_connections` without HPA explanation |
| Outbox lag | Remains > alert threshold > 30m continuous |
| Reclaim rate | Unexpected storm without VT experiment |

**Teardown:** Drain queues; delete synthetic tenant data per retention test hooks; clear annotations.

### 22.4 `worker_lag` — NFR-04 honesty

**Hypothesis:** When enqueue rate exceeds claim capacity, claim lag rises **observably**, alerts may fire (`ClaimLagHigh`), and jobs remain durable in Postgres. Light-load control run still meets p50 ≤ 1s.

**Method**

1. Control: light RPS, full workers → measure lag p50.
2. Stress: raise enqueue, pin worker replicas low.
3. Compare lag histograms; ensure ready-set depth metrics move with lag.
4. Scale workers; lag drains; no duplicate corrupt completes (fencing).

**Anti-goal:** Optimizing lag by acknowledging before persist — forbidden and tested via chaos/durability oracles elsewhere.

### 22.5 Mixed read/write

Optional 80/20 enqueue/get mix detects dashboard-shaped read contention on the same RDS. Pass criteria mirror enqueue SLIs; get p99 tracked informationally.

---

## 23. Observability contract during load

| Panel (P9-05) | Load obligation |
|---------------|-----------------|
| Enqueue availability | Must be scraped for pass/fail |
| Enqueue p50/p95/p99 | Must include 500/200 reference lines |
| Claim lag | Required for worker_lag |
| RDS commit latency | Triage companion |
| Redis eviction | Signal for non-SoR stress |
| K8s CPU/mem | HPA validation |

Harness timers vs OTel: investigate > 15% disagreement before blaming product.

---

## 24. Local vs staging ethics

| Env | Allowed |
|-----|---------|
| Local compose | Tiny RPS; developer laptops; no SLO claims |
| Preview NS | Optional smoke; cost-capped |
| Staging | Normative for nightly/soak/gates |
| Production | Synthetics only (P9-05); **no** soak/spike |

Violating prod load policy is a Sev-2 process incident even if “nothing broke.”

---

## 25. Tradeoff deep dive — why not always Gatling?

Gatling’s HTML reports are excellent for enterprise auditors. Jobinn still selects k6 primary because:

1. Scenario code lives next to TypeScript monorepo reviews.
2. Threshold-as-code maps cleanly to G-PERF-1 numbers.
3. Ops cost of a second JVM toolchain is unjustified until a customer demands Gatling artifacts.
4. Parity rule: if Gatling is introduced, it must assert the **same** SLI object model (§12) — no divergent “marketing RPS” mode.

---

## 26. Validation checklist for authors of new profiles

- [x] Profile JSON validates against `LoadProfile` interface.
- [x] Abort criteria cite numeric SLOs, not vibes.
- [x] Synthetic tenant documented.
- [x] Error histogram includes `JOBINN-*` keys.
- [x] Grafana annotation helper called.
- [x] Durability sampling plan (≥ N random job gets) documented for soak/spike.
- [x] Owner + on-call named in profile metadata.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 10 load-testing draft |

**End of JOBINN-P10-07**
