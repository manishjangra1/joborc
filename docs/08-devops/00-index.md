# P9-00 — Phase 9 DevOps Index & Catalog

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-00` |
| **Phase** | 9 — DevOps |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | DevOps Architect / Platform SRE |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`JOBINN-P2-15`](../02-architecture/15-multi-region-strategy.md), [`JOBINN-P2-12`](../02-architecture/12-storage-architecture.md), [`JOBINN-P3-10`](../03-database/10-retention-deletion-policies.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBINN-P1-10`](../01-engineering/10-security-standards.md), Phase 4 deployable inventory |
| **Blocks** | Phase 10 chaos/DR test plans that assume env semantics; Phase 11 residency ops; Phase 12 IaC/CI scaffolding prompts |
| **Rule** | **Documentation only.** Dockerfile / Helm / Actions / Terraform snippets in markdown are **normative SPEC** — do not create real `.yml` / `.tf` / Dockerfile trees as Phase 9 deliverables. **No secrets** in docs. |

---

## 1. Purpose

This index is the **catalog of truth** for Jobinn Phase 9 DevOps documentation. It freezes how the platform runs from a developer laptop to Amazon EKS production so that `await jobs.enqueue(...)` remains durable, observable, and promoteable without inventing topology at implementation time.

Phase 2 already selected the MVP compute path ([`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md): local Compose → preview namespaces → staging/prod **EKS**), the observability stack ([`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md): OTel → Prometheus / Tempo / Loki / Grafana), storage ownership ([`JOBINN-P2-12`](../02-architecture/12-storage-architecture.md)), and post-MVP multi-region design ([`JOBINN-P2-15`](../02-architecture/15-multi-region-strategy.md)). Phase 0 defined product SLOs and guardrails ([`14-success-metrics.md`](../00-product/14-success-metrics.md)). Phase 1 locked secure defaults ([`JOBINN-P1-10`](../01-engineering/10-security-standards.md)). Phase 3 defined retention vs backup ([`JOBINN-P3-10`](../03-database/10-retention-deletion-policies.md)).

