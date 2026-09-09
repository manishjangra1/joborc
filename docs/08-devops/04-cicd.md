# P9-04 — CI/CD Pipelines (Trunk-Based)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-04` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Platform Eng / DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBINN-P9-00`](./00-index.md), [`JOBINN-P9-01`](./01-environments.md), [`JOBINN-P9-02`](./02-docker.md), [`JOBINN-P9-03`](./03-kubernetes.md), [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBINN-P1-13`](../01-engineering/13-branch-strategy.md), [`JOBINN-P1-10`](../01-engineering/10-security-standards.md), [`JOBINN-P2-13`](../02-architecture/13-metrics-monitoring.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) |
| **Blocks** | Phase 12 GitHub Actions scaffolding; progressive delivery wiring in [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) |
| **Related** | [`08-secrets-certificates.md`](./08-secrets-certificates.md), [`05-monitoring.md`](./05-monitoring.md) |
| **Rule** | **Documentation only.** Workflow YAML snippets are **NORMATIVE SPEC** — not real `.github/workflows` trees. **No secrets.** |

---

## 1. Purpose

This document freezes Jobinn’s **continuous integration and continuous delivery** contract: how changes on the single trunk (`main`) become immutable OCI digests and how those digests promote through **preview → staging → prod** on Amazon EKS without inventing alternate SoR paths or long-lived environment branches.

It operationalizes:

| Source | Binding decision |
|--------|------------------|
| [`JOBINN-P1-13`](../01-engineering/13-branch-strategy.md) | **Trunk-based development**; no `staging`/`prod` git branches; feature flags over long-lived feature branches |
| [`JOBINN-P2-14`](../02-architecture/14-deployment-topology.md) | Compose local; EKS staging/prod; migrate-before-roll; Secrets Manager + **IRSA** |
| [`01-environments.md`](./01-environments.md) | Promotion gates; digest-only prod apply |
| [`02-docker.md`](./02-docker.md) | Multi-stage images, SBOM, scan, non-root |
| [`03-kubernetes.md`](./03-kubernetes.md) | Kustomize overlays; five Deployments + migrate Job |

Without this contract, Phase 12 invents GitFlow release trains, deploys `latest` tags to prod, embeds AWS keys in Actions secrets as long-lived static credentials on pods, or skips synthetic enqueue gates that defend **G-REL-1** and **ACK RPO ≈ 0** (NFR-02 / G-REL-2).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| CI-G1 | Every PR and `main` push runs lint → test → build → scan | Required checks green before merge |
| CI-G2 | Images are immutable digests with SBOM + vuln gate | Registry holds `gitsha` + digest; CVSS policy blocks |
| CI-G3 | Staging auto-deploys from trunk; prod is gated promote of **same digest** | No rebuild-on-promote |
| CI-G4 | Preview namespaces per PR with teardown | Comment URL; destroy on merge/close |
| CI-G5 | Migrate Job always precedes app rollouts | Pipeline step order enforced |
| CI-G6 | OIDC to AWS / IRSA for deploys — no static keys in runners for cloud apply when avoidable | Actions use OIDC federation |
| CI-G7 | Pipeline never weakens persist-before-ACK | Health + synthetic enqueue after promote |

### 2.1 Non-goals

- Choosing a proprietary CI SaaS as irreversible lock-in beyond GitHub Actions MVP default.
- Canary controller CRDs (see [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md)).
- Customer-facing “deploy my worker” product API.
- Authoring real workflow files in Phase 9.

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Trigger model | PR, push `main`, manual promote, scheduled synthetics |
| Job DAG | lint, unit, integration, build×5, SBOM, scan, preview, staging, promote-prod |
| Artifact contract | Digests, provenance attestation, changelog of deployables |
| Environment gates | Who can approve prod; freeze on SLO burn |
| Secrets in CI | OIDC, short-lived tokens; never log secret values |
| Hotfix | Same trunk path with expedited review (P1-13) |
| Failure modes | Flaky tests, scan false positives, migrate fail-closed |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Exact Kustomize object fields | [`03-kubernetes.md`](./03-kubernetes.md) |
| Alert routing after deploy | [`05-monitoring.md`](./05-monitoring.md) |
| HPA numeric thresholds | [`06-scaling.md`](./06-scaling.md) |
| Secret path naming | [`08-secrets-certificates.md`](./08-secrets-certificates.md) |

