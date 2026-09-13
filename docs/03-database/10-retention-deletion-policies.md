# Retention & Deletion Policies — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-10` |
| **Phase** | 3 — Database Design |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Data Architect / Security Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`09-indexes-constraints-partitions.md`](./09-indexes-constraints-partitions.md), [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) |
| **Blocks** | Phase 4 retention/GC workers; Phase 8 backup vs product retention clarity; Phase 11 DSAR tooling |
| **Related** | [`08-audit-events-schema.md`](./08-audit-events-schema.md), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) |
| **Quality bar** | Stripe deletion honesty · Supabase tenancy · GDPR playbook clarity without fake “compliance complete” claims |

---

## 1. Purpose

This document defines **how long JobOrc keeps data**, **how it is deleted**, and **how erasure / legal hold interact with schema** — for jobs, attempts, outbox, audit, and object-store blobs.

It aligns product retention (NFR-10: **≥ 7 days MVP**) with storage architecture (`JOB_HISTORY_RETENTION_DAYS`, `BLOB_GC_GRACE_HOURS` in [`12-storage-architecture.md`](../02-architecture/12-storage-architecture.md)) and enterprise extension points ([`11-enterprise-scope.md`](../00-product/11-enterprise-scope.md)) without promising SOC2/GDPR certification from schema alone.

**Documentation only** — policies and playbooks; no worker implementation code.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RD-G1 | Default TTLs cover every durable store class | Matrix approved for jobs, attempts, audit, outbox, blobs |
| RD-G2 | Soft vs hard delete chosen per entity with tradeoffs | No ambiguous “deleted” rows without policy |
| RD-G3 | GDPR erasure playbook is schema-operable | Step list maps to tables/columns/blob keys |
| RD-G4 | Legal hold stub exists without blocking MVP | `legal_hold` flag / table reserved |
| RD-G5 | Orphan blob GC is mandatory, not best-effort | Grace + sweep defined (P2-12 ordering rule) |
| RD-G6 | Enterprise longer retention is entitlement-ready | Config + plan SKU hooks, not hardcoded 7 |

### 2.1 Non-goals

- Shipping customer self-serve retention UI in MVP (Growth / Enterprise E2).
- Declaring JobOrc “GDPR certified” (program lives in Phase 11 / legal).
- PITR backup window == product retention (explicitly different — P2-12 §16).
- Multi-region dual-delete protocols in MVP (single-region; pin later — P2-15).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| TTL defaults | Job history, attempts, outbox completed, audit, blobs |
| Delete styles | Soft delete vs hard delete per aggregate |
| Cascades | FK-aligned teardown vs app-level ordered deletes |
| Blob GC | Orphans after failed TX; GC after job hard delete |
| GDPR / DSAR | Schema-level erasure & export stubs |
| Legal hold | Stub columns / tables for Enterprise |
| Multi-region | Delete runs in **home region** SoR only |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Warehouse anonymization | Phase 8+ analytics |
| Email provider deletion | Auth vendor DPA |
| Backup media shredding SLAs | Phase 8 / 9 runbooks |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| RD-R01 | Default job history retention ≥ **7 days** from terminal time or created_at policy (document choice) | P0 | NFR-10 |
| RD-R02 | Blobs deleted with jobs + orphan grace sweep | P0 | ST-R08, P2-12 |
| RD-R03 | Completed outbox rows TTL-purged after relay success | P0 | Outbox lag / table bloat |
| RD-R04 | Soft-deleted tenancy rows remain query-blocked for APIs | P0 | NFR-07 |
| RD-R05 | Erasure playbook covers PII in identity + job payloads + audit redaction | P0 | Enterprise GDPR alignment |
| RD-R06 | Legal hold prevents retention hard-delete when set | P1 | Enterprise stub |
| RD-R07 | Retention worker is idempotent and tenant-scoped batches | P0 | Ops safety |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| RD-NFR-01 | Retention batches must not jeopardize enqueue p99 | Throttle; off peak; small batches | NFR-01 |
| RD-NFR-02 | Product retention ≠ backup retention | Docs state both | P2-12 §16 |
| RD-NFR-03 | Configurable retention per org/project (entitlement) | Config knobs; MVP single default OK | Enterprise E2 |

