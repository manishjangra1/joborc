# Phase 3 — Database Design (Index)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-00` |
| **Phase** | 3 — Database Design |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Quality bar** | Stripe schema rigor · Supabase Postgres-first clarity · Temporal durability instincts |
| **Depends on** | Phase 0 Product (`../00-product/`); Phase 1 Engineering (`../01-engineering/`) — **Complete**; Phase 2 Architecture (`../02-architecture/`) — **Wave A Complete / Approved** |
| **Blocks** | Phase 4 Backend Services (`../04-backend/`) — no OpenAPI freeze or repository adapters without Phase 3 physical model |

---

## 1. Purpose

Phase 3 establishes the **physical data constitution** for JobOrc: how tenancy is encoded, which Postgres logical schemas own which tables, how jobs/queues/attempts/idempotency/outbox are modeled for `await jobs.enqueue(...)` (Phase 0 **PC-01**), and how Redis/S3 remain non-SoR helpers per Phase 2 storage law (`JOBORC-P2-12`).

This phase answers:

1. **Where** durable truth lives (shared Postgres cluster, row-level `organization_id` / `project_id`).
2. **What** tables, constraints, indexes, and enums implement control-plane identity and data-plane jobs.
3. **How** transactional outbox, payload inline/blob split (≤32 KiB inline config; max 256 KiB), and leases (Redis) compose without dual-write lies.
4. **When** Phase 4 may implement repositories (exit criteria below).

**Documentation-only constraint:** Phase 3 produces **normative schema specifications** in markdown. `CREATE TABLE` / index DDL appear as **specification**, not as checked-in runnable application migrations. No application TypeScript. Migration *layout* and ordering are specified so Phase 4/8 can implement without inventing ownership.

Without Phase 3, Phase 4 invents tenant predicates inconsistently, dual-writes Redis as SoR, or breaks PC-07 isolation. Phase 3 is the anti-fragmentation layer for **data shape**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G3-1 | Freeze tenancy model for MVP | Shared DB + row-level org/project; repository-enforced; RLS deferred optional |
| G3-2 | Full ER coverage for MVP + enterprise stubs | Mermaid ER approved; stub tables named not implemented |
| G3-3 | Jobs hot path indexes designed | Enqueue, claim-eligible scan, attempt history, idempotency unique constraints documented |
| G3-4 | Outbox columns and publication semantics frozen | Matches `JOBORC-P2-04` / `JOBORC-P1-04` AR-R05 |
| G3-5 | Payload storage policy encoded in schema | Inline XOR blob_ref; cites P2-12 thresholds |
| G3-6 | Cite Phase 1 naming without drift | `snake_case` plural tables; `organization_id` + `project_id` on tenant tables; UUID preference |
| G3-7 | Unblock Phase 4 with implementable DDL specs | Review checklists ready for parent green |

---

## 3. Scope

### 3.1 In scope (Phase 3)

| Area | Deliverable | Path | Wave |
|------|-------------|------|------|
| Phase index & sequencing | This document | `00-index.md` | A |
| Data architecture & tenancy | Shared cluster ADR, schemas, IDs, Redis/S3 keys | `01-data-architecture-tenancy.md` | A |
| Core ER diagrams | Full Mermaid erDiagram MVP + stubs | `02-core-er-diagrams.md` | A |
| Identity & organizations | Orgs, users, memberships, projects, sessions, invitations, api_keys | `03-identity-organizations-schema.md` | A |
| Queues, jobs, attempts | queues, jobs, attempts, payloads, DLQ, idempotency, leases note | `04-queues-jobs-attempts-schema.md` | A |
| Schedules & workflows | Cron/deferred stubs + growth workflow stubs | `05-schedules-workflows-schema.md` | B |
| Metrics & logs | Product metrics projections / attempt log retention shape | `06-metrics-logs-schema.md` | B |
| Billing & usage | Plans, entitlements stubs, usage counters | `07-billing-usage-schema.md` | B |
| Audit & events | Audit trail + outbox deep dive | `08-audit-events-schema.md` | B |
| Indexes, constraints, partitions | Cross-cutting physical design | `09-indexes-constraints-partitions.md` | B |
| Retention & deletion | NFR-10, GC, soft-delete policies | `10-retention-deletion-policies.md` | B |
| Migration & versioning | Expand/contract, naming, tooling | `11-migration-versioning-strategy.md` | B |

