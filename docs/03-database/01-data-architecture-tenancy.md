# Data Architecture & Tenancy Model — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-01` |
| **Phase** | 3 — Database Design |
| **Status** | Draft complete — awaiting data architecture review greens |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), Phase 2 store roles (`JOBORC-P2-00` §11, `JOBORC-P2-12`), control/data planes (`JOBORC-P2-02`, `JOBORC-P2-03`), Phase 1 naming (`JOBORC-P1-02` §17), PC-07 |
| **Blocks** | P3-02…P3-04 physical tables; Phase 4 tenant predicate enforcement; Phase 11 dedicated isolation options |
| **Quality bar** | Stripe multi-tenant OLTP · Supabase schema clarity · Cloudflare tenant-key discipline |

---

## 1. Purpose

This document freezes JobOrc’s **data architecture and multi-tenancy model** for MVP and documents the escape hatches for enterprise.

It answers:

1. **Physical isolation:** shared Postgres cluster vs schema-per-tenant vs DB-per-tenant.
2. **Logical isolation:** `organization_id` + `project_id` predicates, repository enforcement, optional RLS later.
3. **Logical Postgres schemas:** `identity`, `jobs`, `billing`, `audit`, and outbox placement.
4. **Non-SoR stores:** Redis key patterns and S3 blob keys (cite Phase 2: Redis is **not** durable SoR; S3 for large payloads).
5. **ID strategy:** UUIDv7 selected; ULID evaluated with tradeoffs.

North-star: every accepted `await jobs.enqueue(...)` lands in Postgres under a clear tenant scope before ACK (**PC-01**, **PC-07**, Phase 2 persist-then-ACK).

**Documentation only.** DDL snippets are normative specs. No application TypeScript.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TA-G1 | One tenancy ADR for MVP | Shared DB + row-level org/project selected with rejected alternatives |
| TA-G2 | Plane-aligned logical schemas | Control tables not writable from Jobs TX |
| TA-G3 | Redis/S3 never mistaken for SoR | Key patterns documented; rebuild rules stated |
| TA-G4 | Globally unique, time-sortable IDs | UUIDv7 decision recorded |
| TA-G5 | Enterprise path without rewrite | Escape hatches for dedicated DB / RLS documented |
| TA-G6 | Phase 1 naming honored | `snake_case` plural tables; tenant columns mandatory |

### 2.1 Non-goals

- Physical partition ranges (P3-09).
- Exact retention TTLs product UX (P3-10).
- Implementing RLS policies in production MVP.
- Choosing managed Postgres SKU (Phase 8).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Cluster tenancy ADR | Shared vs schema-per vs DB-per |
| Row-level model | `organization_id`, `project_id`, repository enforcement |
| Logical schemas | identity, jobs, billing, audit, outbox placement |
| Redis key patterns | Leases, ready, delayed, rate limits — not SoR |
| Blob key patterns | Tenant-scoped S3 keys |
| ID strategy | UUIDv7 vs ULID vs UUIDv4 vs snowflake |
| Connection / search_path | App conventions |
| Failure & rebuild | Redis loss; blob orphan GC principles |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Table column dictionaries | P3-03, P3-04 |
| Full ER | P3-02 |
| Billing meter grain | P3-07 |
| Multi-region replica topology | `JOBORC-P2-15` |

### 3.3 Documentation-only constraint

