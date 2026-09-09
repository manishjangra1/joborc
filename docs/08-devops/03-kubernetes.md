# P9-03 — Kubernetes / EKS Layouts

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-03` |
| **Phase** | 9 — DevOps |
| **Status** | **Complete / Authorized** — 2026-09-09 |
| **Owner** | DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P9-00`](./00-index.md), [`JOBINN-P9-01`](./01-environments.md), [`JOBINN-P9-02`](./02-docker.md), [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`JOBINN-P2-12`](../02-architecture/12-storage-architecture.md), [`JOBINN-P2-15`](../02-architecture/15-multi-region-strategy.md), [`JOBINN-P1-10`](../01-engineering/10-security-standards.md), [`JOBINN-P3-10`](../03-database/10-retention-deletion-policies.md) |
| **Blocks** | [`04-cicd.md`](./04-cicd.md) apply order; [`06-scaling.md`](./06-scaling.md) HPA objects; Phase 12 Helm/Kustomize |
| **Rule** | **Documentation only.** Manifest snippets are **NORMATIVE SPEC** — not real cluster applies. No secrets. |

---

## 1. Purpose

This document operationalizes [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md) on **Amazon EKS**: Deployments, Services, Ingress, HorizontalPodAutoscalers, PodDisruptionBudgets, resource requests/limits, and health probes for Jobinn’s five **stateless** deployables — `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard` — plus the run-to-completion **migrate** Job.

It binds image digests from [`02-docker.md`](./02-docker.md), environment overlays from [`01-environments.md`](./01-environments.md), observability sidecars/ collectors from [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), and storage adjacency from [`JOBINN-P2-12`](../02-architecture/12-storage-architecture.md) (Postgres SoR, Redis leases, S3 blobs — **no PVCs for job state**).

Multi-region ([`JOBINN-P2-15`](../02-architecture/15-multi-region-strategy.md)) remains design-only: MVP is a **single-region** EKS cluster per prod account. Manifests must not hardcode residency logic into application containers.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| K8S-G1 | Portable workload specs (Kustomize/Helm) matching P2-14 inventory | Same five Deployments staging/prod |
| K8S-G2 | Correct probe semantics (`/healthz` vs `/readyz`) | No dependency-fail liveness death loops |
| K8S-G3 | Safe voluntary disruption | PDBs for api/worker |
| K8S-G4 | HPA hooks for CPU/RPS/queue lag | Scales without sticky sessions |
| K8S-G5 | IRSA + External Secrets | No static AWS keys in pods |
| K8S-G6 | Ingress only for api + dashboard | Workers not publicly addressed |

### 2.1 Non-goals

- Node AMI / Karpenter SKU finalization (capacity guidance in 06).  
- Service mesh as MVP requirement.  
- Multi-cluster federation.  
- Authoring real YAML in Phase 9.

---

## 3. Scope

### 3.1 In scope

- Namespace layout  
- Workload kinds and replica policies  
- Services / Ingress / TLS  
- Probes, resources, PDBs, HPA object shapes  
- SecurityContext / NetworkPolicy posture  
- Migrate Job ordering  
- OTel Collector DaemonSet/gateway adjacency  
- Preview namespace differences  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact PromQL for custom metrics | [`05-monitoring.md`](./05-monitoring.md) / [`06-scaling.md`](./06-scaling.md) |
| GitHub Actions apply mechanics | [`04-cicd.md`](./04-cicd.md) |
| RDS parameter groups | Terraform later / P2-12 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| K8S-R01 | Deployables: api, worker, scheduler, outbox-relay, dashboard | P0 | P2-14 DT-R02 |
| K8S-R02 | Liveness `/healthz` + readiness `/readyz` on every long-running service | P0 | P2-14 DT-R03 |
| K8S-R03 | Ingress exposes only api + dashboard | P0 | P2-14 |
| K8S-R04 | Secrets via External Secrets / CSI — not plaintext ConfigMaps | P0 | P2-14 DT-R04, P1-10 |
| K8S-R05 | HPA enabled for api + worker in staging/prod | P0 | P2-14 DT-R05 |
| K8S-R06 | Scheduler 1–2 replicas with leader election / DB lease | P0 | P2-14 |
| K8S-R07 | No PVC for job SoR; emptyDir only if scratch needed | P0 | P2-12, DT-R06 |
| K8S-R08 | PDB minAvailable for api and worker | P0 | Availability G-REL-1 |
| K8S-R09 | Migrate Job completes before Deployment rollout | P0 | P2-14 |
| K8S-R10 | Prefer IRSA ServiceAccounts per deployable | P0 | P2-14 |
| K8S-R11 | Labels include `app.kubernetes.io/name`, `jobinn.io/environment` | P0 | Ops |
| K8S-R12 | Image references by digest in prod | P0 | P9-02 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| K8S-NFR-01 | Rolling update zero-downtime api | maxUnavailable tuned; readiness gates | DT-R08 |
| K8S-NFR-02 | Pod kill-safe | Leases recover; no sticky sessions | P2-14 |
| K8S-NFR-03 | Resource requests set always | Limits optional but recommended | Stability |
| K8S-NFR-04 | Topology spread across AZs | prod | Multi-AZ data stores |

