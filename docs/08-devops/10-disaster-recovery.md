# P9-10 — Disaster Recovery

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P9-10` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | DevOps Architect / Platform SRE |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md), [`JOBORC-P2-12`](../02-architecture/12-storage-architecture.md), [`JOBORC-P2-14`](../02-architecture/14-deployment-topology.md), [`JOBORC-P9-09`](./09-backup.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`JOBORC-P3-10`](../03-database/10-retention-deletion-policies.md), [`JOBORC-P2-13`](../02-architecture/13-metrics-monitoring.md) |
| **Blocks** | Phase 10 DR game days; multi-region promote playbooks |
| **Related** | [`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md), [`05-monitoring.md`](./05-monitoring.md) |
| **Rule** | **Documentation only.** Runbooks and decision tables — no live credentials, no real failover automation scripts as deliverables. |

---

## 1. Purpose

This document defines JobOrc’s **disaster recovery (DR)** posture for the MVP single-region EKS topology and the honesty rules for post-MVP **active-passive** failover designed in [`JOBORC-P2-15`](../02-architecture/15-multi-region-strategy.md).

It distinguishes three different “RPO” ideas that teams commonly conflate:

| Concept | Meaning | Normative claim |
|---------|---------|-----------------|
| **ACK durability (in-region)** | Persist-before-ACK via sync Postgres commit | **RPO ≈ 0** for acknowledged enqueues (NFR-02, MR-C1, G-REL-2) |
| **Infra backup / PITR** | Restore to a timestamp after data-plane loss | Window per [`09-backup.md`](./09-backup.md); RTO placeholder ≤ 4h single-region catastrophic |
| **Cross-region failover** | Promote passive region | **RPO minutes** unless sync standby sold (MR-C4) — **never** market as RPO≈0 |

DR exists so that platform incidents — AZ loss, EKS control-plane issues, RDS failure, bad deploy blast, region impairment — have **pre-agreed severity, RTO targets, communication, and technical steps** without inventing Redis-as-SoR rebuild myths.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DR-G1 | Tiered failure catalog with owners | Table covers AZ → region |
| DR-G2 | RPO/RTO language matches P0 + P2-15 | No overclaim |
| DR-G3 | Restore paths cite backup doc | Quarterly drill linkage |
| DR-G4 | App rollback vs data restore decision tree | On-call usable |
| DR-G5 | Active-passive pin readiness without shipping second region in MVP | Hooks only |
| DR-G6 | Customer comms templates | Status page hooks |
| DR-G7 | Five deployables restartable from digests + SM | Stateless recovery |

### 2.1 Non-goals

- Contracting enterprise DR SLAs in beta legal terms.  
- Active-active multi-writer (rejected first wave — P2-15).  
- Using product TTL GC (P3-10) as a recovery mechanism.  
- Chaos automation code in Phase 9 (Phase 10).

---

## 3. Scope

### 3.1 In scope

- Incident classes and severities  
- Single-region DR (AZ, RDS, EKS, registry, secrets)  
- PITR restore orchestration overview  
- Relationship to rollbacks (P9-07)  
- Warm standby region design ops (cite P2-15)  
- Evidence preservation for durability incidents  
- Drill cadence  

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Backup schedules detail | [`09-backup.md`](./09-backup.md) |
| Day-2 multi-region traffic pin | [`11-multi-region-ops.md`](./11-multi-region-ops.md) |
| Compliance mapping | [`12-security-ops-compliance.md`](./12-security-ops-compliance.md) |

### 3.3 Acceptance criteria

