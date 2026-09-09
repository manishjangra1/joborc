# Rollbacks & Progressive Delivery — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-07` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | DevOps Architect / Platform SRE |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md) (`JOBINN-P2-14` — rolling default, blue/green option, migrate-before-roll), [`../02-architecture/13-metrics-monitoring.md`](../02-architecture/13-metrics-monitoring.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) (G-REL-*, G-PERF-1), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) (NFR-01/02/03), [`../03-database/11-migration-versioning-strategy.md`](../03-database/11-migration-versioning-strategy.md), [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md) |
| **Blocks** | Production promotion automation; Phase 12 deploy prompts |
| **Related** | [`08-secrets-certificates.md`](./08-secrets-certificates.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) |
| **Quality bar** | Stripe deploy discipline · Kubernetes progressive delivery · zero durable ACK loss during rollback |

---

## 1. Purpose

This document defines how Jobinn **ships and unships** changes safely on the MVP topology from `JOBINN-P2-14`: Amazon EKS for staging/prod, five deployables (`api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`), expand/contract migrations, and **stateless** app pods.

It operationalizes P2-14 §16:

| Strategy | Role |
|----------|------|
| **Rolling update** | **Default** everyday path |
| **Blue/green** | Risky migrations, major runtime changes, instant cutover/revert |
| **Canary** | Later wave — percentage traffic when ingress/mesh supports it |
| **Feature flags** | Decouple code deploy from behavior exposure |

**Documentation only** — runbooks, decision tables, Mermaid flows. No Helm charts, Argo Rollouts CRDs, or feature-flag SaaS credentials in this repo.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RB-G1 | Everyday deploys are rolling with readiness gates | Staging/prod pipelines default to RollingUpdate |
| RB-G2 | Rollback restores last-known-good within error-budget policy | Runbook RTO for app rollback ≤ 15 minutes |
| RB-G3 | Schema changes never require “forward-only hope” | Expand/contract + dual-compatible windows |
| RB-G4 | Progressive exposure options documented with tradeoffs | Blue/green + canary ADRs approved |
| RB-G5 | Feature flags protect PC-01 critical path | Dangerous paths default off; kill switches audited |
| RB-G6 | Rollback never invents job loss | G-REL-2 / NFR-02 remain sacred during revert |

### 2.1 Non-goals

- Choosing a specific progressive-delivery controller vendor SKU as irreversible lock-in.
- Customer-facing “deployment API” for Jobinn tenants.
- Multi-region cutover (see [`11-multi-region-ops.md`](./11-multi-region-ops.md) / `JOBINN-P2-15`).
- Using Redis state as a deploy barrier (Redis is non-SoR — P2-12).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Rollout strategies | Rolling, blue/green, canary (optional), recreate (forbidden for api) |
| Ordering | migrate → api → workers → scheduler/outbox → dashboard |
| Rollback | Image pin revert, Deployment undo, blue swap, flag kill |
| Feature flags | Categories, ownership, SLOs interaction |
| Health gates | `/healthz`, `/readyz`, synthetic enqueue canary |
| Communication | Change windows, Sev mapping, status page hooks |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Cluster bootstrap / GitOps tool pick detail | Sibling DevOps docs (CI/CD, K8s) |
| Regional failover | [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md) |
| Secret rotation during deploy | [`08-secrets-certificates.md`](./08-secrets-certificates.md) |

### 3.3 Acceptance criteria

- [ ] Rolling is documented as default with surge/unavailable guidance.
- [ ] Blue/green and canary have explicit “when to use” tables.
- [ ] Rollback runbook covers app-only vs migrate-coupled failures.
- [ ] Feature-flag policy cites P1 secure defaults (dangerous off).
- [ ] No contradiction with persist-before-ACK (NFR-02 / MR-C1).

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| RB-R01 | Default Deployment strategy = RollingUpdate for all five deployables | P0 | P2-14 DT-G6, DT-R08 |
| RB-R02 | Migrate Job succeeds before Deployment rollout in prod | P0 | P2-14 §9.1 |
| RB-R03 | Readiness must remove pods from LB before old pods terminate | P0 | P2-14 §11 |
| RB-R04 | Documented rollback path without cluster rebuild | P0 | Ops continuity |
| RB-R05 | Feature flags for risky enqueue/claim/runtime behaviors | P0 | P1-10 secure defaults |
| RB-R06 | Synthetic canary enqueue after every prod promote | P0 | P2-14 §17; G-REL-1 |
| RB-R07 | Blue/green available as break-glass / high-risk path | P1 | P2-14 §16 |
| RB-R08 | Canary traffic split optional post-MVP when tooling ready | P2 | P2-14 §16 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| RB-NFR-01 | App rollback decision time | ≤ 5 min after page | Error budget |
| RB-NFR-02 | App rollback completion | ≤ 15 min to prior image | Continuity |
| RB-NFR-03 | Deploy must not create ACK durability window | RPO≈0 preserved | NFR-02, MR-C1 |
| RB-NFR-04 | Enqueue p99 during rolling | Stay within beta guardrail 500 ms when possible | NFR-01, G-PERF-1 |
| RB-NFR-05 | Availability burn | Halt promo if G-REL-1 budget critical | P0 metrics |

