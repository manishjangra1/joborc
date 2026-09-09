# Phase 12 Prompt Pack — DevOps / CI/CD Harness (Specs → Scaffold Only)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-14` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / DevOps Architect |
| **Module auth phrase** | `Implement devops-cicd-harness` |
| **Depends on** | Monorepo scaffold; deployable apps exist or stubs; Phase 9 Complete/Approved |
| **Posture** | **Scaffold from Phase 9 normative SPEC only** — do not invent ECS-primary, new env names, or secret-in-image patterns |
| **Quality bar** | Compose → preview → staging/prod EKS · trunk CI · non-root images · no secrets in git |

---

## Gate (binding)

> Implement strictly per `/docs/08-devops/` (`00-index.md`, `01-environments.md`, `02-docker.md`, `03-kubernetes.md`, `04-cicd.md`, `05-monitoring.md`, `06-scaling.md`, plus deferred docs only when explicitly in scope), `/docs/02-architecture/14-deployment-topology.md`, `/docs/02-architecture/13-metrics-monitoring.md`, `/docs/01-engineering/10-security-standards.md`; if a gap exists, stop and open an RFC — do not invent. Phase 9 markdown snippets are SPEC — promote them carefully; do not freestyle topology.

**Do not implement until a human says:** `Implement devops-cicd-harness`

Prepend universal rules.

---

## 1. Purpose

This pack authorizes **scaffolding** of:

- Local Docker Compose (dev)
- Containerfiles for stateless deployables: `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`
- EKS manifests / Helm-or-Kustomize layout **as Phase 9 specifies**
- GitHub Actions (or documented CI) trunk pipeline: lint → test → build → scan → deploy
- Monitoring stubs (ServiceMonitors / dashboards-as-code) **only** where P9 names them

It does **not** authorize production cutover, live AWS account wiring with real secrets in repo, or multi-region active-passive (P2-15 post-MVP).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| OPS-G1 | Env ladder local/preview/staging/prod | `01-environments.md` |
| OPS-G2 | Multi-stage non-root images + SBOM scan step | `02-docker.md` |
| OPS-G3 | EKS Deployments/Services/HPA/PDB/probes | `03-kubernetes.md` |
| OPS-G4 | CI pipeline stages frozen | `04-cicd.md` |
| OPS-G5 | Health `/healthz` + `/readyz` | P2-14 / P9 |
| OPS-G6 | Secrets via sealed/external pattern — never committed | P1-10 / P9-08 when cited |

---

## 3. Scope

### 3.1 In scope (scaffold)

| Area | Deliverable |
|------|-------------|
| Compose | Postgres/Redis/minio-or-S3-dev + app services per P9 |
| Dockerfiles | Five deployables (+ migrate job if documented) |
| K8s | Namespaces, deployments, services, ingress class as named |
| CI | PR checks + main deploy to staging pattern |
| Observability hooks | OTel env wiring; scrape configs stubs |

### 3.2 Out of scope / forbid

| Topic | Why |
|-------|-----|
| Redefining Postgres SoR / Redis lease roles | P2-12 |
| ECS as primary prod | Rejected P2-14 |
| Customer VPC / PrivateLink | Phase 11 |
| Committing `.env` with real keys | Forbidden |
| Inventing sixth deployable | P9 inventory |
| Applying to prod without human change-management | Ops policy |

---

## 4. Doc Citations

| Area | Path |
|------|------|
| Catalog | `/docs/08-devops/00-index.md` |
| Envs / Docker / K8s / CI | `01`–`04` |
| Monitoring / scaling | `05`, `06` |
| Secrets / backup / DR (cite when scaffolding hooks) | `08`, `09`, `10` as needed |
| Topology / OTel | `/docs/02-architecture/14-deployment-topology.md`, `13-metrics-monitoring.md` |
| Security | `/docs/01-engineering/10-security-standards.md`, `/docs/08-devops/12-security-ops-compliance.md` |

---