### 3.2 Explicitly out of scope

| Topic | Owning phase | Why deferred |
|-------|--------------|--------------|
| Runnable migration files in app repos | Phase 4 / 8 | Docs are SoT until adapters land |
| Application repository TypeScript | Phase 4 | Ports mapped here; code later |
| OpenAPI path freeze | Phase 4 | Needs this schema |
| Dashboard UI | Phases 5–6 | Consumes APIs, not DDL |
| Customer BYOK / DB-per-tenant provisioning | Phase 11 | Extension points only in P3-01 |
| Multi-region physical topology | P2-15 + Phase 8 | Single-region MVP; IDs globally unique |

### 3.3 Relationship to `README.md`

[`README.md`](./README.md) remains a short gate summary. **This index (`00-index.md`) is authoritative** for reading order, catalog status, exit criteria, and citations. Update both when status changes.

---

## 4. Requirements

### 4.1 Functional requirements (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P3-01 | Every Phase 3 doc includes Purpose, Goals, Scope, Requirements, Architecture, Folder Structure (migrations layout), Component Hierarchy (N/A or schema package map), Data Flow, Sequence Diagrams and/or Mermaid ER, Database (full), Interfaces (repository port field maps), API Design (N/A or ID formats), Events (outbox columns), Security, Performance, Testing, Future Expansion, Implementation Order, Review Checklist with `- [ ]` items | P0 |
| FR-P3-02 | Every major decision includes alternatives, tradeoffs, and selected rationale (ADR style) | P0 |
| FR-P3-03 | Docs cite Phase 2: Postgres SoR; Redis not durable SoR; S3 for large payloads (inline ≤32 KiB config, max 256 KiB); transactional outbox; control vs data plane; tenant isolation | P0 |
| FR-P3-04 | Docs cite Phase 1 naming: tables `snake_case` plural; columns `snake_case`; `organization_id` + `project_id` on tenant tables; UUIDs preferred | P0 |
| FR-P3-05 | Control and data contexts do not share writeable tables across bounded contexts (AR-R04); collaborate via IDs + outbox events | P0 |
| FR-P3-06 | Wave A (P3-00…P3-04) must be complete before Phase 4 repository scaffolding | P0 |
| FR-P3-07 | Wave B (P3-05…P3-11) must be complete before production retention/partition freeze | P0 |

### 4.2 Non-functional requirements (documentation quality)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P3-01 | Depth | Principal Data Architect; implementable without inventing columns |
| NFR-P3-02 | Length / density | ~3,000–6,000 words or equivalent tables/DDL/diagrams per major doc |
| NFR-P3-03 | Comparables | Stripe / Supabase schema rigor |
| NFR-P3-04 | Consistency | Product name **JobOrc**; north-star DX `await jobs.enqueue(...)` |
| NFR-P3-05 | Traceability | Document IDs `JOBORC-P3-*` |
| NFR-P3-06 | Spec vs code | DDL is normative markdown; no TS app code |

---

## 5. Architecture (Phase 3 Documentation Architecture)