Normative markdown. Migrations layout cited for Phase 4+; not checked in as app code here.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| TA-R01 | Every tenant-owned row includes `organization_id` | P0 | P1-02, PC-07 |
| TA-R02 | Project-scoped resources also include `project_id` | P0 | P2-02 hierarchy |
| TA-R03 | Repository / query layer **must** apply tenant predicates; trust no client-supplied org alone | P0 | P1 security |
| TA-R04 | Jobs SoR is Postgres; Redis may lose data without losing ACK’d jobs | P0 | P2-03, P2-12 |
| TA-R05 | Payloads above inline threshold use S3; row holds pointer + hash + size | P0 | P2-12 (≤32 KiB / max 256 KiB) |
| TA-R06 | Outbox rows commit in same TX as aggregate mutation | P0 | P1-04 AR-R05, P2-04 |
| TA-R07 | Control and data contexts do not share mutable tables | P0 | P2-02 / P2-03 AR-R04 |
| TA-R08 | Public resource IDs are globally unique and non-guessable sequential | P0 | P2-15, security |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| TA-NFR-01 | MVP ops simplicity | One primary Postgres cluster per env |
| TA-NFR-02 | Noisy-neighbor containment | App-level quotas + Redis fairness; not physical DB isolation day 1 |
| TA-NFR-03 | ID sortability | Time-ordered IDs for cursor pagination friendliness |
| TA-NFR-04 | Encryption at rest | Provider-managed keys minimum (enterprise E0) |
| TA-NFR-05 | Rebuild Redis | Reconciler can reconstruct ready/delayed from Postgres |

---

## 5. Architecture

### 5.1 Decision: Physical tenancy model (ADR-TA-001)

| Alternative | Description | Pros | Cons | Decision |
|-------------|-------------|------|------|----------|
| **A. Shared database + shared schemas + row-level `organization_id` / `project_id`** | All tenants in one cluster; isolation by predicates (+ optional RLS later) | Lowest ops; easiest migrations; Stripe/Supabase-like PLG economics; single backup story | Noisy neighbor; stronger need for query discipline; blast radius | **Select (MVP)** |
| **B. Schema-per-tenant** | `tenant_<id>` schema per org | Stronger SQL isolation; easier per-tenant dump | Migration fan-out; connection `search_path` hell; pool exhaustion; cross-tenant analytics painful | **Reject MVP**; optional Enterprise later |
| **C. Database-per-tenant** | Dedicated DB / cluster per org | Compliance story; noisy-neighbor elimination | Cost; provisioning latency; ops multiplication | **Reject MVP**; Enterprise / Phase 11 escape hatch |
| **D. Hybrid: shared for free/pro; dedicated for enterprise** | Tiered isolation | Commercial flexibility | Two codepaths early | **Design-for**; not day-1 implementation |

**Selected: A — Shared Postgres cluster; logical row-level tenancy.**

**Rationale:**

1. Phase 0 MVP explicitly allows “shared infra OK” with logical isolation.
2. Phase 2 control/data planes already assume shared store *roles*, not per-tenant clusters.
3. PLG TTFV and migration velocity dominate over isolation theater.
4. UUIDv7 + hashed API keys + repository predicates deliver practical isolation if tests enforce PC-07.

**Tradeoff accepted:** Engineering must treat missing `WHERE organization_id = $1` as a **Sev-1 design bug**. RLS is a defense-in-depth option, not a substitute for repository discipline in MVP.

### 5.2 Decision: Enforcement mechanism (ADR-TA-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Application/repository predicates only | Simple; portable; testable | Bug = leak | **Select MVP primary** |
| B. Postgres RLS primary day 1 | DB-enforced | Complex session GUCs; ORM friction; harder local DX | **Defer**; optional Growth |
| C. RLS + repository (defense in depth) | Strongest | Dual maintenance | **Target state** post-MVP |
| D. Views that inject tenant | Convenient | Surprising write paths | Reject |

**Selected:** Repository-enforced tenancy for MVP. Every port method takes `TenantScope { organizationId, projectId }` (or org-only for org-level resources). RLS policies may be added later without changing column layout — **columns are designed for RLS compatibility** (`organization_id` always present).

### 5.3 Tenant hierarchy (product → data)

```text
Organization          -- billing + membership boundary (control plane)
  └── Project         -- API key scope + job namespace (control plane)
        └── Queues / Jobs / Attempts / Idempotency / DLQ  (data plane)
```

Environments (`default` only in MVP; multi-env Growth) may appear as a column `environment` / `environment_id` on project-scoped resources — **reserved**, not required for Wave A tables beyond a text/default if product needs it. Prefer avoiding a full `environments` table until Growth unless P3-03 introduces a thin stub.

