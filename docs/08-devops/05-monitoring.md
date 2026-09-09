# P9-05 — Monitoring, Alerting & SLO Operations

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-05` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | SRE / Platform |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBINN-P9-00`](./00-index.md), [`JOBINN-P9-03`](./03-kubernetes.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBINN-P1-10`](../01-engineering/10-security-standards.md), [`JOBINN-P3-10`](../03-database/10-retention-deletion-policies.md) |
| **Blocks** | On-call runbooks; HPA custom metrics in [`06-scaling.md`](./06-scaling.md); Phase 10 chaos signal validation |
| **Related** | [`04-cicd.md`](./04-cicd.md), [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md) |
| **Rule** | **Documentation only.** Dashboard/alert YAML snippets are **NORMATIVE SPEC**. No secrets. Deepens P2-13 — does not redefine the stack. |

---

## 1. Purpose

This document operationalizes [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md) for day-2 SRE: **who owns which dashboards**, how **SLO error budgets** map to paging, how alerts require **runbook pointers** (MM-R08), and how the OTel → Prometheus / Grafana / Tempo / Loki path defends product guardrails without turning Grafana into a customer-facing product UI.

Phase 0 already defined *what* success looks like: **G-REL-1** enqueue availability, **G-PERF-1** enqueue ACK latency, **G-REL-2** zero acknowledged-job loss (ACK **RPO ≈ 0** in-region via sync commit). Phase 2 selected the telemetry stack. Phase 9-05 makes that stack **operable** for the five stateless deployables — `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard` — on EKS (P2-14).

Without this doc, teams page on raw queue depth, omit burn-rate alerts, leak `job_id` onto metric labels, or equate product retention GC (P3-10) with infra backup health.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MON-G1 | Symptom-first alerting for enqueue path | Sev-1/2 pages map to user pain |
| MON-G2 | Multi-window burn-rate for G-REL-1 / G-PERF-1 | Freeze + page policy documented |
| MON-G3 | Every page has owner + runbook URL | No orphan alerts (P2-13 MM-R08) |
| MON-G4 | Golden dashboards as code | Reviewable JSON/YAML in `infra/observability` |
| MON-G5 | Cardinality & tenancy hygiene | Lint blocks `job_id` on metrics |
| MON-G6 | Product vs ops boundary preserved | Tenants never see other tenants’ traces |
| MON-G7 | Deploy annotations correlate with burn | CI posts Grafana annotations ([`04-cicd.md`](./04-cicd.md)) |

### 2.1 Non-goals

- Replacing Phase 0 warehouse analytics (SJC, TTFV) with Prometheus.
- Shipping customer Grafana in MVP.
- Claiming multi-region RPO≈0 on async replica lag (P2-15 MR-C4 honesty).
- Implementing collectors in Phase 9.

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| SLO definitions for ops | Availability, latency, durability incident |
| Alert catalog | Sev, signal, threshold philosophy, inhibit |
| Dashboard ownership | Platform vs on-call vs leadership links |
| Runbook binding | Alert → `ops/runbooks/*` |
| Telemetry paths | OTLP, scrape exceptions, log volume |
| Env differences | local/preview/staging/prod verbosity |
| Dependency monitors | RDS, Redis, S3, ALB |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact HPA scaler math | [`06-scaling.md`](./06-scaling.md) |
| Regional failover pages | [`10-disaster-recovery.md`](./10-disaster-recovery.md) |
| Secret for Grafana SSO | [`08-secrets-certificates.md`](./08-secrets-certificates.md) |

### 3.3 Acceptance criteria

- [x] Stack remains OTel → Prom/Tempo/Loki/Grafana (P2-13).
- [x] ACK RPO≈0 / G-REL-2 treated as Sev-1 durability class.
- [x] No alert on queue depth alone without lag/SLO context.
- [x] Runbook pointer mandatory language present.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| MON-R01 | Instrument RED for public API + enqueue histograms | P0 | P2-13 MM-R02/R03 |
| MON-R02 | Emit claim lag, queue depth, outbox lag, worker concurrency | P0 | P2-13 catalog |
| MON-R03 | Traces for enqueue, claim, complete, outbox, schedule tick | P0 | P2-13 |
| MON-R04 | Burn-rate alerts for enqueue availability + p99 | P0 | P0 SLOs |
| MON-R05 | Sev-1 on ACK loss risk / total enqueue outage / tenancy breach suspicion | P0 | P2-13 §17 |
| MON-R06 | Each alert label `runbook` + `owner` | P0 | MM-R08 |
| MON-R07 | Cardinality ban: no `job_id` / high-card tenant on metrics | P0 | P2-13 §11 |
| MON-R08 | Prod Grafana admin-only; RBAC | P0 | P1-10 / P2-13 |
| MON-R09 | Synthetic canary metrics continuous in staging+prod | P0 | P2-14 |
| MON-R10 | Logs structured JSON to Loki with redaction | P0 | P1 logging |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| MON-NFR-01 | Dashboard freshness | ≤ 1–2 min typical | P2-13 |
| MON-NFR-02 | Alert MTTA | ≤ 5 min Sev-1 | Ops |
| MON-NFR-03 | Trace sampling | Always errors + enqueue > SLO; baseline sample rate cost-capped | P2-13 |
| MON-NFR-04 | Metric retention | ≥ 15d high-res; longer downsampled | Cost |
| MON-NFR-05 | Instrumentation overhead on enqueue | Negligible vs 500 ms beta / 200 ms aspirational | G-PERF-1 |

### 4.3 Decision ADR-P9-MON-01 — Alertmanager vs Grafana Alerting

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **Grafana Alerting** | Unified UX with dashboards | Vendor coupling | **Select MVP** if Grafana is SoT for panels |
| B. Prometheus Alertmanager | Classic; inhibit powerful | Split UX | **Allowed** if team prefers — same severity taxonomy |
| C. PagerDuty Event Rules only | Simple | Weak PromQL | Reject as sole |

### 4.4 Decision ADR-P9-MON-02 — Push OTLP vs scrape

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **OTLP push to Collector** | Uniform traces/metrics/logs | Collector HA needed | **Select primary** |
| B. Scrape `/metrics` only | Familiar | Misses traces; public risk | Optional internal only |
| C. Sidecar per pod always | Isolation | Resource tax | Prefer DaemonSet/gateway Collector |

---

## 5. Architecture

### 5.1 Telemetry plane (normative — cites P2-13)

```mermaid
flowchart LR
  subgraph Apps["Deployables"]
    API[api]
    WRK[worker]
    SCH[scheduler]
    OUT[outbox-relay]
    DASH[dashboard]
  end

  COL[OTel Collector]
  PROM[Prometheus]
  TEMPO[Tempo]
  LOKI[Loki]
  GRAF[Grafana]
  PAGE[Pager / Slack]

  API & WRK & SCH & OUT & DASH -->|OTLP| COL
  COL --> PROM & TEMPO & LOKI
  GRAF --> PROM & TEMPO & LOKI
  GRAF --> PAGE
```

### 5.2 SLO object model

| SLO | Indicator | Target (ops) | Product cite |
|-----|-----------|--------------|--------------|
| Enqueue availability | Successful ACK / valid requests | 99.5% beta; 99.9% GA aspirational | G-REL-1 |
| Enqueue latency | p99 ACK duration | ≤ 500 ms beta guardrail; ≤ 200 ms aspirational | G-PERF-1 |
| Durability | Acknowledged job loss incidents | **0 / 90d** Sev-1 | G-REL-2; RPO≈0 |
| Claim lag (supporting) | Time queued→claimed | Per NFR-04 / queue class | Reliability |
| Outbox lag (supporting) | Relay delay | Product integration freshness | P2-13 |

**Honesty:** Availability SLIs exclude authenticated client 4xx. Latency SLIs exclude deliberate backpressure responses if separately labeled.

### 5.3 Error budget policy

| Burn state | Action |
|------------|--------|
| Healthy | Normal deploys |
| Slow burn | Feature freeze discussion (business hours) |
| Fast burn (multi-window) | Page Sev-2; halt prod promote ([`04-cicd.md`](./04-cicd.md)) |
| Exhausted | Sev-1/2 per impact; only reliability fixes |

---

## 6. Folder Structure

```text
infra/observability/
  collector/
    config.yaml                 # processors: filter cardinality
  dashboards/
    api-red.json
    enqueue-slo.json
    queue-worker-use.json
    outbox.json
    dependencies.json
    k8s-saturation.json
  alerts/
    slo-burn.yaml
    enqueue-symptom.yaml
    dependencies.yaml
    cardinality-canaries.yaml
ops/runbooks/
  enqueue-outage.md
  enqueue-latency.md
  claim-lag.md
  outbox-lag.md
  postgres-saturation.md
  redis-eviction.md
  durability-incident.md
  tenancy-breach.md
```

---

## 7. Component Hierarchy

| Component | Owner | Notes |
|-----------|-------|-------|
| OTel SDK in apps | App teams | Shared `infra-observability` helpers |
| Collector | Platform SRE | DaemonSet + gateway optional |
| Prometheus | Platform SRE | HA pair or managed |
| Tempo / Loki | Platform SRE | Retention tiers |
| Grafana | Platform SRE | SSO; folder ACLs |
| Alert router | Platform SRE | Slack + Pager |
| Runbooks | Service owners | Linked from alerts |
| Synthetics | Platform + CI | Continuous + post-deploy |
| Product analytics | Product | Warehouse — not Prom |

---

## 8. Data Flow

### 8.1 Enqueue observation path

```text
SDK → api handler
  → start span jobinn.enqueue
  → BEGIN; persist job; COMMIT   # ACK RPO≈0 boundary
  → record histogram jobinn_enqueue_duration_seconds
  → counter jobinn_enqueue_total{result=...}
  → return ACK job_id
  → OTLP batch export (async; must not delay ACK beyond budget)
```

### 8.2 Alert → human

```text
PromQL / Grafana condition true
  → alert instance with labels {severity, service, runbook, owner}
  → group/inhibit
  → notify Slack #jobinn-oncall + Pager if Sev-1/2
  → human opens runbook
  → optionally open Tempo from exemplar
```

### 8.3 Orthogonality: retention GC vs backup vs SLIs

Product GC workers (P3-10) emit their own throttled metrics. They must **not** be mistaken for PITR failure ([`09-backup.md`](./09-backup.md)). Dashboard section “Data lifecycle” separates: product TTL, infra backup, durability incidents.

---

## 9. Sequence Diagrams

### 9.1 Sev-1 enqueue outage

```mermaid
sequenceDiagram
  participant Syn as Synthetic
  participant API as api
  participant Prom as Prometheus
  participant Graf as Grafana
  participant OC as On-call

  Syn->>API: enqueue
  API-->>Syn: 5xx / timeout
  Prom->>Prom: availability SLI drop
  Graf->>OC: page Sev-1 + runbook enqueue-outage
  OC->>Graf: open RED + dependencies
  OC->>API: check /readyz, RDS, recent deploy
  alt Bad deploy
    OC->>OC: rollback per P9-07
  else Dependency
    OC->>OC: mitigate RDS/Redis/S3
  end
```

### 9.2 Trace debug for elevated p99

```mermaid
sequenceDiagram
  participant Eng as Engineer
  participant Graf as Grafana
  participant Prom as Prometheus
  participant Tempo as Tempo

  Eng->>Graf: Enqueue SLO dashboard p99 red
  Graf->>Prom: exemplars for slow bucket
  Prom-->>Graf: trace_id
  Graf->>Tempo: fetch trace
  Tempo-->>Eng: span shows Postgres commit wait
  Eng->>Eng: scale RDS or tune pool (not “add Redis SoR”)
```

---

## 10. Mermaid Diagrams

### 10.1 Alert severity taxonomy

```mermaid
flowchart TD
  S1[Sev-1: ACK loss risk / total outage / tenancy]
  S2[Sev-2: fast burn / p99 / worker fleet]
  S3[Sev-3: ticket / next business day]
  S1 --> Page[Page now]
  S2 --> Page
  S3 --> Ticket[Issue tracker]
```

### 10.2 Symptom vs cause

```mermaid
flowchart LR
  UserPain[Enqueue fail / slow] --> SymptomAlert
  SymptomAlert --> Investigate
  Investigate --> CauseAlerts[RDS CPU / Redis OOM / HPA maxed]
  CauseAlerts --> Fix
```

---

## 11. Database (ops telemetry)

| Signal | Source | Why |
|--------|--------|-----|
| `pg_stat` / RDS CloudWatch | Exporter or CW→Prom | Commit latency correlates with ACK p99 |
| Connection saturation | App + RDS | Exhaustion → `/readyz` false |
| Lock waits | RDS Performance Insights / logs | Migrate/DDL incidents |
| Redis evictions | ElastiCache metrics | Lease instability — **not** job loss if Postgres SoR holds |
| S3 error rates | CW | Payload externalization path |
| Replication lag | Only if DR replica exists | **Never** claim as ACK RPO≈0 (MR-C4) |

App pods remain without PVC SoR; monitors must not invent “disk full on worker = data loss.”

---

## 12. Interfaces

| Interface | Contract |
|-----------|----------|
| OTLP | gRPC/HTTP to Collector; mTLS or private network |
| Prom remote_write | Optional long-term store |
| Grafana datasource | Prometheus, Tempo, Loki, CloudWatch |
| Alert webhook | Signed; no secret in URL query |
| Cardinality lint | CI check on metric registration helpers |
| Deploy annotation API | CI posts `deploy_id` + git SHA |

Semantic conventions remain those in P2-13 §11 (`service.name`, `deployment.environment`, `jobinn.operation`, …).

---

## 13. API Design (health / ops)

| Surface | Rule |
|---------|------|
| `GET /healthz` | No dependency checks; may increment process_up |
| `GET /readyz` | Dependency checks; failures increment ready_fail; **do not** page solely on single pod flap |
| Optional `GET /metrics` | Cluster-network only; NetworkPolicy deny external |
| Product `/v1/.../metrics` | Customer aggregates — **not** Prometheus proxy |
| Admin debug | Trace lookup admin-only; audit log access |

---

## 14. Events

| Class | Transport | Consumer |
|-------|-----------|----------|
| Metric/span/log | OTLP | Collector |
| Alert firing/resolved | Grafana/AM | On-call |
| Deploy annotation | CI | Grafana |
| Durability incident | Manual/counter | Sev-1 process |
| Domain outbox | Postgres → relay | Integrations — not metrics bus |
| Product SJC/TTFV | Analytics pipeline | Warehouse |

---

## 15. Security

| Control | Practice |
|---------|----------|
| PII in attributes | Redact payloads; no API keys in spans |
| Tenant isolation | Ops Tempo access audited; no cross-tenant product UI |
| Grafana SSO | SSO + least privilege folders |
| Datasource creds | Secrets Manager ([`08-secrets-certificates.md`](./08-secrets-certificates.md)) |
| Cardinality DoS | Collector drop processors |
| Log access | RBAC; prod logs restricted |

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| Export on ACK path | Async batch; timeouts never block commit after success |
| Histogram buckets | 50/100/200/500/1000 ms aligned to G-PERF-1 |
| High cardinality | Ban list enforced in code review + CI |
| Loki volume | Sample debug logs in prod; keep warn/error |
| Collector backpressure | Document drop vs block; prefer drop with metric |

---

## 17. Alert catalog (MVP normative)

| Alert | Sev | Signal idea | Runbook |
|-------|-----|-------------|---------|
| `EnqueueAvailabilityBurnFast` | 2→1 | Multi-window burn on ACK success ratio | `enqueue-outage.md` |
| `EnqueueLatencyP99Budget` | 2 | p99 > 500 ms sustained | `enqueue-latency.md` |
| `SyntheticEnqueueFailing` | 1 | Canary fail N of M | `enqueue-outage.md` |
| `ClaimLagHigh` | 2 | Lag SLO breach with depth context | `claim-lag.md` |
| `OutboxLagHigh` | 2/3 | Lag > threshold | `outbox-lag.md` |
| `PostgresNearExhaustion` | 2 | Conn / CPU / storage | `postgres-saturation.md` |
| `RedisEvictionStorm` | 2 | Evictions + claim errors | `redis-eviction.md` |
| `DurabilityIncident` | 1 | Manual or detector | `durability-incident.md` |
| `CertExpirySoon` | 3→2 | <21d / <14d | secrets/certs runbook |
| `HPAAtMaxReplicas` | 3/2 | Floor for capacity | scaling runbook |

**Forbidden:** `QueueDepthHigh` alone without lag or customer-facing burn.

### 17.1 NORMATIVE SPEC — alert snippet

```yaml
# NORMATIVE SPEC — alerts/slo-burn.yaml (illustrative)
groups:
  - name: jobinn-slo
    rules:
      - alert: EnqueueAvailabilityBurnFast
        expr: |
          # multi-window burn placeholder — implement per Pyrra/Google SRE
          jobinn:enqueue_availability:burn_rate_5m > 14
          and jobinn:enqueue_availability:burn_rate_1h > 7
        labels:
          severity: page
          sev: "2"
          owner: platform-sre
          runbook: ops/runbooks/enqueue-outage.md
        annotations:
          summary: Fast burn on enqueue availability (G-REL-1)
```

---

## 18. Testing

| Test | Intent |
|------|--------|
| Unit | Metric label helper rejects `job_id` |
| Integration | Trace propagates or job_id link documented |
| Staging soak | Dashboards populate under load |
| Alert unit | `promtool check` / Grafana provisioning validate |
| Synthetic e2e | Post-deploy gate in CI |
| Game day | Mute tests; verify pages + runbooks |

---

## 19. Future Expansion

| Item | Notes |
|------|-------|
| OpenSLO / Pyrra | SLO-as-code |
| Exemplars everywhere | Histogram → Tempo |
| Grafana Cloud / Datadog fan-out | Collector exporters (P2-13) |
| Customer latency aggregates | Product API only |
| Continuous profiling | Post-MVP |
| Multi-region federation | [`11-multi-region-ops.md`](./11-multi-region-ops.md) |

---

## 20. Implementation Order

1. Shared OTel resource attributes + helpers.  
2. Instrument api enqueue RED + histograms.  
3. Deploy Collector + Prom + Grafana + Tempo + Loki in staging.  
4. Golden dashboards.  
5. Burn-rate + symptom alerts with runbooks.  
6. Worker/queue USE + outbox.  
7. Synthetics + CI annotations.  
8. Cardinality lint in CI.  
9. Prod with tighter RBAC.  
10. Link error-budget halt into [`04-cicd.md`](./04-cicd.md) promote.

---

## 21. Review Checklist

- [x] Cites P2-13 stack (OTel→Prom/Grafana/Tempo/Loki) without redefinition  
- [x] P0 SLOs G-REL-1, G-PERF-1, G-REL-2 / ACK RPO≈0 mapped to alerts  
- [x] Runbook + owner mandatory on pages  
- [x] No raw queue-depth-only paging  
- [x] Product vs ops metrics boundary explicit  
- [x] P3-10 retention vs backup distinction noted  
- [x] Five services covered in USE/RED where applicable  
- [x] Security/RBAC/redaction covered  
- [x] Mermaid diagrams present  
- [x] Decisions include alternatives and tradeoffs  
- [x] Documentation-only; no secrets  

---

## 22. On-call rota & communication

| Topic | Rule |
|-------|------|
| Primary/secondary | Weekly rotation; shadow for new SREs |
| Hand-off | Unresolved alerts listed; burn state noted |
| Customer status | Sev-1 may trigger status page — template only |
| Incident channel | `#inc-jobinn-YYYYMMDD` |
| Blameless review | Within 5 business days for Sev-1/2 |

---

## 23. Dashboard panel requirements (golden)

### 23.1 Enqueue SLO

- Availability timeseries + error budget remaining  
- p50/p95/p99 ACK latency with 500 ms / 200 ms reference lines  
- Synthetic success ratio  
- Deploy annotations overlay  

### 23.2 Queue & Worker USE

- Depth **and** claim lag (paired panels)  
- Concurrency vs HPA desired replicas  
- Handler error ratio  
- Scheduler leader changes  
- Outbox lag  

### 23.3 Dependencies

- RDS CPU, connections, commit latency  
- Redis memory, evictions  
- S3 5xx  
- ALB 5xx / target unhealthy  

---

## 24. Sampling & cost controls

| Lever | MVP stance |
|-------|------------|
| Trace baseline sample | e.g. 1–5% staging higher; prod lower |
| Always-on traces | errors; enqueue latency > SLO; synthetic |
| Log debug | Off in prod by default |
| Metric explosion review | Weekly cardinality report |
| Retention GC metrics | Low cardinality only |

Cost overruns must not be “fixed” by deleting durability or availability SLIs.

---



---

## 26. Environment-specific telemetry posture

| Environment | Metrics | Traces | Logs | Alerts |
|-------------|---------|--------|------|--------|
| local | Optional Collector or stdout | Always-on OK | debug OK | None |
| preview | Short retention; sample high | High sample | info+ | Slack only; no page |
| staging | Full golden dashboards | Higher sample for soak | info+ | Slack; page optional for duty engineer |
| prod | Full + stricter RBAC | Cost-capped sample | warn/error + sampled info | Full Sev routing |

`deployment.environment` attribute values must match [`01-environments.md`](./01-environments.md) (`local|preview|staging|prod`) — never customer tenant env names.

---

## 27. Mapping P2-13 alert philosophy to Jobinn services

| Service | Primary symptoms | Supporting causes |
|---------|------------------|-------------------|
| **api** | Enqueue availability, ACK p99, HTTP RED | RDS commit latency, pool wait, ALB |
| **worker** | Claim lag, handler errors, lease failures | Redis eviction, concurrency, HPA max |
| **scheduler** | Missed ticks, leader flapping | Postgres locks, clock skew |
| **outbox-relay** | Outbox lag, publish failures | Downstream 5xx, DB read lag |
| **dashboard** | HTTP availability for UI | api upstream `/readyz`, SSO |

Dashboard BFF errors must not be counted inside **enqueue** SLI.

---

## 28. Durability incident protocol (G-REL-2)

Acknowledged job loss is a **Sev-1** product+ops event:

1. Declare incident; stop deploys.  
2. Preserve evidence: traces, DB WAL position, recent migrations, deploy digests.  
3. Determine whether ACK occurred (client received job_id) vs client timeout with unknown outcome.  
4. If Postgres SoR intact → restore worker path; do **not** rebuild SoR from Redis.  
5. If corruption suspected → PITR considerations per [`09-backup.md`](./09-backup.md) / [`10-disaster-recovery.md`](./10-disaster-recovery.md).  
6. Increment `jobinn_durability_incident_total` (manual/ops).  
7. Customer comms + blameless review.

**Never** market a workaround that ACKs before sync commit.

---

## 29. Inhibit / grouping rules

| Rule | Purpose |
|------|---------|
| Inhibit claim-lag pages when enqueue-outage Sev-1 firing | Reduce noise |
| Group by `service` + `alertname` | Single thread |
| Dedup synthetic + SLI burn | Avoid double page |
| Mute windows | Only for planned maintenance with change ticket |

---

## 30. Capacity signals shared with scaling

Monitoring exports (via Prom) the signals [`06-scaling.md`](./06-scaling.md) consumes:

- `jobinn_http_requests_total` / RPS derived  
- CPU / memory from cAdvisor / Kubelet  
- `jobinn_claim_lag_seconds`  
- `jobinn_queue_depth` (context only)  
- `jobinn_outbox_lag_seconds`  

HPA must not invent a parallel metric namespace.

---

## 31. Worked example — false positive avoidance

**Scenario:** Marketing sends a burst; queue depth spikes 10× but claim lag stays < SLO and enqueue p99 healthy.

| Bad alert | Good alert |
|-----------|------------|
| Page on depth > N | Page on lag burn or enqueue burn |

Depth panel remains for humans; automation uses lag + SLIs.

---

## 32. Compliance evidence hooks

For [`12-security-ops-compliance.md`](./12-security-ops-compliance.md):

- Alert definitions reviewed quarterly  
- Access logs to Grafana prod retained  
- Incident timelines exported for audits  
- Synthetic canary proves continuous monitoring control  




---

## 33. Glossary (ops)

| Term | Meaning |
|------|---------|
| SLI | Quantitative measure of service level |
| SLO | Target on an SLI |
| Error budget | 100% − SLO over window |
| Burn rate | How fast budget is consumed |
| Symptom alert | Fires on user-visible pain |
| Cause alert | Fires on infrastructure hypothesis |
| Exemplar | Trace pointer attached to a histogram bucket |
| Synthetic | Continuous canary enqueue from trusted identity |


## 25. References

- [`../02-architecture/13-metrics-monitoring.md`](../02-architecture/13-metrics-monitoring.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)  
- [`./04-cicd.md`](./04-cicd.md)  
- [`./06-scaling.md`](./06-scaling.md)  
- [`./09-backup.md`](./09-backup.md)  
