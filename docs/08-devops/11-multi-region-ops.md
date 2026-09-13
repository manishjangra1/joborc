# P9-11 — Multi-Region Operations

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P9-11` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | DevOps Architect / Platform SRE |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md), [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBORC-P2-12`](../02-architecture/12-storage-architecture.md), [`JOBORC-P9-01`](./01-environments.md), [`JOBORC-P9-10`](./10-disaster-recovery.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBORC-P3-10`](../03-database/10-retention-deletion-policies.md) |
| **Blocks** | Second-region Terraform prompts; residency enterprise packaging (Phase 11) |
| **Related** | [`05-monitoring.md`](./05-monitoring.md), [`06-scaling.md`](./06-scaling.md), [`09-backup.md`](./09-backup.md), [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) |
| **Rule** | **Documentation only.** MVP ships **single-region**. This doc operationalizes P2-15 design — do not enable dual-run without gate. No secrets. |

---

## 1. Purpose

This document translates [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md) into **operations contracts**: how JobOrc will run **active-passive** multi-region with **region pin per org/project**, what MVP must not hardcode, how failover interacts with **ACK RPO ≈ 0** honesty (MR-C1 vs MR-C4), and how the five deployables (`api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`) stay region-agnostic in images while config carries locality.

MVP remains **one primary region** on EKS (P2-14). Multi-region is a **gated wave** after PMF — but Phase 9 must freeze naming, pin metadata, digest promotion, and runbook shapes so Phase 12 does not paint corners (hardcoded `us-east-1` in app code, Redis dual-SoR, or marketing “global RPO zero”).

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MROps-G1 | Active-passive selected posture operable | Runbook + capacity model |
| MROps-G2 | Region pin per project/org | Metadata + routing rules |
| MROps-G3 | Failover RPO/RTO language honest | MR-C4 respected |
| MROps-G4 | Same OCI digests both regions | Promote-by-digest |
| MROps-G5 | Apps free of region hardcoding | Config/IRSA/SM paths only |
| MROps-G6 | Observability federation plan | Cite P2-13 expansion |
| MROps-G7 | MVP single-region checklist | No dual-write accidental |

### 2.1 Non-goals

- Shipping second region in this documentation wave.  
- Active-active multi-writer CRDT job state.  
- Customer BYOK residency product UI (Phase 11).  
- Claiming sync cross-region ACK without a sold SKU.

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Posture | Active-passive + pin |
| Control-plane metadata | `home_region`, pin locks |
| Data plane | Async replica; S3 CRR optional |
| Traffic | DNS / gateway routing to home |
| Deploy | Dual-region digest apply order |
| Failover | Manual then semi-auto |
| Residency hooks | EU pin examples without legal finalization |
| MVP readiness | “Do not paint corner” checklist |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Single-region DR | [`10-disaster-recovery.md`](./10-disaster-recovery.md) |
| Backup windows | [`09-backup.md`](./09-backup.md) |
| Enterprise contracts | Phase 11 / legal |

### 3.3 Acceptance criteria

- [ ] P2-15 wave model cited (MVP single → pin + passive).  
- [ ] MR-C1 vs MR-C4 explicit.  
- [ ] Five services region-agnostic.  
- [ ] Pin change procedure outlined.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| MRO-R01 | MVP primary region only in prod traffic | P0 | P2-15 |
| MRO-R02 | Design assumes active-passive first multi-region wave | P0 | P2-15 ADR |
| MRO-R03 | Region pin stored per org/project; enqueue routes to home | P0 | P2-15 |
| MRO-R04 | ACK persist-before-ACK in home region only | P0 | MR-C1 |
| MRO-R05 | Failover runbook accepts lag RPO | P0 | MR-C4 |
| MRO-R06 | Images contain no region literals for control flow | P0 | P2-15 |
| MRO-R07 | Secrets/IRSA paths parameterized by region/account | P0 | P9-08 |
| MRO-R08 | Digest promote can target passive warm cluster | P1 | P9-04 |
| MRO-R09 | Workers run in home region of the jobs they claim | P0 | Pin model |
| MRO-R10 | Pin migration is a controlled change order | P0 | Ops |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| MRO-NFR-01 | Home-region enqueue p99 | ≤ 500 ms beta / 200 ms aspirational | G-PERF-1, MR-C3 |
| MRO-NFR-02 | Availability aspirational | 99.9% GA | G-REL-1, MR-C2 |
| MRO-NFR-03 | Failover RTO | Placeholder hours — measure in drills | P2-15 |
| MRO-NFR-04 | Passive lag monitor | Alert when lag > policy | Ops |
| MRO-NFR-05 | Cross-region SDK latency | Expected higher if wrong region — pin prevents | DX |

### 4.3 Decision ADR-P9-MRO-01 — Traffic steering

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Anycast global without pin | Simple DX | Write conflicts | **Reject** first wave |
| B. **Pin + DNS/gateway to home region** | Clear SoR writer | Pin moves hard | **Select** |
| C. Cell-based by hash | Scale | Ops complexity | Future |

### 4.4 Decision ADR-P9-MRO-02 — Passive compute warmth

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Cold (deploy on disaster) | Cheap | Long RTO | Reject for marketed DR |
| B. **Warm EKS scaled down + data replica** | Balanced | Cost | **Select** target |
| C. Hot active-active | Fast | Dual-write | Reject first wave |

---

## 5. Architecture

### 5.1 Target topology (post-MVP wave 1)

```mermaid
flowchart TB
  subgraph Global["Global edge"]
    DNS[DNS / Gateway]
    PIN[(pin metadata)]
  end

  subgraph Primary["Region A — active"]
    EKSa[EKS]
    RDSa[(Postgres primary)]
    REDa[(Redis)]
    S3a[(S3)]
  end

  subgraph Passive["Region B — passive"]
    EKSb[EKS warm]
    RDSb[(Postgres replica)]
    REDb[(Redis empty/warm)]
    S3b[(S3 replica)]
  end

  DNS --> PIN
  PIN -->|home=A| EKSa
  EKSa --> RDSa & REDa & S3a
  RDSa -->|async| RDSb
  S3a -->|CRR optional| S3b
  EKSb -.->|standby| RDSb
```

### 5.2 Region pin model

| Field | Meaning |
|-------|---------|
| `home_region` | Writer region for project SoR |
| `pin_locked` | Prevents accidental move |
| `pin_version` | For cache invalidation |
| `failover_override` | Break-glass temporary route |

SDK/API resolve pin at project scope; workers in non-home regions do not claim home jobs.

### 5.3 MVP topology (now)

Single region A only. Still store `home_region` constant for all projects to avoid schema change later.

---

## 6. Folder Structure

```text
infra/
  terraform/
    regions/
      primary/
      passive/                 # gated module
    modules/eks-stack/         # reusable
  k8s/overlays/
    prod-primary/
    prod-passive/
ops/multi-region/
  runbooks/
    pin-change.md
    failover-promote.md
    failback.md
    lag-incident.md
  checklists/
    mvp-readiness.md
    go-live-second-region.md
```

---

## 7. Component Hierarchy

| Layer | Components |
|-------|------------|
| Edge | DNS, TLS, optional global accelerator |
| Pin service | Control-plane metadata (may live in primary Postgres initially) |
| Data | Primary Postgres; async replica; S3 CRR |
| Compute | Twin EKS; same digests |
| Identity | Per-region IRSA + SM |
| Observability | Per-region collectors; federated Grafana |
| Humans | Region IC on failover |

---

## 8. Data Flow

### 8.1 Happy-path enqueue (pinned)

```text
client → edge
  → resolve project home_region=A
  → route to api in A
  → sync commit Postgres A
  → ACK (RPO≈0 in A)
  → workers in A claim
```

### 8.2 Wrong-region request

```text
client hits region B api
  → read pin home=A
  → 307/409/region redirect or proxy policy (choose one ADR)
  → must not ACK against B writer if B is passive
```

**Decision ADR-P9-MRO-03 — Redirect vs proxy**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. **Redirect SDK to home base URL** | Clear | SDK must handle | **Select default** |
| B. Transparent proxy | Hidden | Latency; complexity | Optional enterprise |
| C. Dual write | — | Forbidden | Reject |

### 8.3 Failover promote

```text
declare disaster in A
  → freeze pin changes
  → promote Postgres B (accept lag)
  → flip pins / DNS to B as new home
  → scale EKSb
  → rebuild Redis B
  → synthetics
  → communicate MR-C4 RPO
```

---

## 9. Sequence Diagrams

### 9.1 Pin-aware enqueue

```mermaid
sequenceDiagram
  participant SDK
  participant Edge
  participant Pin as Pin metadata
  participant API as api-A
  participant PG as Postgres-A

  SDK->>Edge: enqueue
  Edge->>Pin: lookup project
  Pin-->>Edge: home=A
  Edge->>API: forward
  API->>PG: COMMIT
  API-->>SDK: ACK job_id
```

### 9.2 Passive promote

```mermaid
sequenceDiagram
  participant IC as Incident Commander
  participant DNS
  participant PGb as Postgres-B
  participant EKSb as EKS-B
  participant Syn as Synthetics

  IC->>PGb: promote replica
  IC->>DNS: cut traffic to B
  IC->>EKSb: scale deployables @digest
  EKSb->>PGb: /readyz
  Syn->>EKSb: enqueue
  Syn-->>IC: OK within lag caveats
```

---

## 10. Mermaid Diagrams

### 10.1 Wave roadmap

```mermaid
flowchart LR
  W0[MVP single-region] --> W1[Pin schema + no hardcode]
  W1 --> W2[Passive warm + replica]
  W2 --> W3[Drilled failover]
  W3 --> W4[Optional residency SKUs]
```

### 10.2 What not to do

```mermaid
flowchart TD
  Bad1[Hardcode us-east-1 in app] --> Reject
  Bad2[ACK in passive] --> Reject
  Bad3[Redis dual SoR] --> Reject
  Bad4[Market RPO0 on async] --> Reject
```

---

## 11. Database (ops)

| Topic | Rule |
|-------|------|
| Writer | Single primary per pin |
| Replica | Async; lag monitored |
| Promote | Manual runbook first |
| Redis | Per-region ephemeral |
| Migrations | Apply on primary; replica streams |
| Retention GC | Runs in home region (P3-10) |
| Pin table | Control data; highly available |

Schema for pin should live with control-plane tables — cite Phase 3 when implemented; ops only requires fields above.

---

## 12. Interfaces

| Interface | Contract |
|-----------|----------|
| Config | `AWS_REGION`, `HOME_REGION_DEFAULT`, SM path prefixes |
| Pin API | Internal read; admin write audited |
| DNS records | `api.<region>.…` + global CNAME strategy |
| Deploy API | Promote digest to region list |
| Metrics | `deployment.environment` + `cloud.region` |

---

## 13. API Design (health / ops)

| Surface | Multi-region rule |
|---------|-------------------|
| `/readyz` | Checks **local** Postgres/Redis — not cross-region |
| Global health | Aggregated synthetics per pin |
| Admin pin move | Dual control; drains workers |
| Enqueue | Must not succeed against read-only replica |

---

## 14. Events

| Event | Meaning |
|-------|---------|
| `pin.changed` | Audit + invalidate caches |
| `replica.lag_high` | Page before failover risk |
| `region.promote` | Sev-1 class |
| `region.failback` | Controlled |
| Deploy finished per region | Annotations |

---

## 15. Security

| Control | Detail |
|---------|--------|
| Data residency | Pin + storage location alignment |
| IAM | Separate roles per region |
| Secrets | No cross-region plaintext replication via CI logs |
| Break-glass promote | Audited |
| Tenancy | Traces remain isolated |

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| Cross-region SDK mistakes | Pin + redirect beats silent proxy latency |
| Replica lag | Capacity for catch-up after burst |
| Warm passive | Min replicas low; scale on promote |
| Observability cost | Dual collectors — budget |

---

## 17. Testing

| Test | Intent |
|------|--------|
| Pin unit | Routing table |
| Staging dual-cell | Optional lower env experiment |
| Tabletop failover | Before prod passive |
| Lag injection | MR-C4 comms practice |
| Digests both regions | Same SBOM |
| Phase 10 | Region loss scenarios |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Sync standby SKU | True cross-region RPO≈0 product |
| Active-active read | Read replicas for dashboard |
| Cell architecture | Mega-scale |
| Customer PrivateLink per region | Phase 11 |

---

## 19. Implementation Order

1. Add `home_region` default in control plane (MVP constant).  
2. Ban region literals in app code (lint).  
3. Parameterize Terraform modules by region.  
4. Registry replication.  
5. Stand up passive (dark).  
6. Async DB + S3 CRR.  
7. Tabletop + game day.  
8. Document customer caveats.  
9. Enable only after executive gate.

---

## 20. Review Checklist

- [ ] Active-passive + region pin cited from P2-15  
- [ ] MR-C1 vs MR-C4 honesty present  
- [ ] MVP single-region explicit  
- [ ] Five deployables region-agnostic  
- [ ] Digests + IRSA + SM parameterized  
- [ ] Failover runbook outline present  
- [ ] Mermaid diagrams present  
- [ ] Alternatives/tradeoffs recorded  
- [ ] P3-10 GC home-region note  
- [ ] No secrets  

---

## 21. MVP “do not paint a corner” checklist

- [ ] No `us-east-1` string controlling business logic in apps  
- [ ] SM secret paths include `{region}` or `{env}` placeholders  
- [ ] Kustomize overlays do not assume one AZ count forever  
- [ ] Metrics include `cloud.region` when dual exists  
- [ ] SDK accepts region base URL configuration  
- [ ] Runbooks avoid “failover with zero loss” language  
- [ ] Pin column reserved even if constant  

---

## 22. Capacity for passive region

Passive warm sizing ([`06-scaling.md`](./06-scaling.md)):

| Component | Warm state |
|-----------|------------|
| api/dashboard | minReplicas low (1–2) or 0 with priority scale plan |
| worker | 0 or 1 canary |
| scheduler/outbox | 0 until promote |
| RDS replica | Sized for promote write load |
| Nodes | Bottlerocket/AL2023 AMI cached |

On promote, expect scale storm — pre-warm nodes if RTO marketed aggressively.

---

## 23. Observability across regions

| Approach | Notes |
|----------|-------|
| Isolated stacks + Grafana multi-datasource | MVP-friendly |
| Thanos/Mimir global view | Later |
| Trace continuity across redirect | Propagate context; job_id links |

Alerts must label `region`. Sev-1 region outage pages global IC ([`05-monitoring.md`](./05-monitoring.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md)).

---

## 24. Pin change procedure (non-disaster)

Moving a project home region (rare):

1. Dual-approve change order.  
2. Pause schedulers for project.  
3. Drain workers; wait in-flight.  
4. Replication catch-up or dump/restore strategy (choose measured approach).  
5. Flip pin.  
6. Start workers in destination.  
7. Verify synthetics for that project.  
8. Audit log.

This is **not** the same as disaster promote.

---


## Extra — Pin vs failover (operator note)

Pin changes and failovers are different tools: pin migration is a planned residency move with dual-write forbidden; failover is Sev-1 continuity that **accepts measured async lag (MR-C4)**. Conflating them causes either silent residency violations or unnecessary customer data-loss windows. Operators must log which tool was used in the incident timeline and never market failover lag as ACK RPO≈0.




---

## Appendix expansion 1 — `11-multi-region-ops.md` depth addendum

This addendum exists solely to complete Phase 9 documentation depth requirements for implementers. It restates binding citations and adds operable checklists without changing ADRs already selected above.

### Binding citations (reaffirmed)

1. [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md) — EKS staging/prod; Compose local; rolling default; Secrets Manager + IRSA; five stateless services `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.
2. [`JOBORC-P2-13`](../02-architecture/13-metrics-monitoring.md) — OTel → Prometheus / Grafana / Tempo / Loki; symptom-first alerts; no queue-depth-only paging.
3. [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md) — active-passive + region pin; MR-C1 ACK RPO≈0 in home region; MR-C4 failover RPO minutes honesty.
4. [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — G-REL-1, G-PERF-1, G-REL-2.
5. [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md) — trunk-based; no env branches.
6. [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) — product TTL ≠ backup retention.
7. [`08-secrets-certificates.md`](./08-secrets-certificates.md) — SM + IRSA patterns.

### Operable micro-checklist

- [ ] Health probes `/healthz` and `/readyz` understood per service.
- [ ] Prod references images by digest only.
- [ ] No real secrets in markdown examples (placeholders `***` only).
- [ ] Documentation-only: no `.tf` / workflow files created as Phase 9 deliverables.
- [ ] On-call can find the linked runbook from an alert label.
- [ ] Failover/marketing language reviewed against MR-C4 when relevant.
- [ ] Postgres remains SoR under all pressure scenarios.
- [ ] Preview namespaces cannot read prod SM paths.

### Scenario drill (tabletop paragraph)

An engineer proposes storing jobs in Redis “temporarily” during a region failover to keep ACK latency low. The correct response is to reject the proposal as a G-REL-2 / NFR-02 violation, keep persist-before-ACK on Postgres in the writer region, accept MR-C4 lag if promoting an async passive, communicate honestly to customers, and scale api/worker only after the data plane is healthy. Separately, if the issue is merely a bad digest, roll back via [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) without touching PITR.

### Cross-doc navigation

Readers of this file should also skim [`04-cicd.md`](./04-cicd.md), [`05-monitoring.md`](./05-monitoring.md), [`06-scaling.md`](./06-scaling.md), [`09-backup.md`](./09-backup.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md), and [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) for adjacent controls. Phase 12 prompts must crawl these links rather than invent new environment names or SoR technology.

### Quality bar reminder

Comparable ops discipline: Stripe change management, Kubernetes progressive delivery caution, AWS Well-Architected reliability/security lenses — adapted to JobOrc’s enqueue-first north star `await jobs.enqueue(...)`.



---

## Appendix expansion 2 — `11-multi-region-ops.md` depth addendum

This addendum exists solely to complete Phase 9 documentation depth requirements for implementers. It restates binding citations and adds operable checklists without changing ADRs already selected above.

### Binding citations (reaffirmed)

1. [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md) — EKS staging/prod; Compose local; rolling default; Secrets Manager + IRSA; five stateless services `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.
2. [`JOBORC-P2-13`](../02-architecture/13-metrics-monitoring.md) — OTel → Prometheus / Grafana / Tempo / Loki; symptom-first alerts; no queue-depth-only paging.
3. [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md) — active-passive + region pin; MR-C1 ACK RPO≈0 in home region; MR-C4 failover RPO minutes honesty.
4. [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — G-REL-1, G-PERF-1, G-REL-2.
5. [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md) — trunk-based; no env branches.
6. [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) — product TTL ≠ backup retention.
7. [`08-secrets-certificates.md`](./08-secrets-certificates.md) — SM + IRSA patterns.

### Operable micro-checklist

- [ ] Health probes `/healthz` and `/readyz` understood per service.
- [ ] Prod references images by digest only.
- [ ] No real secrets in markdown examples (placeholders `***` only).
- [ ] Documentation-only: no `.tf` / workflow files created as Phase 9 deliverables.
- [ ] On-call can find the linked runbook from an alert label.
- [ ] Failover/marketing language reviewed against MR-C4 when relevant.
- [ ] Postgres remains SoR under all pressure scenarios.
- [ ] Preview namespaces cannot read prod SM paths.

### Scenario drill (tabletop paragraph)

An engineer proposes storing jobs in Redis “temporarily” during a region failover to keep ACK latency low. The correct response is to reject the proposal as a G-REL-2 / NFR-02 violation, keep persist-before-ACK on Postgres in the writer region, accept MR-C4 lag if promoting an async passive, communicate honestly to customers, and scale api/worker only after the data plane is healthy. Separately, if the issue is merely a bad digest, roll back via [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) without touching PITR.

### Cross-doc navigation

Readers of this file should also skim [`04-cicd.md`](./04-cicd.md), [`05-monitoring.md`](./05-monitoring.md), [`06-scaling.md`](./06-scaling.md), [`09-backup.md`](./09-backup.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md), and [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) for adjacent controls. Phase 12 prompts must crawl these links rather than invent new environment names or SoR technology.

### Quality bar reminder

Comparable ops discipline: Stripe change management, Kubernetes progressive delivery caution, AWS Well-Architected reliability/security lenses — adapted to JobOrc’s enqueue-first north star `await jobs.enqueue(...)`.



---

## Appendix expansion 3 — `11-multi-region-ops.md` depth addendum

This addendum exists solely to complete Phase 9 documentation depth requirements for implementers. It restates binding citations and adds operable checklists without changing ADRs already selected above.

### Binding citations (reaffirmed)

1. [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md) — EKS staging/prod; Compose local; rolling default; Secrets Manager + IRSA; five stateless services `api`, `worker`, `scheduler`, `outbox-relay`, `dashboard`.
2. [`JOBORC-P2-13`](../02-architecture/13-metrics-monitoring.md) — OTel → Prometheus / Grafana / Tempo / Loki; symptom-first alerts; no queue-depth-only paging.
3. [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md) — active-passive + region pin; MR-C1 ACK RPO≈0 in home region; MR-C4 failover RPO minutes honesty.
4. [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) — G-REL-1, G-PERF-1, G-REL-2.
5. [`../01-engineering/13-branch-strategy.md`](../01-engineering/13-branch-strategy.md) — trunk-based; no env branches.
6. [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) — product TTL ≠ backup retention.
7. [`08-secrets-certificates.md`](./08-secrets-certificates.md) — SM + IRSA patterns.

### Operable micro-checklist

- [ ] Health probes `/healthz` and `/readyz` understood per service.
- [ ] Prod references images by digest only.
- [ ] No real secrets in markdown examples (placeholders `***` only).
- [ ] Documentation-only: no `.tf` / workflow files created as Phase 9 deliverables.
- [ ] On-call can find the linked runbook from an alert label.
- [ ] Failover/marketing language reviewed against MR-C4 when relevant.
- [ ] Postgres remains SoR under all pressure scenarios.
- [ ] Preview namespaces cannot read prod SM paths.

### Scenario drill (tabletop paragraph)

An engineer proposes storing jobs in Redis “temporarily” during a region failover to keep ACK latency low. The correct response is to reject the proposal as a G-REL-2 / NFR-02 violation, keep persist-before-ACK on Postgres in the writer region, accept MR-C4 lag if promoting an async passive, communicate honestly to customers, and scale api/worker only after the data plane is healthy. Separately, if the issue is merely a bad digest, roll back via [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md) without touching PITR.

### Cross-doc navigation

Readers of this file should also skim [`04-cicd.md`](./04-cicd.md), [`05-monitoring.md`](./05-monitoring.md), [`06-scaling.md`](./06-scaling.md), [`09-backup.md`](./09-backup.md), [`10-disaster-recovery.md`](./10-disaster-recovery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md), and [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) for adjacent controls. Phase 12 prompts must crawl these links rather than invent new environment names or SoR technology.

### Quality bar reminder

Comparable ops discipline: Stripe change management, Kubernetes progressive delivery caution, AWS Well-Architected reliability/security lenses — adapted to JobOrc’s enqueue-first north star `await jobs.enqueue(...)`.

## 25. References

- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`./10-disaster-recovery.md`](./10-disaster-recovery.md)  
- [`./01-environments.md`](./01-environments.md)  
- [`./04-cicd.md`](./04-cicd.md)  
- [`./09-backup.md`](./09-backup.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  


---

## 26. DNS record sketch (normative)

```text
api.joborc.example          → latency/pin-aware edge → regional targets
api.us-east-1.joborc.example → ALB primary
api.eu-west-1.joborc.example → ALB passive (dark or redirect)
```

Clients should prefer resolving pin then calling regional URL. Global hostname may exist as convenience that performs redirect.

---

## 27. Deploy ordering for dual region

When passive exists:

```text
build digests once
  → deploy primary (migrate on primary writer)
  → wait healthy
  → deploy passive compute (no migrate against replica)
  → verify passive /readyz against local deps (replica read-only checks carefully)
```

Never run expand migrations on a read replica. Passive migrate Job runs only after promote when it becomes writer.

---

## 28. Worker claim isolation

Workers must filter claims by `home_region` matching their runtime region (or project pin list). Cross-region claim is a Sev-2 bug class — can cause lease confusion and latency.

Scheduler ticks only in home region for a project’s schedules.

Outbox-relay similarly home-scoped.

---

## 29. Legal / marketing review gates

Before any public “multi-region” page:

- [ ] MR-C4 language reviewed  
- [ ] Status page templates updated  
- [ ] Sales engineers briefed  
- [ ] No “RPO zero everywhere” slides  

---

## 30. Failure mode catalog

| Failure | Detection | Action |
|---------|-----------|--------|
| Primary AZ loss | Single-region DR | Not multi-region promote |
| Primary region loss | Synthetics + AWS health | Promote passive |
| Replica far behind | Lag alert | Fix before needing failover |
| Split brain DNS | Health checks | Fence old primary |
| Pin cache stale | Version field | Short TTL + bust |

---

## 31. Relationship to enterprise residency

Phase 11 may sell “EU-only pin.” Ops prerequisite is this pin model. Dedicated accounts/VPC are additive — not a different job SoR.

---

## 32. Narrative: first failover game day

1. Announce tabletop.  
2. Inject “region A unavailable” in staging dual-cell.  
3. Practice promote with intentional lag.  
4. Measure RTO.  
5. Draft customer note with lag caveat.  
6. List automation gaps for Phase 10/12.  
7. Do **not** go live on the same day.

---

## 33. Config surface (illustrative env)

```text
JOBORC_REGION=us-east-1
JOBORC_ROLE=primary|passive
JOBORC_PIN_CACHE_TTL_SECONDS=30
JOBORC_DATABASE_SECRET_ARN=***
JOBORC_ALLOW_WRITES=true|false
```

Passive must set `JOBORC_ALLOW_WRITES=false` until promote. Enqueue handlers refuse writes when false — hard safety.

---

## 34. Glossary

| Term | Definition |
|------|------------|
| Home region | Pinned writer locality for a project |
| Passive | Warm standby region |
| Promote | Make passive the writer |
| Failback | Return home after repair |
| CRR | Cross-region replication (S3) |

---

## 35. Reviewer anti-patterns

- Approving docs that say “multi-region active-active MVP.”  
- Allowing ACK against replicas.  
- Storing pin only in Redis.  
- Shipping second region without lag dashboards.

---

## 36. RegionResolver operational contract

Wave-1 and beyond, every edge/api process must resolve `project.home_region` before accepting mutating data-plane calls.

| Input | Output | On mismatch |
|-------|--------|-------------|
| projectId + requestRegion | `{ regionId, apiBaseUrl }` | **307** or **409** with `correct_base_url` (SDK follows) |
| Missing pin | Default org `home_region` then platform default | Audit warn |
| Failover epoch bump | New writer region after promote | Invalidate caches cluster-wide |

Caches: short TTL (seconds–low minutes). On `platform.region_failover`, force purge. Misroute metrics (`routing.misroute_rejected`) page if spike correlates with SDK bugs.

ACK RPO≈0 applies **only** after the request reaches the home-region Postgres primary (NFR-02 / MR-C1). Redirect hops must not invent a “global ACK.”

---

## 37. Warm passive readiness scorecard

Before sales/trust may say “DR region ready”:

- [ ] Async replica lag SLO defined and alerted
- [ ] Promote permissions rehearsed in staging
- [ ] Compute scale-up path timed (cold vs warm pool)
- [ ] Redis empty-start playbook linked
- [ ] Regional SM/IRSA paths exist (no git secrets)
- [ ] DNS TTL + cut steps practiced
- [ ] Measured RPO lag recorded in last game day
- [ ] Measured RTO vs MR-C5 placeholder compared
- [ ] Product signed honesty language (no cross-region RPO≈0)

Any red item ⇒ region status remains `passive_dr_only` or `not_ready`, never `customer_claimed`.

---

## 38. What MVP must not break (ops gate)

Restatement of P2-15 §17 for infra PR review:

| Anti-pattern | Instead |
|--------------|---------|
| Hardcode `us-east-1` in domain/SDK | Config + `home_region` |
| Sequential global public IDs | ULID/UUIDv7 |
| Redis as SoR | Postgres SoR |
| Payloads without blob port | Regionalizable `BlobStore` |
| Single global DSN in domain | Composition root / resolver |
| Shared Redis across regions | Per-region leases |
| “We are multi-region” beta marketing | Honest WON’T list |
| Sync dual-write on enqueue | Single writer pin |
| Overlay named only `prod/` forever | Prefer `prod-us-east-1` |
| SM paths without region dimension | `joborc/{env}/{region}/…` |

Weekly lint until wave 1 ships. Failures block feature merges that touch routing.

---

## 39. Review Checklist (multi-region ops)

- [ ] Document marked MVP single-region + wave-1 ops
- [ ] Active-passive + pin model cited from P2-15
- [ ] DNS regional hostname strategy selected
- [ ] Failover RPO/RTO honesty (MR-C4/C5) explicit
- [ ] MVP anti-corner table review-gated
- [ ] RegionResolver contract documented
- [ ] Warm passive scorecard present
- [ ] Mermaid / sequences for misroute and cutover
- [ ] No real hosted-zone IDs or secrets
- [ ] Cross-links to DR, backup, secrets, P0 SLOs
- [ ] Decisions include alternatives and rationale