```mermaid
flowchart TB
  subgraph P0["Phase 0"]
    PC["PC-01…PC-07"]
  end
  subgraph P1["Phase 1"]
    NAM["JOBORC-P1-02 naming"]
    AR["JOBORC-P1-04 outbox / CA"]
  end
  subgraph P2["Phase 2"]
    CP["Control plane"]
    DP["Data plane"]
    STOR["P2-12 stores"]
  end
  subgraph P3A["Phase 3 Wave A"]
    IDX["00-index"]
    TEN["01-tenancy"]
    ER["02-ER"]
    ID["03-identity"]
    JOB["04-jobs"]
  end
  subgraph P3B["Phase 3 Wave B"]
    SCH["05…11"]
  end
  subgraph P4["Phase 4"]
    BE["Backend adapters"]
  end

  PC --> IDX
  NAM --> TEN
  AR --> JOB
  CP --> ID
  DP --> JOB
  STOR --> TEN
  IDX --> TEN --> ER --> ID --> JOB
  JOB --> P3B
  JOB --> BE
  P3B --> BE
```

### 5.1 Decision: Wave A gates Phase 4 scaffolding; Wave B deepens retention/partitions

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. All 12 docs before any Phase 4 | Maximum consistency | Blocks adapter spikes too long | Reject |
| B. Start Phase 4 after tenancy only | Fast | Jobs schema invents itself | Reject |
| C. Wave A (00–04) unlocks Phase 4 ports/DDL implementation; Wave B before GA retention/partition freeze | Parallelizes safely | Two exit gates | **Select** |

**Rationale:** Identity + jobs/outbox/idempotency are the minimum physical model for PC-01. Schedules, billing stubs, partitions, and retention policies can iterate while adapters land — but **must** freeze before public GA durability SLOs.

### 5.2 Decision: documentation-first schema constitution

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Migrations-first in repo | Fast feedback | Tribal schema; review theater | Reject |
| B. Thin ER one-pager | Alignment theater | Insufficient for multi-tenant jobs | Reject |
| C. Full Phase 3 pack with DDL specs + ADRs | Upfront cost | Stripe-grade; Phase 4-ready | **Select** |

---

## 6. Folder Structure (migrations layout — normative)

Logical layout for when Phase 4/8 materializes migrations (not authored as app code in this phase):

```text
docs/03-database/                 # This phase — SoT for schema design
  README.md
  00-index.md                     # Authority
  01-data-architecture-tenancy.md
  02-core-er-diagrams.md
  03-identity-organizations-schema.md
  04-queues-jobs-attempts-schema.md
  05-schedules-workflows-schema.md
  06-metrics-logs-schema.md
  07-billing-usage-schema.md
  08-audit-events-schema.md
  09-indexes-constraints-partitions.md
  10-retention-deletion-policies.md
  11-migration-versioning-strategy.md

# Future implementation tree (Phase 4+) — cited, not created here:
packages/
  infra-identity-postgres/migrations/
  infra-jobs-postgres/migrations/
  infra-billing-postgres/migrations/   # stubs early
apps/
  api/                               # composition roots only
```

**Migration package ownership (binding):**

| Logical Postgres schema | Owning infra package (future) | Plane |
|-------------------------|-------------------------------|-------|
| `identity` | `infra-identity-postgres` | Control |
| `jobs` | `infra-jobs-postgres` | Data |
| `billing` | `infra-billing-postgres` | Control |
| `audit` | `infra-audit-postgres` (or shared) | Cross-cutting read |
| `outbox` | Co-located with writing context (jobs/identity) — **same DB TX** | Per writer |

**Invariant:** Cross-context **no shared mutable tables**. Outbox tables may live in the writer’s schema (`jobs.outbox_messages`, `identity.outbox_messages`) or a dedicated `outbox` schema with **ownership column** — decided in P3-01 / P3-08; Wave A prefers **per-writer schema** for TX locality.

---

## 7. Component Hierarchy (Catalog)

| ID | Document | Primary schema components | Plane |
|----|----------|---------------------------|-------|
| P3-00 | Index | Reading order, gates, citations | Meta |
| P3-01 | Tenancy & data architecture | Cluster ADR, logical schemas, ID strategy, Redis/S3 keys | Both |
| P3-02 | Core ER | Full entity graph | Both |
| P3-03 | Identity | organizations, users, memberships, projects, sessions, invitations, api_keys | Control |
| P3-04 | Jobs | queues, jobs, job_attempts, payloads, dead_letter_jobs, idempotency_keys | Data |
| P3-05…11 | Wave B | Schedules, metrics, billing, audit, indexes, retention, migrations | Mixed |

