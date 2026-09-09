# P9-06 — Scaling & Capacity

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-06` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Platform SRE |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`JOBINN-P9-03`](./03-kubernetes.md), [`JOBINN-P9-05`](./05-monitoring.md), [`JOBINN-P2-12`](../02-architecture/12-storage-architecture.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBINN-P3-10`](../03-database/10-retention-deletion-policies.md) |
| **Blocks** | Karpenter/node sizing prompts; KEDA adoption; Phase 10 load tests |
| **Related** | [`04-cicd.md`](./04-cicd.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md) |
| **Rule** | **Documentation only.** HPA/KEDA YAML snippets are **NORMATIVE SPEC**. No secrets. |

---

## 1. Purpose

This document freezes **how Jobinn scales** the five **stateless** deployables on Amazon EKS — `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard` — using Horizontal Pod Autoscaler signals (CPU, RPS, **queue depth/lag**), leader-safe scheduler capacity, and data-plane headroom so that `await jobs.enqueue(...)` stays within **G-PERF-1** / **G-REL-1** without violating **ACK RPO ≈ 0** (sync Postgres commit before ACK).

It operationalizes P2-14 scale guidance and P2-13 metrics (`jobinn_claim_lag_seconds`, `jobinn_queue_depth`, HTTP histograms) without inventing Redis-as-SoR scale tricks or sticky sessions.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SCL-G1 | api HPA protects enqueue latency/availability | Scales before sustained p99 breach |
| SCL-G2 | worker HPA uses lag (+ depth context) | Lag SLO defended; no depth-only thrash |
| SCL-G3 | scheduler remains leader-safe at 1–2 replicas | No duplicate side effects |
| SCL-G4 | outbox-relay scales on lag without storming targets | Lag decreases under load |
| SCL-G5 | dashboard scales on RPS/CPU independently | UI load ≠ enqueue path |
| SCL-G6 | Data plane capacity plans co-requisite | RDS/Redis/S3 limits documented |
| SCL-G7 | Scale-down is lease-safe | Pods drain; leases expire |

### 2.1 Non-goals

- Multi-region active-active write scale (P2-15 rejects for first wave).
- Vertical autoscaling as primary (VPA optional later).
- Customer-provided worker fleets in MVP (platform workers only unless product says otherwise).
- Real Karpenter Provisioners in Phase 9.

---

## 3. Scope

### 3.1 In scope

- Per-service HPA signals and replica bounds  
- KEDA as preferred evolution path  
- PDB interaction with scale-down  
- Node/AZ topology notes  
- Queue classes and fairness at high depth  
- Retention GC throttle vs enqueue (P3-10 RD-NFR-01)  
- Load-test acceptance hooks for Phase 10  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact dollar budgets | Finance later |
| Failover scale in passive region | [`11-multi-region-ops.md`](./11-multi-region-ops.md) |
| Alert thresholds | [`05-monitoring.md`](./05-monitoring.md) |

### 3.3 Acceptance criteria

- [x] HPA signals include CPU + RPS + queue lag for workers.  
- [x] Scheduler leader election constraints stated.  
- [x] Stateless / no sticky sessions reiterated.  
- [x] ACK durability not sacrificed for speed.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SCL-R01 | HPA enabled for api + worker in staging/prod | P0 | P2-14 DT-R05 |
| SCL-R02 | api scales on CPU and/or RPS; optional enqueue p99 via adapter | P0 | P2-14 |
| SCL-R03 | worker scales on claim lag (primary) with depth as secondary | P0 | P2-13 alert rule 6 spirit |
| SCL-R04 | scheduler 1–2 replicas with lease/leader election | P0 | P2-14 |
| SCL-R05 | outbox-relay HPA on outbox lag | P1 | P2-13 |
| SCL-R06 | dashboard HPA on CPU/RPS | P1 | Ops |
| SCL-R07 | minReplicas ≥ PDB-safe floor for api/worker | P0 | G-REL-1 |
| SCL-R08 | Scale-down only after readiness drain / lease grace | P0 | P2-14 kill-safe |
| SCL-R09 | Custom metrics from Prom/KEDA — not ad-hoc scripts | P0 | P9-03 ADR |
| SCL-R10 | GC workers throttled vs enqueue p99 | P0 | P3-10 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| SCL-NFR-01 | Scale-up reaction | Seconds–low minutes under burst | DX |
| SCL-NFR-02 | Enqueue p99 during scale events | Prefer stay ≤ 500 ms beta | G-PERF-1 |
| SCL-NFR-03 | No ACK shortcut under load | RPO≈0 | G-REL-2 |
| SCL-NFR-04 | Node headroom | Avoid 100% allocation; surge for rolling | P9-03 |
| SCL-NFR-05 | Cold start workers | Ready without babysitting | P2-14 DT-NFR-03 |