### 5.4 Logical Postgres schemas (ADR-TA-003)

| Schema | Plane | Owns | Writers |
|--------|-------|------|---------|
| `identity` | Control | organizations, users, memberships, projects, sessions, invitations, api_keys | Identity packages only |
| `jobs` | Data | queues, jobs, job_attempts, dead_letter_jobs, idempotency_keys, jobs.outbox_messages | Jobs/Queues packages only |
| `billing` | Control | plans, entitlements, usage stubs | Billing packages only |
| `audit` | Cross-cutting | append-only audit events | Control services via AuditPort; jobs emit via outbox consumers optionally |
| `outbox` (optional global) | — | **Not preferred MVP** | Prefer per-writer |

**Decision: outbox co-located with writer schema**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Single `outbox.messages` for all contexts | One relay | Cross-context write coupling; TX across schemas still OK but ownership muddy | Reject MVP default |
| B. `jobs.outbox_messages` + `identity.outbox_messages` | Clear ownership; same-TX locality | Two pollers or tagged relay | **Select** |
| C. Outbox in separate DB | Isolation | Distributed TX nightmare | Reject |

Jobs enqueue path writes `jobs.*` + `jobs.outbox_messages` in one Postgres transaction. Identity key-revoke writes `identity.*` + `identity.outbox_messages`.

### 5.5 Control vs data plane storage isolation

```mermaid
flowchart LR
  subgraph Control["Control plane packages"]
    ID[identity.*]
    BILL[billing.*]
  end
  subgraph Data["Data plane packages"]
    JOBS[jobs.*]
  end
  PORT[EntitlementPort / ProjectConfigPort]
  EV[Integration events via outbox]

  ID -->|no SQL join| JOBS
  BILL -->|EntitlementPort snapshot| PORT
  PORT --> JOBS
  ID --> EV
  BILL --> EV
  EV --> JOBS
```

**Forbidden:** `SELECT … FROM jobs.jobs j JOIN billing.subscriptions s` inside enqueue TX. **Allowed:** call port that returns `{ maxEnqueuePerMinute, maxPayloadBytes }` cached/snapshot; persist snapshot fields on job if needed for audit of policy-at-enqueue-time.

### 5.6 System of record topology

```mermaid
flowchart TB
  PG[(PostgreSQL SoR)]
  RD[(Redis — ephemeral)]
  S3[(S3 — large payloads)]

  ENQ[Enqueue ACK] --> PG
  CLAIM[Worker claim] --> RD
  CLAIM --> PG
  PAY_SMALL[Payload ≤32KiB] --> PG
  PAY_LARGE[Payload >32KiB ≤256KiB] --> S3
  PAY_LARGE --> PG
```

Cites **JOBORC-P2-12**: Postgres sole SoR for acknowledged jobs; Redis leases/ready/rate; S3 externalized payloads; `PAYLOAD_INLINE_THRESHOLD_BYTES=32768`, `PAYLOAD_MAX_BYTES=262144`.

---

## 6. Folder Structure (migrations layout)

```text
# Documentation SoT (this phase)
docs/03-database/
  01-data-architecture-tenancy.md    # this file

# Future implementation (Phase 4 / 8) — normative layout
packages/
  infra-identity-postgres/
    migrations/
      0001_identity_schema.sql
      0002_organizations.sql
      …
  infra-jobs-postgres/
    migrations/
      0001_jobs_schema.sql
      0002_queues_jobs.sql
      …
  infra-billing-postgres/
    migrations/
      0001_billing_schema.sql
  infra-audit-postgres/
    migrations/
      0001_audit_schema.sql

# Dev compose references (Phase 8)
infra/dev/
  # postgres (single instance, create schemas)
  # redis
  # minio
```

**Bootstrap SQL (spec only):**

```sql
-- Normative bootstrap (not a checked-in app migration in Phase 3)
CREATE SCHEMA IF NOT EXISTS identity;
CREATE SCHEMA IF NOT EXISTS jobs;
CREATE SCHEMA IF NOT EXISTS billing;
CREATE SCHEMA IF NOT EXISTS audit;

-- Optional: revoke public create; grant per-role in Phase 8
```

