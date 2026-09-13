# Indexes, Constraints & Partitions — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-09` |
| **Phase** | 3 — Database Design |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`04-queues-jobs-attempts-schema.md`](./04-queues-jobs-attempts-schema.md), [`08-audit-events-schema.md`](./08-audit-events-schema.md), [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md), [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) |
| **Blocks** | Phase 4 repository SQL plans; Phase 8 capacity / partition rollout |
| **Related** | [`10-retention-deletion-policies.md`](./10-retention-deletion-policies.md), [`11-migration-versioning-strategy.md`](./11-migration-versioning-strategy.md) |
| **Quality bar** | Postgres-first (Supabase posture) · Stripe tenancy uniqueness · Trigger.dev / Inngest hot-path pragmatism |

---

## 1. Purpose

This document defines JobOrc’s **physical integrity and access path strategy** for PostgreSQL: indexes (B-tree, partial, BRIN), `CHECK` / `UNIQUE` / FK / exclusion constraints, and a **partitioning posture** that scales job history without forcing native partitions on day one.

It exists so Phase 4 adapters do not invent ad-hoc indexes that fight tenancy, enqueue p99 (NFR-01), claim freshness (NFR-04), or the Phase 2 multi-region **region pin** model ([`15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md)).

**Documentation only** — DDL snippets are normative specs for migrations (`JOBORC-P3-11`), not checked-in application code.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| IX-G1 | Every hot query has an intentional index plan | Enqueue, claim, dashboard list, outbox relay covered |
| IX-G2 | Tenant-safe uniqueness (`organization_id` / `project_id` composites) | No global “name” uniqueness across orgs |
| IX-G3 | Constraints encode state-machine illegality at the DB | Invalid status/payload XOR fails closed |
| IX-G4 | MVP ships **without** native partitions; schema is **ready-to-partition** | Growth plan documents RANGE conversion without rewrite |
| IX-G5 | Multi-region pin does not require global DB indexes | Indexes assume **per-region SoR** (P2-15) |
| IX-G6 | Retention deletes remain cheap as volume grows | Time-ordered access paths + future detachable partitions |

### 2.1 Non-goals

- Choosing managed Postgres SKU / IOPS (Phase 8 / 9).
- Warehouse / CDC index design.
- Redis key indexes (ephemeral; see storage ownership matrix).
- Shipping second-region failover in MVP (explicit WON’T — Phase 0 / P2-15).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Index classes | B-tree (default), partial, BRIN on time columns, optional GIN later |
| Constraints | `NOT NULL`, `CHECK`, `UNIQUE`, FK action rules, exclusion (selective) |
| Partitioning ADR | MVP posture + growth RANGE/LIST plan for `jobs`, `job_attempts`, `audit_events` |
| Multi-region impact | What indexes must **not** assume (global sequential IDs, shared DB) |
| Naming | Index/constraint naming conventions aligned with Phase 1 |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Column-level ER / full CREATE TABLE | P3-01…P3-08 |
| Retention TTLs / GC workers | [`10-retention-deletion-policies.md`](./10-retention-deletion-policies.md) |
| Migration runner / expand-contract | [`11-migration-versioning-strategy.md`](./11-migration-versioning-strategy.md) |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| IX-R01 | Hot job states (`queued`, `running`, `scheduled` / delayed) use **partial indexes** so terminal history does not bloat claim paths | P0 | P2-06 queue, NFR-04 |
| IX-R02 | All tenant-scoped natural keys are `UNIQUE (organization_id, …)` or `(project_id, …)` — never bare global name uniqueness | P0 | NFR-07, AR-R06 |
| IX-R03 | Payload storage XOR encoded: inline XOR object ref via `CHECK` | P0 | P2-12 |
| IX-R04 | FK delete rules documented per relationship (RESTRICT vs CASCADE vs SET NULL) | P0 | This doc §10 |
| IX-R05 | Partition key columns (`created_at` / `enqueued_at`) are `NOT NULL` with stable clocks | P0 | Ready-to-partition |
| IX-R06 | Public IDs are ULID/UUIDv7 — **not** global sequences (multi-region anti-corner) | P0 | P2-15 §17 |
| IX-R07 | Outbox relay query has a supporting index for “unpublished / incomplete” rows | P0 | AR-R05, P2-04 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| IX-NFR-01 | Enqueue insert path avoids unnecessary secondary index churn | Keep secondary indexes on `jobs` ≤ hot-set needs | NFR-01 |
| IX-NFR-02 | Dashboard list by project + created_at uses index-only or cheap range scan | Cursor pagination friendly | P1 API standards |
| IX-NFR-03 | Index build in prod uses `CONCURRENTLY` for large tables post-MVP | Zero-downtime discipline | P3-11 |
| IX-NFR-04 | BRIN preferred for append-only cold history when partitions arrive | Lower bloat than full B-tree on time alone | Growth |

### 4.3 Decision — MVP partitioning posture (ADR)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Native `PARTITION BY RANGE (created_at)` from day one | Cheap DROP PARTITION retention; clear growth story | Migration/tooling tax; unique/FK quirks; ops complexity before volume exists | **Reject for MVP** |
| B. Unpartitioned heap forever | Simple | Retention `DELETE` pain; vacuum storms; hard ceiling | **Reject** as end-state |
| C. **Ready-to-partition design, no native partitions in MVP** | Simple ship; preserves RANGE conversion; aligns with ≥7d retention (NFR-10) until scale | Conversion still needs a project when volume warrants | **Select (MVP)** |
| D. LIST partition by `status` | Intuitive “hot” vs “done” | Status changes force row moves; terrible for jobs | **Reject** |

**Selected:** MVP tables are ordinary (unpartitioned) heaps with **partition-ready** keys, uniqueness rules, and query patterns. Growth wave introduces **`PARTITION BY RANGE`** on time (monthly default; weekly if a cell is extreme).

**Growth recommendation:** Prefer **RANGE** on `created_at` (UTC month boundaries) for `jobs`, `job_attempts`, and `audit_events`. Use **LIST** only for true categorical immutables (e.g. future `billing_ledger` by `region` cell) — **not** for job status.

---

## 5. Architecture

### 5.1 Index philosophy

```mermaid
flowchart TB
  Q[Query intent] --> H{Hot path?}
  H -->|Yes claim / ready| P[Partial B-tree on non-terminal]
  H -->|Yes enqueue idempotency| U[UNIQUE tenant + key]
  H -->|Dashboard list| T[B-tree project_id + created_at DESC]
  H -->|Outbox relay| O[Partial B-tree unpublished]
  H -->|Cold history / audit| B[BRIN created_at or partition local B-tree]
```

**Rules:**

1. **Index for the query you ship**, not speculative `WHERE` clauses.
2. **Partial indexes** for state that is sparse relative to history (hot jobs ≪ all jobs).
3. **Leading column = tenant** (`organization_id` or `project_id`) on multi-tenant lookups.
4. **Time as trailing** column for lists and retention scans.
5. **Avoid redundant indexes** that duplicate PK/UNIQUE prefixes.

### 5.2 Multi-region awareness (do not paint into a corner)

Per [`15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md):

| Constraint | Implication for indexes / uniqueness |
|------------|--------------------------------------|
| MVP single region | One Postgres primary; indexes are local |
| Wave 1 region pin | **Each home region has its own SoR** — uniqueness is **per database**, not global mesh |
| `home_region` on org/project | Indexed for control-plane routing lookups later; **not** a partition key for jobs in MVP |
| No shared Redis across regions | Do not invent Postgres exclusion constraints to “replace” Redis leases in MVP |
| No global sequential public IDs | ULID/UUIDv7 PKs; never `SERIAL` as public job id |
| Active-passive DR | Indexes replicate with WAL; no special “DR index” |

**Anti-corner:** Do not create a unique index that assumes a single global Postgres forever (e.g. bare `UNIQUE (email)` without documenting control-plane vs data-plane residency). Org-scoped uniques remain valid **inside** each regional SoR.

### 5.3 Ready-to-partition design rules

| Rule | Why |
|------|-----|
| `created_at timestamptz NOT NULL DEFAULT now()` on history tables | Stable RANGE key |
| Prefer ULID PK; avoid needing UNIQUE on `(id)` alone across partitions incorrectly | Postgres requires unique constraints on partitioned tables to **include** the partition key |
| Plan: when partitioning, PK becomes `(id, created_at)` **or** use UUID PK with UNIQUE `(id, created_at)` and application still treats `id` as logical identity | Documented conversion step |
| FKs from child to parent: prefer `job_id` without cross-partition FK pain — **MVP** keeps classic FKs; post-partition may drop cross-partition FKs and enforce in app for attempts→jobs if needed | Honest tradeoff |
| Retention deletes by time window (P3-10) match future `DETACH PARTITION` | Same operational muscle |

---

## 6. Folder Structure

Migrations that create indexes/constraints live in the **single migrations package** ([`11-migration-versioning-strategy.md`](./11-migration-versioning-strategy.md)):

```text
packages/
  db-migrations/
    migrations/
      00xx_jobs_core.sql
      00xy_jobs_indexes.sql          # partial + list indexes
      00xz_outbox_indexes.sql
      0nyy_ready_to_partition_notes  # comments / CHECK only — no PARTITION yet
  infra-jobs-postgres/               # query plans must match named indexes
```

Naming:

| Object | Pattern | Example |
|--------|---------|---------|
| Index | `ix_<table>_<cols>[_partial]` | `ix_jobs_project_created` |
| Unique | `uq_<table>_<cols>` | `uq_projects_org_slug` |
| Check | `ck_<table>_<intent>` | `ck_jobs_payload_xor` |
| FK | `fk_<from>_<to>` | `fk_job_attempts_job` |
| Exclusion | `ex_<table>_<intent>` | `ex_schedules_no_overlap` (if used) |

---

## 7. Component Hierarchy

| Layer | Responsibility |
|-------|----------------|
| Schema specs (P3-04…08) | Columns + logical uniqueness |
| This doc (P3-09) | Physical indexes, CHECKs, FK actions, partition ADR |
| `db-migrations` | Apply DDL expand/contract |
| `infra-*-postgres` | SQL that **uses** indexes (no hint soup; explain in tests) |
| Retention worker (P3-10) | Deletes/GC aligned with time indexes / future partitions |

---

## 8. Data Flow

### 8.1 Enqueue (index touch)

```text
INSERT jobs
  → hit uq_jobs_project_idempotency_key (optional conflict → same id)
  → maintain ix_jobs_project_hot (partial) if status in hot set
  → INSERT outbox → ix_outbox_unpublished (partial)
```

### 8.2 Claim / ready

```text
SELECT … FROM jobs
  WHERE project_id = $1 AND status = 'queued' AND run_at <= now()
  ORDER BY run_at, id
  → uses partial index ix_jobs_claim_ready
UPDATE … running
  → row leaves partial hot index; appears only in status/history indexes
```

### 8.3 Dashboard list

```text
SELECT … FROM jobs
  WHERE project_id = $1 AND environment_id = $2
    AND created_at < $cursor
  ORDER BY created_at DESC, id DESC
  LIMIT n
  → ix_jobs_project_env_created
```

### 8.4 Retention (today vs growth)

```text
MVP: DELETE FROM jobs WHERE created_at < now() - retention
     → sequential scan or ix/BRIN on created_at; batch by id
Growth: DETACH + DROP PARTITION for month M; GC blobs for those job ids
```

---

## 9. Sequence / Mermaid

### 9.1 Partial index membership across lifecycle

```mermaid
stateDiagram-v2
  [*] --> queued: enqueue
  queued --> running: claim
  running --> succeeded: complete
  running --> failed: fail
  failed --> queued: retry
  succeeded --> [*]: history only
  failed --> [*]: terminal + history

  note right of queued: in ix_jobs_claim_ready
  note right of running: in ix_jobs_running_lease
  note right of succeeded: only list/history indexes
```

### 9.2 Future RANGE partition layout

```mermaid
flowchart LR
  Jobs[jobs parent] --> M1[jobs_2026_09]
  Jobs --> M2[jobs_2026_10]
  Jobs --> M3[jobs_2026_11]
  M1 -.->|retention DROP| X[detached]
```

---

## 10. Database

### 10.1 Global index strategy (by table family)

#### Identity / tenancy (control-ish, still in SoR)

| Index / constraint | Definition (logical) | Purpose |
|--------------------|----------------------|---------|
| `uq_organizations_slug` | `UNIQUE (slug)` | Global org slug **within region DB** |
| `uq_projects_org_slug` | `UNIQUE (organization_id, slug)` | Tenant-safe project names |
| `uq_environments_project_name` | `UNIQUE (project_id, name)` | `development` / `production` |
| `ix_projects_home_region` | `(home_region)` partial `WHERE home_region IS NOT NULL` | Future pin routing (P2-15) |
| `uq_api_keys_prefix` | `UNIQUE (key_prefix)` | Lookup without revealing hash |

#### Jobs (hot path)

| Index | Definition | Purpose |
|-------|------------|---------|
| PK | `PRIMARY KEY (id)` ULID | Identity |
| `uq_jobs_project_idempotency` | `UNIQUE (project_id, idempotency_key) WHERE idempotency_key IS NOT NULL` | Idempotent enqueue |
| `ix_jobs_claim_ready` | **Partial** `(project_id, run_at, id) WHERE status = 'queued'` | Claim / ready poll |
| `ix_jobs_running` | **Partial** `(project_id, id) WHERE status = 'running'` | Ops / stuck detection |
| `ix_jobs_project_env_created` | `(project_id, environment_id, created_at DESC, id DESC)` | Dashboard cursor list |
| `ix_jobs_org_created` | `(organization_id, created_at DESC)` | Org-wide admin / GC planning |
| `ix_jobs_created_brin` | **BRIN** `(created_at)` | Retention range scans (MVP optional; add when table > ~tens of millions) |

**Decision — BRIN timing:** Do **not** create BRIN on empty MVP tables. Add when `jobs` exceeds ~20–50M rows **or** when EXPLAIN shows seq scans on retention. Until then, batched `DELETE … WHERE created_at < $cutoff ORDER BY created_at LIMIT $n` using `ix_jobs_org_created` / list index is enough for ≥7-day windows.

#### Job attempts

| Index | Definition | Purpose |
|-------|------------|---------|
| PK | `(id)` | Identity |
| `uq_job_attempts_job_n` | `UNIQUE (job_id, attempt_number)` | Exactly-once attempt numbering |
| `ix_job_attempts_job_created` | `(job_id, created_at DESC)` | Dashboard attempt history |
| `ix_job_attempts_created_brin` | BRIN `(created_at)` — same timing rule as jobs | Retention |

#### Outbox

| Index | Definition | Purpose |
|-------|------------|---------|
| PK | `(id)` | Identity |
| `ix_outbox_unpublished` | **Partial** `(created_at, id) WHERE published_at IS NULL` | Relay poll |
| `ix_outbox_completed_created` | **Partial** `(created_at) WHERE published_at IS NOT NULL` | TTL purge of completed rows (P3-10) |

#### Audit events

| Index | Definition | Purpose |
|-------|------------|---------|
| PK | `(id)` | Identity |
| `ix_audit_org_created` | `(organization_id, created_at DESC, id DESC)` | Enterprise export / viewer |
| `ix_audit_created_brin` | BRIN `(created_at)` — when large | Retention / partition prep |
| `ix_audit_actor` | `(organization_id, actor_user_id, created_at DESC)` partial where actor not null | “What did this user do?” |

#### Schedules (MVP SHOULD / thin)

| Index | Definition | Purpose |
|-------|------------|---------|
| `uq_schedules_project_name` | `UNIQUE (project_id, name)` | Tenant-safe |
| `ix_schedules_next_run` | **Partial** `(next_run_at, id) WHERE enabled = true` | Scheduler tick |

### 10.2 CHECK constraints (normative examples)

```sql
-- Payload XOR (align P2-12)
ALTER TABLE jobs ADD CONSTRAINT ck_jobs_payload_xor CHECK (
  (payload_storage = 'inline'
    AND payload_inline IS NOT NULL
    AND payload_ref IS NULL)
  OR
  (payload_storage = 'object'
    AND payload_ref IS NOT NULL
    AND payload_inline IS NULL)
);

ALTER TABLE jobs ADD CONSTRAINT ck_jobs_status CHECK (
  status IN ('queued', 'running', 'succeeded', 'failed', 'canceled', 'delayed')
);

ALTER TABLE jobs ADD CONSTRAINT ck_jobs_payload_bytes_nonneg CHECK (payload_bytes >= 0);

ALTER TABLE job_attempts ADD CONSTRAINT ck_job_attempts_number_pos CHECK (attempt_number >= 1);
```

Add CHECKs only for **invariants that never need soft migration**. Prefer app validation (Zod) for evolving enums when possible; keep DB CHECK for security-critical XOR and non-negativity.

### 10.3 Foreign key action rules

| Parent → Child | ON DELETE | ON UPDATE | Rationale |
|----------------|-----------|-----------|-----------|
| `organizations` → `projects` | **RESTRICT** | CASCADE | Force explicit org teardown playbook (P3-10); no silent wipe |
| `projects` → `environments` | **CASCADE** | CASCADE | Environment meaningless without project |
| `projects` → `jobs` | **RESTRICT** | CASCADE | Jobs deleted by retention/erasure jobs first; block accidental project DROP |
| `jobs` → `job_attempts` | **CASCADE** | CASCADE | Attempts are owned by job |
| `jobs` → `outbox_messages` (if FK) | **CASCADE** or omit FK | — | Prefer soft association by `aggregate_id` without FK if outbox is generic; if FK exists, CASCADE |
| `projects` → `api_keys` | **CASCADE** | CASCADE | Keys die with project |
| `organizations` → `audit_events` | **RESTRICT** | CASCADE | Audit must outlive casual deletes; erasure playbook redacts/purges deliberately |
| `schedules` → `jobs` (spawned) | **SET NULL** or no FK | — | Historical jobs may outlive schedule definition |

**Default stance:** Prefer **RESTRICT** on tenancy roots and audit; **CASCADE** on pure ownership edges (`job`→`attempts`, `project`→`api_keys`). Never `ON DELETE CASCADE` from `organizations` to `jobs` in MVP — too easy to destroy customer history without the GDPR/retention playbook.

### 10.4 UNIQUE `(organization_id, …)` pattern

All customer-visible names and natural keys follow:

| Entity | Unique key |
|--------|------------|
| Project | `(organization_id, slug)` |
| Queue (if named) | `(project_id, name)` |
| Schedule | `(project_id, name)` |
| Idempotency | `(project_id, idempotency_key)` partial |
| Member email within org | `(organization_id, email)` |

**Alternative rejected:** Global `UNIQUE (slug)` for projects — collisions across customers; breaks tenancy mental model.

### 10.5 Exclusion constraints

| Use case | Needed in MVP? | Decision |
|----------|----------------|----------|
| Non-overlapping Redis-style leases in Postgres | No — leases in Redis (P2-12) | **Do not add** |
| Non-overlapping cron windows per schedule | No — single `cron` string per row | **Defer** |
| Prevent two active `home_region` pins | N/A — pin is a column not a range | **N/A** |
| GiST exclusion on calendar reservations | Not a JobOrc MVP product | **Reject** |

**Selected:** No exclusion constraints in MVP. Revisit if a product feature requires non-overlapping ranges (e.g. maintenance windows) — then `EXCLUDE USING gist (...)`.

### 10.6 Partition growth plan (normative)

**Phase MVP (now):**

- Unpartitioned `jobs`, `job_attempts`, `audit_events`, `outbox_messages`.
- Ensure `created_at` NOT NULL + time-ordered indexes.
- Document conversion runbook (below).

**Phase Growth (trigger):** any of:

- Table > ~100 GB or > ~200M rows, **or**
- Retention `DELETE` cannot meet maintenance window, **or**
- Autovacuum lag threatens enqueue p99.

**Conversion approach (preferred):**

1. Expand: create partitioned parent `jobs_p`, attach check constraints mirroring month ranges.
2. Backfill / shadow dual-write **only if** required; prefer maintenance window copy for early growth.
3. Contract: swap names; update sequences/permissions.
4. Retention becomes `ALTER TABLE … DETACH PARTITION …` + `DROP TABLE` + blob GC by partition bounds.
5. Unique constraints rewritten to include `created_at` as required by Postgres.

**RANGE vs LIST final call:**

| Strategy | Apply to | Notes |
|----------|----------|-------|
| **RANGE (month)** | `jobs`, `job_attempts`, `audit_events` | **Recommend** |
| RANGE (week) | Same, high-volume cells | Only if monthly partitions stay huge |
| LIST (`home_region`) | **Not** for job tables inside one DB | Region = separate database/cell (P2-15) |
| LIST (`status`) | Never for mutable status | Rejected above |
| HASH (`project_id`) | Mega-tenant skew | Optional later for **live** hot data only; complicates retention — prefer RANGE first |

---

## 11. Interfaces

Repository ports must expose query shapes that match indexes:

| Port method | Expected access path |
|-------------|----------------------|
| `saveNewJob` | PK insert + optional idempotency UNIQUE conflict |
| `claimNext` / ready poll | `ix_jobs_claim_ready` |
| `listJobs(project, env, cursor)` | `ix_jobs_project_env_created` |
| `listAttempts(jobId)` | `ix_job_attempts_job_created` |
| `outbox.pollUnpublished` | `ix_outbox_unpublished` |
| `retention.scanExpired` | time index / BRIN / future partition metadata |

No port may require `WHERE payload_inline::text LIKE` — that forces seq scan and breaks NFR-01.

---

## 12. API Design

N/A for public HTTP. Internal implications:

| API | DB constraint/index dependency |
|-----|--------------------------------|
| `POST /v1/jobs` + Idempotency-Key | Partial unique on `(project_id, idempotency_key)` |
| `GET /v1/jobs` cursor | Stable `(created_at, id)` ordering via list index |
| Worker claim | Partial ready index; avoid `FOR UPDATE SKIP LOCKED` without matching `WHERE` |

---

## 13. Events

Outbox rows are indexed for relay and TTL (P3-10). Event **payloads** must not be indexed for full-text in MVP (search deferred — P2-12).

| Event write | Index side effect |
|-------------|-------------------|
| `job.enqueued` outbox insert | Enters `ix_outbox_unpublished` |
| Relay marks published | Leaves unpublished partial; enters completed partial for purge |
| Audit append | `ix_audit_org_created` |

---

## 14. Security

| Control | Mechanism |
|---------|-----------|
| Tenant isolation | Leading `organization_id` / `project_id` in uniques + list indexes; integration tests for cross-tenant |
| No IDOR via sequential ids | ULID public ids (P2-15 anti-corner) |
| Constraint fail-closed | Payload XOR CHECK; status CHECK |
| Privilege | App role cannot `DROP` partitions accidentally — dedicated migrations role (P3-11) |
| Audit integrity | RESTRICT deletes from org; erasure is explicit playbook |

---

## 15. Performance

| Path | Budget alignment | Index posture |
|------|------------------|---------------|
| Enqueue ACK | NFR-01 | Minimal indexes updated; avoid GIN on payload |
| Claim | NFR-04 | Partial ready index only over hot rows |
| Dashboard | UX | Composite list index; cursor keyset |
| Retention | Ops window | BRIN/partition later; batched deletes MVP |
| Outbox lag | `joborc_outbox_lag_seconds` | Partial unpublished index |

**Tradeoff accepted:** Extra partial indexes cost write amplification on status transitions; benefit dominates because terminal rows are the long tail.

---

## 16. Testing

| Test | Assert |
|------|--------|
| EXPLAIN (integration) | Claim query uses `ix_jobs_claim_ready` |
| EXPLAIN | Dashboard list uses `ix_jobs_project_env_created` |
| Constraint | Insert with both inline + ref fails `ck_jobs_payload_xor` |
| Unique | Two projects in different orgs may share slug |
| Idempotency | Second enqueue with same key conflicts uniquely |
| Concurrent claim | `SKIP LOCKED` + partial index returns distinct jobs |
| Multi-region doc cite | Schema review checklist confirms no global SERIAL public id |

---

## 17. Future Expansion

| Capability | Index / partition impact |
|------------|--------------------------|
| Native RANGE partitions | Convert per §10.6; PK/UNIQUE include `created_at` |
| Enterprise longer retention | More partitions retained; cold storage tier for blobs (P2-12) |
| Full-text job search | Separate search index — **not** Postgres GIN on payload in OLTP |
| Per-tenant dedicated DB | Same index DDL applied per cell; no global index mesh |
| Active-passive promote | Indexes already on replica; no rebuild required for correctness |

---

## 18. Implementation Order

1. Land table DDL from P3-03…P3-08 without speculative indexes.
2. Add P0 uniques + payload XOR CHECK + FK actions from §10.3.
3. Add partial hot indexes + outbox unpublished + dashboard list index.
4. Load-test claim/enqueue; verify EXPLAIN.
5. Add BRIN only when retention scans need it.
6. When growth triggers fire, execute RANGE conversion runbook — **do not** LIST-by-status.
7. Keep `home_region` indexed lightly for future pin; never use it as job partition key inside one DB.

---

## 19. Review Checklist

- [x] MVP partitioning ADR selected: **ready-to-partition, no native partitions yet**
- [x] Growth plan recommends **RANGE (month)** for jobs / attempts / audit; LIST-by-status rejected
- [x] Partial indexes defined for hot job states and unpublished outbox
- [x] BRIN timing deferred until scale, not cargo-culted on empty MVP
- [x] `CHECK` constraints cover payload XOR and status domain
- [x] FK rules: RESTRICT on tenancy/audit roots; CASCADE on ownership edges
- [x] Tenant uniques use `(organization_id, …)` / `(project_id, …)`
- [x] Exclusion constraints explicitly deferred (leases stay in Redis)
- [x] Multi-region anti-corners cited (ULID ids, per-region SoR, no shared-DB assumption)
- [x] Retention alignment noted with P3-10 (DELETE now, DETACH later)
- [x] Index naming conventions documented
- [x] Documentation only — no application code introduced

---

## 20. References

- [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md) — SoR, payload XOR, retention floor  
- [`../02-architecture/15-multi-region-strategy.md`](../02-architecture/15-multi-region-strategy.md) — region pin, anti-corner list  
- [`../02-architecture/06-queue-layer.md`](../02-architecture/06-queue-layer.md) — claim / ready semantics  
- [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md) — NFR-01, NFR-04, NFR-07, NFR-10  
- [`10-retention-deletion-policies.md`](./10-retention-deletion-policies.md)  
- [`11-migration-versioning-strategy.md`](./11-migration-versioning-strategy.md)  