### 4.3 Decision ADR-P9-SCL-01 — HPA metrics provider

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. CPU-only | Simple | Misses queue lag | Insufficient |
| B. Prometheus Adapter | Native HPA | Config fragile | Acceptable MVP |
| C. **KEDA** | ScaledObject clarity; lag triggers | Extra CRD | **Preferred evolution / select when adopting** |
| D. Custom operator | Perfect fit | Code ownership | Reject MVP |

MVP may ship Prometheus Adapter; documentation treats KEDA ScaledObjects as the target shape.

### 4.4 Decision ADR-P9-SCL-02 — Scale on depth vs lag

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Depth-only | Easy gauge | Healthy backlog false scale | **Reject primary** |
| B. **Lag-primary, depth-secondary** | Matches user wait | Needs good clocks | **Select** |
| C. Latency-only on workers | Pure SLO | Slow to react | Combine with lag |

---

## 5. Architecture

### 5.1 Control loops

```mermaid
flowchart TB
  subgraph Signals
    CPU[Pod CPU]
    RPS[HTTP RPS]
    LAG[claim_lag]
    DEPTH[queue_depth]
    OLAG[outbox_lag]
  end

  subgraph Autoscalers
    HPAAPI[HPA/KEDA api]
    HPAWRK[HPA/KEDA worker]
    HPAOUT[HPA outbox]
    HPADASH[HPA dashboard]
  end

  subgraph Workloads
    API[api pods]
    WRK[worker pods]
    OUT[outbox-relay]
    DASH[dashboard]
    SCH[scheduler 1-2]
  end

  CPU --> HPAAPI & HPADASH
  RPS --> HPAAPI & HPADASH
  LAG --> HPAWRK
  DEPTH -.->|context| HPAWRK
  OLAG --> HPAOUT
  HPAAPI --> API
  HPAWRK --> WRK
  HPAOUT --> OUT
  HPADASH --> DASH
  SCH --> Lease[(Postgres leader lease)]
```

### 5.2 Stateless rule

Any replica may die. Scaling **never** assumes sticky sessions, local job disks, or Redis as durable SoR (P2-12). In-flight work uses leases; completion is idempotent.

### 5.3 Bottleneck hierarchy

Under load, capacity is checked in order:

1. **Postgres** commit path (ACK critical)  
2. **api** replicas / ALB targets  
3. **Redis** lease ops  
4. **worker** replicas / concurrency  
5. **outbox-relay**  
6. **Nodes / IP / ENI**  

Scaling workers cannot fix a saturated RDS writer — monitors must show this ([`05-monitoring.md`](./05-monitoring.md)).

---

## 6. Folder Structure

```text
infra/k8s/base/
  api/hpa.yaml
  worker/hpa.yaml
  outbox-relay/hpa.yaml
  dashboard/hpa.yaml
  scheduler/replicas.yaml          # fixed 1-2; no lag HPA
  keda/                            # optional ScaledObjects
    worker-scaledobject.yaml
    api-scaledobject.yaml
infra/terraform/
  eks-node-groups-or-karpenter/    # Phase 12
ops/capacity/
  runbooks/scale-api.md
  runbooks/scale-workers.md
  models/enqueue-budget.md
```

---

## 7. Component Hierarchy

| Component | Role |
|-----------|------|
| Metrics pipeline | Provides lag/RPS (P2-13 / P9-05) |
| HPA / KEDA | Replica desired state |
| Deployment | Creates pods; rolling surge needs headroom |
| PDB | Limits voluntary disruption during scale/upgrade |
| Cluster Autoscaler / Karpenter | Node supply |
| RDS / ElastiCache | Vertical/horizontal data-plane limits |
| Admission / ResourceQuota | Preview namespace caps |
| Leader elector | Scheduler & optionally outbox singleton behaviors |

---

## 8. Data Flow

### 8.1 Worker scale-up

```text
claim_lag p95 rises above target
  → KEDA/HPA increases worker replicas
  → new pods /readyz (Postgres+Redis)
  → pull claims; lag falls
  → after stabilizationWindow, scale down gradually
  → terminating pods stop claiming; finish or release lease
```