**Schema package map (logical):**

```text
identity.*     → Organization, User, Membership, Project, Session, Invitation, ApiKey
jobs.*         → Queue, Job, JobAttempt, JobPayload, DeadLetterJob, IdempotencyKey
billing.*      → Plan stubs, UsageCounter stubs (Wave B)
audit.*        → AuditEvent (Wave B)
outbox (writer)→ OutboxMessage columns (Wave A sketched in P3-04; deep P3-08)
```

---

## 8. Data Flow (Phase progression)

```mermaid
flowchart LR
  P0[Phase 0 PC-01…PC-07] --> P1[Phase 1 Standards]
  P1 --> P2[Phase 2 Architecture]
  P2 --> P3A[Phase 3 Wave A]
  P3A --> P4[Phase 4 Backend]
  P3A --> P3B[Phase 3 Wave B]
  P3B --> GA[GA retention freeze]
```

**Enqueue data path (schema touchpoints):**

```text
SDK await jobs.enqueue
  → API auth (identity.api_keys)
  → entitlements port (billing projection; not join)
  → BEGIN TX
      jobs.jobs + payload columns / blob_ref
      jobs.idempotency_keys (optional)
      jobs.outbox_messages
  → COMMIT  (= ACK durability)
  → relay → Redis ready-set (not SoR)
  → worker claim (Redis lease) + jobs.job_attempts
```

---

## 9. Sequence Diagrams

### 9.1 Phase 3 authorization → Phase 4 unlock

```mermaid
sequenceDiagram
  participant P2 as Phase 2 Wave A
  participant Rev as Data Architecture Review
  participant P3 as Phase 3 Wave A
  participant P4 as Phase 4

  P2->>P3: Store roles + plane boundaries
  P3->>Rev: Tenancy + ER + Identity + Jobs DDL specs
  Rev->>P3: Checklist greens (parent)
  P3->>P4: Authorize repository adapters + migrations
```

### 9.2 Reading order for a new data architect

```mermaid
sequenceDiagram
  participant A as Data Architect
  participant IDX as 00-index
  participant TEN as 01-tenancy
  participant ER as 02-ER
  participant ID as 03-identity
  participant JOB as 04-jobs

  A->>IDX: Status, catalog, citations
  A->>TEN: Shared DB ADR + schemas + IDs
  A->>ER: Full graph cardinalities
  A->>ID: Control-plane tables
  A->>JOB: Data-plane hot path tables
```

---

## 10. Mermaid Diagrams (index view)

```mermaid
flowchart TB
  subgraph Cluster["Shared Postgres MVP"]
    I[(identity)]
    J[(jobs)]
    B[(billing stubs)]
    A[(audit)]
  end
  RD[(Redis leases / ready — not SoR)]
  S3[(S3 blobs > inline threshold)]

  API[apps/api] --> I & J & B
  WRK[apps/worker] --> J & RD & S3
  RELAY[outbox-relay] --> J
  RELAY --> RD
```

---

## 11. Database (full — phase inventory)

Phase 3 **owns** physical/logical schema. Store roles inherited from Phase 2:

| Store | Role | Phase 3 ownership |
|-------|------|-------------------|
| PostgreSQL 16+ | Sole SoR for ACK’d jobs, identity, outbox | Full DDL specs |
| Redis 7+ | Leases, ready indexes, rate counters | Key patterns only (P3-01); **no** durable job truth |
| S3-compatible | Payloads above inline threshold | Key patterns + `payload_ref` columns |
| Search (later) | Projection | Stub only |

**Catalog of Wave A tables (normative names):**