### 4.3 Decision ADR-P9-K8S-01 — Kustomize vs Helm

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Raw manifests only | Simple | Overlay pain | Reject |
| B. **Kustomize base + overlays** | Native kubectl; matches P2-14 folder sketch | Less templating power | **Select MVP** |
| C. Helm umbrella chart | Ecosystem; hooks | Templating complexity | **Allowed alternate** if team prefers — same object semantics |
| D. Operator-only | Fancy | Overkill MVP | Reject |

### 4.4 Decision ADR-P9-K8S-02 — Ingress controller

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **AWS Load Balancer Controller (ALB)** | Native TLS/ACM; WAF hooks | AWS-specific | **Select staging/prod** |
| B. nginx ingress | Portable | Extra ops | OK for Kind local |
| C. Cloudflare Tunnel only | Easy edge | Couples edge vendor early | Defer as primary |
| D. Service mesh Gateway | Future canary | Heavy | Future Expansion |

### 4.5 Decision ADR-P9-K8S-03 — Custom metrics path for HPA

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. CPU-only HPA | Simple | Misses queue lag | Insufficient alone |
| B. **Prometheus Adapter or KEDA** | Queue lag / RPS | Extra component | **Select** (prefer KEDA when adopting — see 06) |
| C. Custom controller | Flexible | Code ownership | Reject MVP |

---

## 5. Architecture

### 5.1 Cluster logical view

```mermaid
flowchart TB
  subgraph Edge
    ALB[ALB Ingress TLS]
  end

  subgraph NS["namespace jobinn-<env>"]
    API[Deploy/api]
    DASH[Deploy/dashboard]
    WRK[Deploy/worker]
    SCH[Deploy/scheduler]
    OUT[Deploy/outbox-relay]
    MIG[Job/migrate]
    ESO[ExternalSecrets]
  end

  subgraph Data["AWS managed"]
    RDS[(RDS Postgres)]
    REDIS[(ElastiCache)]
    S3[(S3)]
    SM[Secrets Manager]
  end

  subgraph Obs["observability ns"]
    COL[OTel Collector]
    PROM[Prometheus]
  end

  ALB --> API
  ALB --> DASH
  API --> RDS & REDIS & S3
  WRK --> RDS & REDIS & S3
  SCH --> RDS
  OUT --> RDS
  ESO --> SM
  API & WRK & SCH & OUT & DASH --> COL
  COL --> PROM
```

### 5.2 Namespace strategy

| Env | Namespace | Notes |
|-----|-----------|-------|
| staging | `jobinn-staging` | Stable |
| prod | `jobinn-prod` | Stable |
| preview | `jobinn-pr-<n>` | Ephemeral |
| obs | `observability` | Shared per cluster |
| local Kind | `jobinn-local` | Optional |

### 5.3 Stateless rule (normative)

Any `api`/`worker`/`dashboard`/`scheduler`/`outbox-relay` pod may be deleted at any time. In-flight work uses Redis leases + idempotent completion. **Session affinity: none.** No local disk SoR.

---

## 6. Folder Structure

```text
infra/k8s/
  base/
    namespace.yaml
    api/
      deployment.yaml
      service.yaml
      pdb.yaml
      hpa.yaml
      servicemonitor.yaml   # optional
    worker/
    scheduler/
    outbox-relay/
    dashboard/
    migrate/job.yaml
    networkpolicy/
    external-secrets/
  overlays/
    preview/
    staging/
    prod/
```

---

## 7. Component Hierarchy

| Kind | Name | Notes |
|------|------|-------|
| Deployment | `api` | HPA; PDB; Ingress backend |
| Deployment | `dashboard` | HPA CPU/RPS; Ingress |
| Deployment | `worker` | HPA custom metrics; no Ingress |
| Deployment | `scheduler` | replicas 1–2; leader lease |
| Deployment | `outbox-relay` | scale on outbox lag carefully |
| Job | `migrate` | ttlSecondsAfterFinished; pre-rollout |
| Service | ClusterIP each HTTP service | workers may use headless optional |
| Ingress | `jobinn` | hosts for api + dashboard |
| HPA | api, worker, dashboard | see 06 for signals |
| PDB | api, worker, dashboard | preserve quorum |
| ServiceAccount | per deployable | IRSA annotations |
| ExternalSecret | db, redis, etc. | sync to K8s Secret |
| NetworkPolicy | default deny + allow list | staging/prod |

