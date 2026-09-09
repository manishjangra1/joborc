# Deployment Topology — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-14` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Software Architect / DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/04-architecture-rules.md`](../01-engineering/04-architecture-rules.md), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md), [`12-storage-architecture.md`](./12-storage-architecture.md), [`13-metrics-monitoring.md`](./13-metrics-monitoring.md) |
| **Blocks** | Phase 8 DevOps IaC; Phase 12 deployable scaffolding |
| **Related** | [`15-multi-region-strategy.md`](./15-multi-region-strategy.md) |
| **Quality bar** | Vercel-like env clarity · Stripe deploy discipline · Kubernetes portability |

---

## 1. Purpose

This document defines Jobinn’s **deployment topology**: environments (local, preview, staging, prod), the MVP runtime platform decision, deployable services (`api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`), health/readiness, HPA signals, secrets, rollout strategy, and the **stateless rule**.

Phase 1 selected modular packages in few deployables (`api`, `worker`, …) — not microservices day one. Phase 0 requires observability and durability without specifying Kubernetes. This ADR picks a concrete MVP path so Phase 8 does not thrash.

**Documentation only** — Mermaid topologies, no Helm/Terraform in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DT-G1 | One MVP platform decision with recorded tradeoffs | Team cites this ADR |
| DT-G2 | Clear env promotion path | local → preview → staging → prod |
| DT-G3 | Stateless app tier | Any pod kill-safe; state in Postgres/Redis/S3 |
| DT-G4 | Scale signals aligned to SLOs | HPA on CPU + queue lag / RPS |
| DT-G5 | Secrets never in images/git | Secret manager only |
| DT-G6 | Safe rollouts | Rolling (default) with blue/green option for risky changes |

### 2.1 Non-goals

- Multi-region active topology (design in doc 15).
- Exact node instance types and cost model (Phase 8).
- Customer VPC / private link (Enterprise).
- Implementing CI YAML here.

---

## 3. Scope

### 3.1 In scope

- Environments and their purpose
- K8s vs ECS vs single-vendor PaaS decision
- Service inventory and responsibilities
- Health / readiness probes
- HPA / scaling signals
- Secrets injection
- Rollout strategies
- Networking sketch (edge → services → data stores)
- Stateless rule and sticky-session ban

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| GitOps tool choice detail | Phase 8 |
| DB schema migrations runner UX | Phase 3/4 + 8 |
| Preview UX product (Vercel-like) | Dashboard/product |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| DT-R01 | Distinct local, preview, staging, prod environments | P0 |
| DT-R02 | Deployables: api, worker, scheduler, outbox-relay, dashboard | P0 |
| DT-R03 | Liveness and readiness probes on every service | P0 |
| DT-R04 | Secrets from cloud secret manager / K8s external secrets — not env files in git | P0 |
| DT-R05 | Horizontal scale for api and worker; scheduler/outbox singleton-safe | P0 |
| DT-R06 | No in-memory job SoR on app instances | P0 |
| DT-R07 | Staging mirrors prod topology at reduced size | P0 |
| DT-R08 | Rollouts zero-downtime for api | P0 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| DT-NFR-01 | Enqueue availability measurement | 99.9% aspirational beta (NFR-03) | Phase 0 |
| DT-NFR-02 | Deploy frequency | Multiple/day staging; prod controlled | P1 branch strategy |
| DT-NFR-03 | Cold start | Workers ready to claim without manual babysitting | DX |
| DT-NFR-04 | Blast radius | Namespace/account separation prod vs non-prod | Security |

### 4.3 Decision — MVP compute platform (ADR)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Single-vendor PaaS only (Fly/Railway/Render) | Fastest DIY | Weaker isolation, HPA, multi-service discipline; migration cliff | **Reject as primary prod** (OK for ultra-early spike) |
| B. AWS ECS Fargate | Managed tasks, less YAML | Weaker ecosystem for HPA custom metrics, preview envs, portable skills | **Viable alternate** |
| C. **Managed Kubernetes (AWS EKS)** | Portable; clear service topology; custom metrics HPA; industry default for this class | Learning curve; cluster tax | **Select for staging + prod MVP** |
| D. GKE / AKS | Same as C | Multi-cloud distraction for MVP | **Defer**; same manifests portable |
| E. Serverless functions as primary | Scale-to-zero story | Hostile to leases, outbox, long workers | **Reject** as primary (AR decision) |

