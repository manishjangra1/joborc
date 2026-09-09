# Backup — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P9-09` |
| **Phase** | 9 — DevOps |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | DevOps Architect / Data Platform |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md) (PITR, Redis ephemeral, RTO placeholder), [`../02-architecture/14-deployment-topology.md`](../02-architecture/14-deployment-topology.md), [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) (`JOBINN-P3-10` — product TTL ≠ backup), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) (NFR-02), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) (G-REL-2), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) (MR-C1, MR-C6) |
| **Blocks** | Restore drills; DR playbooks ([`10-disaster-recovery.md`](./10-disaster-recovery.md)) |
| **Related** | [`08-secrets-certificates.md`](./08-secrets-certificates.md), [`11-multi-region-ops.md`](./11-multi-region-ops.md) |
| **Quality bar** | Postgres PITR honesty · Redis non-SoR posture · S3 versioning · tested restores |

---

## 1. Purpose

This document defines Jobinn’s **backup posture**: what is backed up, how often, how restores are tested, and how backup retention relates to — and must not be confused with — **product retention** (`JOBINN-P3-10`) and **ACK durability** (NFR-02 / MR-C1 **RPO ≈ 0** in the home region via sync commit).

Normative storage citations (P2-12 §15):

| Store | Backup posture |
|-------|----------------|
| **Postgres** | Continuous **PITR** (e.g. 7–35 day window configurable) |
| **Redis** | AOF/RDB optional; **treat as ephemeral**; rebuild from Postgres |
| **S3** | Versioning / replication optional; SSE on |
| Product TTL | Separate clock — jobs ≥7 days MVP product history |

**Documentation only** — policies and test cadence. No RDS console screenshots with account IDs; no credential material.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| BK-G1 | Postgres PITR enabled prod + staging | Restore-to-time proven in drill |
| BK-G2 | Redis never treated as durable job SoR in backups | Runbooks say “rebuild leases” |
| BK-G3 | S3 versioning protects payload objects from delete oops | Undelete path documented |
| BK-G4 | Backup ≠ product retention clarity | Engineers cite P3-10 RD-NFR-02 |
| BK-G5 | Test cadence prevents “untested backup” risk | Quarterly restore game day |
| BK-G6 | Align RTO placeholders with P0/P2 | ≤4h single-region catastrophic restore target |

### 2.1 Non-goals

- Claiming cross-region failover RPO≈0 via async replica (forbidden honesty — MR-C4).
- Using backups as customer time-travel product feature in MVP.
- Backing up local developer Compose volumes as platform DR.
- Equating Free plan 7-day history with RDS PITR window length.

---

## 3. Scope

### 3.1 In scope

- Postgres automated backups + WAL/PITR
- Redis AOF/RDB posture and rebuild
- S3 versioning, MFA-delete optional, orphan GC interaction
- Backup encryption and access (IRSA patterns)
- Restore test environments and cadence
- Retention windows for **infra** backups
- Failure modes and escalation to DR

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Regional failover orchestration | [`10-disaster-recovery.md`](./10-disaster-recovery.md) |
| GDPR erasure vs backup residual copies | P3-10 + legal disclosure; ops note below |
| Warehouse/analytics snapshots | Later |

### 3.3 Acceptance criteria