| Schema | Table | Doc |
|--------|-------|-----|
| identity | `organizations`, `users`, `memberships`, `projects`, `sessions`, `invitations`, `api_keys` | P3-03 |
| jobs | `queues`, `jobs`, `job_attempts`, `dead_letter_jobs`, `idempotency_keys`, `outbox_messages` | P3-04 |
| jobs | payload as columns on `jobs` (inline XOR blob) — optional `job_payloads` if split | P3-04 |
| billing | usage stubs (minimal FK targets) | P3-02 / P3-07 |
| enterprise stubs | `oauth_connections`, `sso_configs` (DDL stubs / reserved) | P3-03 |

---

## 12. Interfaces (repository port field maps — index)

| Port (Phase 2) | Primary tables | Doc |
|----------------|----------------|-----|
| `OrganizationRepository` / identity ports | `organizations`, `memberships`, `projects` | P3-03 |
| `ApiKeyRepository` | `api_keys` | P3-03 |
| `JobRepository` | `jobs`, `job_attempts`, `idempotency_keys`, outbox | P3-04 |
| `QueueRepository` | `queues` | P3-04 |
| `LeaseStore` | Redis keys (not Postgres SoR) | P3-01 / P3-04 |
| `BlobStore` | S3 keys + `jobs.payload_*` | P3-01 / P3-04 |
| `OutboxPort` | `*.outbox_messages` | P3-04 / P3-08 |

Field-level maps live in the owning schema docs — not duplicated here beyond the index.

---

## 13. API Design (ID formats — boundary)

Public API remains OpenAPI `/v1` (Phase 4). Phase 3 freezes **ID representation**:

| Concept | Public / wire | Storage | Notes |
|---------|---------------|---------|-------|
| Resource IDs | UUID string (RFC 4122 / UUIDv7 hex) | `uuid` (preferred) or `bytea`/`char(26)` if ULID — **see P3-01 selection: UUIDv7** | Never sequential ints as public IDs |
| Idempotency keys | Opaque string (max length TBD Phase 4; schema `varchar(256)`) | Unique per project scope | Header `Idempotency-Key` |
| API keys | `jk_live_…` / `jk_test_…` plaintext shown once | Hash + prefix lookup columns | P3-03 |
| Cursor pagination | Opaque cursor encoding created_at + id | Index-aligned | Phase 1 API law |

---

## 14. Events (outbox columns — index)

Normative outbox column set (detail in P3-04 / P3-08), citing `JOBORC-P2-04`:

| Column | Type (logical) | Purpose |
|--------|----------------|---------|
| `id` | uuid (UUIDv7) | Unique event id |
| `organization_id` | uuid | Tenant |
| `project_id` | uuid nullable | When applicable |
| `aggregate_type` | text | e.g. `job` |
| `aggregate_id` | uuid | Ordering key |
| `event_type` | text | `joborc.jobs.job.enqueued.v1` |
| `payload` | jsonb | Versioned integration payload (no raw job body secrets) |
| `headers` | jsonb | traceparent, content-type |
| `occurred_at` | timestamptz | Domain time |
| `created_at` | timestamptz | Insert time |
| `published_at` | timestamptz null | Relay success |
| `publish_attempts` | int | Relay retries |
| `available_at` | timestamptz | Backoff |

Same-TX rule: outbox insert **must** commit with the aggregate mutation it describes.

---

## 15. Security

| Concern | Phase 3 stance |
|---------|----------------|
| Tenant isolation (PC-07) | Every tenant table has `organization_id`; project-scoped resources also `project_id`; repository predicates mandatory |
| RLS | Optional later; **not** MVP sole control (P3-01) |
| API key secrets | Hash only (`api_keys.key_hash`); plaintext never stored |
| Payload hygiene | No plaintext secrets in outbox; hash/size only in ops |
| Soft delete | `deleted_at` where product needs undo; hard delete for retention GC (P3-10) |
| Plane isolation | No FK from `jobs.*` to `billing.*` mutable joins in hot path |

---

## 16. Performance