### 4.3 Decision — Soft delete vs hard delete (ADR)

| Entity | Soft delete? | Hard delete? | Decision |
|--------|--------------|--------------|----------|
| Organization / Project / Environment | **Yes** (`deleted_at`) | Later via erasure / teardown playbook | Soft first |
| Users / memberships | **Yes** | Hard after grace / erasure | Soft first |
| API keys | Revoke flag + `revoked_at`; optional hard after grace | Secrets never recoverable | Soft revoke; hard purge optional |
| Jobs / attempts | **No soft** for MVP history | **Hard** after TTL | Hard (volume) |
| Outbox completed | No | **Hard** after short TTL | Hard |
| Audit events | No soft for “undo” | TTL hard delete **or** redact-in-place on erasure | Immutable-ish until TTL/erasure |
| Blobs | N/A | **Hard** delete object | Hard + versioning optional |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Soft-delete all jobs | Easy “recycle bin” | Table bloat destroys claim indexes story | **Reject** |
| Hard-delete orgs immediately | Clean | Undoes billing/audit accidentally | **Reject** |
| Hybrid (above) | Matches tenancy vs high-churn history | Two mental models | **Select** |

---

## 5. Architecture

### 5.1 Retention domains

```mermaid
flowchart TB
  subgraph Product["Product retention"]
    J[jobs + attempts]
    B[blobs]
    O[outbox completed]
  end
  subgraph Governance["Governance retention"]
    A[audit_events]
    L[legal_hold]
  end
  subgraph Infra["Infra backup — separate"]
    PITR[Postgres PITR window]
  end
  J --> B
  L -.->|blocks| J
  L -.->|blocks| A
```

### 5.2 Clock & anchor fields

| Data class | Retention anchor | Default TTL (MVP) |
|------------|------------------|-------------------|
| Jobs | `created_at` **or** `terminal_at` (see ADR below) | **7 days** |
| Job attempts | Follow parent job (CASCADE hard delete) | With job |
| Outbox completed | `published_at` | **3 days** (ops; not customer-facing) |
| Outbox unpublished | No TTL — must publish or dead-letter | Alert, don’t purge |
| Audit events | `created_at` | **90 days** MVP default (enterprise SKUs longer) |
| Blobs | Job deletion time + grace if orphan | With job; orphan grace **24h** |
| Soft-deleted projects | `deleted_at` | **30 days** then hard teardown eligible |
| Legal hold | Flag timestamp | Indefinite until cleared |

### 5.3 Decision — Job retention anchor (ADR)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. TTL from `created_at` | Simple; matches partition bounds | Long-running job could be deleted while still active — **must exclude non-terminal** | Viable if `WHERE status IN terminal AND created_at < cutoff` |
| B. TTL from `terminal_at` | Fair to long jobs | Needs reliable terminal timestamp; partition by created_at less aligned | **Select for product fairness** |
| C. TTL from last attempt | Complex | Ambiguous cancel paths | Reject |

**Selected:** Purge jobs where `status ∈ terminal` AND `terminal_at < now() - interval 'N days'`. Non-terminal jobs are **never** retention-deleted (only explicit cancel + later terminal, or operator incident playbook).

`terminal_at` set on transition to `succeeded` | `failed` | `canceled`.

### 5.4 Multi-region