**Phase 9 does not redefine those ADRs.** It operationalizes them: environment promotion rules, container contracts, Kubernetes layouts, CI/CD, alerting/runbooks ownership, and autoscaling signals for the five **stateless** deployables: `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.

Without this catalog, Phase 12 invents ECS-only paths, embeds secrets in images, conflates product `development`/`production` tenants with Jobinn staging/prod clusters, or pages on queue depth without lag/SLO context.

Parent gate: [`README.md`](./README.md). Authorization date: **2026-09-09**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P9-G1 | Catalog every Phase 9 DevOps doc with ownership and exit criteria | This index + linked docs |
| P9-G2 | Freeze environment ladder and promotion gates | [`01-environments.md`](./01-environments.md) |
| P9-G3 | Freeze multi-stage image, SBOM, non-root, tagging contracts | [`02-docker.md`](./02-docker.md) |
| P9-G4 | Freeze EKS layouts: Deployments, Services, Ingress, HPA, PDBs, probes | [`03-kubernetes.md`](./03-kubernetes.md) |
| P9-G5 | Freeze trunk-based CI/CD: lint → test → build → scan → deploy | [`04-cicd.md`](./04-cicd.md) |
| P9-G6 | Deepen P2-13: alerts, SLO burn, dashboards ownership, runbook pointers | [`05-monitoring.md`](./05-monitoring.md) |
| P9-G7 | Freeze HPA signals (CPU, RPS, queue depth/lag) + leader/capacity notes | [`06-scaling.md`](./06-scaling.md) |
| P9-G8 | Cite P2-14/13/15/12, P3-10, P0 SLOs, P1-10 — no redefinition | Traceability § |
| P9-G9 | Exit criteria unblock Phase 12 infra prompts without architectural invention | Checklist green |

---

## 3. Scope

### 3.1 In scope (this wave — documentation)

| Area | Deliverable |
|------|-------------|
| Phase catalog & exit criteria | This document |
| Environments & promotion | [`01-environments.md`](./01-environments.md) |
| Container images | [`02-docker.md`](./02-docker.md) |
| Kubernetes / EKS | [`03-kubernetes.md`](./03-kubernetes.md) |
| CI/CD pipelines | [`04-cicd.md`](./04-cicd.md) |
| Monitoring / alerting ops | [`05-monitoring.md`](./05-monitoring.md) |
| Scaling / capacity | [`06-scaling.md`](./06-scaling.md) |

### 3.2 Explicitly deferred (same folder, later waves — not blocking this catalog)

| Topic | Why deferred |
|-------|--------------|
| Progressive delivery deep dive (Argo Rollouts / Flagger) | Rolling is MVP default (P2-14); canary is Future Expansion |
| Full DR runbook binder + restore drills as code | Cite P2-15 / P2-12; Phase 10 owns chaos/DR test matrices |
| Certificate lifecycle (ACM + cert-manager playbooks) | Covered at security/K8s interfaces; dedicated cert doc later |
| Customer VPC / PrivateLink | Enterprise Phase 11 |
| Multi-region active-passive ops playbooks | Design in P2-15; MVP is single-region |

Deferred topics **must** reuse environment names, image tags, health probes, and alert severities from this wave. They must not invent parallel conventions.

### 3.3 Explicitly out of scope

| Topic | Why |
|-------|-----|
| Creating real `infra/`, `.github/workflows/*.yml`, Helm charts, Terraform | Phase 12 only — markdown SPEC snippets OK |
| Secrets, API keys, connection strings in docs | Forbidden (P1-10) |
| Redefining Postgres SoR / Redis lease roles | Owned by P2-12 |
| Customer-facing metrics UI | Product APIs / P2-13 product-vs-ops split |
| Changing north-star (SJC / WAP-SJ) | Phase 0 product ownership |
| ECS as primary prod path | Rejected as primary in P2-14 (escape hatch only) |

### 3.4 Documentation-only constraint

No OCI pushes, no cluster applies, no Action runs as Phase 9 deliverables. Snippets labeled **NORMATIVE SPEC** are contracts for Phase 12. Folder trees describe intended layouts after Phase 12 — they are not source trees to create now.

---

## 4. Requirements

### 4.1 Functional (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P9-00-01 | Every major doc includes mandatory sections from [`../README.md`](../README.md) Document Template | P0 |
| FR-P9-00-02 | Every decision includes alternatives + tradeoffs + selected rationale | P0 |
| FR-P9-00-03 | Cite P2-14, P2-13, P2-15, P2-12, P3-10, P0 success metrics SLOs, P1-10 as needed | P0 |
| FR-P9-00-04 | Five deployables remain **stateless**; state in Postgres / Redis / S3 only | P0 |
| FR-P9-00-05 | Environments: local, preview, staging, prod — never conflated with product tenant envs | P0 |
| FR-P9-00-06 | Health: `/healthz` liveness, `/readyz` readiness per P2-14 | P0 |
| FR-P9-00-07 | Secrets never in images, git, or markdown examples (placeholders only) | P0 |
| FR-P9-00-08 | Ops SLOs map to G-REL-1, G-REL-2, G-PERF-1 and error-budget freezes | P0 |

### 4.2 Non-functional (platform ops)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P9-00-01 | Enqueue availability measurement | 99.5% beta / 99.9% GA aspirational (G-REL-1) |
| NFR-P9-00-02 | Enqueue ACK p99 | ≤ 500 ms beta sustained guardrail; ≤ 200 ms aspirational (G-PERF-1) |
| NFR-P9-00-03 | ACK durability | RPO ≈ 0 within region; Sev-1 ACK loss = 0 / 90d (G-REL-2, P2-12) |
| NFR-P9-00-04 | Blast radius | Prod AWS account ≠ non-prod; namespace isolation for preview |
| NFR-P9-00-05 | Deploy cadence | Multiple/day staging; prod gated promote |
| NFR-P9-00-06 | Multi-region | MVP single-region; designs cite P2-15 without shipping second region |

---

## 5. Architecture (Phase 9 documentation system)

Phase 9 docs form an ops specification layered on P2 topology + P2 observability:

```mermaid
flowchart TB
  subgraph P9["Phase 9 docs"]
    IDX[00-index]
    ENV[01-environments]
    DOCK[02-docker]
    K8S[03-kubernetes]
    CI[04-cicd]
    MON[05-monitoring]
    SCL[06-scaling]
  end

  subgraph Prior["Prior approved"]
    P214[P2-14 EKS topology]
    P213[P2-13 OTel/Prom]
    P215[P2-15 multi-region design]
    P212[P2-12 storage]
    P310[P3-10 retention]
    P0[P0 SLOs / guardrails]
    P110[P1-10 security]
  end

  P214 --> IDX
  P213 --> MON
  P215 --> ENV
  P212 --> K8S
  P310 --> ENV
  P0 --> MON
  P110 --> DOCK
  IDX --> ENV --> DOCK --> K8S
  K8S --> CI
  K8S --> SCL
  MON --> SCL
  CI --> ENV
```

### 5.1 Decision ADR-P9-SCOPE — Wave-1 doc set

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. One mega “devops.md” | Single file | Unreviewable; conflates CI and K8s | Reject |
| B. **Seven focused docs (00–06)** | Matches phase README plan; clear owners | Cross-links required | **Select** |
| C. Mirror every deferred topic now (certs, DR binder, mesh) | Completeness theater | Dilutes MVP ops truth | Reject for wave 1 |

**Tradeoffs accepted:** later waves add docs without renumbering 00–06; README lists deferred topics.

### 5.2 Decision ADR-P9-CITE — Reference, don’t redefine

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Re-decide EKS vs ECS in Phase 9 | Fresh eyes | Undermines P2-14 gate | Reject |
| B. **Cite P2 ADRs; Phase 9 only operationalizes** | Stability; audit trail | Less “rewrite freedom” | **Select** |
| C. Soft-link only (“see architecture”) without requirements | Short docs | Implementers invent details | Reject |

---

## 6. Folder Structure

### 6.1 Docs tree (this phase)

```text
docs/08-devops/
├── README.md                 # Phase gate
├── 00-index.md               # This catalog
├── 01-environments.md
├── 02-docker.md
├── 03-kubernetes.md
├── 04-cicd.md
├── 05-monitoring.md
└── 06-scaling.md
```

### 6.2 Intended infra layout (Phase 12 — not created now)

Cite [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md) §6 and [`JOBINN-P1-03`](../01-engineering/03-folder-structures.md):

```text
infra/
  k8s/
    base/                     # Deployments, Services, probes, PDBs
    overlays/
      local/
      preview/
      staging/
      prod/
  terraform/                  # EKS, RDS, Redis, S3, IAM/IRSA, Secrets
  observability/
    dashboards/               # Grafana as code
    alerts/                   # PrometheusRule / Grafana Alerting
ops/
  runbooks/                   # Linked from alerts (P2-13 MM-R08)
apps/
  api/ worker/ scheduler/ outbox-relay/ dashboard/
.github/workflows/            # lint, test, build, scan, deploy
```

Images: one OCI image per deployable (or shared base + distinct entrypoints — decided in [`02-docker.md`](./02-docker.md)).

---

## 7. Component Hierarchy

| Layer | Components | Owner doc |
|-------|------------|-----------|
| Environments | local Compose, preview NS, staging EKS, prod EKS | 01 |
| Images | multi-stage Dockerfiles, SBOM, tags | 02 |
| Workloads | Deployments for five services + migrate Job | 03 |
| Edge | Ingress / ALB for `api` + `dashboard` only | 03 |
| Scale | HPA / optional KEDA; scheduler leader lease | 06 |
| Pipeline | GitHub Actions trunk-based | 04 |
| Telemetry | OTel Collector, Prom, Tempo, Loki, Grafana | 05 |
| Data plane (ops) | RDS Multi-AZ, ElastiCache, S3, Secrets Manager | 01/03 (cite P2-12) |

```mermaid
flowchart TB
  Dev[Engineer]
  Dev --> Local[local Compose]
  Dev --> PR[PR → preview NS]
  PR --> Staging[staging EKS]
  Staging --> Prod[prod EKS]
  Prod --> Edge[Ingress TLS]
  Edge --> API[api]
  Edge --> DASH[dashboard]
  API --> PG[(Postgres SoR)]
  API --> RD[(Redis leases)]
  API --> S3[(S3 blobs)]
  WRK[worker] --> PG & RD & S3
  SCH[scheduler] --> PG
  OUT[outbox-relay] --> PG
  API & WRK & SCH & OUT & DASH --> OTEL[OTel Collector]
```

All five app deployables are **stateless**: pod kill-safe; leases expire; no sticky sessions; no PVC for job SoR.

---

## 8. Data Flow (ops lifecycle)

```text
commit on main (trunk)
  → CI lint + unit/integration
  → build multi-stage images + SBOM + vulnerability scan
  → push registry (immutable digest tags)
  → deploy staging (migrate Job → rolling Deployments)
  → smoke (/readyz, synthetic enqueue)
  → promote gate → prod (same digest)
  → continuous synthetics + SLO burn monitors
```

Preview path:

```text
PR opened → build → create namespace pr-N → migrate → deploy → comment URL
  → merge/close → destroy namespace + ephemeral DB branch
```

Product retention GC (P3-10) and backup PITR (P2-12) are **orthogonal** flows — never confuse product TTL with backup retention in ops dashboards.

---

## 9. Sequence Diagrams

### 9.1 Reading order (human)

```mermaid
sequenceDiagram
  participant Eng as Engineer
  participant Idx as 00-index
  participant Env as 01-environments
  participant Dock as 02-docker
  participant K as 03-kubernetes
  participant Ci as 04-cicd
  participant Mon as 05-monitoring
  participant Sc as 06-scaling

  Eng->>Idx: Catalog + exit criteria
  Eng->>Env: Env semantics + promotion
  Eng->>Dock: Image contracts
  Eng->>K: EKS manifests semantics
  Eng->>Ci: Pipeline gates
  Eng->>Mon: Alerts + SLO burn
  Eng->>Sc: HPA + capacity
```

### 9.2 Catalog → implementation boundary

```mermaid
sequenceDiagram
  participant P9 as Phase 9 docs
  participant P12 as Phase 12 prompts
  participant Impl as Implementer

  P9-->>P12: Normative SPEC snippets
  P12->>Impl: Generate infra/apps scaffolding
  Note over Impl: Must not invent alternate SoR or env names
```

---

## 10. Mermaid — phase dependency map

```mermaid
flowchart LR
  P0[P0 SLOs] --> P9
  P1[P1 Security] --> P9
  P2[P2-12/13/14/15] --> P9
  P3[P3-10 Retention] --> P9
  P4[P4 Services] --> P9
  P9[Phase 9 DevOps] --> P10[Phase 10 Testing]
  P9 --> P11[Phase 11 Enterprise]
  P9 --> P12[Phase 12 Prompts]
```

---

## 11. Database (ops aspects)

| Concern | MVP ops stance | Cite |
|---------|----------------|------|
| SoR | Postgres Multi-AZ; sync commit before enqueue ACK | P2-12, G-REL-2 |
| Coordination | Redis Multi-AZ; ephemeral; never sole job truth | P2-12 |
| Blobs | S3 SSE; keys tenant-scoped | P2-12 |
| Product retention | ≥ 7 days job history MVP; GC workers throttled | P3-10, NFR-10 |
| Backup / PITR | Longer than product TTL; restore RTO placeholder ≤ 4h | P2-12, P2-15 MR-C6 |
| Migrations | Expand/contract; migrate Job before rolling pods | P2-14, P3 migration strategy |
| Multi-region DB | Not in MVP; pin model in P2-15 | P2-15 |

App pods **do not** mount durable volumes for job state.

---

## 12. Interfaces

| Interface | Contract |
|-----------|----------|
| Health | `GET /healthz`, `GET /readyz` (P2-14 §11) |
| Config | Secrets Manager / External Secrets → env; ConfigMaps for non-secret |
| Identity to AWS | IRSA per ServiceAccount (no static keys in pods) |
| Telemetry | OTLP to Collector; optional internal `/metrics` scrape only on cluster network |
| Registry | OCI images tagged `gitsha` + `digest`; promote by digest |
| K8s DNS | In-cluster: `api`, `dashboard`; workers pull, not receive public traffic |

---

## 13. API Design (ops / health)

Deployment does not invent a public “topology API”. Ops-facing conventions:

| Surface | Rule |
|---------|------|
| Public ingress | `api` + `dashboard` only |
| Liveness | `/healthz` — process up; no dependency fail → kill loop |
| Readiness | `/readyz` — Postgres (api/scheduler/outbox); Redis (api claim / worker); dashboard may check api upstream |
| Admin | No unauthenticated admin ports |
| Metrics | Prefer OTLP push; if scrape, NetworkPolicy deny external |

Customer metrics remain product `/v1/.../metrics` (P2-13 boundary) — never proxy Grafana to tenants.

---

## 14. Events

| Event class | Transport | Consumer |
|-------------|-----------|----------|
| Deploy started/finished | CI → Slack/ops channel | Humans |
| Migration applied | Job logs + metric | On-call |
| HPA scale | Cluster events → Grafana | Platform |
| Alert pages | Grafana / Alertmanager | On-call + runbook |
| Domain outbox | Postgres outbox → relay | Product integrations — not deploy bus |
| Product analytics | Separate stream | Warehouse (SJC/TTFV) — not Prometheus north-star |

---

## 15. Security

Cites [`JOBINN-P1-10`](../01-engineering/10-security-standards.md) and P2-14 §14:

| Control | Phase 9 stance |
|---------|----------------|
| Secrets | Never in git/images/docs; manager + rotation |
| Supply chain | Image scan + SBOM; pin Actions SHAs |
| Runtime | Non-root, read-only root FS where possible, drop caps |
| Network | Private data plane; public edge only |
| Tenancy | Ops tools admin-only; no cross-tenant trace leak in product UI |
| Accounts | Prod ≠ staging AWS accounts |
| Multi-region honesty | No false active-active claims (P2-15) |

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| Enqueue path | Protect G-PERF-1 via HPA + Postgres capacity (06) |
| Workers | Scale on claim lag / depth with lag context (P2-13 alert rule 6) |
| Observability overhead | Sampling + cardinality bans (P2-13) |
| Retention GC | Throttle vs enqueue p99 (P3-10 RD-NFR-01) |
| Cold start | Workers ready without manual babysitting (P2-14 DT-NFR-03) |

---

## 17. Testing

| Layer | Intent |
|-------|--------|
| Local Compose smoke | `/readyz`, enqueue, claim |
| Preview e2e | Critical path per PR |
| Staging soak | SLO dashboards under load |
| Prod synthetics | Continuous canary enqueue |
| Pipeline | Lint, unit, scan gates before deploy |
| Chaos (Phase 10) | Kill pods; lease recovery — cite this topology |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Canary / progressive delivery | After Ingress/mesh supports % split |
| KEDA | Documented in 06 as preferred evolution of custom metrics HPA |
| Grafana Cloud / Datadog dual-export | Collector fan-out (P2-13) |
| Active-passive DR region | P2-15 wave 1 — do not hardcode region in apps |
| ECS escape hatch | Same OCI images if EKS tax too high pre-PMF |
| cert-manager deep runbooks | Later doc |
| Customer PrivateLink | Phase 11 |

---

## 19. Implementation Order

1. Approve this catalog + README exit criteria.  
2. [`01-environments.md`](./01-environments.md) — env ladder + promotion.  
3. [`02-docker.md`](./02-docker.md) — image contracts.  
4. [`03-kubernetes.md`](./03-kubernetes.md) — EKS layouts.  
5. [`04-cicd.md`](./04-cicd.md) — pipelines.  
6. [`05-monitoring.md`](./05-monitoring.md) — deepen alerts/SLOs.  
7. [`06-scaling.md`](./06-scaling.md) — HPA + capacity.  
8. Phase 12 prompts generate `infra/` + workflows from SPEC only.  
9. Staging first, then preview, then prod account separation.

---

## 20. Review Checklist

- [x] Catalog lists 00–06 with owners and reading order  
- [x] Decisions include alternatives and tradeoffs  
- [x] Citations: P2-14, P2-13, P2-15, P2-12, P3-10, P0 SLOs, P1-10  
- [x] Five stateless services named consistently  
- [x] Documentation-only / no secrets rule explicit  
- [x] Exit criteria measurable for Phase 12 unlock  
- [x] Deferred topics listed without inventing parallel conventions  
- [x] Product tenant envs ≠ Jobinn cluster envs called out  
- [x] Mermaid dependency and topology diagrams present  
- [x] Health/readiness and SLO mappings present  

---

## 21. Document catalog

| Doc ID | File | Owner | Status |
|--------|------|-------|--------|
| JOBINN-P9-00 | [`00-index.md`](./00-index.md) | DevOps Architect | Authorized 2026-09-09 |
| JOBINN-P9-01 | [`01-environments.md`](./01-environments.md) | Platform SRE | Authorized 2026-09-09 |
| JOBINN-P9-02 | [`02-docker.md`](./02-docker.md) | Platform / AppSec | Authorized 2026-09-09 |
| JOBINN-P9-03 | [`03-kubernetes.md`](./03-kubernetes.md) | DevOps Architect | Authorized 2026-09-09 |
| JOBINN-P9-04 | [`04-cicd.md`](./04-cicd.md) | Platform Eng | Draft 2026-09-09 |
| JOBINN-P9-05 | [`05-monitoring.md`](./05-monitoring.md) | SRE | Draft 2026-09-09 |
| JOBINN-P9-06 | [`06-scaling.md`](./06-scaling.md) | Platform SRE | Draft 2026-09-09 |
| JOBINN-P9-07 | [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) | DevOps Architect | Draft 2026-09-09 |
| JOBINN-P9-08 | [`08-secrets-certificates.md`](./08-secrets-certificates.md) | DevOps / Security | Draft 2026-09-09 |
| JOBINN-P9-09 | [`09-backup.md`](./09-backup.md) | DevOps / Data | Draft 2026-09-09 |
| JOBINN-P9-10 | [`10-disaster-recovery.md`](./10-disaster-recovery.md) | DevOps Architect | Draft 2026-09-09 |
| JOBINN-P9-11 | [`11-multi-region-ops.md`](./11-multi-region-ops.md) | Platform SRE | Draft 2026-09-09 |
| JOBINN-P9-12 | [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) | Security / DevOps | Draft 2026-09-09 |

---

## 22. Reading order

1. This index (exit criteria + citations).  
2. Environments (promotion rules).  
3. Docker (what CI builds).  
4. Kubernetes (where it runs).  
5. CI/CD (how it promotes).  
6. Monitoring (how we know it’s healthy).  
7. Scaling (how it grows under load).  

Cross-read P2-14 and P2-13 before drafting Phase 12 prompts. Cross-read P2-15 before any multi-region marketing or second-cluster RFC. Cross-read P3-10 before designing backup vs GC jobs.

---

## 23. Exit criteria (Phase 9 wave 1)

- [x] Production topology runnable from docs alone (P2-14 operationalized)  
- [x] DR RPO/RTO language aligned with P0 SLOs and P2-15 placeholders (no overclaim)  
- [x] Secrets patterns only — never real credentials in docs/images  
- [x] Image, K8s, CI, monitoring, scaling contracts approved with ADRs  
- [x] HPA signals include queue lag for workers; scheduler leader-safe  
- [x] Alert pages require owner + runbook pointer (P2-13 MM-R08)  
- [x] Product vs ops metrics boundary preserved  
- [x] Retention GC vs PITR backup distinction documented  
- [x] Phase 12 may generate infra without inventing architecture  

---

## 24. References

- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../02-architecture/13-metrics-monitoring.md`](../02-architecture/13-metrics-monitoring.md)  
- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  
- [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md)  
- [`../04-backend/00-index.md`](../04-backend/00-index.md)  