### 7.1 Replica baselines (starting points — tune in 06)

| Service | staging | prod min | prod max (HPA) |
|---------|---------|----------|----------------|
| api | 2 | 3 | 20+ |
| worker | 2 | 3 | 50+ |
| scheduler | 1 | 2 | 2 (no lag HPA) |
| outbox-relay | 1 | 2 | 10 (careful) |
| dashboard | 2 | 2 | 10 |

---

## 8. Data Flow

### 8.1 Apply order

```text
1. namespace + ServiceAccounts + IRSA
2. ExternalSecrets → wait for Secret materialization
3. ConfigMaps (non-secret)
4. migrate Job — wait Succeeded
5. Deployments (api → worker → scheduler → outbox → dashboard) or parallel after migrate
6. Services / Ingress
7. HPA / PDB
8. NetworkPolicies
```

### 8.2 Request path

```text
Client → ALB TLS → Ingress → Service/api → Pod
  → readiness must pass (PG + Redis as required)
  → enqueue persists Postgres (P2-12) before ACK
```

### 8.3 Disruption path

```text
Node drain → PDB respects minAvailable → pods reschedule
  → leases expire → other workers reclaim
```

---

## 9. Sequence Diagrams

### 9.1 Rolling deploy with migrate

```mermaid
sequenceDiagram
  participant CI as CI/CD
  participant K as EKS
  participant MIG as migrate Job
  participant API as api pods
  participant WRK as worker pods

  CI->>K: apply migrate Job
  K->>MIG: run migrations
  MIG-->>CI: Succeeded
  CI->>K: rolling update api
  K->>API: surge new / drain old via readyz
  CI->>K: rolling update worker
  K->>WRK: surge / drain; leases expire naturally
```

### 9.2 Probe behavior

```mermaid
sequenceDiagram
  participant Kube as kubelet
  participant Pod as api pod
  participant PG as Postgres
  participant RD as Redis

  Kube->>Pod: GET /healthz
  Pod-->>Kube: 200 process up
  Kube->>Pod: GET /readyz
  Pod->>PG: ping
  Pod->>RD: ping
  alt deps ok
    Pod-->>Kube: 200 in Service endpoints
  else deps fail
    Pod-->>Kube: 503 removed from endpoints
  end
```

---

## 10. Mermaid — security context posture

```mermaid
flowchart LR
  SA[ServiceAccount IRSA] --> Pod
  Pod --> SC[securityContext runAsNonRoot]
  Pod --> RO[readOnlyRootFilesystem]
  Pod --> Caps[drop ALL + add NET_BIND_SERVICE if needed]
  Pod --> ES[env from ExternalSecret]
```

---

## 11. Database (ops aspects)

| Concern | K8s implication |
|---------|-----------------|
| Postgres SoR | Connection strings from Secrets; pool sizes sized vs HPA max pods (06) |
| Redis leases | Workers need Redis in `/readyz`; do not require empty queue |
| S3 | IRSA permissions `s3:GetObject/PutObject` on prefix |
| Migrations | Job uses same migrate image/entrypoint; expand/contract |
| Retention GC | CronJob or in-app worker — throttled (P3-10); not a PVC cleaner for SoR |
| Backups | RDS PITR outside cluster; restore drills not `kubectl delete pvc` |

**Forbidden:** StatefulSet for api/worker holding job state.

---

## 12. Interfaces

### 12.1 Probe interface

| Service | Liveness | Readiness checks |
|---------|----------|------------------|
| api | `/healthz` | PG + Redis |
| worker | `/healthz` | PG + Redis |
| scheduler | `/healthz` | PG |
| outbox-relay | `/healthz` | PG |
| dashboard | `/healthz` | optional upstream api |

Probe timings (starting points):

| Probe | initialDelay | period | timeout | failureThreshold |
|-------|--------------|--------|---------|------------------|
| liveness | 10s | 10s | 1s | 3 |
| readiness | 5s | 5s | 1s | 3 |
| startup (optional) | 0 | 5s | 1s | 30 |

### 12.2 Service DNS

| Name | Consumers |
|------|-----------|
| `api.jobinn-<env>.svc` | dashboard BFF, internal |
| `dashboard…` | Ingress |
| workers | outbound only |

### 12.3 NORMATIVE SPEC — Deployment fragment (api)