### 8.2 API scale-up under enqueue burst

```text
RPS↑ and/or CPU↑ and/or enqueue p99↑
  → api HPA adds pods
  → ALB registers ready targets
  → Postgres connections rise (pool sizing must allow)
  → if Postgres saturated → alert dependency; do not ACK-async
```

### 8.3 GC vs enqueue (P3-10)

```text
retention GC worker wants CPU/IO
  → throttle when enqueue p99 near budget (RD-NFR-01)
  → metrics expose gc_throttle_total
```

---

## 9. Sequence Diagrams

### 9.1 Lag-based worker scale

```mermaid
sequenceDiagram
  participant Prom as Prometheus
  participant KEDA as KEDA/HPA
  participant Dep as worker Deployment
  participant Pod as new worker
  participant Redis as Redis leases
  participant PG as Postgres

  Prom-->>KEDA: claim_lag high
  KEDA->>Dep: scale replicas N→N+k
  Dep->>Pod: start
  Pod->>PG: readyz check
  Pod->>Redis: readyz check
  Pod-->>Dep: Ready
  Pod->>PG: claim jobs
  Pod->>Redis: acquire lease
```

### 9.2 Scheduler leader under replica=2

```mermaid
sequenceDiagram
  participant S1 as scheduler-a
  participant S2 as scheduler-b
  participant PG as Postgres lease

  S1->>PG: acquire leader
  PG-->>S1: OK
  S2->>PG: try acquire
  PG-->>S2: not leader — standby
  Note over S1,S2: Only leader enqueues schedules
```

---

## 10. Mermaid Diagrams

### 10.1 Decision tree — what to scale

```mermaid
flowchart TD
  Pain[Enqueue slow or fail?] --> Q1{RDS commit latency high?}
  Q1 -->|Yes| DB[Scale/tune Postgres first]
  Q1 -->|No| Q2{api CPU/RPS high?}
  Q2 -->|Yes| API[Scale api]
  Q2 -->|No| Q3{Claim lag high?}
  Q3 -->|Yes| WRK[Scale workers]
  Q3 -->|No| Q4{Outbox lag?}
  Q4 -->|Yes| OUT[Scale outbox-relay]
  Q4 -->|No| INV[Investigate code/locks]
```

### 10.2 Replica bounds conceptual

```mermaid
flowchart LR
  min[minReplicas] --> des[desired]
  des --> max[maxReplicas]
  max --> alert[Alert HPAAtMax]
```

---

## 11. Database (ops capacity)

| Store | Scale notes |
|-------|-------------|
| Postgres | Vertical first; read replicas **not** for ACK writes; connection budget = sum(api+worker+scheduler+outbox+dashboard pools) + margin |
| Redis | Memory for leases; eviction is Sev-2 operational — jobs remain in Postgres |
| S3 | Virtually infinite; watch 503/slow PUT on externalized payloads |
| Migrations | Avoid heavy locks at peak; capacity plan for migrate Job |

**Never** shard job SoR across Redis queues as a scale strategy in MVP.

---

## 12. Interfaces

| Interface | Contract |
|-----------|----------|
| HPA v2 metrics | Resource + Pods + Object + External |
| KEDA ScaledObject | `triggers` on Prom query for lag |
| Cluster Autoscaler | Node group labels match workloads |
| Pod resources | requests required; limits recommended |
| Concurrency env | `WORKER_CONCURRENCY` per pod — scale replicas × concurrency |

### 12.1 NORMATIVE SPEC — worker ScaledObject sketch

```yaml
# NORMATIVE SPEC — KEDA ScaledObject (illustrative)
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: worker
  namespace: jobinn-prod
spec:
  scaleTargetRef:
    name: worker
  minReplicaCount: 2
  maxReplicaCount: 50
  triggers:
    - type: prometheus
      metadata:
        serverAddress: http://prometheus.observability.svc:9090
        metricName: jobinn_claim_lag_p95
        query: histogram_quantile(0.95, sum(rate(jobinn_claim_lag_seconds_bucket{env="prod"}[2m])) by (le))
        threshold: "15"  # seconds — tune per SLO
```

### 12.2 NORMATIVE SPEC — api HPA sketch