- [ ] PITR window and RTO targets tabulated vs SLOs.
- [ ] Redis explicitly non-SoR for backup planning.
- [ ] S3 versioning decision recorded.
- [ ] Restore test cadence and success criteria defined.
- [ ] Product vs infra retention separation mandatory language present.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| BK-R01 | Prod Postgres continuous PITR enabled | P0 | P2-12 ST-NFR-05 |
| BK-R02 | Staging Postgres backups enabled (shorter window OK) | P0 | P2-14 staging mirrors |
| BK-R03 | Document Redis rebuild from Postgres after cold start | P0 | P2-12 |
| BK-R04 | S3 versioning on payload buckets prod | P0 | This ADR |
| BK-R05 | Quarterly restore test to isolated instance | P0 | Ops maturity |
| BK-R06 | Backup access audited; least privilege IRSA | P0 | P1-10 / P2-14 |
| BK-R07 | Runbook distinguishes snapshot restore vs PITR | P0 | DR readiness |
| BK-R08 | Legal hold / erasure notes for backup residual | P1 | P3-10 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| BK-NFR-01 | ACK path RPO | ≈ 0 home region (sync commit) — **not** backup RPO | NFR-02, MR-C1 |
| BK-NFR-02 | Infra backup RPO (PITR) | Seconds–minutes (WAL) for Postgres | P2-12 |
| BK-NFR-03 | Catastrophic restore RTO | ≤ 4 hours placeholder | MR-C6, P2-12 |
| BK-NFR-04 | PITR retention window | **35 days** prod aspirational; **7 days** minimum MVP | Configurable |
| BK-NFR-05 | Restore drill RTO measurement | Record actual vs target | Game days |

### 4.3 Decision — Postgres backup vehicle (ADR-BK-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Manual pg_dump cron only | Simple | Large RPO; miss WAL | **Reject as sole** |
| B. **Managed RDS/Aurora automated backup + PITR** | Matches topology; low ops | Vendor coupling | **Select** |
| C. Continuous WAL to S3 self-managed | Portable | Ops heavy | **Defer** escape hatch |
| D. Logical dump every hour + PITR | Extra safety | Cost/complexity | Optional complement later |

### 4.4 Decision — Redis persistence (ADR-BK-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Redis as backup SoR for jobs | Fast restore of “queue” | Violates durability architecture | **Reject** |
| B. **AOF/RDB enabled for faster warm cache; still ephemeral semantics** | Quicker lease recovery maybe | False confidence risk | **Select cautious**: enable Multi-AZ failover; **do not** plan job restore from Redis |
| C. No persistence; pure ephemeral | Honest | Longer cold claim rebuild | Acceptable alternate |

**Normative statement:** Job ACK durability never depends on Redis AOF. After Redis loss: leases expire/rebuild; jobs remain in Postgres; workers reclaim per product rules.

### 4.5 Decision — S3 versioning (ADR-BK-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. No versioning | Cheap | Accidental delete permanent | **Reject** prod payloads |
| B. **Versioning on** | Undelete; ransomware partial resist | Storage cost; GC complexity | **Select** prod |
| C. Cross-region replication always | DR | Residency / cost | Optional; consent for multi-region wave |

Orphan GC (P3-10 / P2-12) must delete **specific versions** intentionally; lifecycle rules documented so GC ≠ silent history wipe without policy.

---

## 5. Architecture

### 5.1 Backup domains

```mermaid
flowchart TB
  subgraph Durable["Durable plane"]
    PG[(Postgres SoR)]
    S3[(S3 payloads)]
    PITR[WAL + automated backups]
    VER[S3 versions]
    PG --> PITR
    S3 --> VER
  end

  subgraph Ephemeral["Ephemeral plane"]
    RD[(Redis leases)]
    AOF[AOF/RDB optional]
    RD --> AOF
  end

  subgraph Product["Product retention — separate"]
    TTL[P3-10 job TTL ≥7d]
  end

  TTL -.->|must not configure| PITR
```

### 5.2 What a “backup” restores

| Asset | Restored from | Not restored from |
|-------|---------------|-------------------|
| Job rows / attempts / outbox | Postgres PITR/snapshot | Redis |
| Inline payloads | Postgres | — |
| Blob payloads | S3 version / replica | Postgres TOAST if by ref |
| Lease locks | **Rebuilt** empty | Redis AOF (ignore as truth) |
| API key hashes | Postgres | — |
| Platform secrets | Secrets Manager versions — **not** DB backup | See secrets doc |

---

## 6. Folder Structure

```text
infra/
  terraform/
    modules/rds_pitr/
    modules/s3_payload/
  runbooks/
    restore-postgres-pitr.md
    restore-s3-object-version.md
    redis-cold-start.md
  scripts/                     # Phase 12 — restore drill harness
    restore-drill/
ops/
  backup-calendar.md           # cadence tracker
```

