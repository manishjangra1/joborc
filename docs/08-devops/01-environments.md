# P9-01 — Environments & Promotion

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P9-01` |
| **Phase** | 9 — DevOps |
| **Status** | **Complete / Authorized** — 2026-09-09 |
| **Owner** | Platform SRE / DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P9-00`](./00-index.md), [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md), [`JOBORC-P2-12`](../02-architecture/12-storage-architecture.md), [`JOBORC-P3-10`](../03-database/10-retention-deletion-policies.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBORC-P1-10`](../01-engineering/10-security-standards.md) |
| **Blocks** | [`02-docker.md`](./02-docker.md) registry promote rules; [`04-cicd.md`](./04-cicd.md) environment gates; Phase 12 Compose/EKS scaffolding |
| **Rule** | **Documentation only.** Compose / namespace / Terraform snippets are **NORMATIVE SPEC**. No secrets. |

---

## 1. Purpose

This document defines JobOrc’s **environment ladder** and **promotion rules**: how code and configuration move from a developer laptop to production without corrupting customer data, leaking secrets, or conflating product tenant environments with platform clusters.

[`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md) already named four platform environments — **local**, **preview**, **staging**, **prod** — and selected Docker Compose for local and Amazon EKS for staging/prod. This Phase 9 doc makes those environments operable: data classes, isolation boundaries, who may promote, what must pass before promote, and how multi-region design ([`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md)) constrains naming so MVP single-region does not paint a corner.

JobOrc’s product promise — durable `await jobs.enqueue(...)` — requires that **prod** is the only place real customer job SoR lives at scale, that **staging** rehearses SLO burn under synthetic load, and that **preview** never holds production payloads.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ENV-G1 | One unambiguous env taxonomy | Engineers cite local/preview/staging/prod |
| ENV-G2 | Promotion gates prevent “hot fix to prod from laptop” | CI-only prod apply; digest promotion |
| ENV-G3 | Data classification enforced | No prod data in non-prod without scrub + legal |
| ENV-G4 | Product tenant envs ≠ platform envs | Dashboard copy never says “deploy to staging” for customer `production` project env |
| ENV-G5 | Account / blast-radius separation | Prod AWS account isolated |
| ENV-G6 | Align RPO/RTO language with P0 + P2-15 | No overclaim on multi-region ACK |

### 2.1 Non-goals

- Shipping second region in MVP (P2-15 design only).  
- Exact RDS instance sizes (capacity notes in [`06-scaling.md`](./06-scaling.md)).  
- Customer VPC / dedicated accounts (Phase 11).  
- Implementing Compose files in-repo (Phase 12).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Environment purposes | local, preview, staging, prod |
| Isolation | AWS accounts, K8s clusters/namespaces, DNS, secrets |
| Data rules | Synthetic, scrubbed, ephemeral, real |
| Promotion | Who, what artifact, required checks |
| Naming | `deployment.environment` OTel attribute values |
| Parity | Staging mirrors prod topology at reduced size |
| Multi-region readiness | Region pin hooks without dual-run |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Image build internals | [`02-docker.md`](./02-docker.md) |
| Manifest field specs | [`03-kubernetes.md`](./03-kubernetes.md) |
| Workflow YAML semantics | [`04-cicd.md`](./04-cicd.md) |
| Alert routing per env | [`05-monitoring.md`](./05-monitoring.md) |

### 3.3 Documentation-only constraint

Examples use placeholders: `DATABASE_URL=***`, `arn:aws:secretsmanager:…:secret:joborc/staging/db`. Never paste real credentials, customer org IDs from prod, or private keys.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| ENV-R01 | Distinct local, preview, staging, prod environments | P0 | P2-14 DT-R01 |
| ENV-R02 | Staging mirrors prod service list at reduced size | P0 | P2-14 DT-R07 |
| ENV-R03 | Preview = ephemeral K8s namespace per PR | P0 | P2-14 |
| ENV-R04 | Prod deploys only pre-built digests that passed staging | P0 | This ADR |
| ENV-R05 | Migrations run before rolling app Deployments | P0 | P2-14 |
| ENV-R06 | Product `development`/`production` tenant envs documented as distinct | P0 | P2-14 §5.3 |
| ENV-R07 | Non-prod must not use prod Secrets Manager paths | P0 | P1-10 |
| ENV-R08 | Preview teardown on PR merge/close | P0 | Cost + security |
| ENV-R09 | Synthetic canary enqueue in staging + prod | P0 | P2-14 testing |
| ENV-R10 | Retention GC configs differ by env but policy cites P3-10 | P1 | P3-10 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| ENV-NFR-01 | Enqueue availability measured per env (prod is contractual focus) | G-REL-1 | P0 |
| ENV-NFR-02 | Staging soak can exercise p99 panels | G-PERF-1 | P0 |
| ENV-NFR-03 | Prod blast radius | Separate AWS account | P1-10 / P2-14 |
| ENV-NFR-04 | Preview TTL | ≤ 7 days idle destroy; always on close | Cost |
| ENV-NFR-05 | Failover RTO language | Placeholders only until GA legal | P2-15 |

### 4.3 Decision ADR-P9-ENV-01 — Environment ladder

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. local + prod only | Simple | No rehearsal; broken promotes | Reject |
| B. local + staging + prod | Classic | No PR demos; slow feedback | Incomplete |
| C. **local + preview + staging + prod** | Matches P2-14; PR UX | Preview cost | **Select** |
| D. Per-developer long-lived clouds | Isolation | Cost explosion; drift | Reject |

### 4.4 Decision ADR-P9-ENV-02 — AWS account strategy

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Single account, many namespaces | Cheap early | Blast radius; IAM mistakes | Reject for prod |
| B. **Non-prod account (staging+preview) + prod account** | Clear boundary | Two login contexts | **Select MVP** |
| C. Account per env (4 accounts) | Max isolation | Org tax pre-PMF | Defer |
| D. Prod + shared sandbox only | Fewer | Preview couples to staging blast | Reject |

**Tradeoff:** Preview and staging share non-prod account but **separate clusters or at least separate node groups + strict RBAC**; prefer separate EKS clusters when budget allows (`eks-nonprod`, `eks-prod`).

### 4.5 Decision ADR-P9-ENV-03 — Artifact promotion

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Rebuild images at prod | “Fresh” | Different bits than tested | Reject |
| B. **Promote by digest from staging** | Same bits; auditability | Requires registry discipline | **Select** |
| C. Branch deploy prod from `release/*` only | Familiar | Diverges from trunk-based (04) | Reject as primary |

---

## 5. Architecture

### 5.1 Environment topology

```mermaid
flowchart TB
  subgraph Local["local"]
    LC[Compose: PG + Redis + MinIO]
    LP[api/worker/scheduler/outbox/dashboard]
    LP --> LC
  end

  subgraph NonProd["AWS non-prod account"]
    subgraph Preview["preview"]
      NS[Namespace pr-N]
      NS --> SvcsP[five deployables]
      SvcsP --> DBp[(ephemeral / branched PG)]
    end
    subgraph Staging["staging"]
      EKSs[EKS staging]
      EKSs --> SvcsS[five deployables]
      SvcsS --> RDSs[(RDS staging)]
      SvcsS --> RedisS[(Redis)]
      SvcsS --> S3s[(S3 staging)]
    end
  end

  subgraph ProdAcct["AWS prod account"]
    EKSp[EKS prod single region]
    EKSp --> SvcsPr[five deployables]
    SvcsPr --> RDSp[(RDS Multi-AZ)]
    SvcsPr --> RedisP[(Redis Multi-AZ)]
    SvcsPr --> S3p[(S3 prod)]
  end

  Local -->|PR| Preview
  Preview -->|merge main| Staging
  Staging -->|promote digest| ProdAcct
```

### 5.2 Environment semantics matrix

| Env | Purpose | Runtime | Data class | Prod data? | Public DNS | Pages on-call? |
|-----|---------|---------|------------|------------|------------|----------------|
| **local** | Inner loop | Compose (+ optional Kind) | Fixtures / synthetic | No | localhost | No |
| **preview** | PR validation + demos | EKS namespace `pr-{n}` | Ephemeral / anonymized | No | `pr-N.preview.joborc.dev` (example) | No (Slack only) |
| **staging** | Integration, soak, SLO rehearsal | EKS | Synthetic + scrubbed | No | `staging.api…` | Sev-2 optional business hours |
| **prod** | Customers | EKS single region MVP | Real | Yes | `api…` / app domain | Yes Sev-1/2 |

### 5.3 Product vs platform environments

| Concept | Examples | Lives where |
|---------|----------|-------------|
| Platform env | `local`, `preview`, `staging`, `prod` | OTel `deployment.environment`, K8s labels |
| Product tenant env | Customer project `development` / `production` | Postgres tenancy columns / API | 

**Rule:** CI never names a platform namespace `production` for a customer project. Dashboard UX must not say “promote to staging” when meaning “switch JobOrc product environment.”

### 5.4 Multi-region readiness (MVP single-region)

Cite [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md):

| Rule | MVP | Later |
|------|-----|-------|
| Home region | One region e.g. `us-east-1` hardcoded in infra, **not** in domain logic | `home_region` pin per org/project |
| ACK durability | Sync commit in-region RPO ≈ 0 | Same per pin |
| Failover | N/A | Active-passive RPO minutes; RTO ≤ 1h placeholder |
| Env names | Do not encode region into env name (`prod-us` only when second region exists) | `prod` + `region` label |

Honesty: never market multi-region durable ACK as RPO≈0 across failover without sync standby (P2-15 honesty rule).

---

## 6. Folder Structure

```text
infra/
  compose/                    # Phase 12 — local profiles
    docker-compose.yml        # SPEC only in docs until P12
    .env.example              # placeholders, no secrets
  k8s/overlays/
    local/
    preview/                  # namespace generator hooks
    staging/
    prod/
  terraform/
    envs/
      nonprod/
      prod/
ops/
  promotion/
    checklist-staging.md
    checklist-prod.md
```

OTel / logging must set `deployment.environment` to exactly: `local` | `preview` | `staging` | `prod`.

---

## 7. Component Hierarchy

| Component | local | preview | staging | prod |
|-----------|-------|---------|---------|------|
| api | process/Compose | Deployment | Deployment | Deployment HPA |
| worker | process/Compose | Deployment | Deployment | Deployment HPA |
| scheduler | 1 replica | 1 | 1–2 + leader | 1–2 + leader |
| outbox-relay | 1 | 1 | 1–N | 1–N |
| dashboard | process/Compose | Deployment | Deployment | Deployment + CDN |
| migrate | `jobs` script | K8s Job | K8s Job | K8s Job |
| Postgres | Compose PG | branched/ephemeral | RDS | RDS Multi-AZ |
| Redis | Compose | shared/ephemeral | ElastiCache | Multi-AZ |
| Object store | MinIO | MinIO or S3 prefix | S3 | S3 SSE |
| Secrets | `.env` local only | External Secrets preview path | SM staging | SM prod |
| OTel stack | optional collector | shared nonprod | full stack | full stack + RBAC |

---

## 8. Data Flow

### 8.1 Promotion flow

```text
developer commits → PR → preview namespace boots
  → CI green on main → build images (digest D)
  → deploy digest D to staging → migrate → rolling → smoke + soak
  → human/automated promote gate → deploy same digest D to prod
  → prod migrate → rolling → synthetic canary → watch error budget
```

### 8.2 Data classification flow

```text
Never: prod RDS snapshot restore → staging without scrub job
Never: copy prod Secrets Manager → laptop
Always: synthetic enqueue fixtures for soak
Always: retention GC shorter in preview (cost) but ≥ policy minimum in prod (P3-10)
```

### 8.3 Backup vs product retention

| Concern | Staging | Prod | Cite |
|---------|---------|------|------|
| Product job history TTL | Short (e.g. 3–7d) | ≥ 7d MVP; entitlement later | P3-10 |
| RDS PITR window | Optional short | Meet restore RTO placeholder | P2-12 |
| Blob GC grace | Short | Per `BLOB_GC_GRACE_HOURS` | P2-12 / P3-10 |

**Invariant:** PITR backup retention ≠ product retention. Ops runbooks must state both.

---

## 9. Sequence Diagrams

### 9.1 Preview lifecycle

```mermaid
sequenceDiagram
  participant Dev as Developer
  participant GHA as CI
  participant EKS as Nonprod EKS
  participant DB as Ephemeral DB

  Dev->>GHA: open PR
  GHA->>EKS: create ns pr-123
  GHA->>DB: create branch / logical DB
  GHA->>EKS: migrate Job + Deployments
  GHA->>Dev: comment preview URL
  Dev->>EKS: manual QA / e2e
  Dev->>GHA: merge or close
  GHA->>EKS: delete ns pr-123
  GHA->>DB: drop branch
```

### 9.2 Staging → prod promote

```mermaid
sequenceDiagram
  participant SRE as Promoter
  participant Reg as OCI Registry
  participant Stg as Staging
  participant Prd as Prod

  Note over Stg: digest D already running + soak OK
  SRE->>Reg: confirm digests for five images
  SRE->>Prd: apply migrate Job (compat schema)
  Prd-->>SRE: migrate success
  SRE->>Prd: rolling update api/worker/... to D
  Prd-->>SRE: readyz green
  SRE->>Prd: synthetic enqueue canary
```

---

## 10. Mermaid — trust boundaries

```mermaid
flowchart LR
  subgraph Internet
    User[Customers]
    Dev[Developers]
  end

  subgraph Edge
    INGp[Prod Ingress]
    INGs[Staging Ingress]
  end

  subgraph ProdAccount
    APIp[api]
    PGp[(Postgres)]
  end

  subgraph NonprodAccount
    APIs[api]
    PGs[(Postgres)]
  end

  User --> INGp --> APIp --> PGp
  Dev --> INGs --> APIs --> PGs
  APIp -.->|forbidden| PGs
  APIs -.->|forbidden| PGp
```

---

## 11. Database (ops aspects)

| Env | Postgres | Redis | Notes |
|-----|----------|-------|-------|
| local | Compose PG16 | Compose Redis7 | Fixtures; wipe anytime |
| preview | Logical DB or branch per PR | Shared Redis with key prefix `pr-N:` **or** dedicated | Prefer isolation; prefix is minimum |
| staging | RDS; backups optional | ElastiCache | Scrubbed only |
| prod | RDS/Aurora Multi-AZ; PITR on | Multi-AZ Redis | Sync commit ACK path |

Migrations: expand/contract so old+new pods coexist (P2-14). Scheduler leader lease and outbox competing consumers must tolerate mixed versions briefly.

Retention workers (P3-10) enabled in staging/prod; disabled or aggressive TTL in preview.

---

## 12. Interfaces

| Interface | Contract |
|-----------|----------|
| Env label | `joborc.io/environment: local\|preview\|staging\|prod` |
| Preview annotation | `joborc.io/pr-number: "123"` |
| Secrets path | `joborc/{env}/...` in Secrets Manager — never cross-env mounts |
| DNS | Separate zones or subdomains per env |
| OTel resource | `deployment.environment` matches matrix |
| Promote API | Manual workflow_dispatch or protected environment in GitHub (04) — not a public HTTP API |

---

## 13. API Design (ops / health)

Per-env health expectations:

| Check | local | preview | staging | prod |
|-------|-------|---------|---------|------|
| `/healthz` | required | required | required | required |
| `/readyz` | required | required | required | required |
| Synthetic enqueue | optional script | e2e job | continuous optional | continuous required |
| Public status page | no | no | optional | Growth+ |

Ingress TLS required staging/prod; local may use HTTP on loopback only.

---

## 14. Events

| Event | Env | Action |
|-------|-----|--------|
| `preview.created` | preview | Slack PR comment |
| `preview.destroyed` | preview | Cost metric |
| `deploy.staging.completed` | staging | Notify #eng |
| `deploy.prod.completed` | prod | Notify #ops; start canary watch |
| `promote.blocked` | — | Failed soak / open Sev |
| `env.config.drift` | staging/prod | Ticket (GitOps later) |

Domain job events remain outbox — not environment bus.

---

## 15. Security

| Control | Practice | Cite |
|---------|----------|------|
| Account split | Prod ≠ non-prod | P1-10, P2-14 |
| Secret isolation | Path + IAM per env | P1-10 |
| Preview exposure | Auth wall or obfuscated URL + TTL | P1-10 |
| Data scrub | No unsanitized prod restore | P3-10 / legal |
| Admin access | SSO + MFA; break-glass documented | P1-10 |
| Network | Data stores private subnets | P2-14 |
| Audit | CloudTrail prod mandatory | Enterprise readiness |

Placeholders only in docs:

```text
# NORMATIVE SPEC — placeholders
DATABASE_URL=postgresql://joborc:***@localhost:5432/joborc
AWS_ROLE_ARN=arn:aws:iam::ACCOUNT_ID:role/joborc-api-staging
```

---

## 16. Performance

| Env | Expectation |
|-----|-------------|
| local | DX speed > fidelity; optional Kind for K8s probe testing |
| preview | Cold start acceptable < 10 min boot |
| staging | Enough capacity to rehearse G-PERF-1 panels; not full prod size |
| prod | Sized for SLOs; HPA headroom ([`06-scaling.md`](./06-scaling.md)) |

Staging under-sizing that cannot reproduce p99 regressions is a **failed env** — increase before blaming app code.

---

## 17. Testing

| Test | Env | Gate |
|------|-----|------|
| Unit / lint | CI (no cluster) | PR |
| Compose smoke | local / CI service containers | PR |
| Preview e2e | preview | PR (blocking for critical paths) |
| Staging soak | staging | Pre-promote |
| Prod synthetic | prod | Continuous |
| Restore drill | staging first | Quarterly (Phase 10) |

Promotion checklist (prod):

- [x] Digest D identical to staging  
- [x] Migrate Job succeeded  
- [x] `/readyz` green on new ReplicaSets  
- [x] Synthetic enqueue ACK < guardrail  
- [x] Error budget not exhausted (G-REL-1)  
- [x] Feature freeze policy checked if budget low  

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Second region env pair | `prod` + `region=eu-west-1` labels; P2-15 |
| Ephemeral DB branching SaaS | Improve preview isolation |
| Fully automated promote | After soak SLOs stable |
| Per-team sandbox accounts | Post-PMF |
| Customer dedicated env | Phase 11 |

---

## 19. Implementation Order

1. Document env names in OTel conventions package.  
2. Local Compose profile matching five services + PG/Redis/MinIO.  
3. Non-prod AWS account + staging EKS + RDS/Redis/S3/SM.  
4. Staging overlays + promote-from-CI.  
5. Preview namespace controller / chart hooks.  
6. Prod account + tighter IAM + synthetics.  
7. Wire promotion checklist into GitHub Environments.  
8. Align retention cron configs with P3-10 per env.

---

## 20. Review Checklist

- [x] local / preview / staging / prod defined with data classes  
- [x] Product tenant envs explicitly distinguished  
- [x] ADR for account split + digest promotion recorded  
- [x] Preview create/destroy lifecycle specified  
- [x] Staging mirrors prod topology (reduced)  
- [x] Secrets paths never cross env  
- [x] Backup ≠ product retention called out (P2-12 / P3-10)  
- [x] Multi-region honesty / single-region MVP (P2-15)  
- [x] Promotion checklist maps to G-REL-1 / G-PERF-1  
- [x] No secrets in examples; documentation-only confirmed  
- [x] Mermaid topology + sequences present  
- [x] Citations to P2-14, P2-15, P2-12, P3-10, P0, P1-10  

---

## 21. References

- [`00-index.md`](./00-index.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  
- [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md)  