**Selected MVP path:**

| Environment | Runtime |
|-------------|---------|
| **local** | Docker Compose (Postgres, Redis, MinIO) + process or Kind optional |
| **preview** | Ephemeral **Kubernetes namespace** per PR (EKS preview cluster or namespace-as-a-service) |
| **staging** | **Amazon EKS** (single region) |
| **prod** | **Amazon EKS** (single region MVP) |

**Cloud adjacency:** Amazon RDS PostgreSQL (or Aurora PostgreSQL), ElastiCache Redis, S3, AWS Secrets Manager, OTel Collector on cluster ([`12`](./12-storage-architecture.md), [`13`](./13-metrics-monitoring.md)).

**Why not ECS as primary:** Jobinn needs queue-lag-based scaling, multiple long-running consumer deployables, and preview namespaces; EKS + Prometheus adapter (or KEDA) fits cleanly. ECS remains a documented escape hatch if EKS ops cost proves too high pre-PMF — manifests should keep app images **platform-agnostic**.

---

## 5. Architecture

### 5.1 Environment topology

```mermaid
flowchart TB
  subgraph Local["local"]
    LC[Compose: PG + Redis + MinIO]
    LP[api/worker/scheduler/outbox/dashboard processes]
    LP --> LC
  end

  subgraph Preview["preview per PR"]
    NS[K8s namespace pr-N]
    NS --> APIp[api]
    NS --> WRKp[worker]
    NS --> DBp[(shared preview PG logical DB / branch)]
  end

  subgraph Staging["staging"]
    EKSs[EKS]
    EKSs --> SvcsS[same deployables]
    SvcsS --> RDSs[(RDS)]
    SvcsS --> RedisS[(Redis)]
    SvcsS --> S3s[(S3)]
  end

  subgraph Prod["prod"]
    EKSp[EKS]
    EKSp --> SvcsP[same deployables]
    SvcsP --> RDSp[(RDS Multi-AZ)]
    SvcsP --> RedisP[(Redis Multi-AZ)]
    SvcsP --> S3p[(S3)]
  end
```

### 5.2 Service topology (prod/staging)

```mermaid
flowchart LR
  Edge[Ingress / TLS ALB or Cloudflare]
  Edge --> API[api Deployment]
  Edge --> DASH[dashboard Deployment]
  API --> PG[(Postgres)]
  API --> RD[(Redis)]
  API --> S3[(S3)]
  WRK[worker Deployment] --> PG & RD & S3
  SCH[scheduler Deployment] --> PG
  OUT[outbox-relay Deployment] --> PG
  OUT --> Bus[webhook / internal bus]
  COL[OTel Collector] --> Obs[Prom/Tempo/Loki]
  API & WRK & SCH & OUT --> COL
```

### 5.3 Environment semantics

| Env | Purpose | Data | Prod data? |
|-----|---------|------|------------|
| **local** | Dev inner loop | Synthetic / fixtures | No |
| **preview** | PR validation + stakeholder demos | Ephemeral / anonymized | No |
| **staging** | Integration, load soak, SLO rehearsal | Synthetic + scrubbed | No |
| **prod** | Customers | Real | Yes |

Customer **project environments** (`development` / `production` in product sense — MVP scope) are **data plane tenants**, not the same as Jobinn’s staging/prod clusters. Do not conflate naming in dashboards.

---

## 6. Folder Structure

```text
apps/
  api/
  worker/
  scheduler/
  outbox-relay/
  dashboard/
packages/          # shared domain/application/infra
docs/02-architecture/
infra/             # Phase 8 — not authored now
  k8s/
    base/
    overlays/
      local/
      preview/
      staging/
      prod/
  terraform/       # EKS, RDS, Redis, S3, secrets IAM
.github/workflows/ # Phase 8 CI deploy
```