---

## 7. Component Hierarchy

| Component | Responsibility |
|-----------|----------------|
| **RDS automated backup** | Daily snapshots + PITR WAL retention |
| **PITR restore target** | Isolated instance/cluster for drills and Sev-1 |
| **S3 versioning + lifecycle** | Retain noncurrent versions N days |
| **Redis** | Multi-AZ; optional AOF; rebuild playbook |
| **Backup IRSA role** | Read backups; deny app roles from delete backups |
| **Restore drill harness** | Periodic validation |
| **Monitoring** | Backup failure alarms; WAL lag; S3 replication lag |

---

## 8. Data Flow

### 8.1 Continuous protect

```text
Postgres primary (Multi-AZ)
  → synchronous ACK commit (NFR-02)
  → WAL shipped to managed storage continuously
  → automated snapshot window daily
S3 PutObject
  → version id created
  → SSE-S3 or SSE-KMS
Redis
  → Multi-AZ failover
  → AOF/RDB best-effort only
```

### 8.2 Restore drill flow

```text
Schedule drill
  → snapshot or PITR to time T in isolated VPC/account slice
  → migrate app config to drill DSN (not prod DNS)
  → run synthetic verify queries + enqueue smoke against drill
  → record RTO; destroy drill resources
  → never leave drill cluster routable on prod hostname
```

---

## 9. Sequence Diagrams

### 9.1 PITR restore (Sev-1 data loss)

```mermaid
sequenceDiagram
  participant OC as On-call
  participant RDS as RDS/Aurora
  participant New as Restored instance
  participant App as api/worker
  participant SYN as Synthetic

  OC->>RDS: choose restore time T
  RDS->>New: create from PITR
  OC->>OC: fence prod writers if corruption ongoing
  OC->>App: point to New via config/Secret rotate
  OC->>SYN: verify enqueue ACK + readback
  Note over OC: RTO clock stops when ACK path healthy
```

### 9.2 Redis cold start

```mermaid
sequenceDiagram
  participant RD as Redis
  participant WRK as workers
  participant PG as Postgres

  Note over RD: flush or new empty node
  WRK->>PG: load claimable jobs
  WRK->>RD: recreate leases with new fence tokens
  Note over WRK: in-flight attempts may retry per product rules
```

### 9.3 S3 delete undelete

```mermaid
sequenceDiagram
  participant OC as On-call
  participant S3 as S3 versioning
  participant API as api

  OC->>S3: list object versions
  OC->>S3: delete delete-marker / restore version
  API->>S3: GetObject succeeds
```

---

## 10. Mermaid Diagrams

### 10.1 RPO conceptual split

```mermaid
flowchart LR
  Enq[Enqueue request] --> Commit[Postgres sync commit]
  Commit --> ACK[ACK to client]
  ACK --> RPO0[Product RPO ≈ 0]
  Commit --> WAL[WAL archive]
  WAL --> BakRPO[Backup RPO seconds]
```

### 10.2 Retention clocks

```mermaid
gantt
  title Clocks must not be equated
  dateFormat X
  axisFormat %s
  section Product
  Job history TTL 7d           :0,7
  section Infra
  PITR window 35d              :0,35
  S3 noncurrent versions 30d   :0,30
```

---

## 11. Database

| Setting (logical) | Prod MVP guidance |
|-------------------|-------------------|
| Multi-AZ | Required (P2-14) |
| Automated backup retention | ≥ 7 days; target 35 |
| PITR | On |
| Encryption at rest | On (KMS) |
| Copy snapshots to vault account | Recommended Growth |
| Logical dumps | Optional weekly to S3 for portability drill |

**Interaction with P3-10:** Retention workers hard-delete terminal jobs after TTL. PITR may still contain deleted rows until WAL ages out — **disclose** in trust/privacy docs; erasure SLAs must mention backup residual windows (legal). Ops must not “fix” GDPR by claiming PITR is instantly clean.

---