### 4.3 Decision — Default strategy (ADR-RB-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Recreate (kill all → start new) | Simple | Downtime; violates DT-R08 | **Reject** for api/dashboard |
| B. **RollingUpdate** | Zero-downtime; native K8s; matches expand/contract | Mixed versions briefly | **Select default** |
| C. Always blue/green | Instant revert | 2× capacity; slower everyday | **Reject as default**; allow opt-in |
| D. Always canary | Safer exposure | Needs mesh/ingress split + analysis | **Defer** as default; optional later |

**Rationale:** P2-14 already selected rolling + blue/green option. Everyday velocity and preview/staging parity favor rolling. Capacity cost of permanent dual stacks is unjustified pre-PMF.

### 4.4 Decision — Progressive delivery controller (ADR-RB-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Native Deployment only | Zero new CRDs | Weak canary analytics | **Select MVP** |
| B. Argo Rollouts / Flagger | Canary analysis built-in | Ops complexity | **Select later** when canary required |
| C. Service mesh traffic % day one | Fine-grained | Mesh tax early | **Defer** |

MVP implements progressive delivery via: rolling + synthetic probes + feature flags + optional manual blue/green Service selector swap.

---

## 5. Architecture

### 5.1 Delivery planes

```mermaid
flowchart TB
  subgraph Change["Change sources"]
    PR[PR merge]
    FF[Feature flag change]
    MIG[Schema migration]
  end

  subgraph Pipeline["Promote pipeline"]
    Build[Build + scan images]
    Stg[Staging apply]
    Gate[Smoke + SLO gate]
    Prod[Prod apply]
  end

  subgraph Runtime["EKS runtime"]
    API[api Deployment]
    WRK[worker Deployment]
    SCH[scheduler]
    OUT[outbox-relay]
    DASH[dashboard]
  end

  PR --> Build --> Stg --> Gate --> Prod
  MIG --> Stg
  MIG --> Prod
  Prod --> API & WRK & SCH & OUT & DASH
  FF --> API & WRK
```

### 5.2 Version coexistence rules

During rolling (and blue/green brief overlap):

| Rule | Normative |
|------|-----------|
| API N and N-1 must accept same wire contracts for shared routes | Expand before contract break |
| Workers N and N-1 may claim same queues | Job payload schema versioned; handlers tolerant |
| Scheduler/outbox leader election must survive mixed images | Lease/epoch in Postgres |
| Dashboard N may call api N-1 briefly | BFF contracts backward compatible one release |

**Forbidden:** Deploy that requires “all pods same SHA instantly” without blue/green capacity plan.

### 5.3 Blast-radius model

| Layer | Blast radius control |
|-------|----------------------|
| Image | Per-deployable independent tag |
| Flag | Per-project or global with allowlist |
| Namespace | Preview isolated; staging ≠ prod account (P2-14) |
| Data | Migrations expand-only in same release as readers of new columns |

---

## 6. Folder Structure

Illustrative ops layout (not authored as IaC dump here):

```text
infra/
  k8s/
    base/
      api/deployment.yaml          # strategy: RollingUpdate
      worker/deployment.yaml
      ...
    overlays/
      staging/
      prod/
  runbooks/
    rollback-app.md                # this doc is source of truth
    rollback-migrate.md
  flags/
    catalog.yaml                   # flag names, owners, defaults — no secrets
.github/workflows/
  promote-staging.yml
  promote-prod.yml
```

Images remain **platform-agnostic OCI**; progressive strategy is overlay/policy, not baked into app binaries.

---

## 7. Component Hierarchy