- [ ] ACK RPO≈0 vs failover RPO minutes explicitly separated.  
- [ ] Redis non-SoR recovery language present.  
- [ ] RTO placeholders tabulated.  
- [ ] Drill cadence defined.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| DR-R01 | Document decision tree: rollback vs PITR vs region fail over | P0 | Ops |
| DR-R02 | Preserve ACK RPO≈0 semantics in home region always | P0 | MR-C1, NFR-02 |
| DR-R03 | Document failover RPO honesty (minutes / lag) | P0 | MR-C4 |
| DR-R04 | RDS Multi-AZ automatic failover runbook | P0 | P2-12/14 |
| DR-R05 | EKS node/AZ loss: reschedule pods; PDBs understood | P0 | P9-03 |
| DR-R06 | Secrets recoverable via SM; IRSA intact | P0 | P9-08 |
| DR-R07 | Digests redeployable from registry | P0 | P9-02/04 |
| DR-R08 | Quarterly restore game day | P0 | P9-09 |
| DR-R09 | Durability incident protocol linked | P0 | G-REL-2 / P9-05 |
| DR-R10 | Region pin metadata not hardcoded in images | P0 | P2-15 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| DR-NFR-01 | RDS Multi-AZ failover | Minutes typical AWS | Vendor |
| DR-NFR-02 | App rollback RTO | ≤ 15 min | P9-07 |
| DR-NFR-03 | Catastrophic single-region restore RTO | ≤ 4h placeholder | P2-12, MR-C6 |
| DR-NFR-04 | Active-passive region promote RTO | Placeholder hours — tune in P2-15 wave | P2-15 |
| DR-NFR-05 | Communication | Sev-1 update ≤ 15 min | Ops |

### 4.3 Decision ADR-P9-DR-01 — MVP DR stance

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Dual-region active-active MVP | Marketing | Complexity; ACK conflicts | **Reject** (P2-15) |
| B. **Single-region Multi-AZ + PITR + rollback**; design active-passive | Operable | Region risk residual | **Select MVP** |
| C. Cold backup only | Cheap | Long RTO | Insufficient |

### 4.4 Decision ADR-P9-DR-02 — When to PITR vs rollback

| Situation | Action |
|-----------|--------|
| Bad app digest; data intact | Rollback images (P9-07) |
| Bad migrate with limited blast | Forward-fix preferred; expand/contract |
| Logical delete / corruption in Postgres | PITR to new instance + cutover — Sev-1 |
| Redis flush | Rebuild leases from Postgres; no PITR of Redis as SoR |
| Whole region impairment | Active-passive promote (post-MVP) accepting MR-C4 |

---

## 5. Architecture

### 5.1 Recovery planes

```mermaid
flowchart TB
  subgraph Healthy["Healthy single region"]
    EKS[EKS Multi-AZ]
    RDS[(RDS Multi-AZ)]
    REDIS[(Redis Multi-AZ)]
    S3[(S3)]
    SM[Secrets Manager]
  end

  subgraph Recovery["Recovery options"]
    RB[App rollback]
    FAZ[AZ reschedule]
    FRDS[RDS AZ failover]
    PITR[PITR restore]
    PASS[Passive region promote]
  end

  EKS --> FAZ
  EKS --> RB
  RDS --> FRDS
  RDS --> PITR
  PASS -.->|post-MVP| EKS
```

### 5.2 Stateless recovery implication

Because `api`, `worker`, `scheduler`, `outbox-relay`, and `dashboard` are stateless, DR of compute is **redeploy digests + External Secrets/IRSA**. State recovery is almost entirely **Postgres + S3 objects**.

---

## 6. Folder Structure

```text
ops/dr/
  runbooks/
    az-loss.md
    rds-failover.md
    eks-control-plane.md
    pitr-restore.md
    registry-outage.md
    secrets-outage.md
    region-failover.md          # post-MVP
    durability-incident.md      # link from monitoring
  drills/
    checklist-quarterly.md
    evidence-pack.md
  comms/
    status-templates.md
infra/terraform/dr/             # Phase 12 — replica, routing hooks
```

---

## 7. Component Hierarchy

| Component | DR role |
|-----------|---------|
| RDS Multi-AZ | Automatic storage failover |
| PITR / snapshots | Logical recovery |
| S3 versioning | Object undelete |
| Redis | Ephemeral rebuild |
| EKS | Reschedule pods across AZs |
| ALB / DNS | Health-based target removal; future region flip |
| Secrets Manager | Secret durability; replica optional later |
| OCI registry | Cross-region replication optional |
| Synthetics | Detect outage; validate recovery |
| On-call + IC | Decision authority |

---

## 8. Data Flow

### 8.1 AZ impairment

```text
AZ-a nodes unhealthy
  → kubelet NotReady
  → pods reschedule to AZ-b/c (if capacity)
  → ALB stops unhealthy targets
  → RDS if in AZ-a fails over to standby
  → enqueue may blip; ACK path returns with Multi-AZ
  → watch G-REL-1 burn; declare Sev per duration
```