## 12. Interfaces

### 12.1 BackupPolicy (config)

```text
BackupPolicy
  postgres:
    pitrDays: number          # e.g. 35
    snapshotHourUTC: number
    restoreRtoHoursTarget: 4
  redis:
    persistence: aof | rdb | none
    treatAsSoR: false         # MUST remain false
  s3:
    versioning: true
    noncurrentDays: number    # e.g. 30
    mfaDelete: boolean        # optional prod harden
  drills:
    cadenceDays: 90
    lastSuccessAt: timestamp
```

### 12.2 RestoreVerify checklist interface

| Check | Pass criteria |
|-------|---------------|
| Row counts sanity | Sample projects readable |
| Enqueue synthetic | ACK returns; row durable |
| Blob get | payload_ref resolvable |
| Auth | API key verify works |
| Outbox | No mass republish storm without gate |

---

## 13. API Design

No customer “restore my project from PITR” API in MVP. Enterprise may later offer export; not backup browser.

Internal ops: ticketing + runbook only; all restores audited.

---

## 14. Events

| Event | When |
|-------|------|
| `backup.failed` | Managed backup job fail — page |
| `backup.pitr_lag_high` | WAL archive delay |
| `restore.started` / `restore.completed` | Sev-1 or drill |
| `restore.drill_failed` | Cadence miss / verify fail |
| `s3.version_purge` | Lifecycle — metrics only |

---

## 15. Security

| Control | Rule |
|---------|------|
| Encryption | Backup encrypted with KMS; separate from app key optional |
| Access | App IRSA cannot `rds:DeleteDB*` or wipe S3 all versions |
| Restore isolation | Drill in non-prod routing |
| Secrets | DB passwords rotated if snapshot shared outside prod boundary |
| Evidence | CloudTrail + ticket link for SOC2 (doc 12) |

---

## 16. Performance

| Concern | Guidance |
|---------|----------|
| PITR restore time | Dominates RTO — size capacity; don’t under-provision restore instance |
| Snapshot during peak | Prefer automated off-peak; monitor I/O credit |
| S3 list versions | Expensive — prefer key-known undelete |
| Retention deletes + PITR | Retention is product; doesn’t shrink PITR immediately |

Enqueue path must not wait on backup agents.

---

## 17. Testing

### 17.1 Cadence

| Drill | Frequency | Environment | Success |
|-------|-----------|-------------|---------|
| Postgres snapshot restore | **Quarterly** | Isolated | Verify checklist green; RTO recorded |
| Postgres PITR to time T | **Semi-annual** or after major schema | Isolated | Row state matches expectation at T |
| S3 version undelete | **Quarterly** | Staging bucket | Object readable |
| Redis cold start | **Quarterly** | Staging | Claims resume from Postgres |
| Backup alarm pipe | **Monthly** | Staging | `backup.failed` pages |

### 17.2 Definition of Done for a drill

- [ ] Started from runbook without tribal knowledge
- [ ] Measured wall-clock RTO
- [ ] No prod DNS flipped accidentally
- [ ] Findings filed; backup policy updated if gaps
- [ ] Evidence stored for compliance hooks

---

## 18. Future Expansion

| Item | Notes |
|------|-------|
| Cross-account backup vault | Ransomware resilience |
| Continuous object replication | Multi-region wave with residency rules |
| Customer export API | Enterprise |
| Point-in-time **product** timeline UI | Not backup — separate feature if ever |

---

## 19. Implementation Order

1. Enable RDS automated backups + PITR on staging; then prod.
2. Alarms on backup failures / storage.
3. S3 versioning + lifecycle on payload buckets.
4. Redis Multi-AZ; document cold-start (ignore AOF as SoR).
5. Write restore runbooks; execute first staging drill.
6. Schedule quarterly calendar + ownership.
7. Copy critical snapshots to vault account (Growth).
8. Feed measured RTO into DR doc tables.

---

## 20. Review Checklist