| Component | Responsibility |
|-----------|----------------|
| **Promote pipeline** | Build, scan, migrate Job, apply Deployment, gate |
| **Deployment (K8s)** | Rolling surge/drain; revision history for undo |
| **Migrate Job** | Expand/contract DDL; fail closed blocks rollout |
| **Readiness probe** | Dependency ping per P2-14 `/readyz` |
| **Synthetic canary** | Continuous enqueue→claim→complete in prod |
| **Feature flag store** | Remote config or ConfigMap+restart policy (MVP choice) |
| **On-call runbook** | Rollback decision tree |
| **Status / Slack hooks** | Deploy started/finished events (P2-14 §13) |

---

## 8. Data Flow

### 8.1 Happy-path promote

```text
merge main
  → build images (api, worker, scheduler, outbox-relay, dashboard)
  → push registry + record digest
  → staging: migrate Job → rolling Deployments → smoke
  → human/auto promote
  → prod: migrate Job (expand)
  → rolling api (maxUnavailable tuned)
  → rolling worker
  → rolling scheduler / outbox-relay
  → rolling dashboard
  → synthetic canary green
  → observe error budget 30–60 min
```

### 8.2 Feature-flag change (no image)

```text
change flag in flag store
  → api/worker read on interval or push
  → audit event flag.changed
  → if kill switch: behavior reverts without pod restart when possible
```

Prefer flags that do **not** require restart for kill switches on enqueue path.

---

## 9. Sequence Diagrams

### 9.1 Rolling deploy with migrate

```mermaid
sequenceDiagram
  participant CI as Promote CI
  participant K as EKS
  participant MIG as migrate Job
  participant API as api pods
  participant SYN as Synthetic canary

  CI->>K: apply migrate Job
  K->>MIG: run expand migrations
  MIG-->>CI: success
  CI->>K: rolling update api
  K->>API: surge new Ready pods
  K->>API: drain old pods
  CI->>K: rolling update worker
  CI->>SYN: enqueue synthetic job
  SYN-->>CI: complete OK
  Note over CI: watch G-REL / p99 30m
```

### 9.2 Rollback after bad api image

```mermaid
sequenceDiagram
  participant OC as On-call
  participant K as EKS
  participant API as api Deployment
  participant FF as Flag store
  participant SYN as Synthetic

  Note over OC: enqueue 5xx or p99 burn
  alt Flag covers regression
    OC->>FF: disable flag / kill switch
    FF-->>SYN: behavior restored
  else Image regression
    OC->>K: rollout undo OR pin previous digest
    K->>API: roll to revision N-1
    OC->>SYN: verify
  end
  OC->>OC: declare Sev + customer comms if needed
```

### 9.3 Blue/green cutover (high risk)

```mermaid
sequenceDiagram
  participant CI as Promote CI
  participant Blue as Blue (current Service)
  participant Green as Green (new Deployment)
  participant SVC as Service / Ingress
  participant SYN as Synthetic

  CI->>Green: deploy full stack green
  CI->>SYN: hit green directly (internal)
  SYN-->>CI: OK
  CI->>SVC: switch selector blue→green
  Note over SVC: instant cutover
  alt Regression
    CI->>SVC: switch back to blue
  else Stable
    CI->>Blue: scale to zero after soak
  end
```

---

## 10. Mermaid Diagrams

### 10.1 Strategy selection

```mermaid
flowchart TD
  Start[Change ready] --> Q1{Schema or runtime risk high?}
  Q1 -->|No| Roll[RollingUpdate default]
  Q1 -->|Yes| Q2{Need instant revert / dual stack?}
  Q2 -->|Yes| BG[Blue/green]
  Q2 -->|No| Q3{Traffic % analysis available?}
  Q3 -->|Yes| Canary[Canary optional]
  Q3 -->|No| Roll
  Roll --> Flags[Wrap risky behavior in flags]
  BG --> Flags
  Canary --> Flags
```

### 10.2 Error-budget halt

```mermaid
stateDiagram-v2
  [*] --> Observing
  Observing --> PromoteOK: budget healthy
  Observing --> HaltPromo: burn critical
  HaltPromo --> Rollback: customer impact
  HaltPromo --> Freeze: investigate
  Rollback --> Observing: restored
  Freeze --> Observing: root cause + fix
```

---

## 11. Database

Migrations are part of delivery, not a separate product:

| Rule | Detail |
|------|--------|
| Expand/contract | Per Phase 3 migration versioning — old pods must run during roll |
| Lock time | Prefer online DDL; ban long locks on enqueue-critical tables in peak |
| Rollback of DDL | Prefer forward-fix; true down-migration only if expand unused |
| Coupled failure | If migrate succeeds but app fails: **do not** casually down-migrate under load — revert app image first |