### 8.2 PITR catastrophic path

```text
Decide PITR needed
  → create restore instance to timestamp T
  → validate row counts / canary tenant
  → redirect apps via SM DATABASE_URL rotation / External Secrets refresh
  → restart deployables (roll)
  → synthetic enqueue
  → retire old instance after soak
  → postmortem
```

### 8.3 Region failover (design — P2-15)

```text
Declare region primary impaired
  → stop writers in primary if possible
  → promote Postgres replica in passive (accept lag RPO)
  → point DNS / pin table to passive
  → boot EKS workloads in passive from same digests
  → rebuild Redis
  → synthetics
  → communicate RPO honesty to customers
```

---

## 9. Sequence Diagrams

### 9.1 RDS Multi-AZ failover

```mermaid
sequenceDiagram
  participant API as api
  participant RDS as RDS primary
  participant STBY as RDS standby
  participant Syn as Synthetic
  participant OC as On-call

  Note over RDS: AZ failure
  RDS-->>STBY: promote
  API->>STBY: reconnect with retry
  Syn->>API: enqueue
  API->>STBY: sync commit
  API-->>Syn: ACK
  OC->>OC: verify burn + customer impact
```

### 9.2 Durability vs timeout ambiguity

```mermaid
sequenceDiagram
  participant SDK as Client SDK
  participant API as api
  participant PG as Postgres

  SDK->>API: enqueue
  API->>PG: COMMIT success
  Note over API,SDK: network drop before response
  API-->>SDK: timeout
  Note over SDK: may retry with idempotency key
  SDK->>API: enqueue same key
  API-->>SDK: same job_id ACK
```

DR runbooks must include idempotent client guidance — timeouts ≠ ACK loss.

---

## 10. Mermaid Diagrams

### 10.1 Severity vs failure domain

```mermaid
flowchart TD
  Pod[Single pod death] --> S3n[Usually no page]
  AZ[AZ loss] --> S2[Sev-2+]
  RDS[RDS failover] --> S2
  Corrupt[Logical corruption] --> S1[Sev-1]
  ACK[ACK loss confirmed] --> S1
  Region[Region down] --> S1
```

### 10.2 Choose recovery action

```mermaid
flowchart TD
  Start[Incident] --> Q1{Data corruption?}
  Q1 -->|No| Q2{Bad deploy?}
  Q2 -->|Yes| RB[Rollback P9-07]
  Q2 -->|No| Q3{Dependency blip?}
  Q3 -->|Yes| Wait[Wait Multi-AZ / vendor]
  Q3 -->|No| Inv[Investigate]
  Q1 -->|Yes| PITR[PITR path]
  Start --> Q4{Whole region?}
  Q4 -->|Yes| FO[Active-passive promote]
```

---

## 11. Database (ops DR)

| Topic | Rule |
|-------|------|
| SoR | Postgres only for jobs |
| Multi-AZ | MVP mandatory for prod |
| PITR window | ≥ product needs; independent of P3-10 TTL |
| Replica lag | Monitor if DR replica exists; lag = potential failover RPO |
| Redis | Rebuild empty; reclaim from Postgres |
| S3 | Versioning; cross-region replication optional for passive |
| Migrations | Record version before restore; incompatible restore forbidden |

Product retention GC deleting old jobs is **not** a DR tool and must not run against restored datasets without policy review.

---

## 12. Interfaces

| Interface | DR use |
|-----------|--------|
| `/healthz` `/readyz` | Detect dependency loss |
| Synthetics | External truth |
| SM / External Secrets | Rebind DATABASE_URL |
| DNS / ALB | Traffic shift |
| Deploy digests | Known-good compute |
| Status API / page | Customer trust |

---

## 13. API Design (health / ops)

No public “DR API.” Internal break-glass:

| Control | Rule |
|---------|------|
| Feature flags | Kill switches during partial outage |
| Maintenance mode | Optional reject non-critical reads — **never** silent ACK |
| Admin restore | Audited; dual control for PITR cutover |
| Health | May return degraded; clients retry |

---

## 14. Events