**Connection conventions:**

| Setting | Convention |
|---------|------------|
| `search_path` | `jobs, identity, billing, audit, public` for modular monolith **or** fully-qualified names always |
| Preferred | **Fully-qualified** `jobs.jobs`, `identity.organizations` in SQL to prevent accidental cross-schema writes |
| Roles | `joborc_app` (DML); `joborc_migrator` (DDL); no superuser in app |

---

## 7. Component Hierarchy (schema package map)

| Package (future) | Schema | Aggregates / tables |
|------------------|--------|---------------------|
| `@joborc/infra-identity-postgres` | `identity` | Organization, User, Membership, Project, Session, Invitation, ApiKey |
| `@joborc/infra-jobs-postgres` | `jobs` | Queue, Job, JobAttempt, DeadLetterJob, IdempotencyKey, OutboxMessage |
| `@joborc/infra-billing-postgres` | `billing` | Plan, Entitlement, UsageCounter (stubs) |
| `@joborc/infra-audit-postgres` | `audit` | AuditEvent |
| `@joborc/infra-jobs-redis` | n/a | LeaseStore, ready ZSET, rate buckets |
| `@joborc/infra-jobs-s3` | n/a | BlobStore |

Domain packages never import drivers. Hierarchy mirrors Clean Architecture (`JOBORC-P1-04`).

---

## 8. Data Flow

### 8.1 Authenticated enqueue with tenant binding

```text
Bearer API key
  → lookup identity.api_keys by key_prefix + verify hash
  → bind TenantScope from key’s organization_id + project_id
  → EntitlementPort.check(scope)
  → JobRepository.saveNew (jobs schema only) + outbox
  → ACK job id (UUIDv7)
```

### 8.2 Redis rebuild after flush

```text
Detect Redis empty / version stamp mismatch
  → Reconciler scans jobs.jobs WHERE status IN ('queued','retrying')
       AND run_at <= now() (+ delayed set for future run_at)
  → Reproject into Redis ready/delayed keys
  → Never invent jobs absent from Postgres
```

### 8.3 Blob orphan GC

```text
Upload blob → TX commit fails
  → blob exists without job row
  → GC worker lists provisional keys older than BLOB_GC_GRACE_HOURS
  → delete if no jobs.payload_ref match
```

---

## 9. Sequence Diagrams

### 9.1 Tenant-scoped enqueue

```mermaid
sequenceDiagram
  autonumber
  participant SDK as SDK
  participant API as api
  participant ID as identity.*
  participant BILL as EntitlementPort
  participant JOB as jobs.*
  participant RD as Redis

  SDK->>API: POST /v1/jobs + Idempotency-Key
  API->>ID: verify api_key → TenantScope
  API->>BILL: allowEnqueue?(scope)
  BILL-->>API: allow + limits
  API->>JOB: BEGIN; INSERT job; INSERT outbox; COMMIT
  API-->>SDK: 200/202 { id }
  Note over RD: Relay projects ready-set asynchronously
```

### 9.2 Cross-tenant read attempt (must fail)

```mermaid
sequenceDiagram
  participant Attacker
  participant API
  participant JOB as JobRepository

  Attacker->>API: GET /v1/jobs/{otherTenantJobId}
  API->>JOB: get(jobId, scope=attacker)
  JOB-->>API: not found / 404
  Note over JOB: Predicate organization_id = scope.org — never leak existence across orgs if product requires (MVP: 404)
```

---