**Decision — App rollback vs migrate rollback (ADR-RB-003)**

| Situation | Action |
|-----------|--------|
| Bad app, migrate unused columns | Revert image; leave expand columns |
| Bad migrate blocks enqueue | Sev-1; restore from PITR only if data corruption — see backup/DR docs |
| Contract phase after soak | Separate change window |

Product ACK durability (NFR-02) means a botched deploy must **not** switch enqueue to Redis-only or skip Postgres commit.

---

## 12. Interfaces

### 12.1 Deployment policy interface (normative config keys)

| Key | Meaning | MVP default |
|-----|---------|-------------|
| `ROLL_STRATEGY` | `rolling` \| `blue_green` \| `canary` | `rolling` |
| `MAX_UNAVAILABLE` | Rolling unavailable fraction/count | `0` for api (surge only) preferred |
| `MAX_SURGE` | Extra pods during roll | `25%` or `1` (small) |
| `MIGRATE_REQUIRED` | Block deploy without migrate Job success | `true` prod/staging |
| `POST_DEPLOY_CANARY` | Run synthetic enqueue | `true` prod |
| `PROMOTE_FREEZE` | Global halt | Ops toggle |

### 12.2 Feature flag interface

```text
FlagCatalogEntry
  key: string
  default: boolean | string | number
  owner: team
  killSwitch: boolean
  appliesTo: api | worker | both
  risk: low | high
  auditRequired: boolean
```

High-risk flags: new claim algorithm, payload size path changes, search backend flip, experimental scheduler.

---

## 13. API Design

No public progressive-delivery API for customers. Internal conventions:

| Surface | Behavior |
|---------|----------|
| CI promote API / workflow_dispatch | Authenticated; produces deploy events |
| Flag admin (internal) | RBAC; all changes audited |
| Status page automation | Optional webhook on Sev-1 rollback |

Customer-visible: brief elevated error rates may appear; communicate if G-REL-1 burn is customer-impacting.

---

## 14. Events

| Event | When | Consumers |
|-------|------|-----------|
| `deploy.started` | Promote begins | Slack, audit |
| `deploy.succeeded` | Canary green | Slack |
| `deploy.failed` | Migrate/roll fail | Page on-call |
| `deploy.rolled_back` | Undo / blue revert | Sev process |
| `flag.changed` | Flag mutation | Audit (P1-10 / P3-08) |
| `canary.failed` | Synthetic path fail | Auto-halt candidate |

Correlate with `trace_id` / release SHA labels on metrics (P2-13).

---

## 15. Security

| Control | Rule |
|---------|------|
| Who can promote prod | Least privilege; break-glass audited (P1-10) |
| Image provenance | Only scanned/signed digests from main (supply chain — doc 12) |
| Flags | No secrets in flag payloads; no “eval string” remote code |
| Rollback credentials | Same IRSA/CI roles — not personal long-lived keys |
| Dashboard deploy | No elevated cookies in preview URLs without auth |

Cites [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md): dangerous features off until enabled.

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| Surge | Ensure node capacity for `maxSurge` or roll stalls |
| Enqueue p99 | Watch during api roll; pause if > beta 500 ms sustained |
| Worker roll | Lease TTL must exceed drain time; in-flight work retries per product rules |
| Scheduler | Avoid dual leaders firing duplicate schedules — election must be safe across versions |
| Outbox | Lag gauge must not explode during relay roll |

Rolling must preserve **persist-before-ACK**; never “speed up deploy” by skipping Postgres readiness.

---

## 17. Testing

| Layer | What |
|-------|------|
| Staging rehearsal | Weekly rollback drill: undo Deployment, verify synthetic |
| Preview | Rolling on ephemeral NS; no blue/green required |
| Chaos (later) | Kill pod mid-enqueue; assert idempotent client retry OK |
| Flag tests | Default-off paths covered in CI |
| Contract tests | N vs N-1 API compatibility suite before contract break |

**Game-day lite:** Quarterly “bad image” insert in staging → measure detection + undo time vs RB-NFR-02.

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Automated canary analysis | Prometheus success rate / p99 gates |
| Mesh-based % split | Only if Ingress insufficient |
| Per-tenant flags in product | Enterprise experimentation — not MVP ops flags |
| Autopilot freeze on G-REL burn | Wire to promote pipeline |
| Regional staggered deploys | After P2-15 wave 1 |