## 5. Pipeline Stage Prompts

### Stage 1 — Architecture

```text
Implement strictly per /docs/08-devops/00-index.md, 01-environments.md, /docs/02-architecture/14-deployment-topology.md; gap → RFC — do not invent.

Module: devops-cicd-harness. Authorization: Implement devops-cicd-harness.

Plan only:
1. Environment ladder and what may promote to what
2. Five stateless deployables + state in Postgres/Redis/object storage
3. Local Compose vs EKS differences (no conflating product tenant envs with Jobinn staging/prod)
4. CI stage graph from 04-cicd.md
5. Secret injection approach (name the P9 pattern — External Secrets / CSI / etc. only if documented)
Cite paths. Stop — do not apply clusters yet.
```

### Stage 2 — Folder Structure

```text
Implement strictly per P9 Folder Structure sections + P1-03 infra layout if present; gap → RFC — do not invent.

Create repo folders ONLY as documented (examples):
- deploy/compose/ or docker-compose*.yml paths from docs
- deploy/k8s/ or charts/
- .github/workflows/ matching 04-cicd.md job names
Do not create parallel “terraform-v2” trees. Empty files OK with SPEC comments citing docs.
```

### Stage 3 — Interfaces

```text
Implement strictly per docker/k8s/cicd interface tables (ports, probes, labels, env var names); gap → RFC — do not invent.

Document/implement contracts:
- Required env vars per deployable (names from docs)
- Probe paths /healthz /readyz
- Label selectors, HPA metrics signals from 06-scaling.md
- OTel exporter endpoints via config
No invented JOBINN_EXPERIMENTAL_* without RFC.
```

### Stage 4 — Entities

```text
Implement strictly per docs; gap → RFC — do not invent.

“Entities” = image tag scheme, environment name enum, deployable inventory objects in values files.
Keep tag immutability rules from 02-docker.md.
```

### Stage 5 — Repositories

```text
Implement strictly per docs; gap → RFC — do not invent.

Registry push configuration as CI secrets references (names only in yaml — no values).
Artifact storage for SBOM. Do not embed cloud account IDs if docs say use vars.
```

### Stage 6 — Services

```text
Implement strictly per 04-cicd.md + 05-monitoring.md; gap → RFC — do not invent.

Implement pipeline “services”:
- lint, typecheck, unit, integration (path filters)
- build + scan (Trivy/grype as named)
- deploy staging job with approvals if docs require
Wire OTel sidecars/agents only as specified — do not invent ambient mesh.
```

### Stage 7 — Controllers

```text
Implement strictly per 02-docker.md + 03-kubernetes.md; gap → RFC — do not invent.

Author Dockerfiles + K8s manifests/templates for api/worker/scheduler/outbox-relay/dashboard:
- non-root user
- read-only root FS if required
- resource requests/limits from docs or clearly marked TODOs with RFC if missing numbers
- PDB/HPA as specified
Compose file for local DX.
Controllers here = declarative desired state, not app BL.
```

### Stage 8 — Tests

```text
Implement strictly per P9 testing notes + /docs/09-testing/ where CI gates defined; gap → RFC — do not invent.

- Validate compose config (`docker compose config`)
- kubeconform / kubeval manifests if in docs tooling list
- CI workflow dry parse
- Image build smoke in CI for one deployable minimum
Do not run chaos against prod.
```

### Stage 9 — Implementation

```text
Implement strictly per Phase 9; gap → RFC — do not invent.

Fill stubs to runnable local Compose for enqueue→worker path.
Ensure migrations job documented in pack 03 is invokable from Compose/CI.
Add README pointers to /docs/08-devops — do not duplicate ADRs in random wikis.
Still no real prod secrets in git.
```

### Stage 10 — Review

```text
Review against P9-00 exit criteria + docker/k8s/cicd checklists.
Confirm EKS-primary, five deployables, probes, no secrets, env naming.
List must-fix / RFC (especially any invented Helm values).
```

### Stage 11 — Refactor