Images: one image per deployable (or shared runtime image with different entrypoints — Phase 8 decision; prefer **separate entrypoint targets** from monorepo).

---

## 7. Component Hierarchy

| Deployable | Role | Scale model | State |
|------------|------|-------------|-------|
| **api** | Public/control HTTP API; enqueue, claim, dashboard BFF APIs | HPA: RPS/CPU + latency | Stateless |
| **worker** | Executes job handlers / runtime host | HPA: queue lag / concurrency | Stateless (leases in Redis) |
| **scheduler** | Cron/schedule ticks → enqueue commands | 1–2 replicas with leader election or DB lease | Stateless + lease |
| **outbox-relay** | Publishes outbox rows | 1–N with competing consumers or partition leases | Stateless |
| **dashboard** | Web UI static + SSR/BFF as designed | HPA: CPU/RPS | Stateless |
| **migrate** (job) | Schema migrations | Run-to-completion Job pre-rollout | N/A |

Optional later: `webhook-dispatcher` split from outbox-relay if load warrants.

---

## 8. Data Flow (deploy-time)

```text
merge main → build images → push registry
  → staging apply (migrate Job → rolling Deployments)
  → smoke (/readyz, enqueue synthetic)
  → manual/automated promote → prod
  → migrate → rolling update api → workers → others
```

Preview:

```text
PR opened → build → namespace create → migrate → deploy → comment URL → on merge/close destroy
```

---

## 9. Sequence / Mermaid

### 9.1 Rolling deploy with migrate

```mermaid
sequenceDiagram
  participant CI as CI/CD
  participant K as EKS
  participant MIG as migrate Job
  participant API as api pods
  participant WRK as worker pods

  CI->>K: apply migrate Job (new schema compatible)
  K->>MIG: run migrations
  MIG-->>CI: success
  CI->>K: rolling update api
  K->>API: surge new / drain old
  CI->>K: rolling update worker
  K->>WRK: surge new / drain old
  Note over API,WRK: Readiness gates traffic; leases expire naturally
```

### 9.2 Request path health

```mermaid
sequenceDiagram
  participant LB as Load balancer
  participant P as api pod
  participant PG as Postgres
  participant RD as Redis

  LB->>P: GET /readyz
  P->>PG: ping
  P->>RD: ping
  alt deps ok
    P-->>LB: 200
  else deps fail
    P-->>LB: 503 (remove from pool)
  end
  LB->>P: GET /healthz
  P-->>LB: 200 (process up)
```

---

## 10. Database (logical) — topology view

| Concern | Prod topology (MVP) |
|---------|---------------------|
| Postgres | Single primary **Multi-AZ**; sync commit for ACK durability (NFR-02) |
| Redis | Multi-AZ / automatic failover; ephemeral semantics |
| S3 | Single region bucket; SSE enabled |
| Backups | RDS PITR; see storage doc |

App pods **do not** mount durable volumes for job state. Only ephemeral scratch if needed.

---

## 11. Interfaces

### 11.1 Health endpoints

| Path | Liveness | Readiness | Checks |
|------|----------|-----------|--------|
| `/healthz` | Yes | No | Process up |
| `/readyz` | No | Yes | Postgres required for api/scheduler/outbox; Redis required for api claim paths / worker; dashboard may only need api upstream |

Workers: readiness = process + can reach Postgres/Redis; do not require “queue empty”.

### 11.2 Runtime config interface

| Config | Source |
|--------|--------|
| `DATABASE_URL` | Secrets Manager → env/file |
| `REDIS_URL` | Secrets Manager |
| `S3_*` | Secrets + IRSA |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | ConfigMap |
| Feature flags | Config service / env |

Prefer **IRSA** (IAM Roles for Service Accounts) over static AWS keys on pods.

---

## 12. API Design

Deployment does not expose a public “topology API”. Internal platform conventions:

| Convention | Rule |
|------------|------|
| Service discovery | K8s DNS: `api`, `worker` (workers usually pull, not receive) |
| Ingress | Only `api` + `dashboard` public |
| Admin | No public admin without authz |

---

## 13. Events