- [ ] Purpose separates ACK RPO≈0 from backup RPO
- [ ] P3-10 product retention ≠ PITR stated
- [ ] Postgres PITR selected with tradeoffs
- [ ] Redis non-SoR / rebuild normative
- [ ] S3 versioning selected for prod payloads
- [ ] RTO ≤4h placeholder aligned to MR-C6 / P2-12
- [ ] Quarterly restore cadence defined
- [ ] Mermaid diagrams for domains and RPO split
- [ ] Security: least privilege, encryption, audit events
- [ ] GDPR residual backup note present
- [ ] No secrets or account identifiers
- [ ] Cross-links to DR and secrets docs
- [ ] Decisions include alternatives and rationale
- [ ] Implementation order actionable

---

## 21. Runbook summaries

### 21.1 When to PITR vs when to rollback app

| Symptom | Prefer |
|---------|--------|
| Bad deploy, data intact | App rollback ([`07-rollbacks-progressive-delivery.md`](./07-rollbacks-progressive-delivery.md)) |
| Accidental DROP / bad migration writes | PITR to before event; Sev-1 |
| Single object deleted | S3 version restore |
| Redis flush | Cold-start rebuild — **not** PITR |

### 21.2 Redis cold-start steps

1. Confirm Postgres healthy (SoR).
2. Provision empty Redis or failover to blank.
3. Rolling restart workers/api claim paths.
4. Expect transient claim errors; clients/workers retry.
5. Confirm lease metrics recover; no job row loss (G-REL-2).

### 21.3 Missed drill escalation

If quarterly drill missed or failed twice: treat as **reliability risk** equal to missing Sev-1 rehearsal; block “DR ready” claims in sales/trust until green.

---

## 22. Postgres PITR parameter guidance

These are **policy targets** for implementers — not a dump of AWS console clicks with account IDs.

| Parameter class | Staging | Prod MVP | Notes |
|-----------------|---------|----------|-------|
| Automated backup retention (days) | 7 | 7–35 (target 35) | Align cost vs residual GDPR window disclosure |
| PITR | On | On | Non-negotiable |
| Multi-AZ | Preferred | **Required** | P2-14 durability |
| Backup window | Off-peak UTC | Off-peak | Avoid enqueue peak |
| Maintenance window | Documented | Documented | Separate from backup window when possible |
| Encryption | On | On + CMK | Doc 08 / 12 |
| Deletion protection | On | **On** | Prevent accidental cluster delete |
| Copy tags to snapshots | On | On | Cost/ownership |

**Decision — Aurora vs RDS Postgres (ADR-BK-004)**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. RDS Postgres Multi-AZ | Simple mental model | Failover nuances | **Viable** |
| B. Aurora Postgres | Fast storage failover; backtrack options | Cost; engine quirks | **Viable** — pick in infra implement prompts |
| C. Self-managed PG on EKS | Portable | Ops nightmare for PITR | **Reject** MVP |

Either A or B satisfies this backup doc if PITR + Multi-AZ + encryption hold. Record the choice in Phase 12 prompts; do not fork application SQL dialects.

---

## 23. S3 backup & versioning detail

### 23.1 Bucket classes

| Bucket | Versioning | Lifecycle | Notes |
|--------|------------|-----------|-------|
| Payload objects | **On** | Noncurrent expire e.g. 30d | Orphan GC must be version-aware |
| Logs / OTel archive | Optional | Hot→warm | Not job SoR |
| Backup exports (pg_dump) | On | Longer | Vault account preferred |
| Terraform state (if any) | On + lock | — | Separate from payloads |

### 23.2 Interaction with product blob GC

P3-10 / P2-12 orphan GC deletes objects after grace. With versioning:

1. Delete creates a delete marker (object “gone” to GetObject).
2. Noncurrent versions remain until lifecycle.
3. Legal hold / investigation may require suspending lifecycle on prefix — ticketed.

Undelete runbook: remove delete marker or copy prior version to current.

### 23.3 Cross-region replication

Deferred to multi-region wave with **residency consent**. Blind CRR of all payloads may violate Enterprise residency promises (P2-15). MVP: single-region bucket.