| Event | Consumer |
|-------|----------|
| `incident.declared` | Slack, status |
| `rds.failover` | On-call |
| `pitr.started/finished` | Audit |
| `region.promote` | Exec + customers |
| `durability.incident` | Sev-1 process |
| Deploy events | Correlate cause |

---

## 15. Security

| Control | Detail |
|---------|--------|
| Break-glass IAM | Time-bound; audited |
| Restore copies | Encrypted; access logged |
| Customer data | Minimize in incident channels |
| IRSA | Survives pod reschedule |
| Secrets | Never paste into Slack runbooks |

---

## 16. Performance

| Concern | Note |
|---------|------|
| Reconnect storms | Jittered backoff in clients/SDKs |
| Cold Redis | Temporary claim lag — scale workers carefully |
| PITR cutover | Expect elevated latency; communicate |
| Synthetics | Validate G-PERF-1 sample post-recovery |

---

## 17. Testing

| Drill | Cadence | Success |
|-------|---------|---------|
| RDS failover observe | Semi-annual | Enqueue recovers |
| PITR to staging | Quarterly | Data + synthetics green |
| AZ cordon simulation | Semi-annual | Pods reschedule |
| Registry outage tabletop | Annual | Mirror/plan works |
| Region failover tabletop | Before shipping passive | RPO honesty OK |
| Phase 10 chaos | Per plan | Cite this doc |

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Automated region promote | After manual drills succeed |
| Sync standby SKU | Only if product sells RPO≈0 cross-region |
| Customer DR dashboards | Enterprise |
| Game-day automation | Phase 10 |

---

## 19. Implementation Order

1. Finalize backup/PITR ([`09-backup.md`](./09-backup.md)).  
2. Write single-region runbooks (AZ, RDS, rollback).  
3. Wire synthetics + pages ([`05-monitoring.md`](./05-monitoring.md)).  
4. Quarterly PITR drill.  
5. Design passive hooks without enabling ([`11-multi-region-ops.md`](./11-multi-region-ops.md)).  
6. Tabletop region failover before any marketing claim.  
7. Phase 10 automate chaos validations.

---

## 20. Review Checklist

- [ ] ACK RPO≈0 vs MR-C4 failover RPO separated  
- [ ] P2-15 active-passive cited  
- [ ] Redis non-SoR recovery stated  
- [ ] Five deployables redeploy model clear  
- [ ] RTO placeholders present (≤1h failover / ≤4h PITR)  
- [ ] Drill cadence defined  
- [ ] Links to backup, rollback, monitoring, multi-region  
- [ ] Mermaid diagrams present  
- [ ] Decisions with alternatives  
- [ ] No secrets / no overclaim  
- [ ] G-REL-1/2 mapping to monitors documented  
- [ ] RACI and comms templates present  
- [ ] Game-day scorecard fields defined  
- [ ] Customer claim matrix (ADR-DR-002) approved  

---

## 21. Runbook summaries (normative outlines)

### 21.1 AZ loss

1. Confirm AZ impact in AWS health + node NotReady.  
2. Verify pending pods / capacity.  
3. Check RDS failover state.  
4. Watch enqueue SLIs + synthetics.  
5. Scale nodes if Pending.  
6. Comms if customer-visible > threshold.  
7. Post-incident: topologySpread review.

### 21.2 Bad deploy (non-corrupt)

1. Halt promotes.  
2. Execute P9-07 rollback to prior digests.  
3. Verify synthetics.  
4. Leave expand migrations in place if unused.

### 21.3 Suspected ACK loss

1. Sev-1.  
2. Freeze deploys + GC.  
3. Evidence pack (digests, WAL, traces).  
4. Classify timeout vs true loss.  
5. Repair; customer notification.  
6. Increment durability counter; review.

---

## 22. RPO/RTO claim matrix (copy-safe)

| Scenario | RPO | RTO placeholder | May say in marketing? |
|----------|-----|-----------------|------------------------|
| Normal ACK in home region | ≈ 0 | n/a | Yes (NFR-02) |
| RDS Multi-AZ failover | ≈ 0 (sync standby) | minutes | Careful — measure |
| PITR restore | up to PITR granularity | ≤ 4h target | Ops only |
| Async cross-region promote | minutes (lag) | hours placeholder | **Only with lag caveat** |
| Sync cross-region (future SKU) | ≈ 0 possible | TBD | Only if implemented |