| Event | When |
|-------|------|
| Deploy started/finished | CI → Slack/ops |
| Migration applied | Migrate job logs + metric |
| Pod kill / OOM | K8s + alert |
| HPA scale | Cluster event → Grafana |

Application domain events remain in outbox (not deploy bus).

---

## 14. Security

Cites P1 security standards:

| Control | Topology |
|---------|----------|
| Network | Private subnets for data stores; public only ingress |
| Secrets | AWS Secrets Manager + External Secrets Operator (or CSI); rotation policy |
| Images | Signed/scanned; non-root; read-only root FS where possible |
| RBAC | Least-privilege K8s SA per deployable |
| Separation | Prod AWS account ≠ staging; IAM boundaries |
| TLS | Edge termination + in-cluster policy toward stores |

---

## 15. Performance & HPA signals

| Deployable | Primary HPA signals | Notes |
|------------|---------------------|-------|
| **api** | CPU utilization; RPS; optional p99 enqueue latency via Prometheus adapter | Protect G-PERF-1 / NFR-01 |
| **worker** | **Queue depth / claim lag** (custom metric); CPU secondary | Align NFR-04 |
| **dashboard** | CPU / RPS | Cache static assets at CDN |
| **scheduler** | Fixed replicas + leader election | Avoid duplicate fan-out storms |
| **outbox-relay** | Outbox lag gauge | Scale carefully; ordering guarantees |

**Stateless rule:** Any api/worker pod may be killed at any time. In-flight work relies on leases + idempotent completion. No sticky sessions for API.

---

## 16. Rollout strategy

| Strategy | Use when |
|----------|----------|
| **Rolling update** (default) | Everyday deploys; `maxUnavailable`/`maxSurge` tuned |
| **Blue/green** | Risky migrations, major runtime changes, instant revert need |
| **Canary** (later) | % traffic to new api revision when mesh/ingress supports |

Migrations must be **backward-compatible** expand/contract so old+new pods coexist during rolling deploys.

---

## 17. Testing

| Layer | Topology relevance |
|-------|--------------------|
| Local compose smoke | `/readyz`, enqueue, claim |
| Preview e2e | Critical path per PR |
| Staging soak | SLO dashboards under load |
| Prod | Synthetic canary enqueue continuously |
| Chaos (later) | Kill pods; verify lease recovery |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Multi-region EKS | Doc 15; do not hardcode region in app logic |
| KEDA | Scale workers on Redis/Postgres lag metrics |
| Service mesh | Only if mTLS/traffic splitting needs exceed Ingress |
| ECS fallback | Same OCI images |
| Autopilot / Fargate profiles for EKS | Reduce node ops |

---

## 19. Implementation Order

1. Local Compose profile matching service list.
2. Container entrypoints for five deployables.
3. EKS staging cluster + RDS/Redis/S3/Secrets.
4. Manifests: Deployments, Services, Ingress, probes.
5. Migrate Job in pipeline.
6. HPA for api/worker with Prometheus metrics.
7. Preview namespaces.
8. Prod account + blue/green runbook for emergencies.
9. Synthetic canaries + alerts ([`13`](./13-metrics-monitoring.md)).

---

## 20. Review Checklist

- [x] EKS selected for staging/prod with ECS/PaaS tradeoffs recorded
- [x] Environments local / preview / staging / prod defined without conflating product envs
- [x] Services api, worker, scheduler, outbox-relay, dashboard listed
- [x] Health vs readiness semantics approved
- [x] HPA signals include queue lag for workers
- [x] Secrets via secret manager / IRSA
- [x] Rolling default + blue/green option documented
- [x] Stateless rule explicit
- [x] Multi-AZ data stores for prod durability (NFR-02/03)
- [x] No IaC committed as Phase 2 deliverable
- [x] Links to storage + metrics docs present

---

## 21. References

- Phase 0 MVP NFRs and environments product model  
- Phase 1 folder structures (apps/*), architecture rules (modular deployables)  
- [`12-storage-architecture.md`](./12-storage-architecture.md)  
- [`13-metrics-monitoring.md`](./13-metrics-monitoring.md)  
- [`15-multi-region-strategy.md`](./15-multi-region-strategy.md)  