Deletes execute against the project’s **home region** Postgres + regional bucket ([`15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)). MVP: one region. Do not design a global GC that assumes a single connection string in domain code.

---

## 6. Folder Structure

```text
packages/
  application-jobs/
    ports/retention-policy.ts      # resolve TTL for tenant
    ports/blob-gc.ts
  application-identity/
    ports/erasure-playbook.ts      # orchestration port
  infra-jobs-postgres/
    retention-queries.ts           # batched deletes matching P3-09 indexes
  infra-jobs-s3/
    blob-gc.ts
  db-migrations/
    … legal_hold + deleted_at columns …
apps/
  worker/                          # or dedicated retention deployable later
    retention-runner role          # cron tick; may share worker binary
```

MVP may run retention as a **scheduled role** inside `worker` / `scheduler` (P2-14) rather than a new deployable.

---

## 7. Component Hierarchy

| Component | Responsibility |
|-----------|----------------|
| `RetentionPolicyResolver` | Default TTL + entitlement overrides |
| `JobHistoryPurger` | Batched hard delete of terminal jobs + attempts |
| `OutboxPurger` | Delete completed outbox rows |
| `AuditPurger` / `AuditRedactor` | TTL delete or erasure redaction |
| `BlobGc` | Delete by key; list orphan markers |
| `ErasureOrchestrator` | GDPR playbook sequencing |
| `LegalHoldGuard` | Skip purge when hold active |

---

## 8. Data Flow

### 8.1 Nightly / continuous retention

```text
tick
  → load eligible orgs (not on legal hold)
  → for each tenant batch:
      SELECT job ids WHERE terminal_at < cutoff LIMIT N
      → delete attempts (CASCADE or explicit)
      → enqueue blob GC for payload_ref keys
      → DELETE jobs
      → emit audit `retention.jobs_purged` (counts only)
  → purge outbox completed
  → purge audit by TTL (if no hold)
```

### 8.2 Orphan blob GC

```text
blob put succeeds, Postgres commit fails
  → blob key exists without job row
  → after BLOB_GC_GRACE_HOURS:
      if no job references key → delete object
```

Ordering rule from P2-12 remains: prefer **upload blob → commit row**; GC heals the failure case.

---

## 9. Sequence / Mermaid

### 9.1 Job hard delete + blob GC

```mermaid
sequenceDiagram
  participant R as RetentionRunner
  participant PG as Postgres
  participant S3 as BlobStore
  participant Aud as audit_events

  R->>PG: SELECT terminal jobs past TTL (no legal_hold)
  PG-->>R: job_id, payload_ref[]
  R->>PG: BEGIN; DELETE attempts; DELETE jobs; COMMIT
  R->>S3: delete(payload_ref) best-effort
  R->>Aud: retention.jobs_purged {count, org}
  Note over S3: failures re-queued to GC table
```

### 9.2 GDPR erasure (schema-level)

```mermaid
sequenceDiagram
  participant Ops as ErasureOrchestrator
  participant ID as identity tables
  participant Jobs as jobs/blobs
  participant Aud as audit

  Ops->>ID: verify request + authz
  Ops->>Jobs: redact/delete payloads for subject
  Ops->>ID: anonymize user; soft-delete memberships
  Ops->>Aud: redact actor PII; keep action skeleton
  Ops->>Aud: record erasure.completed
```

---

## 10. Database

### 10.1 TTL matrix (MVP defaults)

| Store / table | TTL | Action | Config key |
|---------------|-----|--------|------------|
| `jobs` (+ attempts) | **7 days** after `terminal_at` | Hard delete | `JOB_HISTORY_RETENTION_DAYS` |
| `outbox_messages` completed | **3 days** after `published_at` | Hard delete | `OUTBOX_COMPLETED_RETENTION_DAYS` |
| `outbox_messages` unpublished | None | Operate / DLQ | — |
| `audit_events` | **90 days** | Hard delete | `AUDIT_RETENTION_DAYS` |
| Object payloads | With job | Hard delete | — |
| Orphan blobs | **24 hours** grace | Hard delete | `BLOB_GC_GRACE_HOURS` |
| Soft-deleted `projects` | **30 days** after `deleted_at` | Hard teardown playbook | `PROJECT_SOFT_DELETE_GRACE_DAYS` |
| API keys revoked | **30 days** | Hard delete row | `API_KEY_PURGE_DAYS` |
| Legal hold | ∞ | Skip purge | `legal_holds` |

Enterprise: longer `JOB_HISTORY_RETENTION_DAYS` / `AUDIT_RETENTION_DAYS` via plan entitlements ([`11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) E2 retention SKUs).

### 10.2 Soft delete columns (tenancy)

```text
organizations.deleted_at timestamptz NULL
projects.deleted_at timestamptz NULL
environments.deleted_at timestamptz NULL
users.deleted_at timestamptz NULL
organization_members.deleted_at timestamptz NULL
```

API repositories **must** add `deleted_at IS NULL` (or equivalent) on all reads. Unique indexes that must allow recreate-after-delete should be **partial**: `WHERE deleted_at IS NULL`.

### 10.3 Legal hold stub