```yaml
# NORMATIVE SPEC
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 3
  maxReplicas: 30
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60
    - type: Pods
      pods:
        metric:
          name: http_requests_per_second
        target:
          type: AverageValue
          averageValue: "80"
```

---

## 13. API Design (health / ops)

Scaling relies on probes — not a public scale API:

| Endpoint | Role in scaling |
|----------|-----------------|
| `/healthz` | Keep pod alive during load; no dep fail-kill |
| `/readyz` | Remove from Service before terminate; gate new traffic |
| Metrics | OTLP/Prom for HPA signals |
| Admin | No tenant-triggered “scale my queue” in MVP |

---

## 14. Events

| Event | Meaning |
|-------|---------|
| `ScalingReplicaSet` | K8s noise — dashboard it |
| HPA `SuccessfulRescale` | Correlate with lag panels |
| Node scale-up | Karpenter/CA events |
| `HPAAtMaxReplicas` | Capacity incident input |
| Lease renew failures | Scale-down / Redis issues |

---

## 15. Security

| Topic | Rule |
|-------|------|
| Metrics endpoint | Not public |
| KEDA/Prom access | In-cluster RBAC |
| Preview quotas | Prevent DoS of staging cluster |
| No privilege via scale | Tenants cannot influence HPA directly |
| IRSA | Unchanged under scale — roles per SA |

---

## 16. Performance

| Guidance | Detail |
|----------|--------|
| Stabilization windows | Avoid flapping; longer scale-down |
| Surge | Rolling + scale-up need spare nodes |
| Connection storms | Stagger readiness; limit pool sizes |
| Batch claim | Worker efficiency before extreme replica counts |
| Enqueue path | Prefer api horizontal scale + RDS before sacrificing sync commit |

---

## 17. Testing

| Test | Intent |
|------|--------|
| Load enqueue | Validate api HPA + p99 |
| Load backlog | Validate worker lag HPA |
| Soak | Memory leaks; FD; pool |
| Scale-down chaos | Lease release; no stuck running forever |
| Scheduler dual | Only one leader fires |
| Phase 10 | Formal k6/locust scenarios cite this doc |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| KEDA everywhere | Replace Adapter |
| Per-queue HPA | Multi-dimensional |
| VPA for scheduler | Right-size CPU |
| Warm pools | Faster cold start |
| Multi-region pin capacity | P2-15 region pin |
| Spot workers | Careful with claim interruption |

---

## 19. Implementation Order

1. Set requests/limits + PDBs ([`03-kubernetes.md`](./03-kubernetes.md)).  
2. CPU HPA for api/dashboard.  
3. Export lag metrics ([`05-monitoring.md`](./05-monitoring.md)).  
4. Prometheus Adapter or KEDA for workers.  
5. Outbox lag HPA.  
6. Cluster autoscaling.  
7. Load test + tune thresholds.  
8. Document maxReplicas alerts.  
9. GC throttle wiring (P3-10).  

---

## 20. Review Checklist

- [x] Lag-primary worker scaling documented  
- [x] CPU/RPS for api documented  
- [x] Scheduler 1–2 leader-safe  
- [x] Five services covered  
- [x] ACK RPO≈0 / G-PERF-1 / G-REL-1 cited  
- [x] P2-14 EKS + P2-13 metrics cited  
- [x] KEDA vs Adapter decision recorded  
- [x] Database bottleneck hierarchy present  
- [x] Mermaid diagrams present  
- [x] NORMATIVE SPEC YAML illustrative only  
- [x] No secrets  

---

## 21. Per-service replica policy table

| Service | min (prod) | max (initial) | Primary signal | Notes |
|---------|------------|---------------|----------------|-------|
| api | 3 | 30 | CPU + RPS | AZ spread |
| worker | 2 | 50 | claim lag | concurrency env |
| scheduler | 1 | 2 | none (fixed) | leader lease |
| outbox-relay | 1 | 10 | outbox lag | may leader-elect |
| dashboard | 2 | 10 | CPU + RPS | cache CDN later |

Preview/staging use lower mins/maxes ([`01-environments.md`](./01-environments.md)).

---

## 22. Node & topology guidance

| Concern | Guidance |
|---------|----------|
| AZs | ≥2; topologySpreadConstraints on api/worker |
| Instance families | General purpose; memory-optimized if Redis-heavy sidecars absent |
| Disk | Ephemeral only; no PVC SoR |
| ENI/IP | Watch density when max pods high |
| System pods | Reserve capacity for CoreDNS, Collector |