---

## 24. Redis posture deep dive

### 24.1 What Redis holds

Leases, rate-limit counters, optional caches — per P2-12. None of these are ACK durability.

### 24.2 Persistence modes

| Mode | Effect | Jobinn stance |
|------|--------|---------------|
| AOF always | Better crash recovery of keys | Optional; still non-SoR |
| RDB snapshots | Point-in-time key dump | Optional |
| None | Empty after cold start | Acceptable if rebuild playbook strong |
| Multi-AZ / Auto-failover | AZ resilience | **Required** prod |

### 24.3 Backup of Redis?

Taking Redis snapshots into S3 is optional for **faster warm cache**, never for G-REL-2 recovery proof. Any dashboard that says “Redis backup RPO” must label **ephemeral coordination only**.

### 24.4 Split-brain after restore

If an old Redis snapshot is restored accidentally onto a live system, fence tokens may collide with Postgres intent. Prefer **empty Redis** + rebuild over restoring stale AOF after Postgres PITR.

---

## 25. Backup vs product retention — worked scenarios

| Scenario | Product TTL (P3-10) | PITR window | Customer expectation |
|----------|---------------------|-------------|----------------------|
| Free plan job history 7d | Hard-delete after terminal+7d | May still exist in WAL 35d | History UI empty; privacy residual disclosed |
| Enterprise 90d history | Entitlement longer TTL | Still independent | Ops backup ≠ SKU |
| GDPR erasure | Erasure playbook on live + disclose backup residual | Ages out with PITR | Legal text owns promise |
| Accidental delete yesterday | Product cannot undelete after hard TTL | PITR **can** restore platform | Sev process; not self-serve |

Storage service ADR-STO-005 already selected “PITR is ops DR.” This backup doc is the ops realization.

---

## 26. Monitoring & alarms (backup)

| Alarm | Severity | Action |
|-------|----------|--------|
| Automated backup failed | Sev-2 | Ticket + vendor status |
| PITR / WAL archival lag high | Sev-2/1 if growing | Page if exceeds threshold |
| Snapshot storage quota | Sev-3 | Expand / expire |
| S3 version lifecycle misconfig | Sev-3 | Fix TF |
| Drill overdue > cadence+14d | Sev-3 reliability debt | Schedule immediately |
| Deletion protection disabled | Sev-1 | Re-enable; access review |

---

## 27. Capacity & cost notes

PITR window length and S3 noncurrent versions dominate backup cost. Prefer:

1. Right-size windows to compliance + residual disclosure needs.
2. Compress logical dump complements.
3. Do not keep unbounded versions “just in case.”
4. Separate vault account copies for ransomware — fewer, immutable.

Cost must not drive Redis-as-SoR shortcuts or disabling Multi-AZ.

---

## 28. Operator verify checklist after any restore

After PITR, snapshot restore, or S3 undelete:

1. `/readyz` green on api, worker, scheduler, outbox-relay.
2. Synthetic enqueue → claim → complete succeeds.
3. Sample `SELECT` of known project jobs matches expectations at restore time T.
4. Blob `GetObject` for a known `payload_ref` succeeds (or job correctly failed closed).
5. Outbox lag not exploding from mass republish — gate relay if needed.
6. Auth/API key verify works (pepper/SM intact).
7. Record wall-clock RTO in drill/incident log.
8. Rotate DB credentials if restore endpoint was shared outside prod boundary.

This checklist is shared with [`10-disaster-recovery.md`](./10-disaster-recovery.md) Sev-1 durability recoveries.

---

## 29. References

- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md) §15 backup  
- [`../03-database/10-retention-deletion-policies.md`](../03-database/10-retention-deletion-policies.md) RD-NFR-02  
- [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) NFR-02  
- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) MR-C1, MR-C4, MR-C6  
- [`10-disaster-recovery.md`](./10-disaster-recovery.md)  
- [`08-secrets-certificates.md`](./08-secrets-certificates.md)  
- [`05-monitoring.md`](./05-monitoring.md)  