---

## 23. Dependency on CI/CD digests

Recovery compute **must** use immutable digests from registry — never “build from main at incident time” ([`04-cicd.md`](./04-cicd.md)). Maintain a known-good digest list for last N prod promotes.

---

## 24. S3 and blob recovery

Jobs with externalized payloads need object presence. If S3 object missing but row exists:

1. Mark job failed/repairable.  
2. Attempt version restore.  
3. Never ACK new jobs pointing at missing blobs (P2-12 ordering).

Cross-region object replication is a prerequisite for passive region promote if payloads are externalized.

---



---

## 26. Comms templates (placeholders)

### Sev-1 investigating

> We are investigating elevated errors affecting job enqueue for some projects. Durable acknowledged jobs remain our priority. Next update within 15 minutes.

### Sev-1 identified (dependency)

> The issue is related to a dependency failover in our primary region. Enqueue may be intermittent. We are not rewriting durability guarantees; acknowledged jobs use our Postgres system of record.

### Failover caveat (post-MVP)

> We promoted a standby region. Some jobs enqueued in the final moments before promotion may be delayed or require reconciliation based on replication lag. This is distinct from our normal in-region acknowledge durability (RPO ≈ 0).

Never claim zero data loss across async promote.

---

## 27. Evidence pack checklist

- [ ] Timeline UTC  
- [ ] Digests per service  
- [ ] Migrate version  
- [ ] Grafana snapshots / Tempo trace IDs  
- [ ] RDS events  
- [ ] Synthetic results  
- [ ] Customer impact estimate  
- [ ] Decisions (rollback/PITR/wait)  
- [ ] Follow-ups  

---

## 28. Registry and CI dependency outages

If GitHub Actions or ECR is down:

| Need | Fallback |
|------|----------|
| New deploy | Defer unless Sev-1 requires rollback already mirrored |
| Rollback | Use digests already on nodes / secondary registry mirror |
| Build | Not required for recovery if digests exist |

Maintain at least one **pull-through / replicated** registry strategy before hard multi-region.

---

## 29. Secrets Manager regional considerations

MVP: SM in primary region. Passive region design must replicate or dual-write secrets **without** putting secret values in git. IRSA trust policies must exist in both accounts/regions before failover drills go live ([`08-secrets-certificates.md`](./08-secrets-certificates.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md)).

---

## 30. Relationship to monitoring pages

DR runbooks are targets of Sev-1 alerts in [`05-monitoring.md`](./05-monitoring.md). Every DR runbook header includes: severity, impact on ACK path, first 5 minutes actions, escalation to IC.




---



## 25. Severity model (DR-oriented)

| Sev | Definition | Examples | RPO concern |
|-----|------------|----------|-------------|
| **Sev-1** | Enqueue unavailable broadly OR suspected ACK data loss/corruption OR region down | Multi-AZ fail cascade; bad migrate corruption; region outage | Possible G-REL-2 |
| **Sev-2** | Major degradation; single dependency; elevated errors with workaround | Redis unstable; partial AZ; canary flapping | Usually none if Postgres healthy |
| **Sev-3** | Limited impact; backup drill fail; cert 14d warning | Single tenant bug; overdue drill | None |
| **Sev-4** | Cosmetic / process | Docs drift | None |

G-REL-1 error budget burn can escalate Sev-2→Sev-1 when availability crosses policy.

---

## 26. Roles & RACI (incident)

| Activity | On-call SRE | IC | Data owner | Eng manager | Comms |
|----------|-------------|----|------------|-------------|-------|
| Detect / page | R | C | I | I | I |
| Declare Sev | C | R | I | C | C |
| Choose playbook | R | A | C | C | I |
| Approve PITR time | C | A | R | C | I |
| Accept failover RPO | C | A | R | C | C |
| Status page | C | A | I | I | R |
| PIR | C | A | C | R | C |

R=Responsible, A=Accountable, C=Consulted, I=Informed.

---

## 27. Normative RPO/RTO tables (product-aligned)

### 27.1 Product & architecture claims