| Path | Schema implication |
|------|--------------------|
| Enqueue ACK | Single TX: job + optional idempotency + outbox; hot indexes on `(project_id, created_at)` |
| Claim eligibility | Redis primary; Postgres reconcile indexes on `(queue_id, status, run_at, priority)` |
| Dashboard lists | Selective CQRS later; avoid claim-path contention (partitions in Wave B) |
| Payload | Inline ≤32 KiB keeps TOAST reasonable; >threshold → S3 |

---

## 17. Testing

| Layer | Phase 3 expectation |
|-------|---------------------|
| Design review | Checklists on every doc |
| Schema invariants | Unique constraints for idempotency, key prefix, membership uniqueness documented |
| Tenant isolation tests | Phase 4/9 implement; design requires predicates |
| Migration dry-run | Phase 8; expand/contract rules in P3-11 |

---

## 18. Future Expansion

| Capability | Earliest | Prep in Wave A |
|------------|----------|----------------|
| Postgres RLS | Growth / Enterprise | Tenant columns already mandatory |
| Schema-per-tenant / DB-per-tenant | Enterprise | Rejected for MVP; escape hatches in P3-01 |
| Partitioned `jobs` by time | Scale | `created_at` indexes; P3-09 |
| Workflows | Post-MVP | Stub entities in P3-02 / P3-05 |
| Multi-region | P2-15 | UUIDv7 globally unique |

---

## 19. Implementation Order

1. Green Phase 2 Wave A citations (done) — Phase 3 authorized **2026-09-09**.
2. Author Wave A: P3-01 → P3-02 → P3-03 → P3-04 (this pack).
3. Data architecture review: tenancy ADR + ER + identity + jobs DDL.
4. Unlock Phase 4 repository ports / migration scaffolding against Wave A.
5. Author Wave B P3-05…P3-11 before GA retention/partition freeze.
6. Never treat Redis as SoR in migrations or adapters.

---

## 20. Product & Engineering Citations

### 20.1 Phase 0

| ID | Implication |
|----|-------------|
| **PC-01** | Schema optimizes trustworthy enqueue ACK |
| **PC-07** | Tenant isolation columns + predicates |
| MVP scope | Org + project + API keys + jobs + attempts + DLQ + idempotency |

### 20.2 Phase 1

| Decision | Source | Use |
|----------|--------|-----|
| Tables `snake_case` plural; columns `snake_case` | P1-02 §17 | All DDL |
| `organization_id` + `project_id` | P1-02 §17 | Tenant tables |
| UUIDs preferred | P1-02 | PK strategy refined to UUIDv7 in P3-01 |
| Transactional outbox | P1-04 | Outbox columns |
| Clean Architecture ports | P1-04 | Repository field maps |

### 20.3 Phase 2

| Decision | Source | Use |
|----------|--------|-----|
| Postgres SoR + Redis hot path | P2-03, P2-06, P2-12 | Jobs schema + leases note |
| Inline ≤32 KiB; max 256 KiB | P2-12 | Payload columns |
| Control vs data plane | P2-02, P2-03 | Schema split |
| Outbox + relay | P2-04 | Events section |

---

## 21. Exit Criteria

### 21.1 Wave A → Phase 4 unlock

- [x] Tenancy ADR selected (shared DB + row-level) with alternatives recorded (P3-01)
- [x] ID strategy selected (UUIDv7) with ULID tradeoffs (P3-01)
- [x] Full Mermaid ER for MVP + enterprise stubs (P3-02)
- [x] Identity DDL specs complete: orgs, users, memberships, projects, sessions, invitations, api_keys (P3-03)
- [x] Jobs DDL specs complete: queues, jobs, attempts, payloads, DLQ, idempotency, outbox, optimistic concurrency (P3-04)
- [x] Redis lease key patterns documented (not SoR)
- [x] S3 blob key patterns + payload XOR constraint documented
- [x] Phase 1 naming + Phase 2 store roles cited consistently
- [x] Review checklists green (parent)