```text
Apply must-fix. Deduplicate env var maps. Keep manifests aligned to docs. Re-run validate tests.
```

---

## 6. Acceptance / Definition of Done

- [x] Local Compose brings up dependencies + api/worker enough for PC-01 smoke
- [x] Dockerfiles multi-stage, non-root, scan step in CI
- [x] K8s scaffolds exist for five deployables with probes
- [x] CI: lint/test/build/scan on PR; deploy job gated
- [x] Environment names match `01-environments.md`
- [x] No secrets committed; secret refs only
- [x] OTel env hooks present per P2-13/P9
- [x] No ECS-primary or invented sixth service
- [x] Docs citations in PR description

---

## 7. Review Checklist (pack)

- [x] Gate emphasizes specs→scaffold
- [x] Phase 9 + P2-14 cited
- [x] Hold phrase present
- [x] Pipeline complete
- [x] DoD `- [ ]`
- [x] Docs-only prompt file

---

## 8. Explicit Hold

**Do not implement until a human says:** `Implement devops-cicd-harness`

Scaffolding CI yaml is still **implementation** — requires the phrase.

---


---

## 10. Architecture Snapshot

```mermaid
flowchart TB
  Dev[Local dev] --> Compose[Docker Compose]
  PR[Pull request] --> CI[lint → test → build → scan]
  CI --> Preview[preview env]
  Main[main] --> Staging[staging deploy]
  Approval[human gate] --> Prod[prod EKS]
```

Five stateless deployables only: `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`. State stays in Postgres, Redis, and object storage.

---

## 11. Anti-Patterns

| Anti-pattern | Reject |
|--------------|--------|
| ECS-primary path | P2-14 rejects as primary |
| Real secrets in repo | Forbidden |
| Invented sixth core deployable | P9 inventory fixed |
| Prod apply from any branch | Violates env ladder |
| Using Prometheus as business ledger | Wrong SoR |

---

## 12. Promotion Guardrails

- preview != staging != prod
- product tenant environments are not infra environments
- `/healthz` and `/readyz` stay consistent across deployables
- scans and SBOM collection happen before deploy gates

---

## 13. Session Opener

```text
GATE: Implement strictly per /docs/08-devops/** , /docs/02-architecture/14-deployment-topology.md , /docs/02-architecture/13-metrics-monitoring.md ; gap → RFC — do not invent.

I authorize: Implement devops-cicd-harness
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/14-devops-cicd-harness.md

Specs → scaffold only. Five stateless deployables. No secrets in git.

Start Stage 1 — Architecture only.
```

---

## 14. Acceptance Scenarios

1. `docker compose config` validates with all required services.
2. One sample image builds non-root.
3. K8s manifests validate and expose probes.
4. PR CI runs lint/test/build/scan graph.
5. Staging deploy job requires documented approval gate.

---


---

## 15. Review Questions For Human Approvers

Before saying `Implement devops-cicd-harness`, confirm:
1. Are the five deployables frozen, or is any topology decision still open?
2. Does the repo already know whether it uses Helm, Kustomize, or another templating tool per docs?
3. Are AWS account / cluster naming conventions documented enough to scaffold without secrets?
4. Is local object-storage emulation selected for Compose?
5. Are CI runner capabilities sufficient for image builds + Testcontainers?

---

## 16. Recommended PR Breakdown

| PR | Scope |
|----|-------|
| PR-1 | Dockerfiles + compose |
| PR-2 | PR CI lint/test/build/scan |
| PR-3 | K8s base manifests |
| PR-4 | staging deploy wiring + approvals |
| PR-5 | monitoring hooks + validation tooling |

---

## 17. RFC Triggers

Open an RFC if:
- Phase 9 docs leave Helm vs Kustomize unresolved,
- preview environment semantics conflict with branch strategy,
- security tooling names differ between docs and org-standard CI,
- production ingress/cert assumptions are not yet approved.


## 9. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B DevOps scaffold prompts |