## 10. Mermaid ER (tenancy spine)

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ PROJECTS : contains
  ORGANIZATIONS ||--o{ MEMBERSHIPS : has
  USERS ||--o{ MEMBERSHIPS : joins
  PROJECTS ||--o{ API_KEYS : issues
  PROJECTS ||--o{ QUEUES : owns
  PROJECTS ||--o{ JOBS : owns
  QUEUES ||--o{ JOBS : routes
  JOBS ||--o{ JOB_ATTEMPTS : records

  ORGANIZATIONS {
    uuid id PK
    timestamptz created_at
  }
  PROJECTS {
    uuid id PK
    uuid organization_id FK
  }
  JOBS {
    uuid id PK
    uuid organization_id
    uuid project_id
    uuid queue_id
  }
```

Full ER in [`02-core-er-diagrams.md`](./02-core-er-diagrams.md).

---

## 11. Database (full — architecture level)

### 11.1 ID strategy (ADR-TA-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **UUIDv4** | Ubiquitous; random | Poor B-tree locality; random insert amplification | Reject as default |
| **ULID** (26-char Crockford) | Sortable; human-ish; popular in Node | Not native `uuid` type; string storage; tooling friction vs PG uuid ops | Reject as **default** |
| **UUIDv7** | Time-ordered; RFC direction; fits `uuid` type; good index locality; globally unique | Slightly newer library support; must pin generator | **Select** |
| **Snowflake / KSUID** | High throughput stories | Extra dep; opaque ops | Reject MVP |
| **Serial / identity int** | Small | Guessable; merge/multi-region hostile | **Reject** for public IDs |

**Selected: UUIDv7** stored as Postgres `uuid`, generated in application (or `pg_uuidv7` when available). Wire format: standard 8-4-4-4-12 hex string.

**ULID tradeoff summary:** ULID remains acceptable for **internal** correlation IDs if a team prefers string form, but public JobOrc resource IDs (`organizations.id`, `projects.id`, `jobs.id`, outbox `id`) are **UUIDv7** for type consistency, Stripe-like opacity with sortability, and Phase 2 multi-region note (“globally unique ULID/UUIDv7”) — we pick one.

**Secondary keys:**

| Kind | Format |
|------|--------|
| API key plaintext | `jk_{live\|test}_{random}` — shown once |
| API key storage | `key_prefix` (lookup) + `key_hash` (argon2id/scrypt/bcrypt — Phase 10) |
| Idempotency key | Client string; unique per `(project_id, key)` |

### 11.2 Redis key patterns (not SoR)

Inherited and normalized from `JOBORC-P2-06`:

```text
joborc:{env}:q:{organization_id}:{project_id}:{queue_name}:ready
joborc:{env}:q:{organization_id}:{project_id}:{queue_name}:inflight
joborc:{env}:q:{organization_id}:{project_id}:{queue_name}:delayed
joborc:{env}:lease:{organization_id}:{project_id}:{job_id}
joborc:{env}:rl:{organization_id}:{project_id}:{queue_name}
joborc:{env}:fair:{organization_id}:{project_id}
joborc:{env}:idemcache:{organization_id}:{project_id}:{hash}   # optional short TTL cache only
```

**Rules:**

1. Always include `organization_id` and `project_id` segments.
2. Values are lease metadata / scores — **not** the job payload SoR.
3. TTL on leases mandatory; ready-set rebuildable from Postgres.
4. Never use Redis `FLUSHDB` in runbooks without reconcile job.

### 11.3 Blob (S3) key patterns

From `JOBORC-P2-12`:

```text
org/{organization_id}/proj/{project_id}/env/{environment}/jobs/{job_id}/payload/{generation}
```

| Rule | Detail |
|------|--------|
| Opaque to clients | API fetches via BlobStore; no raw bucket URLs to untrusted clients without authz |
| Integrity | `payload_sha256` + `payload_bytes` on job row |
| Max size | 256 KiB MVP hard reject |
| Inline threshold | ≤32 KiB stored in Postgres (`payload_inline`) |

### 11.4 Column naming (binding)

Per `JOBORC-P1-02` §17:

- Tables: `snake_case` **plural**
- Columns: `snake_case`
- PK: `id`
- FK: `<entity>_id`
- Timestamps: `*_at timestamptz`
- Soft delete: `deleted_at`
- Booleans: `is_` / `has_`

### 11.5 Soft-delete policy (architecture)

| Entity class | Policy |
|--------------|--------|
| organizations, projects, users, memberships | Soft delete (`deleted_at`) for undo / audit |
| api_keys | Soft revoke via `revoked_at` (not reuse deleted_at synonym) |
| jobs, attempts | Prefer terminal status + retention hard delete (P3-10); optional `deleted_at` for user hide |
| outbox | Hard delete/archive after publish + retention |
| idempotency_keys | TTL hard delete |

---

## 12. Interfaces (repository port field maps)

### 12.1 TenantScope (cross-cutting)

| Field | Type | Source |
|-------|------|--------|
| `organizationId` | UUIDv7 | API key / session |
| `projectId` | UUIDv7 | API key / path |
| `actorType` | `api_key` \| `user` \| `system` | Auth |
| `actorId` | uuid / key id | Auth |

### 12.2 Port → store mapping

| Port | Store | Tenant fields required |
|------|-------|------------------------|
| `JobRepository.saveNew` | Postgres `jobs` | org + project |
| `JobRepository.get` | Postgres `jobs` | org + project predicate |
| `LeaseStore.tryAcquire` | Redis | keys include org + project + job |
| `BlobStore.put` | S3 | key includes org + project |
| `EntitlementPort` | billing projection / cache | org (+ plan) |
| `ApiKeyRepository.verify` | `identity.api_keys` | returns scope; does not trust body org |

### 12.3 Schematic contracts (documentation)

```text
TenantScope { organizationId, projectId, actorType, actorId }

JobRepository
  saveNew(scope, cmd, tx): JobId
  get(scope, jobId): Job | null
  transition(scope, jobId, expectedVersion, event): void

LeaseStore
  tryAcquire(scope, jobId, workerId, ttl, fence): AcquireResult

BlobStore
  put(scope, jobId, generation, bytes, sha256): ref
```

---

## 13. API Design (ID formats)

| Resource | Path param | Storage |
|----------|------------|---------|
| Organization | `/v1/organizations/{organizationId}` | `uuid` UUIDv7 |
| Project | `/v1/projects/{projectId}` | `uuid` UUIDv7 |
| Job | `/v1/jobs/{jobId}` | `uuid` UUIDv7 |
| Queue | name slug in API; internal `queues.id` uuid | uuid + unique `(project_id, name)` |

**Cursor:** encode `(created_at, id)` using time-sortable UUIDv7 where helpful; still store explicit `created_at` for clarity.

**N/A:** Full OpenAPI — Phase 4.

---

## 14. Events (outbox columns — placement)

Outbox lives with writer. Minimum columns (shared shape):

| Column | Notes |
|--------|-------|
| `id` | UUIDv7 |
| `organization_id` | Always |
| `project_id` | When applicable |
| `aggregate_type`, `aggregate_id` | Ordering |
| `event_type` | `joborc.<context>.<entity>.<event>.v1` |
| `payload` jsonb | Safe integration payload |
| `headers` jsonb | `traceparent`, etc. |
| `occurred_at`, `created_at`, `published_at` | |
| `publish_attempts`, `available_at` | Relay backoff |

Relay **must not** treat Redis publish as commit.

---

## 15. Security

| Control | Implementation |
|---------|----------------|
| PC-07 isolation | Mandatory tenant columns + repository predicates + tests |
| No cross-tenant FK traversal | Jobs reference project/org IDs as values; no join to mutate billing |
| Key material | Hash only; prefix index for lookup |
| Blob paths | Server-composed; reject client-supplied keys |
| Redis | AUTH + network isolation; no payload SoR |
| SQL injection | Parameterized queries only (Phase 4) |
| RLS later | Policies on `organization_id` using session GUC `joborc.organization_id` |

---

## 16. Performance

| Concern | Approach |
|---------|----------|
| Shared cluster noisy neighbor | Entitlement quotas; statement timeouts; per-tenant fair claim (Redis) |
| UUID index locality | UUIDv7 reduces random insert IO vs v4 |
| Schema qualification | Avoid `search_path` surprises |
| Hot path | Enqueue touches `jobs` schema only after authz |
| Connection pooling | PgBouncer transaction pooling; no session RLS in MVP (another reason RLS deferred) |

---

## 17. Testing

| Test | Asserts |
|------|---------|
| Tenant isolation suite | User A cannot read User B job by ID |
| Predicate lint / review | SQL in infra packages includes org/project |
| Redis flush drill | Jobs remain; reconcile restores ready-set |
| Blob orphan drill | GC removes unreferenced keys |
| ID uniqueness | UUIDv7 generator under concurrency |
| Schema ownership | ESLint/package boundaries forbid jobs → billing table imports |

---

## 18. Future Expansion

| Capability | When | Prep now |
|------------|------|----------|
| Postgres RLS | Growth | Columns ready; avoid pooling blockers or use session mode |
| Schema-per-tenant | Enterprise rare | Not assumed in queries; keep tenant_id filters anyway |
| DB-per-tenant | Enterprise | Repository ports already abstract connection |
| Cell-based architecture | Scale | `home_region` / `cell_id` nullable columns reserved on orgs/projects |
| Read replicas | Scale | Selective CQRS; no replica-as-SoR for enqueue |

---

## 19. Implementation Order

1. Accept ADR-TA-001…004 (this doc).
2. Create logical schemas in migration bootstrap (Phase 4).
3. Land identity tables (P3-03) before jobs (P3-04) for FK-free ID references (jobs stores org/project uuids **without** cross-schema FK **or** with FK — see decision below).
4. Wire Redis/S3 adapters behind ports.
5. Add reconcile + blob GC workers.
6. Consider RLS only after connection pooling strategy frozen.

### 19.1 Cross-schema foreign keys (ADR-TA-005)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. FK from `jobs.jobs.project_id` → `identity.projects.id` | Referential integrity | Couples deploy/migrations; plane boundary blur | **Reject for MVP** |
| B. No cross-schema FK; application validates project exists via port | Plane purity | Orphan risk if deleted incorrectly | **Select** |
| C. Soft FK via triggers | Clever | Opaque | Reject |

Jobs tables store `organization_id` / `project_id` as uuid columns with indexes, validated at enqueue by Identity/ProjectConfig ports — **not** by cross-schema FK.

---

## 20. Review Checklist

- [x] Purpose cites PC-01/PC-07 and Phase 2 SoR roles
- [x] Goals include measurable success signals
- [x] Scope / non-goals explicit; documentation-only honored
- [x] Requirements FR/NFR complete
- [x] ADR-TA-001 shared DB selected with alternatives
- [x] ADR-TA-002 repository-enforced tenancy; RLS optional later
- [x] Logical schemas identity/jobs/billing/audit + per-writer outbox
- [x] Folder structure / migrations layout specified
- [x] Component hierarchy (schema package map) present
- [x] Data flow for enqueue, Redis rebuild, blob GC
- [x] Sequence diagrams present
- [x] Mermaid tenancy spine ER present
- [x] Database section: UUIDv7 selected; ULID tradeoffs recorded
- [x] Redis key patterns documented as non-SoR
- [x] S3 blob keys + 32 KiB / 256 KiB cited
- [x] Interfaces map ports to stores + TenantScope
- [x] API Design ID formats stated
- [x] Events outbox column placement stated
- [x] Security section addresses isolation
- [x] Performance noisy-neighbor notes present
- [x] Testing isolation drills listed
- [x] Future expansion escape hatches listed
- [x] Implementation order + no cross-schema FK decision
- [x] Review checklist unchecked for parent green

---

## 21. Extended decision summary

| ID | Decision |
|----|----------|
| ADR-TA-001 | Shared Postgres + row-level org/project |
| ADR-TA-002 | Repository-enforced tenancy; RLS later |
| ADR-TA-003 | Schemas: identity, jobs, billing, audit; outbox per writer |
| ADR-TA-004 | UUIDv7 public IDs |
| ADR-TA-005 | No cross-schema FKs between control and data |

**End of JOBORC-P3-01**