```yaml
# documentation only — Phase 12
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  labels:
    app.kubernetes.io/name: api
    jobinn.io/environment: staging
spec:
  replicas: 2
  strategy:
    rollingUpdate:
      maxSurge: 25%
      maxUnavailable: 0
  selector:
    matchLabels:
      app.kubernetes.io/name: api
  template:
    metadata:
      labels:
        app.kubernetes.io/name: api
    spec:
      serviceAccountName: api
      securityContext:
        runAsNonRoot: true
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: api
          image: 123456789012.dkr.ecr.region.amazonaws.com/jobinn-api@sha256:REPLACE
          ports:
            - containerPort: 8080
          envFrom:
            - secretRef:
                name: jobinn-api-secrets
          readinessProbe:
            httpGet:
              path: /readyz
              port: 8080
          livenessProbe:
            httpGet:
              path: /healthz
              port: 8080
          resources:
            requests:
              cpu: "200m"
              memory: "512Mi"
            limits:
              memory: "1Gi"
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
```

---

## 13. API Design (ops / health)

No public Kubernetes API for customers. Platform conventions:

| Surface | Rule |
|---------|------|
| Ingress paths | `/` dashboard host; api host `/v1` |
| Admin | Kubernetes API via SSO; no `kubectl` from CI with cluster-admin long-lived keys — prefer OIDC |
| Metrics scrape | Cluster network only; prefer OTLP |
| Long-poll claim | Ingress idle timeout > worker long-poll (cite P2-05/P2-14) |

---

## 14. Events

| Event | Source | Sink |
|-------|--------|------|
| ReplicaSet scaled | HPA | Grafana |
| Pod OOMKilled | kubelet | Sev-2 alert |
| Job migrate failed | Job status | Block deploy |
| PDB blocking drain | cluster | Ops visibility |
| ExternalSecret sync error | ESO | Sev-2 |

---

## 15. Security

| Control | Practice | Cite |
|---------|----------|------|
| IRSA | Per-SA least privilege | P2-14 / P1-10 |
| NetworkPolicy | Deny egress to metadata where possible; allow PG/Redis/S3/OTLP | P1-10 |
| Pod Security | Restricted profile baseline | P1-10 |
| Secrets | ESO from AWS SM; rotation | P1-10 |
| Image | Digest + optional admission signature verify | P9-02 |
| RBAC | CI role limited to namespace apply | P1-10 |
| Multi-tenant data | Enforced in app; network cannot substitute | P1-10 |

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| Resources | Requests for scheduling; avoid CPU limit throttling on api enqueue path if it harms G-PERF-1 — prefer careful limits |
| HPA | See [`06-scaling.md`](./06-scaling.md) |
| Connection pools | `(api max pods + worker max pods) * pool ≤ RDS max_connections` budget |
| Topology spread | `topologySpreadConstraints` across zones |
| PriorityClass | Optional system-cluster-critical only for collectors — not app |

---

## 17. Testing

| Test | Intent |
|------|--------|
| kubeconform / kubeval | Manifest schema |
| kustomize build dry-run | Overlay correctness |
| staging apply | Smoke `/readyz` |
| Disruption | Drain node; enqueue still ACK |
| Chaos (Phase 10) | Kill worker mid-lease |
| Policy | Conftest/OPA: no `:latest`, runAsNonRoot required |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| KEDA ScaledObjects | Preferred evolution (06) |
| Argo Rollouts canary | Progressive delivery |
| Service mesh mTLS | When east-west threats demand |
| Second region cluster | P2-15 active-passive |
| Fargate / Karpenter | Node ops reduction |
| Gateway API | Replace Ingress later |

---

## 19. Implementation Order

1. Base Deployments + Services + probes for api.  
2. External Secrets + IRSA.  
3. migrate Job in pipeline.  
4. worker/scheduler/outbox/dashboard.  
5. Ingress ALB + TLS.  
6. PDBs + resource requests.  
7. HPA CPU; then custom metrics adapter/KEDA.  
8. NetworkPolicies.  
9. Preview overlay namespace generator.  
10. Prod digest pins + admission (optional).

---

## 20. Review Checklist

- [x] Five stateless Deployments + migrate Job specified  
- [x] Probe semantics match P2-14 (no deps on liveness)  
- [x] Ingress only api + dashboard  
- [x] PDB + HPA hooks present  
- [x] No job-state PVCs; P2-12 cited  
- [x] IRSA + External Secrets; no secret plaintext  
- [x] Kustomize/Helm decision recorded  
- [x] Single-region MVP; P2-15 not contradicted  
- [x] Image digests in prod  
- [x] Connection pool vs HPA called out  
- [x] Normative YAML is SPEC only  
- [x] Mermaid + sequences present  
- [x] Security checklist aligns P1-10  

---

## 21. References

- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../02-architecture/13-metrics-monitoring.md`](../02-architecture/13-metrics-monitoring.md)  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)  
- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)  
- [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md)  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)  
- [`02-docker.md`](./02-docker.md) · [`01-environments.md`](./01-environments.md)  