| ID | Scenario | RPO | RTO | Cite | Contracted in beta? |
|----|----------|-----|-----|------|---------------------|
| **P-ACK** | Acknowledged enqueue, home region, normal ops | **≈ 0** (sync commit) | N/A (prevention) | NFR-02, MR-C1, G-REL-2 | Promise intent; legal packaging later |
| **P-AVAIL** | Enqueue API availability | N/A | Error budget from **99.5% beta / 99.9% GA aspirational** | G-REL-1, NFR-03 | Measure; aspirational |
| **P-LAT** | Enqueue latency | N/A | p99 ≤200 ms aspirational; β ≤500 ms | NFR-01, G-PERF-1 | Guardrail |

### 27.2 Infrastructure DR targets (ops)

| ID | Scenario | RPO | RTO | Notes |
|----|----------|-----|-----|-------|
| **I-AZ-PG** | Postgres AZ failure (Multi-AZ) | ≈ 0 if sync standby | Minutes (managed failover) | MVP |
| **I-AZ-REDIS** | Redis AZ failure | Ephemeral leases lost | Minutes; rebuild semantics | Non-SoR |
| **I-EKS** | Node/AZ loss | 0 for SoR | Minutes; pod reschedule | Stateless apps |
| **I-PITR** | In-region catastrophic / corruption | Seconds–minutes to chosen T (WAL) | **≤ 4 h** placeholder | MR-C6; measure in drills |
| **I-PASSIVE** | Promote passive region | **Minutes (async lag)** | **≤ 1 h** placeholder | MR-C4, MR-C5; wave 1 |
| **I-RANSOM** | Backup vault restore | Snapshot age | Hours–day | Growth vault |

### 27.3 Decision — Customer claims (ADR-DR-002)

| Claim | Allowed MVP? | Allowed after T3 proven? |
|-------|--------------|--------------------------|
| “ACK’d jobs durable in region” | **Yes** (with Multi-AZ) | Yes |
| “Multi-region RPO≈0” | **No** | Only with sync product |
| “Failover < 1 hour” | **No** until game day meets MR-C5 | Yes if measured |
| Absolute “we never lose jobs” | Avoid; use G-REL-2 process language | Same |

---

## 28. Communications templates (outline)

### 28.1 Investigating

> We are investigating elevated errors affecting job enqueue in [region]. Durability of previously acknowledged jobs is [not believed impacted / under review]. Next update in 30 minutes.

### 28.2 Identified — availability

> Root cause identified as [deploy/dependency]. Mitigation [rollback/failover] in progress. ACK path durability model unchanged (Postgres SoR).

### 28.3 Identified — durability

> We are investigating a potential data issue affecting acknowledged jobs between [T1] and [T2]. We have paused writes and are restoring from point-in-time backups. We will contact affected accounts directly.

Never claim “no data loss” until verify checklist passes.

---

## 29. Mapping product SLOs → ops monitors

| Product metric | Monitor | Page? |
|----------------|---------|-------|
| G-REL-1 availability | Synthetic enqueue success + 5xx rate | Yes on burn |
| G-REL-2 durability | Manual declare + corruption detectors | Yes immediately |
| G-PERF-1 p99 | Latency histogram | Warn; page if coupled with errors |
| NFR-02 | Architecture invariant tests + no Redis SoR | Design-time + audit |
| MR-C4 lag | Replica lag gauge (wave 1) | Yes before DR ready claims |
| MR-C5/C6 RTO | Game-day measured | Process metric |

Wire alert ownership in [`05-monitoring.md`](./05-monitoring.md); this doc owns the **meaning** of RPO/RTO when those alerts fire.

---

## 30. Dependency outage matrix

| Dependency | Customer symptom | DR move | Notes |
|------------|------------------|---------|-------|
| Postgres primary | Enqueue fail closed | AZ failover / PITR | Sacred SoR |
| Redis | Claim/rate-limit degrade | Failover Redis; rebuild | Non-SoR |
| S3 | Large payload enqueue fail | Wait / version restore | Do not ACK without blob when required |
| EKS control plane | Deploy/scale impaired; running pods may work | Wait vendor; manual | |
| Secrets Manager | New pods fail start | Use last synced Secrets; fix SM | Doc 08 |
| DNS | Wrong/old targets | Manual record fix | Doc 11 |
| Stripe | Billing only | Not enqueue Sev-1 | |

---

## 31. Error budget & durability review