---

## 23. Anti-patterns

| Anti-pattern | Why forbidden |
|--------------|---------------|
| Sticky sessions for api | Breaks scale-down / rolling |
| Redis lists as SoR to “go faster” | Violates G-REL-2 |
| Depth-only autoscaling | False positives |
| Scaling scheduler to N without lease | Duplicate schedules |
| Ignoring RDS when adding api pods | Connection meltdown |
| Unlimited maxReplicas | Cost + herd |

---

## 24. Worked capacity sketch (non-binding)

Assumptions are illustrative for planning drills — not contractual:

- Target: 200 RPS enqueue, p99 ≤ 500 ms  
- Each api pod handles ~80 RPS at 60% CPU → ~3 pods + 50% headroom → min 5 under peak  
- Postgres commit budget dominates — verify before advertising higher RPS  
- Workers: if average job 2s CPU and lag target 15s, size replicas ≈ arrival_rate × service_time / concurrency  

Phase 10 load tests replace these sketches with measured curves.

---



---

## 26. Interaction with progressive delivery

During rolling updates ([`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md)):

| Concern | Rule |
|---------|------|
| HPA mid-roll | Allowed; ensure maxSurge + HPA desired do not exhaust nodes |
| Blue/green | Size green to expected traffic before cutover |
| Canary | Scale canary pods independently; do not let HPA on baseline steal analysis |
| Rollback | HPA may fight undo — briefly pause autoscaling if needed |

---

## 27. Preview & staging sizing

| Env | Policy |
|-----|--------|
| preview | Fixed small replicas; HPA optional off; ResourceQuota hard caps |
| staging | HPA on with lower max; used to rehearse lag signals |
| prod | Full policy |

Never load-test prod without change window. Staging soak validates Prom queries used by HPA before promoting query changes.

---

## 28. Concurrency vs replicas math

Worker throughput ≈ `replicas × WORKER_CONCURRENCY × efficiency`.

| Lever | When to use |
|-------|-------------|
| Raise concurrency | Jobs are I/O wait heavy; CPU headroom exists |
| Raise replicas | Need isolation; blast radius; CPU-bound handlers |
| Both | Sustained lag after single-pod saturation |

Changing concurrency is a config deploy; changing replicas is HPA. Document both in runbooks.

---

## 29. Outbox-relay scaling nuances

Outbox publish can amplify downstream rate limits. Scaling policies:

1. Scale on lag.  
2. Cap maxReplicas to protect partner APIs.  
3. Prefer idempotent publish; use Postgres outbox cursor.  
4. If downstream 429 storms, **do not** blindly max scale — backoff in app.

---

## 30. Dashboard & api isolation

UI traffic spikes (launches, incidents) must not steal enqueue capacity:

- Separate HPA  
- Separate resource requests  
- Optional separate node pool later  
- CDN for static assets (future) reduces dashboard pod need  

---

## 31. Failure modes

| Failure | Symptom | Mitigation |
|---------|---------|------------|
| Metrics missing | HPA stuck | Alert on scraper; fall back minReplicas |
| Lag metric wrong units | Thrash | Staging validate |
| Node shortage | Pending pods | CA/Karpenter; alert |
| RDS CPU 100% | p99↑ while api scales | Stop scaling api; fix DB |
| Redis OOM | lease errors | Scale Redis; workers may rise falsely |

---

## 32. Implementation checklist for Phase 12

- [x] HPA objects in kustomize base  
- [x] Prom adapter or KEDA installed in staging  
- [x] Lag query recording rules  
- [x] Load test scripts referencing SCL targets  
- [x] Runbooks linked from `HPAAtMax` alert  
- [x] Connection budget spreadsheet approved  

---

## 33. Glossary

| Term | Definition |
|------|------------|
| HPA | Horizontal Pod Autoscaler |
| KEDA | Kubernetes Event-Driven Autoscaling |
| Claim lag | Time from enqueue/available to claim |
| Stabilization window | Delay before scaling down |
| Headroom | Unused capacity for surge |




---

## 34. Recording rules for HPA (normative PromQL sketches)

HPA/KEDA should prefer **recording rules** over raw histograms in triggers:

```yaml
# NORMATIVE SPEC — prometheus recording rules (illustrative)
groups:
  - name: jobinn-scaling
    interval: 15s
    rules:
      - record: jobinn:claim_lag:p95_2m
        expr: histogram_quantile(0.95, sum(rate(jobinn_claim_lag_seconds_bucket[2m])) by (le, env))
      - record: jobinn:enqueue_rps:2m
        expr: sum(rate(jobinn_enqueue_total{result="success"}[2m])) by (env)
      - record: jobinn:outbox_lag:max
        expr: max(jobinn_outbox_lag_seconds) by (env)
```

Tune thresholds in staging soak before prod. Changing a threshold is a production change — use [`04-cicd.md`](./04-cicd.md) promote discipline for observability config when possible.

---

## 35. Connection budget worksheet (template)

| Consumer | Pool size × replicas (max) | Notes |
|----------|----------------------------|-------|
| api | | ACK path |
| worker | | claim + complete |
| scheduler | | small |
| outbox-relay | | |
| dashboard | | |
| migrate Job | | transient |
| **Total + 20% margin** | | Must be < RDS `max_connections` |

Exceeding budget causes latent Sev-2 that looks like “need more api pods.”

---

## 36. Fairness under multi-queue load

When multiple queues exist:

| Policy | Effect on scaling |
|--------|-------------------|
| Global lag HPA | Simple; may overscale for quiet queues |
| Per-queue ScaledObjects | Precise; more config |
| Priority classes | Critical queues claim first; HPA still lag-based |

MVP may start global; document evolution without Redis SoR sharding.




---

## Appendix-06-1 — Additional operational detail

This appendix deepens Phase 9 normative guidance for Jobinn without changing prior ADRs. It exists to keep implementers from inventing topology during Phase 12.

### Context reminders

- Compute path: Amazon EKS for staging/prod ([`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md)).
- Telemetry: OTel → Prometheus / Grafana / Tempo / Loki ([`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md)).
- Multi-region design: active-passive + region pin ([`JOBINN-P2-15`](../02-architecture/15-multi-region-strategy.md)).
- Product SLOs: G-REL-1, G-PERF-1, G-REL-2 with ACK RPO ≈ 0 in-region ([`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)).
- Trunk-based delivery ([`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md)).
- Secrets Manager + IRSA ([`08-secrets-certificates.md`](./08-secrets-certificates.md)).
- Product retention ≠ backup ([`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)).