```text
legal_holds (
  id ULID PK,
  organization_id NOT NULL REFERENCES organizations,
  project_id NULL,                 -- null = whole org
  reason text NOT NULL,
  set_by_user_id NULL,
  set_at timestamptz NOT NULL,
  cleared_at timestamptz NULL,
  external_ref text NULL           -- ticket / case id
)
```

**Rule:** Retention purgers join/exists check: if active hold covers org/project, **skip**. MVP may ship table + guard code path with **no customer UI** (admin/ops only stub).

### 10.4 Cascades vs application-ordered deletes

| Scenario | Mechanism |
|----------|-----------|
| Delete job | FK CASCADE attempts; app deletes blobs |
| Retention batch | Prefer explicit batched SQL matching indexes (P3-09); don’t rely on org-level CASCADE |
| Project hard teardown | App ordered: keys → schedules → jobs/blobs → envs → project |
| Org hard teardown | App ordered after projects; audit retained or redacted per legal |

Aligns with FK **RESTRICT** on org→jobs from P3-09 — forces the playbook.

### 10.5 GDPR erasure playbook (schema-level)

**Trigger:** Valid DSAR erasure request (Phase 11 process; MVP may be manual ops).

| Step | Schema action | Notes |
|------|---------------|-------|
| 1 | Freeze: set legal hold or `erasure_in_progress` flag | Prevent retention races |
| 2 | Identity: null/hash email, name; set `deleted_at`; revoke sessions/keys for user | Keep internal `user_id` for FK integrity or re-key to tombstone user |
| 3 | Memberships: soft-delete all `organization_members` for subject | |
| 4 | Jobs: for jobs whose payload may contain subject data — **hard delete** job+attempts+blobs **or** replace payload with `{ "redacted": true }` | Prefer hard delete when within retention; redact if legal hold requires skeleton |
| 5 | Schedules / API keys created by user: reassign ownership to org owner or delete | Document choice: **reassign** |
| 6 | Audit: replace `actor_email` / display name with `redacted`; keep `actor_user_id` tombstone; keep action verb + resource ids | “Immutable-ish” compromise |
| 7 | Billing: coordinate with Stripe customer objects via BillingGateway | Outside Postgres |
| 8 | Blobs: GC all keys touched | |
| 9 | Clear erasure freeze; write `audit_events` type `erasure.completed` | No PII in event payload |
| 10 | Backups: document that PITR may retain pre-erasure data until backup TTL elapses | **Honest** — customer comms |

**Export (DSAR access):** reverse playbook — read identity + job metadata (not necessarily full payloads if policy restricts); deliver via secure channel. Schema must support listing by `actor_user_id` / `owner_user_id` indexes (P3-09 audit actor index).

### 10.6 Orphan blob tracking

Optional table for reliability:

```text
blob_gc_queue (
  blob_key text PK,
  organization_id, project_id,
  enqueued_at,
  earliest_delete_at,   -- now + grace
  reason CHECK IN ('orphan_put', 'job_deleted', 'erasure')
)
```

**Alternative:** derive orphans by listing bucket prefixes vs Postgres refs (expensive). **Select** explicit GC queue written on known paths (failed commit compensation + job delete).

---

## 11. Interfaces

```text
RetentionPolicyResolver
  jobHistoryDays(orgId, projectId): number
  auditDays(orgId): number
  outboxCompletedDays(): number

JobHistoryPurger
  purgeBatch(limit): PurgeResult

BlobGc
  enqueue(keys, reason, earliestDeleteAt): void
  sweepDue(limit): SweepResult

LegalHoldGuard
  isHeld(orgId, projectId?): boolean

ErasureOrchestrator
  run(erasureRequestId): ErasureReport
```

---

## 12. API Design

| Surface | MVP | Notes |
|---------|-----|-------|
| Public retention settings API | **WON’T** (MVP) | Config/defaults only |
| Admin erasure trigger | Ops-only / Phase 11 | Not self-serve in MVP |
| Dashboard “delete job” | Optional explicit hard delete of one job | Still GC blobs; audit |

Customer-facing “export my data” UX is out of scope per P2-12; schema readiness only.

---

## 13. Events