### 3.3 Acceptance criteria

- [x] Trunk-based (P1-13) cited; env branches forbidden.
- [x] Five deployables named: `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.
- [x] Promote-by-digest rule explicit.
- [x] `/healthz` + `/readyz` + synthetic enqueue in post-deploy gates.
- [x] No real secrets / account IDs in examples.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| CI-R01 | Required checks on `main`: lint, unit, integration (or labeled subset), image build+scan for changed deployables | P0 | P1-13 FR-B-04 |
| CI-R02 | No long-lived env branches; promote via config + digest | P0 | P1-13 FR-B-08 |
| CI-R03 | Build five OCI images (or matrix) with multi-stage Dockerfiles | P0 | P9-02, P2-14 |
| CI-R04 | SBOM generated and stored with image | P0 | P1-10 supply chain |
| CI-R05 | Vulnerability scan gate with documented exception process | P0 | P1-10 |
| CI-R06 | Preview: create `jobinn-pr-<n>`, migrate, deploy, comment URL | P0 | P2-14, P9-01 |
| CI-R07 | Staging auto-apply on `main` green (or scheduled) | P0 | P9-01 |
| CI-R08 | Prod apply only previously staged digests; human or dual-control gate | P0 | P9-01 ENV-R04 |
| CI-R09 | Order: migrate Job → api → worker → scheduler/outbox → dashboard | P0 | P2-14, P9-07 |
| CI-R10 | Post-deploy: `/readyz` poll + synthetic enqueue→complete | P0 | P2-14, G-REL-1 |
| CI-R11 | Pin GitHub Actions to full commit SHAs | P0 | P1-10 |
| CI-R12 | Deploy identity via GitHub OIDC → AWS IAM; workloads via IRSA | P0 | P2-14 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| CI-NFR-01 | PR feedback (lint+unit) | ≤ 10 min p50 | DX |
| CI-NFR-02 | Staging deploy after merge | ≤ 20 min typical | Velocity |
| CI-NFR-03 | Prod promote (image already built) | ≤ 15 min excluding soak | Continuity |
| CI-NFR-04 | Pipeline must not create ACK durability window | RPO≈0 preserved | NFR-02, G-REL-2 |
| CI-NFR-05 | Halt prod promote if error budget critical | G-REL-1 burn | P0 / P2-13 |
| CI-NFR-06 | Preview cost bound | TTL ≤ 7 days idle | P9-01 |

### 4.3 Decision ADR-P9-CI-01 — CI platform

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **GitHub Actions** | Native to repo; OIDC; matrix | Minutes cost | **Select MVP** |
| B. Buildkite / Circle | Strong caching | Extra vendor | Defer |
| C. Jenkins on EKS | Full control | Toil | Reject MVP |
| D. GitLab CI | Fine if monorepo moves | Wrong SCM fit | Reject |

### 4.4 Decision ADR-P9-CI-02 — Deploy mechanism

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **CI apply (kubectl/kustomize) with OIDC** | Simple; matches MVP | Weaker GitOps drift detection | **Select MVP** |
| B. Argo CD / Flux pull | Desired-state continuous | Extra CRDs early | **Select later** |
| C. Spinnaker | Enterprise features | Heavy | Reject |

**Tradeoff:** MVP accepts push-from-CI with recorded digests in an immutable deploy log; GitOps may replace the apply step without changing image contracts.

### 4.5 Decision ADR-P9-CI-03 — Rebuild on promote?

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Rebuild for prod “fresh” | Feels clean | Non-reproducible; supply-chain risk | **Reject** |
| B. **Promote same digest** | Bit-identical to staging | Requires registry retention | **Select** |

---

## 5. Architecture

### 5.1 Pipeline planes

```mermaid
flowchart TB
  subgraph Dev["Developer plane"]
    BR[feat/* short branch]
    PR[Pull Request]
    MAIN[main trunk]
  end

  subgraph CI["CI plane"]
    LINT[lint + typecheck]
    TEST[unit + integration]
    BUILD[build ×5 images]
    SBOM[SBOM + scan]
    PREV[preview apply]
  end

  subgraph CD["CD plane"]
    STG[staging migrate+roll]
    GATE[smoke + SLO gate]
    PROD[prod migrate+roll]
  end

  subgraph Runtime["EKS"]
    API[api]
    WRK[worker]
    SCH[scheduler]
    OUT[outbox-relay]
    DASH[dashboard]
  end

  BR --> PR --> LINT --> TEST --> BUILD --> SBOM --> PREV
  PR -->|merge| MAIN
  MAIN --> BUILD --> SBOM --> STG --> GATE --> PROD
  STG --> API & WRK & SCH & OUT & DASH
  PROD --> API & WRK & SCH & OUT & DASH
```

### 5.2 Artifact identity

| Field | Rule |
|-------|------|
| Image name | `jobinn/<deployable>` |
| Mutable tag (debug only) | `gitsha-<12>` |
| Prod reference | `@sha256:<digest>` only |
| Provenance | SLSA-ish attestation or build metadata blob in registry |
| Deploy record | `deploy_id`, env, digests map, actor, git SHA, migrate version |

### 5.3 Change classification

| Class | Pipeline behavior |
|-------|-------------------|
| Docs-only | Skip image build/deploy |
| Single service code | Build that service + dependents smoke |
| Shared lib / proto | Build all five |
| Migration present | Force migrate Job; dual-compatible window required |
| Infra-only (Phase 12+) | Separate Terraform plan/apply workflow with stricter gates |

---

## 6. Folder Structure

Intended layout after Phase 12 (not created now):

```text
.github/
  workflows/
    ci-pr.yml                 # lint, test, optional preview
    ci-main.yml               # build, scan, staging deploy
    promote-prod.yml          # workflow_dispatch + environment protection
    preview-cleanup.yml       # PR close teardown
    nightly-synthetics.yml    # optional
  actions/
    setup-node/               # composite — pin SHAs at call sites
infra/
  k8s/
    base/
    overlays/{preview,staging,prod}/
  scripts/
    smoke-enqueue.sh          # uses synthetic API key from SM — never hardcoded
ops/
  deploy-log/                 # append-only records (or Dynamo/S3)
```

---

## 7. Component Hierarchy

| Component | Responsibility |
|-----------|----------------|
| **Branch protection** | Required checks; no direct push to `main` |
| **CI orchestrator** | GitHub Actions DAG |
| **Builders** | Docker Buildx multi-stage per deployable |
| **Scanner** | Trivy/Grype (or equivalent) + policy |
| **Registry** | ECR (or compatible) with lifecycle policies |
| **Apply agent** | OIDC role → kubectl/kustomize |
| **Migrate Job** | Expand/contract DDL fail-closed |
| **Smoke probe** | `/readyz` + synthetic enqueue |
| **Environment protection** | GitHub Environment `prod` reviewers |
| **IRSA** | Runtime AWS access for pods (not CI static keys) |

---

## 8. Data Flow

### 8.1 PR path

```text
open PR
  → lint + unit (+ integration if labeled / path-filtered)
  → optional: build changed images
  → optional: preview namespace jobinn-pr-N
       migrate → deploy five services (reduced replicas)
       comment https://pr-N.preview.jobinn.example
  → review + squash merge (P1-15)
  → teardown preview on merge/close
```

### 8.2 Trunk → staging → prod

```text
push/merge main
  → lint + test
  → build all required images + SBOM + scan
  → push digests to registry
  → staging: assume OIDC role
       apply migrate Job; wait Succeeded
       apply Deployments (digest pins)
       wait Available + /readyz
       synthetic enqueue smoke
  → record deploy_log staging
  → (optional soak / auto-promote policy)
  → human approve GitHub Environment prod
  → prod: same digests; migrate → roll → smoke
  → emit deploy.finished event; watch burn 30–60m
```

### 8.3 Hotfix

Same path as trunk: PR → merge → staging → expedited prod approve. No shadow `hotfix` long branch. Tags (`vX.Y.Z`) annotate releases per P1-13 but do not create a second binary.

---

## 9. Sequence Diagrams

### 9.1 Staging auto-deploy

```mermaid
sequenceDiagram
  participant Dev as Engineer
  participant GH as GitHub Actions
  participant Reg as OCI Registry
  participant EKS as staging EKS
  participant SM as Secrets Manager
  participant Syn as Synthetic

  Dev->>GH: merge to main
  GH->>GH: lint + test
  GH->>Reg: push digests + SBOM
  GH->>GH: OIDC → AWS role
  GH->>EKS: apply migrate Job
  EKS-->>GH: Job Succeeded
  GH->>EKS: rolling Deployments @digest
  Note over EKS: ExternalSecrets/IRSA already wired
  GH->>EKS: poll /readyz
  GH->>Syn: enqueue→claim→complete
  Syn-->>GH: OK
  GH->>GH: write deploy_log
```

### 9.2 Prod promote (digest only)

```mermaid
sequenceDiagram
  participant SRE as Approver
  participant GH as promote-prod
  participant Reg as Registry
  participant EKS as prod EKS
  participant Mon as Grafana SLO

  SRE->>GH: workflow_dispatch(staging_deploy_id)
  GH->>Reg: resolve digests from staging record
  GH->>Mon: check error budget not critical
  alt Budget critical
    GH-->>SRE: halt
  else OK
    SRE->>GH: environment approval
    GH->>EKS: migrate then roll @same digests
    GH->>EKS: smoke + synthetics
  end
```

---

## 10. Mermaid Diagrams

### 10.1 Required gate DAG

```mermaid
flowchart LR
  A[lint] --> B[unit]
  B --> C[integration]
  C --> D[build images]
  D --> E[SBOM]
  E --> F[vuln scan]
  F --> G{env}
  G -->|PR| H[preview optional]
  G -->|main| I[staging deploy]
  I --> J[smoke]
  J --> K[prod promote gate]
```

### 10.2 Identity boundaries

```mermaid
flowchart TB
  Actions[GitHub Actions OIDC]
  DeployRole[IAM deploy role]
  EKS[EKS API]
  PodSA[Pod ServiceAccount IRSA]
  SM[Secrets Manager]
  S3[S3]
  RDS[(RDS)]

  Actions --> DeployRole --> EKS
  PodSA --> SM
  PodSA --> S3
  PodSA -.->|no static keys| RDS
```

---

## 11. Database (ops)

| Concern | CI/CD rule |
|---------|------------|
| Migrations | Versioned; expand/contract; migrate Job in pipeline **before** Deployments |
| ACK durability | Pipeline must never toggle “async ACK” flags as default-on in prod |
| Preview DB | Ephemeral branch/schema or dedicated small instance — **no** prod snapshots with PII without scrub |
| Retention GC | Product TTL (P3-10) not invoked as “cleanup after failed deploy” |
| Backup | Deploy does not replace PITR; see [`09-backup.md`](./09-backup.md) |

**Decision ADR-P9-CI-04 — Migration failure**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Continue roll on migrate fail | Fast | Schema skew | **Reject** |
| B. **Fail closed; page** | Safe | Blocks release | **Select** |
| C. Auto down-migrate | Tempting | Data risk | **Reject** under load |

---

## 12. Interfaces

| Interface | Contract |
|-----------|----------|
| GitHub Checks API | Named checks: `lint`, `unit`, `integration`, `image-scan` |
| Registry API | Push/pull by digest; lifecycle retain ≥ N prod digests |
| K8s API | Apply via least-privilege IAM mapped to RBAC Role |
| Secrets | CI may read **deploy** secrets via OIDC; app secrets stay in SM → External Secrets |
| Slack/ops | `deploy.started` / `deploy.finished` / `deploy.failed` webhooks |
| Feature flags | Incomplete features default off (P1-13 / P9-07) |

### 12.1 NORMATIVE SPEC — workflow sketch (not a real file)

```yaml
# NORMATIVE SPEC — .github/workflows/ci-main.yml (illustrative)
name: ci-main
on:
  push:
    branches: [main]
permissions:
  id-token: write
  contents: read
jobs:
  build-scan:
    strategy:
      matrix:
        service: [api, worker, scheduler, outbox-relay, dashboard]
    steps:
      - uses: actions/checkout@<pinned-sha>
      - name: Build and push
        run: |
          # docker buildx bake --push
          # tag gitsha; capture DIGEST
          true
      - name: SBOM + scan
        run: |
          # syft / trivy; fail on policy
          true
  deploy-staging:
    needs: build-scan
    environment: staging
    steps:
      - name: OIDC AWS
        uses: aws-actions/configure-aws-credentials@<pinned-sha>
        with:
          role-to-assume: arn:aws:iam::***:role/jobinn-gha-staging-deploy
          aws-region: ${{ vars.AWS_REGION }}
      - name: Migrate then roll
        run: |
          # kubectl apply -k infra/k8s/overlays/staging
          # wait job/migrate; wait deploy/api ...
          true
      - name: Smoke
        run: |
          # curl /readyz; synthetic enqueue
          true
```

---

## 13. API Design (health / ops)

CI/CD does not expose a public Jobinn “pipeline API.” Ops surfaces:

| Surface | Rule |
|---------|------|
| `GET /healthz` | Liveness — used by K8s, not by CI as sole gate |
| `GET /readyz` | Readiness — **required** CI wait condition |
| Synthetic `POST /v1/jobs` (or internal canary route) | Authenticated with **staging/prod synthetic** credentials from SM |
| Deploy status | GitHub Deployment API or internal deploy_log — admin only |
| Metrics | Prefer OTLP; optional scrape never public |

Customer product metrics APIs remain out of CI scope (P2-13 boundary).

---

## 14. Events

| Event | Emitter | Consumer |
|-------|---------|----------|
| `ci.check.failed` | Actions | PR author |
| `deploy.started` | CD job | Slack, status hooks |
| `deploy.finished` | CD job | Slack, Grafana annotation |
| `deploy.failed` | CD job | Page if prod |
| `migrate.applied` | migrate Job logs + metric | On-call |
| `preview.ready` | preview job | PR comment |
| Domain outbox | Product | **Not** deploy bus |

---

## 15. Security

| Control | Stance |
|---------|--------|
| Secrets in logs | Forbidden; mask Actions secrets; no `set -x` around SM |
| OIDC | Prefer over long-lived AWS keys in GitHub Secrets |
| IRSA | Runtime pods never reuse deploy role |
| Supply chain | Pin Actions SHAs; SBOM; image scan; cosign optional later |
| Least privilege | Separate staging/prod deploy roles and AWS accounts |
| Fork PRs | No secrets; no prod OIDC; preview may be disabled for forks |
| P1-10 | Secret scan on PR; no credentials in docs/examples |

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| Build cache | Registry/Buildx cache; layer reuse |
| Matrix parallelism | Five services parallel; cap runners |
| Integration tests | Use ephemeral Postgres; avoid prod-like multi-AZ cost on every PR |
| Enqueue path | Smoke must assert ACK latency sample within soft budget when possible |
| Observability tax | Pipeline should not enable debug sampling permanently in prod |

---

## 17. Testing

| Layer | Intent |
|-------|--------|
| Unit | Fast; required on every PR |
| Integration | DB/Redis Testcontainers or Compose service |
| Contract | OpenAPI / SDK smoke optional path filter |
| Pipeline self-test | Act/local workflow lint; schema validate kustomize |
| Staging soak | Load against SLO panels before large prod pushes |
| Chaos (Phase 10) | Kill pods mid-deploy; verify leases — cite this topology |

Flaky test policy: quarantine with owner + expiry; do not silently `continue-on-error` on durability-critical suites.

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| GitOps (Argo/Flux) | Replace CI apply; keep digest promote |
| Progressive delivery analysis | Wire to P9-07 canary |
| SLSA L3 | Hardened builders |
| Multi-region promote | Same digest to passive region after P2-15 wave — see [`11-multi-region-ops.md`](./11-multi-region-ops.md) |
| ECS escape hatch | Same OCI images if EKS tax too high (P2-14) |
| Merge queue | Protect trunk greenness at scale |

---

## 19. Implementation Order

1. Branch protection + required lint/unit on `main` (P1-13).  
2. Dockerfile contracts ([`02-docker.md`](./02-docker.md)) + registry.  
3. `ci-pr.yml` + `ci-main.yml` build/scan.  
4. Staging OIDC deploy + migrate ordering.  
5. Smoke + synthetic enqueue.  
6. Preview namespaces + teardown.  
7. `promote-prod.yml` with environment reviewers + budget halt.  
8. Deploy annotations in Grafana ([`05-monitoring.md`](./05-monitoring.md)).  
9. Optional GitOps migration without changing digests.

---

## 20. Review Checklist

- [x] Trunk-based model cited from P1-13; env branches forbidden  
- [x] Decisions include alternatives and tradeoffs (CI platform, apply vs GitOps, digest promote)  
- [x] Five deployables + migrate Job ordering specified  
- [x] EKS + Secrets Manager + IRSA/OIDC cited (P2-14)  
- [x] Health `/healthz` / `/readyz` + synthetic enqueue gates present  
- [x] P0 SLOs (G-REL-1, G-PERF-1, G-REL-2 / ACK RPO≈0) referenced  
- [x] No real secrets or account IDs in snippets  
- [x] Documentation-only / Phase 12 boundary clear  
- [x] Mermaid architecture and sequence diagrams present  
- [x] Related rollback/monitoring/secrets docs cross-linked  

---



---

## 22. Path filters & monorepo matrix

Jobinn is expected to live as a monorepo (apps + infra + docs). Path filters prevent rebuilding all five images on every docs typo while still forcing full builds when shared packages change.

| Path glob | Build set |
|-----------|-----------|
| `docs/**` only | Skip image jobs; docs lint only |
| `apps/api/**` | `api` (+ dashboard if BFF contract touched) |
| `apps/worker/**` | `worker` |
| `apps/scheduler/**` | `scheduler` |
| `apps/outbox-relay/**` | `outbox-relay` |
| `apps/dashboard/**` | `dashboard` |
| `packages/**` or `proto/**` | **All five** |
| `infra/k8s/**` | Deploy-only (reuse last green digests) unless base image changed |
| `migrations/**` | All services that embed migrate binary + **mandatory** migrate Job |

**Decision ADR-P9-CI-05 — Partial rebuild safety**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Always rebuild all five | Simple | Slow; wasted minutes | Acceptable early; costly later |
| B. **Path-filtered matrix with shared-package full rebuild** | Fast PR loops | Mis-filter risk | **Select** with “packages/** → all” hard rule |
| C. Bazel remote cache day one | Ultimate incremental | Tooling tax | Defer |

Mis-filter risk is mitigated by staging soak: staging always deploys the **set of digests** recorded for that `main` SHA (missing services retain previous digest only if explicitly allowed by policy; MVP prefers rebuild-all on `main`).

### 22.1 Main-branch policy (normative)

On `main`: **rebuild all five** every merge until PMF tooling justifies incremental digests. PRs may use path filters. This keeps staging coherent and simplifies rollback mapping (one git SHA → five digests).

---

## 23. Concurrency, cancellations, and deploy locking

| Mechanism | Rule |
|-----------|------|
| Actions concurrency group `staging-deploy` | Cancel-in-progress **false** for migrate; queue instead |
| Prod concurrency | Single flight; reject overlapping promote |
| PR preview | `preview-${{ pr }}` concurrency; cancel outdated runs |
| Manual cancel mid-migrate | **Forbidden** after migrate Job starts — finish or fail closed |

Overlapping staging deploys that interleave two migrate Jobs can break expand/contract windows. Prefer a FIFO deploy queue.

---

## 24. Evidence & audit trail

Every prod promote must leave an auditable record usable for SOC2-style change management ([`12-security-ops-compliance.md`](./12-security-ops-compliance.md)):

| Field | Example placeholder |
|-------|---------------------|
| `git_sha` | `abc123…` |
| `digests` | map of five services |
| `migrate_version` | `20260909120000` |
| `actor` | GitHub user / bot |
| `approvers` | Environment reviewers |
| `slo_gate` | burn ratio at approve time |
| `smoke_result` | pass/fail + latency sample |

Retention of deploy logs ≥ 1 year (ops), independent of product job TTL (P3-10).

---

## 25. Failure playbooks (CI-specific)

| Failure | First action | Escalate when |
|---------|--------------|---------------|
| Lint/unit red on main | Revert or forward-fix within 30m | Trunk stays red > 1h |
| Scan policy fail | Triage CVE; exception ticket with expiry | Critical CVE in base image |
| Staging migrate fail | Do not prod; inspect DDL locks | Enqueue errors in staging |
| Staging smoke fail | Automatic rollback of staging Deployments to prior digests | Repeated failures |
| Prod smoke fail | Execute P9-07 rollback; Sev per customer impact | ACK errors or durability suspicion → Sev-1 |
| OIDC assume role fail | Check IdP thumbprints; break-glass audited role | >15m outage of CD |

**Never** “fix” a red smoke by disabling `/readyz` Postgres checks — that would violate P2-14 probe semantics and hide ACK risk.

---

## 26. Local parity with CI

Developers run a subset locally:

```text
task lint && task test
task docker:build -- api   # optional
docker compose up          # /readyz smoke
```

CI remains source of truth for merge. Local Compose must not use prod SM paths ([`01-environments.md`](./01-environments.md)).

---

## 27. Normative promote-prod inputs

```yaml
# NORMATIVE SPEC — workflow_dispatch inputs
inputs:
  staging_deploy_id:
    description: Immutable staging deploy record id
    required: true
  skip_soak_check:
    description: Break-glass only; requires dual approval
    type: boolean
    default: false
  services:
    description: Subset to roll (default all five)
    default: all
```

Subset rolls are allowed for hotfix of a single deployable **only if** migrate is unaffected and API/worker wire compatibility holds (P9-07 version coexistence).


## 21. References

- [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`../02-architecture/13-metrics-monitoring.md`](../02-architecture/13-metrics-monitoring.md)  
- [`./01-environments.md`](./01-environments.md)  
- [`./02-docker.md`](./02-docker.md)  
- [`./03-kubernetes.md`](./03-kubernetes.md)  
- [`./07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md)  
- [`./08-secrets-certificates.md`](./08-secrets-certificates.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  