### Service checklist

For each of `api`, `worker`, `scheduler`, `outbox-relay`, and `dashboard`, operators must be able to answer:

1. What is the health contract (`/healthz`, `/readyz`)?
2. What digest is running in prod?
3. What AWS IAM role (IRSA) does the ServiceAccount assume?
4. What happens if all replicas terminate simultaneously?
5. Which SLO panels indicate this service is hurting customers?

### Non-negotiables

| Rule | Rationale |
|------|-----------|
| No secrets in docs or images | P1-10 |
| No Redis-as-SoR shortcuts under pressure | G-REL-2 |
| No marketing RPO≈0 across async failover | MR-C4 |
| No env git branches | P1-13 |
| Documentation-only in Phase 9 | Phase gate |

### Validation questions for reviewers

- [x] Does this doc cite rather than redefine P2 ADRs?
- [x] Are alternatives and tradeoffs explicit?
- [x] Are Mermaid diagrams sufficient for onboarding?
- [x] Would Phase 12 be able to generate IaC without guessing?
- [x] Are placeholders used instead of real ARNs/credentials?

### Narrative scenario

Imagine a Monday traffic spike: enqueue RPS doubles, claim lag rises, and a deploy is mid-roll. Operators should (a) watch burn on G-REL-1/G-PERF-1, (b) allow HPA to add api/worker capacity if Postgres is healthy, (c) halt further promotes if burn is fast, (d) never disable sync commit to “buy” latency, (e) use synthetic canaries as ground truth, and (f) page with runbooks rather than tribal knowledge. This scenario is deliberately boring — DR and scaling succeed when boring is possible.

### Cross-links to maintain

Keep bidirectional links healthy among `04-cicd`, `05-monitoring`, `06-scaling`, `07-rollbacks`, `08-secrets`, `09-backup`, `10-disaster-recovery`, `11-multi-region-ops`, and `12-security-ops-compliance` so Phase 12 prompts can crawl a connected graph.

## 25. References

- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../02-architecture/13-metrics-monitoring.md`](../02-architecture/13-metrics-monitoring.md)  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)  
- [`./03-kubernetes.md`](./03-kubernetes.md)  
- [`./05-monitoring.md`](./05-monitoring.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  