### 21.2 Wave B → GA data freeze

- [x] Schedules/workflows stubs (P3-05)
- [x] Metrics/logs schema (P3-06)
- [x] Billing/usage (P3-07)
- [x] Audit & events deep dive (P3-08)
- [x] Indexes/partitions (P3-09)
- [x] Retention/deletion (P3-10)
- [x] Migration versioning (P3-11)

---

## 22. Review Checklist

- [x] Purpose ties Phase 3 to PC-01 and Phase 2 store roles
- [x] Goals measurable with success signals
- [x] Scope / out-of-scope explicit; documentation-only honored
- [x] Requirements include FR/NFR tables
- [x] Architecture diagram + Wave A/B decision recorded
- [x] Folder structure (migrations layout) listed
- [x] Component hierarchy (catalog) complete
- [x] Data flow and sequence diagrams present
- [x] Mermaid diagrams present
- [x] Database inventory lists Wave A tables
- [x] Interfaces map ports → tables
- [x] API Design freezes ID formats at boundary
- [x] Events list outbox columns
- [x] Security cites PC-07 and hashed API keys
- [x] Performance calls out enqueue/claim indexes
- [x] Testing expectations stated
- [x] Future expansion does not violate PC-05
- [x] Implementation order gates Phase 4 correctly
- [x] Catalog P3-00…P3-11 listed with wave assignment
- [x] Blocks Phase 4 stated explicitly

---

## 23. Catalog Register

| ID | Document | Wave | Status |
|----|----------|------|--------|
| P3-00 | Index | A | Authorized 2026-09-09 |
| P3-01 | Data Architecture & Tenancy | A | In progress |
| P3-02 | Core ER Diagrams | A | In progress |
| P3-03 | Identity & Organizations Schema | A | In progress |
| P3-04 | Queues, Jobs, Attempts Schema | A | In progress |
| P3-05 | Schedules & Workflows Schema | B | Planned |
| P3-06 | Metrics & Logs Schema | B | Planned |
| P3-07 | Billing & Usage Schema | B | Planned |
| P3-08 | Audit & Events Schema | B | Planned |
| P3-09 | Indexes, Constraints, Partitions | B | Planned |
| P3-10 | Retention & Deletion Policies | B | Planned |
| P3-11 | Migration & Versioning Strategy | B | Planned |

---

## 24. Reading Path by Role

| Role | Read order |
|------|------------|
| Principal Data Architect | 00→01→02→03→04 |
| Identity / control lead | 00→01→02→03 |
| Jobs / data-plane lead | 00→01→02→04 |
| Backend Phase 4 lead | 00→04→03→01 |
| SRE | 00→01→04 (leases/S3) → later 09/10 |

---

## 25. Decision Register (Wave A quick index)

| ID | Decision | Doc |
|----|----------|-----|
| D-P3-01 | Shared Postgres + row-level tenancy; RLS optional later | P3-01 |
| D-P3-02 | Logical schemas: identity, jobs, billing, audit, outbox-per-writer | P3-01 |
| D-P3-03 | Public IDs: **UUIDv7** (ULID rejected as default) | P3-01 |
| D-P3-04 | Payload inline XOR blob_ref; ≤32 KiB / max 256 KiB | P3-04 |
| D-P3-05 | Leases in Redis; Postgres job state remains SoR | P3-04 |
| D-P3-06 | Optimistic concurrency via `version` on `jobs` | P3-04 |

---

## 26. Explicit Non-Decisions Deferred to Wave B

| Topic | Why wait |
|-------|----------|
| Exact partition ranges for `jobs` | Need volume assumptions (P3-09) |
| Audit table shape depth | Depends on security review (P3-08) |
| Billing meter grain | Product pricing iteration (P3-07) |
| Expand/contract migration tooling pick | Phase 8 alignment (P3-11) |

Wave A is sufficient to model Phase 4 repositories without these.

---

**End of JOBORC-P3-00**