When G-REL-1 monthly budget is exhausted:

1. `PROMOTE_FREEZE` except Sev hotfixes ([`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md)).
2. Prioritize reliability work over features.
3. Brownout only if it never acknowledges without Postgres commit.

When ACK’d jobs may be missing or corrupted (G-REL-2):

1. Timeline of commits vs outage window.
2. Whether any ACK left the system before durable commit (bug class).
3. Idempotency client impact.
4. Corrective architecture ADR if needed.
5. Customer notification list.
6. Executive summary for trust report.

---

## 32. Game-day program (expanded)

| Game day | Frequency | Scope | Pass criteria |
|----------|-----------|-------|---------------|
| Pod / AZ kill | Quarterly | Staging or prod-like | Detection ≤5m; pods healthy; synthetic green |
| PITR restore | Quarterly | Isolated (backup doc) | Verify checklist; RTO recorded ≤4h target aspirational |
| Full Sev-1 enqueue tabletop | Semi-annual | All roles | Comms + RACI exercised |
| Passive failover | Before T3 claims; then semi-annual | Staging dual-region | RPO lag logged; RTO ≤1h placeholder or revised |
| Ransomware tabletop | Annual | Security + SRE | Vault path known |

Failed game day ⇒ **cannot** claim DR capability in external trust center.

Scorecard fields: detection, contain, recover, verify, communicate, PIR filed, no split-brain.

---

## 33. Architecture diagrams (DR)

```mermaid
flowchart TB
  subgraph Edge["Edge / DNS"]
    DNS[DNS / LB]
  end
  subgraph AZ1["AZ-a"]
    APIa[api]
    PGa[(Postgres primary)]
  end
  subgraph AZ2["AZ-b"]
    APIb[api]
    PGs[(Postgres standby)]
  end
  subgraph Future["Future region B"]
    PGp[(Async passive)]
  end
  DNS --> APIa & APIb
  APIa & APIb --> PGa
  PGa --> PGs
  PGa -.->|async MR-C4| PGp
```

```mermaid
flowchart TD
  Start[Incident] --> Q1{Data corruption / ACK loss?}
  Q1 -->|Yes| PIR[Fence + PITR / durability review]
  Q1 -->|No| Q2{Bad deploy?}
  Q2 -->|Yes| RB[Rollback P9-07]
  Q2 -->|No| Q3{Single AZ / node?}
  Q3 -->|Yes| AZ[Multi-AZ self-heal / reschedule]
  Q3 -->|No| Q4{Whole region down and passive ready?}
  Q4 -->|Yes| T3[T3 failover]
  Q4 -->|No| T2[T2 in-region restore or wait cloud]
```

```mermaid
sequenceDiagram
  participant OC as On-call
  participant A as Region A
  participant B as Region B passive
  participant DNS as DNS
  OC->>A: fence writes
  OC->>B: promote DB (async lag = RPO)
  OC->>B: empty Redis; boot api/worker
  OC->>DNS: cut traffic to B
  Note over OC,B: RTO target ≤1h MR-C5
```

---

## 34. Implementation order (DR evidence)

1. Finalize RPO/RTO tables with product sign-off against P0/P2-15.
2. Wire synthetic canary + Sev-1 pages ([`05-monitoring.md`](./05-monitoring.md)).
3. Multi-AZ validation game day.
4. PITR Sev-1 playbook + drill ([`09-backup.md`](./09-backup.md)).
5. Comms templates + deploy freeze switch.
6. Reserve `home_region` / no hardcode (MVP anti-corner — P2-15 / doc 11).
7. When second region exists: staging T3 failover game day before any customer claim.
8. Feed evidence into SOC2 hooks ([`12-security-ops-compliance.md`](./12-security-ops-compliance.md)).

Expand §20 checklist during final review to include RACI, comms templates, and Redis non-SoR recovery language if not already green.

---

## 35. References

- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)  
- [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md)  
- [`./09-backup.md`](./09-backup.md)  
- [`./07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md)  
- [`./05-monitoring.md`](./05-monitoring.md)  
- [`./11-multi-region-ops.md`](./11-multi-region-ops.md)  
- [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md)  
- [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md)  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md)  
- [`./12-security-ops-compliance.md`](./12-security-ops-compliance.md)  