---

## 19. Implementation Order

1. Document RollingUpdate defaults in base manifests (Phase 12 / infra).
2. Wire migrate-before-roll in staging promote.
3. Synthetic canary job + alert on failure.
4. `kubectl rollout undo` / digest-pin runbook trained.
5. Flag catalog with kill switches for top risks.
6. Blue/green Service swap runbook + capacity plan.
7. Optional Rollouts/Flagger evaluation post-PMF.
8. Contract N/N-1 test job in CI.

---

## 20. Review Checklist

- [ ] Purpose cites P2-14 rolling default + blue/green option
- [ ] Goals cover rollback RTO and NFR-02 safety
- [ ] Scope excludes multi-region failover (linked)
- [ ] ADR selects rolling default; blue/green opt-in; canary later
- [ ] Architecture diagram for promote pipeline present
- [ ] Sequence diagrams for roll, rollback, blue/green
- [ ] Migration coupling rules explicit (expand/contract)
- [ ] Feature-flag interface and audit requirements defined
- [ ] Security: promote privilege + no secrets in flags
- [ ] Performance: surge, lease drain, enqueue p99
- [ ] Testing: staging rollback drill cadence
- [ ] Implementation order actionable without IaC dump
- [ ] Cross-links to P0 SLOs, P2-13/14, P3 migrations valid
- [ ] No real secrets / no full IaC committed
- [ ] Decisions include alternatives and selection rationale

---

## 21. Rollback runbook (normative)

### 21.1 Severity quick map

| Symptom | Likely class | First move |
|---------|--------------|------------|
| Elevated 5xx on enqueue | api image / dependency | Flag kill → undo api |
| Claims failing, enqueue OK | Redis/worker | Check Redis; undo worker |
| Duplicate schedule fires | scheduler election bug | Scale scheduler to 1 known-good; undo |
| Outbox lag climb | relay bug | Undo outbox-relay; do not purge unpublished |
| Migration lock / corrupt | data plane | Stop deploys; escalate DR — not casual down-migrate |

### 21.2 App rollback steps (rolling)

1. **Declare** incident channel; note release SHA.
2. **Halt** further promotes (`PROMOTE_FREEZE`).
3. If flag-covered: **disable flag**; verify synthetic.
4. Else: `rollout undo` **api** first (customer ACK path), then workers, then others as needed.
5. Confirm `/readyz` and synthetic enqueue→complete.
6. Watch G-REL-1 / p99 for 30 minutes.
7. **Postmortem** within policy; do not re-promote same digest.

### 21.3 Blue/green revert

1. Switch Service/Ingress selector back to blue.
2. Confirm DNS/LB pools drained from green.
3. Keep green pods for forensics until SHA captured; then scale to 0.
4. Same freeze + postmortem as above.

### 21.4 What rollback must never do

- Drop unpublished outbox rows to “catch up.”
- Point enqueue at Redis as SoR.
- Restore Postgres from backup for a pure app bug (use PITR only for data incidents — [`09-backup.md`](./09-backup.md)).
- Disable readiness checks to “make roll finish.”

---

## 22. Per-deployable rollout nuances

Jobinn’s five deployables do not share identical risk profiles. Progressive delivery policy must respect each role from P2-14 §7.

### 22.1 api

| Topic | Guidance |
|-------|----------|
| Strategy | Rolling with `maxUnavailable: 0` preferred so enqueue capacity never drops to zero intentionally |
| Critical path | Persist-before-ACK — readiness must include Postgres |
| Rollback priority | **First** — protects G-REL-1 and customer trust |
| Flags | Prefer kill switches on new validation, payload routing, search backend, idempotency experiments |
| Canary (later) | Ideal first canary target — HTTP traffic split is natural |

During api rolling, mixed N/N-1 pods must honor the same Idempotency-Key semantics and problem+JSON error codes. A deploy that changes idempotency conflict behavior is **high risk** → blue/green or flag.

### 22.2 worker

| Topic | Guidance |
|-------|----------|
| Strategy | Rolling; ensure lease TTL > terminationGracePeriodSeconds |
| Drain | Pod preStop should stop claiming new work; finish or let lease expire |
| Rollback | Second after api if claims/completes regress |
| Flags | New runtime sandboxes, HTTP delivery modes, concurrency defaults |

Workers must remain **stateless**: killing a pod cannot lose job SoR. In-flight attempts become retryable per product rules — progressive delivery must not invent “sticky worker” requirements.

