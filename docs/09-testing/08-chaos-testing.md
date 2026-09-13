# P10-08 — Chaos Testing

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P10-08` |
| **Phase** | 10 — Testing |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Engineer / Reliability Test Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P1-11`](../01-engineering/11-testing-standards.md) (§17 Phase 10 hooks), [`JOBORC-P2-06`](../02-architecture/06-queue-layer.md), [`JOBORC-P2-08`](../02-architecture/08-worker-runtime.md), [`JOBORC-P2-12`](../02-architecture/12-storage-architecture.md), [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBORC-P9-03`](../08-devops/03-kubernetes.md), [`JOBORC-P9-05`](../08-devops/05-monitoring.md), [`JOBORC-P9-09`](../08-devops/09-backup.md), [`JOBORC-P9-10`](../08-devops/10-disaster-recovery.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBORC-P1-06`](../01-engineering/06-error-handling-standards.md) |
| **Blocks** | Phase 12 chaos experiment scaffolds; game-day scripts referenced by P9-10 |
| **Related** | [`07-load-testing.md`](./07-load-testing.md), [`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md), [`09-security-testing.md`](./09-security-testing.md) |
| **Rule** | **Documentation only.** Experiment catalogs and pass criteria — no live production chaos without explicit SRE change window. |

---

## 1. Purpose

This document defines JobOrc’s **chaos testing catalog**: controlled fault injection that proves the job lifecycle survives infrastructure and process failures without violating **G-REL-2** (no acknowledged-job loss) or inventing Redis-as-SoR myths.

Chaos here validates Phase 2 failure modes:

- Worker pod death mid-heartbeat → lease expiry → reclaim ([`JOBORC-P2-08`](../02-architecture/08-worker-runtime.md)).
- Redis flap / eviction → reconciler rehydrates from Postgres ([`JOBORC-P2-06`](../02-architecture/06-queue-layer.md)).
- Postgres Multi-AZ failover → enqueue returns typed `JOBORC-UNAVAILABLE-*` then recovers ([`JOBORC-P9-10`](../08-devops/10-disaster-recovery.md)).
- Lease expiry storms → reclaim metrics bound; no duplicate **ack** corruption (at-least-once OK; fencing tokens required).

Chaos **complements** load ([`07-load-testing.md`](./07-load-testing.md)) and DR drills (P9-10). It does not replace backups or monitoring.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CH-G1 | Catalog covers queue/worker failure modes from P2-06/P2-08 | Traceability matrix complete |
| CH-G2 | Kill-pod experiments prove lease reclaim | Job completes or retries; no silent drop |
| CH-G3 | Redis flap proves non-SoR recovery | Zero ACK loss; lag temporary |
| CH-G4 | PG failover drill aligns with P9-10 | RTO observed; typed errors during window |
| CH-G5 | Lease expiry storms bounded | Reclaim rate alertable; fencing holds |
| CH-G6 | Experiments are staging-first with blast radius | Prod only under game-day RFC |
| CH-G7 | Alerts/runbooks fire correctly | P9-05 runbooks exercised |

### 2.1 Non-goals

- Breaking customer production without a scheduled game day.
- Proving multi-region active-active (rejected P2-15).
- Security tenancy fuzz (see [`09-security-testing.md`](./09-security-testing.md)).
- Infinite chaos monkey on `main` CI (too flaky — see [`12-flake-policy-quality-gates.md`](./12-flake-policy-quality-gates.md)).

---

## 3. Scope

### 3.1 In scope

| Experiment class | Examples |
|------------------|----------|
| Process / pod | Kill `worker`, `api`, `outbox-relay`, `scheduler` pods |
| Dependency flap | Redis disconnect, brief network partition |
| Datastore | RDS failover (staging), connection pool exhaustion |
| Lease / time | Forced VT expiry, heartbeat starve, clock skew in testbed |
| Deploy | Mid-rollout pod churn (pairs with P9-07) |
| Combined | Load + single fault (steady RPS then kill) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Full region evacuate | P9-10 / P2-15 game days |
| Backup PITR restore correctness detail | P9-09 (chaos may *trigger* restore drill annually) |
| App-level mutation fuzz | Security + property tests |

### 3.3 Acceptance criteria

- [x] Experiment IDs mapped to P2 failure modes + P0 SLOs.
- [x] Pass/fail includes durability (G-REL-2) and typed errors (P1-06).
- [x] Staging default; prod requires game-day checklist.
- [x] Lease storm + Redis flap + PG failover explicitly specified.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| CH-R01 | Every experiment has hypothesis, blast radius, abort criteria, owner | P0 | SRE |
| CH-R02 | Durability oracle: count ACKed jobs before fault; all reachable after heal | P0 | G-REL-2 |
| CH-R03 | Worker kill mid-job → lease expiry → reclaim → at-least-once redelivery | P0 | P2-08 |
| CH-R04 | Redis unavailable → enqueue still ACKs if PG up; claim degrades; reconciler heals | P0 | P2-06 QL-NFR-04 |
| CH-R05 | PG failover drill documents enqueue error codes during window | P0 | P9-10, P1-06 |
| CH-R06 | Lease expiry storm experiment bounds reclaim concurrency | P0 | P2-06/08 |
| CH-R07 | Experiments emit `experiment_id` annotation on Grafana | P1 | P9-05 |
| CH-R08 | Chaos in CI limited to deterministic Testcontainers faults | P0 | P1-11 hooks |
| CH-R09 | Prod chaos only via scheduled game day + change ticket | P0 | P9-10 |
| CH-R10 | Tenancy: chaos traffic uses synthetic staging orgs | P0 | PC-07 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| CH-NFR-01 | Staging experiment frequency | Weekly rotating subset; full catalog quarterly |
| CH-NFR-02 | Mean heal time worker kill | Jobs reclaim within VT + sweeper SLA |
| CH-NFR-03 | Redis flap recovery | Ready-set rehydrate alert clears < 15 min staging target |
| CH-NFR-04 | PG Multi-AZ failover observe | Minutes typical; match P9-10 |
| CH-NFR-05 | CI chaos suite duration | ≤ 10 min; not on every PR — nightly |

### 4.3 Decision ADR-CH-001 — Chaos tool: **Chaos Mesh / Litmus on EKS staging + Testcontainers in CI**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Chaos Mesh (or Litmus) on staging + Testcontainers faults in CI** | K8s-native; pod/network experiments; CI determinism | Two stacks | **Select** |
| B. Production Gremlin-only | Vendor polish | Cost; weak CI | Reject sole |
| C. Manual kubectl delete only | Simple | Not repeatable; no catalog | Reject as sole |
| D. Full Chaos Monkey continuous prod | “Hardens” myth | Customer harm; flake | **Reject** |

**Tradeoff:** Platform maintains experiment YAMLs as **specs** (Phase 12); CI never depends on random prod kills.

### 4.4 Decision ADR-CH-002 — Durability oracle over symptom-only pass

Experiments **fail** if any ACKed job is unrecoverable after heal — even if HTTP recovered. Symptom recovery without durability is a false green against G-REL-2.

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Control["Chaos control plane"]
    CAT[Experiment catalog]
    ORCH[Orchestrator / Chaos Mesh]
    ORACLE[Durability oracle]
  end

  subgraph System["Staging JobOrc"]
    API[api]
    W[worker]
    OUT[outbox-relay]
    PG[(Postgres SoR)]
    RD[(Redis)]
  end

  subgraph Observe["P9-05"]
    AL[Alerts]
    RB[Runbooks]
  end

  CAT --> ORCH
  ORCH -->|fault| W & API & RD & PG
  ORACLE --> PG
  ORACLE --> API
  AL --> RB
  ORCH --> AL
```

---

## 6. Folder Structure

```text
tests/chaos/
  catalog/
    CH-POD-WORKER-KILL.md
    CH-POD-API-KILL.md
    CH-REDIS-FLAP.md
    CH-PG-FAILOVER.md
    CH-LEASE-STORM.md
    CH-OUTBOX-STALL.md
    CH-NETWORK-PARTITION.md
  ci/
    testcontainers-redis-down.spec.md
    testcontainers-lease-expiry.spec.md
  staging/
    chaosmesh/                    # normative manifests (Phase 12)
  oracles/
    durability-count.md
ops/game-days/
  checklist.md
  postmortem-template.md
```

---

## 7. Component Hierarchy

| Component | Role |
|-----------|------|
| Experiment author | Service owner + SRE |
| Orchestrator | Chaos Mesh / scripted kubectl |
| Durability oracle | Pre/post job inventory via `/v1` + SQL read replica allowed for staging |
| Alert verifier | Confirms expected P9-05 alerts fired (or intentionally silenced) |
| Abort officer | Human on game days |

---

## 8. Data Flow — Generic experiment

1. Seed N jobs with known IDs (synthetic tenant); wait for ACK.
2. Snapshot oracle: `{acked}`, `{succeeded}`, `{inflight}`.
3. Inject fault for duration `T`.
4. Observe errors: expect `JOBORC-UNAVAILABLE-*` where appropriate; **never** silent 200 with lost durability.
5. Heal fault; wait reconciler / failover complete.
6. Drain workers; oracle asserts every ACKed job reaches terminal success/fail/DLQ or still retrying with attempt history — **none missing**.
7. Capture metrics: reclaim count, outbox lag, p99 ACK during/after.

---

## 9. Sequence Diagrams

### 9.1 Worker pod kill → lease reclaim

```mermaid
sequenceDiagram
  participant W as worker pod
  participant RD as Redis lease
  participant SW as VT sweeper
  participant W2 as replacement worker
  participant PG as Postgres

  W->>RD: claim + heartbeat
  Note over W: SIGKILL / pod delete
  W--xRD: heartbeats stop
  SW->>RD: VT expired
  SW->>PG: reclaim / attempt++
  Note over SW: emit lease.expired / reclaimed events
  W2->>RD: claim same jobId
  W2->>PG: complete with new leaseToken
```

**Pass:** Job not stuck forever; fencing rejects stale complete from zombie (if any); attempt history intact.

### 9.2 Redis flap

```mermaid
sequenceDiagram
  participant API as api
  participant PG as Postgres
  participant RD as Redis
  participant REC as reconciler
  participant W as worker

  API->>PG: persist + ACK
  RD--xRD: flap / network deny
  API-->>API: enqueue still OK if PG up
  W->>RD: claim fails / empty
  Note over W: backoff; JOBORC-UNAVAILABLE-BROKER possible on claim API
  RD->>RD: heal
  REC->>PG: scan ready jobs
  REC->>RD: rehydrate ZSET
  W->>RD: claim resumes
```

**Pass:** Zero ACK loss; temporary claim lag OK; alerts `ClaimLagHigh` / redis runbook exercised.

### 9.3 Postgres failover

```mermaid
sequenceDiagram
  participant VU as synthetic enqueue
  participant API as api
  participant PG as RDS Multi-AZ

  VU->>API: POST /v1/jobs
  PG--xPG: failover
  API-->>VU: 503 JOBORC-UNAVAILABLE-DATASTORE (retryable)
  PG->>PG: new primary
  VU->>API: retry
  API-->>VU: 201 ACK
```

**Pass:** No false 201 during commit uncertainty; RTO within P9-10 expectations; error budget impact recorded ([`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md)).

---

## 10. Mermaid — Failure mode traceability

```mermaid
flowchart TB
  subgraph P2["P2 failure modes"]
    F1[Worker crash mid-lease]
    F2[Redis loss / flap]
    F3[Outbox stall]
    F4[PG primary loss]
    F5[VT expiry storm]
  end

  subgraph Exp["Chaos experiments"]
    E1[CH-POD-WORKER-KILL]
    E2[CH-REDIS-FLAP]
    E3[CH-OUTBOX-STALL]
    E4[CH-PG-FAILOVER]
    E5[CH-LEASE-STORM]
  end

  F1 --> E1
  F2 --> E2
  F3 --> E3
  F4 --> E4
  F5 --> E5
```

---

## 11. Database

| Rule | Detail |
|------|--------|
| SoR | Postgres remains source of truth under all chaos |
| Reads for oracle | Prefer API; staging may use read-only SQL with tenant predicates |
| No truncate | Chaos must not “reset” durability evidence |
| Migrations | Do not combine migrate-fail experiments with lease storms in same window without RFC |

---

## 12. Interfaces

```ts
interface ChaosExperiment {
  id: string; // e.g. "CH-REDIS-FLAP"
  hypothesis: string;
  environment: "ci" | "staging" | "prod-game-day";
  blastRadius: {
    namespaces: string[];
    deployables: Array<"api" | "worker" | "scheduler" | "outbox-relay" | "dashboard">;
    dependencies: Array<"postgres" | "redis" | "s3">;
  };
  duration: string;
  steadyLoadProfile?: string; // cite 07-load-testing profile name
  abortCriteria: string[];
  expectedErrors: string[]; // JOBORC-* codes
  durabilityOracle: "required";
  alertsExpected: string[]; // P9-05 alert names
  owner: string;
}

interface DurabilityOracleResult {
  ackedBefore: number;
  terminalOrActiveAfter: number;
  missingJobIds: string[];
  pass: boolean;
}
```

---

## 13. API Design

Chaos does not add public APIs. Optional **internal staging-only** admin hooks (feature-flagged) may expose:

| Hook | Purpose |
|------|---------|
| Force VT expiry for jobId | Deterministic lease storm without waiting |
| Trigger reconciler scan | Speed heal verification |

These hooks are **forbidden in production images** or behind break-glass RBAC + audit ([`JOBORC-P1-10`](../01-engineering/10-security-standards.md)).

---

## 14. Events

| Event / metric | Chaos expectation |
|----------------|-------------------|
| `joborc.workers.lease.expired.v1` | Spikes on worker kill / lease storm |
| `joborc.queues.message.reclaimed.v1` | Correlates with expiry |
| Outbox lag | Spikes on `CH-OUTBOX-STALL`; must drain after heal |
| Enqueue availability SLI | Dips on PG failover; should not dip on Redis-only flap for ACK path |

---

## 15. Security

| Concern | Rule |
|---------|------|
| Blast radius | Namespace + synthetic tenants only |
| Credentials | Chaos operator IRSA; no long-lived keys in experiment YAML |
| Audit | Game days logged; durability incident protocol if G-REL-2 suspected (P9-05 `durability-incident.md`) |
| Tenancy | Faults must not weaken `organization_id` predicates |
| Hook abuse | Staging force-expiry endpoints authenticated + audited |

---

## 16. Performance

Chaos often **degrades** latency — that is expected. Pair with light steady load (not full soak) so p99 movement is interpretable. Do not declare G-PERF-1 failure solely due to intentional PG failover windows; record as **error budget spend** instead ([`11-reliability-slo-testing.md`](./11-reliability-slo-testing.md)).

---

## 17. Testing — Experiment catalog (normative summaries)

### 17.1 CH-POD-WORKER-KILL

| Field | Value |
|-------|-------|
| Hypothesis | Killing workers mid-heartbeat redelivers via VT; no job loss |
| Method | Delete 50% worker pods while jobs inflight |
| Pass | Oracle OK; reclaim metrics ↑; stale lease complete rejected |
| Fail | Stuck `running` beyond VT+grace; missing ACKed jobs |

### 17.2 CH-POD-API-KILL / CH-POD-OUTBOX-STALL

| Field | Value |
|-------|-------|
| Hypothesis | API PDB + retries preserve client safety; outbox stall delays projection not ACK durability |
| Pass | ACKed jobs eventually claimable after relay restore |
| Fail | Permanent ready-set divergence without alert |

### 17.3 CH-REDIS-FLAP

| Field | Value |
|-------|-------|
| Hypothesis | Redis is non-SoR; flap causes claim lag not ACK loss |
| Method | NetworkChaos deny redis for 2–5 min |
| Pass | Enqueue ACK continues (PG up); reconciler heals; oracle OK |
| Fail | Enqueue requires Redis; or jobs lost |

### 17.4 CH-PG-FAILOVER

| Field | Value |
|-------|-------|
| Hypothesis | Multi-AZ failover surfaces retryable `JOBORC-UNAVAILABLE-DATASTORE`; recovers within RTO |
| Method | Staging RDS failover initiate |
| Pass | Typed errors; post-heal enqueue OK; no duplicate corrupt idempotency rows |
| Fail | False ACK; data corruption; RTO ≫ P9-10 |

### 17.5 CH-LEASE-STORM

| Field | Value |
|-------|-------|
| Hypothesis | Mass VT expiry is safe: reclaim bounded; fencing prevents split-brain complete |
| Method | Seed M inflight; force expiry (test hook or VT=short); surge reclaim |
| Pass | Each job attempt monotonic; at-most-one valid leaseToken; metrics bounded |
| Fail | Double-complete success; attempt counter gaps; thundering herd unalerted |

### 17.6 CI deterministic subset

| Test | Mechanism |
|------|-----------|
| Redis down mid-project | Testcontainers stop Redis; assert reconciler path |
| Lease expiry without sleep | `FakeClock` + injectable lease store (P1-11 hooks) |
| Worker SIGTERM | Integration testbed kill switch |

---

## 18. Future Expansion

| Horizon | Item |
|---------|------|
| Multi-AZ network partition deeper | Service mesh faults |
| Region pin game day | After passive region exists (P2-15) |
| Automated weekly Chaos Mesh schedule | Once false-positive rate < flake budget |
| Workflow step compensation chaos | When workflows ship |

---

## 19. Implementation Order

| Step | Deliverable |
|------|-------------|
| 1 | Approve ADR-CH-001/002 + catalog IDs |
| 2 | Durability oracle library spec |
| 3 | CI Testcontainers chaos subset |
| 4 | Staging Chaos Mesh: worker kill + Redis flap |
| 5 | Lease storm with force-VT hook |
| 6 | PG failover quarterly with P9-10 |
| 7 | Combined load+chaos game day pre-GA |
| 8 | Optional prod game day (narrow) |

---

## 20. Review Checklist

- [x] ADR-CH-001 dual-stack (CI + staging) accepted; continuous prod chaos rejected
- [x] ADR-CH-002 durability oracle mandatory
- [x] P2-06 Redis non-SoR + reconciler covered by CH-REDIS-FLAP
- [x] P2-08 lease/heartbeat covered by worker kill + lease storm
- [x] P9-10 PG failover drill linked; RPO honesty preserved (ACK RPO≈0 ≠ region RPO)
- [x] P9-05 alerts/runbooks exercised
- [x] G-REL-2 pass criteria explicit
- [x] `JOBORC-UNAVAILABLE-*` expected during PG/broker faults
- [x] Staging default; prod game-day only
- [x] Tenancy/synthetic orgs required
- [x] Mermaid + sequences present
- [x] Interfaces for experiment + oracle defined
- [x] Cross-links valid; documentation only
- [x] Decisions/tradeoffs recorded

---

## 21. Decisions summary

| ADR | Choice |
|-----|--------|
| ADR-CH-001 | Chaos Mesh/Litmus staging + Testcontainers CI |
| ADR-CH-002 | Durability oracle required |
| ADR-CH-003 | Lease storm + Redis flap + PG failover are P0 catalog items |
| ADR-CH-004 | No continuous prod chaos monkey |

---


---

## 22. Experiment runbooks (extended)

### 22.1 CH-POD-WORKER-KILL — step-by-step

1. **Preflight:** SLO dashboards green; freeze clear; announce staging channel.
2. **Seed:** Enqueue 500 jobs with 5–30s handlers; confirm ≥ 100 inflight.
3. **Fault:** `kubectl delete pod -l app=worker --grace-period=0` on 50% pods (or Chaos Mesh PodKill).
4. **Observe 10m:** heartbeats cease; VT sweeper reclaims; `lease.expired` / reclaim metrics rise; replacement pods schedule (PDB permitting).
5. **Oracle:** All 500 ACKed jobs terminal or actively retrying with monotonic attempts.
6. **Negatives:** If a killed worker’s late network packet tries `complete` with old token → reject (`JOBORC-CONFLICT-STATE` or authz/lease failure).
7. **Alerts:** Expect worker fleet / claim lag signals per P9-05 — confirm runbook links resolve.
8. **Pass notes:** Record MTTR reclaim p99.

**Common false fails:** VT configured longer than observation window; oracle sampled too early; handlers non-idempotent causing *business* duplicate side effects (platform still at-least-once — document customer handler duty).

### 22.2 CH-REDIS-FLAP — step-by-step

1. Seed 200 ACKed jobs; wait until some projected to Redis.
2. NetworkChaos: deny egress from `api`/`worker` to Redis service for 3 minutes **or** scale Redis statefulset to 0 briefly in staging only.
3. **During flap:** Enqueue must still ACK if Postgres up (P2-06 invariant). Claim may return empty / `JOBORC-UNAVAILABLE-BROKER`.
4. Heal Redis; trigger reconciler if auto-scan slow.
5. Oracle + lag clear < 15m target.
6. **Fail conditions:** Enqueue blocked solely due to Redis; jobs missing; reconciler silent with permanent divergence.

### 22.3 CH-PG-FAILOVER — alignment with P9-10

1. Coordinate with data owner; snapshot metrics.
2. Initiate RDS Multi-AZ failover in staging.
3. Clients retry with backoff; record codes — expect `JOBORC-UNAVAILABLE-DATASTORE` / timeout variants, **not** empty 500 without code.
4. Measure RTO to first successful ACK; compare to P9-10 “minutes typical.”
5. Idempotency: concurrent retries with same key must not create divergent fingerprints.
6. Post: vacuum/analyze not required for pass; connection pool recovery is.
7. **Honesty:** This drill spends error budget — annotate; do not schedule same day as customer demo loads.

### 22.4 CH-LEASE-STORM — design notes

Lease storms happen when many VTs expire together (bad deploy, mass worker death, mis-set VT). Risks: thundering herd on reclaim Lua, duplicate handler starts, fence bugs.

**Method options**

| Method | Pros | Cons |
|--------|------|------|
| Short VT + pause heartbeats | Realistic | Slow |
| Force-expiry staging hook | Fast deterministic | Must not ship to prod |
| Kill all workers + tiny VT | Combines CH-POD | Wider blast |

**Pass:** Attempt numbers increase by one per reclaim; only one valid leaseToken; complete with stale token fails; metrics `reclaim_rate` alertable; API remains available for enqueue.

### 22.5 CH-OUTBOX-STALL

Block `outbox-relay` pods. Enqueue ACK continues (same TX as outbox row). Projection delays → claim lag. Restore relay → lag drains. **Fail** if operators “fix” by writing Redis directly bypassing outbox (architecture violation).

### 22.6 CH-NETWORK-PARTITION (api ↔ postgres)

Partial partition should surface unavailable errors fail-closed. Split brain primary is cloud-owned; app must not invent dual-write.

---

## 23. CI vs staging responsibility matrix

| Fault | CI Testcontainers | Staging Chaos Mesh | Prod game day |
|-------|-------------------|--------------------|---------------|
| Redis down mid-project | Yes | Yes | Rare |
| FakeClock lease expiry | Yes | Optional hook | No |
| Pod kill | No (kind optional later) | Yes | Narrow |
| RDS failover | No | Yes quarterly | With exec approval |
| Region loss | No | No | P9-10 only |

---

## 24. Durability oracle algorithm

```text
before = set(jobIds) where enqueue returned 2xx/201 under experiment tenant
wait heal + drain_timeout
after_terminal = jobs in succeeded|failed|cancelled|dead_letter
after_active = jobs in queued|running|retrying with updated_at recent
missing = before - after_terminal - after_active
pass = missing empty AND no job without attempt history when reclaimed
```

API listing must be tenant-scoped. Staging SQL backup check allowed if API pagination incomplete — still apply `organization_id` predicates (PC-07).

---

## 25. Relationship to monitoring runbooks

Every P0 experiment must name the P9-05 runbook exercised:

| Experiment | Runbook |
|------------|---------|
| Worker kill | `claim-lag.md`, worker fleet |
| Redis flap | `redis-eviction.md` / broker unavailable |
| PG failover | `postgres-saturation.md`, `enqueue-outage.md` |
| Durability doubt | `durability-incident.md` |
| Tenancy unexpected | `tenancy-breach.md` (should *not* fire on healthy chaos) |

If alert does not fire when hypothesized, **fix the alert** — do not weaken the experiment.

---

## 26. Game day checklist (prod — optional)

- [x] Change ticket + customer status page draft ready  
- [x] Error budget healthy enough to spend  
- [x] Rollback owner online  
- [x] Narrow blast (single AZ worker kill max)  
- [x] Oracle plan on synthetic canary tenant only  
- [x] Stop criteria pre-agreed  
- [x] Postmortem within 72h  

Continuous random prod chaos remains rejected (ADR-CH-004).


---

## 27. Combined load + chaos (pre-GA)

Run `nightly_ramp` Hold stage at 50% peak, then inject CH-POD-WORKER-KILL. Assertions:

1. Enqueue availability may dip slightly but must not collapse if API/Postgres healthy.
2. Claim lag rises; reclaim metrics rise.
3. Durability oracle still passes.
4. After heal + worker scale-up, lag returns toward baseline within agreed RTO (document measured value).

This combined drill is the closest staging rehearsal to “bad deploy under traffic” without touching production.

---

## 28. Scheduler & outbox specific notes

| Deployable | Chaos focus |
|------------|-------------|
| scheduler | Leader loss should not double-enqueue beyond idempotent schedule keys |
| outbox-relay | Stall/resume; never bypass via manual Redis writes |
| dashboard | Pod kill should not corrupt tenancy cookies; sessions re-establish |

Scheduler double-fire is an application correctness issue caught by idempotency tests plus chaos — cite schedule idempotency keys from Phase 4 scheduler docs when implementing.

---

## 29. Evidence artifacts

Each experiment uploads: timeline JSON, oracle report, alert screenshots, `kubectl` event snippets (redacted), and decision (pass/fail/waive). Waivers require Staff Eng + SRE signatures and link to follow-up issue ≤ 14 days.

## Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial Phase 10 chaos-testing draft |

**End of JOBORC-P10-08**