| Event | When | Payload (safe) |
|-------|------|----------------|
| `retention.jobs_purged` | Batch complete | org_id, count, cutoff |
| `retention.outbox_purged` | Batch | count |
| `blob.gc_deleted` | Object removed | key hash/prefix, reason |
| `erasure.completed` | Playbook done | request_id, org_id |
| `legal_hold.set` / `.cleared` | Stub | org_id, project_id, ref |

Emit via transactional outbox when tied to durable state; retention counts may be ops metrics instead of domain events if volume is high (avoid outbox flood — prefer metrics `joborc_retention_jobs_deleted_total`).

---

## 14. Security

| Risk | Mitigation |
|------|------------|
| Cross-tenant purge bug | Tenant predicates mandatory; integration tests |
| Erasure without authz | Dual-control ops procedure; audited |
| Legal hold bypass | Purger uses single `LegalHoldGuard` |
| Backup resurrection of PII | Disclose PITR residual window |
| Soft-delete leak | Partial uniques + query filters |
| Blob key guessing | Opaque keys; GC doesn’t log full raw payloads |

---

## 15. Performance

- Batch sizes: start `LIMIT 500–2000` jobs per transaction; tune under load.
- Run continuous low-rate or off-peak cron; watch enqueue p99.
- Prefer deletes that use `terminal_at` / `created_at` indexes (P3-09); future `DETACH PARTITION` for cold months.
- Never `DELETE FROM jobs WHERE organization_id = $1` without batching on large tenants.

---

## 16. Testing

| Test | Assert |
|------|--------|
| Retention | Non-terminal job older than 7d **not** deleted |
| Retention | Terminal job past TTL deleted; attempts gone; blob GC enqueued |
| Outbox | Unpublished row **not** purged |
| Soft delete | API list excludes `deleted_at` projects |
| Legal hold | Held project skipped by purger |
| Orphan GC | Blob without job deleted only after grace |
| Erasure | Email removed; audit actor redacted; `erasure.completed` written |
| Multi-tenant | Purge for org A never touches org B |

---

## 17. Future Expansion

| Capability | Policy impact |
|------------|---------------|
| Enterprise retention SKUs | Entitlement raises TTL; pricing (Phase 0) |
| Customer-configurable retention | Cap max; prevent infinite free storage |
| RANGE partitions | Monthly DROP replaces bulk DELETE |
| Residency / multi-region | Per-home-region purger; no cross-region GC |
| Immutable WORM audit | Separate store; longer legal retention |
| HIPAA roadmap | Additional hold + access logging — Phase 11 |

---

## 18. Implementation Order

1. Add `terminal_at`, soft-delete columns, `legal_holds`, `blob_gc_queue` in migrations.
2. Implement `JobHistoryPurger` + `OutboxPurger` with default TTLs.
3. Wire `BlobGc` grace sweep (MinIO/S3 integration tests).
4. Add LegalHoldGuard no-op/allow path.
5. Document & rehearse erasure playbook on staging (manual).
6. Entitlement hooks for longer retention (Growth/Enterprise).
7. When partitions exist (P3-09 growth), switch cold drop strategy.

---

## 19. Review Checklist

- [x] TTL matrix covers jobs, attempts, outbox completed, audit, blobs, soft-delete grace
- [x] Job retention anchored on **terminal_at** with non-terminal exclusion
- [x] Soft delete for tenancy; hard delete for job history (ADR recorded)
- [x] GDPR erasure playbook maps to schema steps including audit redaction + backup honesty
- [x] Legal hold stub table + purger skip rule defined
- [x] Orphan blob GC grace aligns with P2-12 (`BLOB_GC_GRACE_HOURS`)
- [x] Cascades vs RESTRICT teardown playbook consistent with P3-09 FK rules
- [x] Enterprise longer retention / entitlement extension points cited
- [x] Product retention distinguished from Postgres PITR backup window
- [x] Multi-region: deletes are home-region scoped (P2-15)
- [x] MVP scope respected (no customer retention UI required)
- [x] Documentation only — no application code introduced

---

## 20. References

- [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) — NFR-10  
- [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) — GDPR, audit, retention SKUs  
- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md) — ST-R08, blob ordering, backup table  
- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)  
- [`09-indexes-constraints-partitions.md`](./09-indexes-constraints-partitions.md)  