### 22.3 scheduler

| Topic | Guidance |
|-------|----------|
| Strategy | Rolling carefully; prefer surge 1 with leader election verified across versions |
| Risk | Duplicate schedule fan-out if election broken between images |
| Rollback | Scale to single known-good replica if double-fire suspected, then undo |
| Flags | New tick algorithms, catch-up aggressiveness |

Scheduler ticks enqueue through the same durable path as customers; duplicate fires should be idempotent at job layer where possible, but ops still treats double-fire as Sev-2/1 depending on customer impact.

### 22.4 outbox-relay

| Topic | Guidance |
|-------|----------|
| Strategy | Rolling; watch outbox lag gauge continuously |
| Risk | Poison message loops; ordering regressions |
| Rollback | Undo relay; **never** DELETE unpublished outbox to clear lag |
| Flags | New sink adapters, batch sizes |

Outbox is part of durability storytelling for webhooks/integrations. Progressive delivery that “skips” outbox drain to finish a deploy is forbidden.

### 22.5 dashboard

| Topic | Guidance |
|-------|----------|
| Strategy | Rolling or CDN asset swap |
| Risk | UX break; BFF contract drift vs api |
| Rollback | Independent of data plane — safe to undo without PITR |
| Flags | Experimental UI surfaces default off (P1) |

Dashboard unavailability does **not** burn enqueue availability budget (G-REL-1 measures enqueue API). Still communicate if customers cannot observe jobs.

---

## 23. Feature-flag governance

### 23.1 Decision — Flag store MVP (ADR-RB-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Env vars only | Simple | Requires restart; poor kill switch | Reject as sole |
| B. **ConfigMap / remote config polled by api+worker** | Restart-optional; auditable | Eventually consistent flag read | **Select MVP** |
| C. Full experimentation SaaS day one | Rich targeting | Cost; data residency | Defer |

### 23.2 Lifecycle

```text
Propose flag (RFC light) → default OFF in prod
  → enable staging → soak
  → enable prod allowlist / % → full
  → remove flag in cleanup release (avoid permanent toggles)
```

Permanent flags become undocumented product forks — ban after 90 days without owner renewal.

### 23.3 Interaction with SLOs

| Flag class | Rule |
|------------|------|
| Touches enqueue ACK path | Enable only with synthetic watch; auto-disable candidate on 5xx burn |
| Touches claim/lease | Watch claim freshness + Redis errors |
| Touches dashboard only | Softer gate |
| Disables durability check | **Forbidden** — no flag may skip Postgres commit |

---

## 24. Change calendar & freeze policy

| Window | Policy |
|--------|--------|
| Normal weekday | Rolling promotes allowed if budget healthy |
| Friday late / holiday | Freeze prod unless Sev hotfix |
| Error budget critical | `PROMOTE_FREEZE` until IC clears |
| Migration contract phase | Dedicated window; blue/green recommended |
| Multi-region cutover | Separate DR calendar — not progressive delivery |

Hotfix path: still migrate-compatible; still readiness-gated; still synthetic-verified. “Skip canary” requires IC + written justification in incident log.

---

## 25. Observability during progressive delivery

Release SHA must appear on metrics/logs (P2-13). Minimum dashboards for a promote:

1. Enqueue success rate & p99 by `deployment_sha`
2. `/readyz` failure ratio
3. Outbox lag
4. Queue claim lag
5. Synthetic canary pass/fail
6. Error budget burn (G-REL-1)

If analysis tooling cannot attribute by SHA, canary % traffic is **not** authorized — stick to rolling + flags.

---

## 26. Worked examples

### 26.1 Everyday dependency bump

1. PR merges; images build; staging rolling green.
2. Prod migrate no-op; rolling api→worker→others.
3. Synthetic pass; 30m watch; done.

### 26.2 Risky claim algorithm

1. Ship code behind `claim_algo_v2=false`.
2. Rolling deploy (no behavior change).
3. Enable flag 5% projects staging → prod allowlist.
4. On Redis error spike: kill switch.
5. Cleanup: remove v1 path next release.

### 26.3 Expand column + reader

1. Migrate expand nullable column.
2. Rolling deploy readers that tolerate NULL.
3. Later release backfill + contract (separate promote).

---

## 27. References

- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md) — DT-G6, §16 rollout  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md) — Postgres SoR  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — G-REL-1/2, G-PERF-1  
- [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) — NFR-01/02/03  
- [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md) — dangerous features default off  
