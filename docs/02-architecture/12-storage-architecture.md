# Storage Architecture — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P2-12` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Software Architect / DevOps Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md), [`../01-engineering/04-architecture-rules.md`](../01-engineering/04-architecture-rules.md), [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md), [`../01-engineering/11-testing-standards.md`](../01-engineering/11-testing-standards.md) |
| **Blocks** | Phase 3 Database physical schema; Phase 4 adapters; Phase 8 backup runbooks |
| **Related** | [`13-metrics-monitoring.md`](./13-metrics-monitoring.md), [`14-deployment-topology.md`](./14-deployment-topology.md), [`15-multi-region-strategy.md`](./15-multi-region-strategy.md) |
| **Quality bar** | Stripe durability clarity · Supabase Postgres-first · Trigger.dev / Inngest payload pragmatism |

---

## 1. Purpose

This document defines JobOrc’s **logical storage architecture**: which store owns which truth, how large job payloads move between inline rows and object storage, how leases/rate limits use Redis without becoming the system of record, and how ports keep vendors replaceable.

JobOrc’s product promise — durable background work via `await jobs.enqueue(...)` — requires:

1. **Postgres** as the sole **system of record (SoR)** for acknowledged jobs (Phase 0 NFR-02: RPO ≈ 0 for ACK’d enqueues; reject Redis-only queues).
2. **Redis** for ephemeral coordination (leases, caches, rate-limit counters) — never the durability spine.
3. **S3-compatible object storage** for large / externalized payloads.
4. An **optional search index later** (not MVP SoR).

**Documentation only** — topologies in markdown/Mermaid. No application or IaC code in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ST-G1 | One unambiguous SoR for job lifecycle state | Enqueue ACK implies durable Postgres commit (or equivalent atomic persist) |
| ST-G2 | Clear store responsibilities (no dual-write ambiguity) | ADR table + ownership matrix approved |
| ST-G3 | Payload size strategy preserves p99 budget | Inline vs object threshold configurable; cites NFR-01 / NFR-09 |
| ST-G4 | Tenancy isolation encoded at storage access paths | Cross-tenant tests required (NFR-07, G-SEC-1) |
| ST-G5 | Ports enable vendor swap | Domain never imports Postgres/Redis/S3 SDKs (P1 AR-R01, FS-G3) |
| ST-G6 | Backup/retention/encryption documented at architecture level | Phase 8 can implement without reinventing policy |

### 2.1 Non-goals

- Physical DDL / indexes (Phase 3).
- Choosing a specific managed Postgres SKU SKU-by-SKU (Phase 8 may refine).
- Customer BYOK / dedicated DB (Enterprise Phase 11; leave extension points only).
- Full-text search product UX (Growth+).

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Logical stores | Postgres, Redis, object storage, optional search |
| Ownership | What each store may and must not hold |
| Payload policy | Inline vs externalized threshold (config) |
| Tenancy | Org/project scoping of stored data |
| Backup & retention | High-level RPO/RTO alignment + product retention (NFR-10) |
| Encryption at rest | Defaults + KMS posture |
| Ports / replaceability | Repository, LeaseStore, BlobStore, SearchIndex |
| Failure modes | Store outages mapped to product behavior |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Table schemas, partitioning | Phase 3 |
| CDC pipelines / warehouse | Phase 8+ analytics |
| Multi-region replica topology | [`15-multi-region-strategy.md`](./15-multi-region-strategy.md) |
| Customer-facing “export my data” UX | Product / Enterprise |

### 3.3 Documentation-only constraint

Snippets are contracts. No Terraform, Docker Compose, or migration SQL as source of truth here.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| ST-R01 | Job lifecycle state (queued → running → terminal) persists in Postgres before enqueue ACK | P0 | NFR-02, AR-R05 |
| ST-R02 | Redis may hold leases, idempotency short caches, rate-limit counters — not sole job truth | P0 | MVP durability decision |
| ST-R03 | Payloads above configured threshold are stored in object storage; row holds pointer + metadata | P0 | NFR-09 |
| ST-R04 | Every tenant-owned row/object key is scoped by `org_id` / `project_id` (and environment) | P0 | AR-R06, FR-SEC-04 |
| ST-R05 | Domain depends on ports only: `JobRepository`, `LeaseStore`, `BlobStore`, (later) `SearchIndex` | P0 | FS-G3, testing ports |
| ST-R06 | Outbox rows live in the same Postgres transaction as state transitions they describe | P0 | AR-R05 |
| ST-R07 | Object keys are opaque; clients never construct cross-tenant paths | P0 | Security standards |
| ST-R08 | Retention policy deletable: job history ≥ 7 days MVP (NFR-10); blobs GC’d with jobs | P0 | NFR-10 |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| ST-NFR-01 | Enqueue path durable persist within ACK latency budget | p99 ≤ 200 ms aspirational / ≤ 500 ms beta (NFR-01, G-PERF-1) | Phase 0 |
| ST-NFR-02 | Acknowledged job loss | Sev-1 = 0 in rolling 90d (G-REL-2) | Phase 0 |
| ST-NFR-03 | Max payload | Configurable; MVP default **256 KiB** (NFR-09) | Phase 0 |
| ST-NFR-04 | Encryption at rest | All stores: provider-managed keys at minimum (Enterprise E0) | `11-enterprise-scope` |
| ST-NFR-05 | Backup | Point-in-time recovery for Postgres; object versioning optional | This doc §15 |
| ST-NFR-06 | Search lag (future) | Eventually consistent OK; never blocks enqueue ACK | Growth |

### 4.3 Decision — Store roles (ADR)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Redis-only queue SoR | Fast ACK | Violates durability promise; G-REL-2 risk | **Reject** (Phase 0 already rejected) |
| B. Dual-write Redis + Postgres async ACK | Fast | Loss window before Postgres | **Reject** |
| C. Postgres SoR + Redis coordination + S3 large payloads | Trust + scale | More moving parts | **Select (MVP)** |
| D. DynamoDB / document DB as SoR | Scale marketing | Weak relational invariants for outbox/leases UX | **Reject for MVP** |
| E. Customer-managed Postgres | Enterprise story | Ops tax; not “easiest” PLG | **Defer** (Enterprise) |

**Selected tech picks (MVP):**

| Concern | Pick | Replaceability |
|---------|------|----------------|
| SoR RDBMS | **PostgreSQL 16+** (managed: Amazon RDS / Aurora PostgreSQL or equivalent) | `JobRepository` / outbox adapter |
| Coordination | **Redis 7+** (managed ElastiCache / Memorystore / Redis Cloud) | `LeaseStore`, `RateLimiter`, `Cache` ports |
| Object storage | **S3-compatible** (AWS S3 primary; MinIO for local) | `BlobStore` |
| Search (later) | **OpenSearch** or **Postgres full-text** first spike | `SearchIndex` port — **not wired in MVP** |

---

## 5. Architecture

### 5.1 Logical topology

```mermaid
flowchart TB
  subgraph App["Deployables"]
    API[api]
    WRK[worker]
    SCH[scheduler]
    OUT[outbox-relay]
    DASH[dashboard → api]
  end

  subgraph Ports["Application ports"]
    JR[JobRepository]
    LS[LeaseStore]
    BS[BlobStore]
    RL[RateLimiter]
    SI[SearchIndex optional]
  end

  subgraph Stores["Logical stores"]
    PG[(PostgreSQL SoR)]
    RD[(Redis)]
    S3[(S3-compatible blobs)]
    OS[(Search index later)]
  end

  API --> JR & LS & BS & RL
  WRK --> JR & LS & BS
  SCH --> JR
  OUT --> JR
  JR --> PG
  LS --> RD
  RL --> RD
  BS --> S3
  SI -.-> OS
  PG -.->|async index later| OS
```

### 5.2 Ownership matrix

| Data class | SoR | Hot path helpers | Forbidden |
|------------|-----|------------------|-----------|
| Job identity, status, attempts, schedules | Postgres | Redis lease token for active claim | Redis as only copy |
| Integration outbox | Postgres (same TX) | Relay cursor in Redis optional | Publish before commit |
| Job payload ≤ threshold | Postgres `payload` / TOAST | — | Logging raw payload |
| Job payload > threshold | Object store | Postgres pointer + hash + size | Orphan blobs without GC plan |
| Worker leases / heartbeats | Lease intent in Postgres optional; **lease lock in Redis** | — | Lease without Postgres job row |
| Rate limits / quotas counters | Entitlement config in Postgres | Redis counters | Redis-only quota truth long-term |
| API keys | Postgres hashes only | — | Plaintext keys |
| Dashboard sessions | Provider / Postgres | Redis session cache optional | |
| Full-text job search | Future index | — | Blocking enqueue on index write |

### 5.3 Principles

1. **Persist-then-ACK** (Phase 0 durability decision).
2. **One writer path for job aggregates** via repository port (AR-R03).
3. **Idempotent blob writes** keyed by content hash or job_id + generation.
4. **Fail closed** on SoR unavailable for enqueue; Redis outage degrades claim/rate-limit with explicit policy (§14).
5. **Region pin** field reserved on org/project for multi-region later ([`15`](./15-multi-region-strategy.md)) — single-region MVP.

---

## 6. Folder Structure

Aligned with [`03-folder-structures.md`](../01-engineering/03-folder-structures.md):

```text
packages/
  domain-jobs/                 # no storage imports
  application-jobs/
    ports/
      job-repository.ts        # contract only
      lease-store.ts
      blob-store.ts
      rate-limiter.ts
      search-index.ts          # stub / unused MVP
  infra-jobs-postgres/         # JobRepository + outbox + migrations
  infra-jobs-redis/            # LeaseStore, RateLimiter, caches
  infra-jobs-s3/               # BlobStore (AWS SDK / S3 API)
  infra-jobs-search-*/         # later
  infra-observability-otel/
apps/
  api/                         # composition root wires ports
  worker/
  scheduler/
  outbox-relay/
```

Local/dev:

```text
infra/dev/                     # Phase 8 — compose references only
  # postgres, redis, minio — not authored in Phase 2
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  UC[Enqueue / Claim / Complete use cases]
  UC --> JR[JobRepository port]
  UC --> BS[BlobStore port]
  UC --> LS[LeaseStore port]
  UC --> RL[RateLimiter port]

  JR --> PGAdapter[PostgresJobRepository]
  BS --> S3Adapter[S3BlobStore]
  LS --> RedisLease[RedisLeaseStore]
  RL --> RedisRL[RedisRateLimiter]

  PGAdapter --> PG[(Postgres)]
  S3Adapter --> OBJ[(Object storage)]
  RedisLease --> RD[(Redis)]
  RedisRL --> RD
```

| Component | Responsibility |
|-----------|----------------|
| `JobRepository` | CRUD + transactional state machine + outbox insert |
| `BlobStore` | `put` / `get` / `delete` / `presign` (internal only MVP) |
| `LeaseStore` | Acquire, renew, release, fence tokens |
| `RateLimiter` | Sliding window / token bucket per project/key |
| `SearchIndex` | Async projection (future) |

---

## 8. Data Flow

### 8.1 Small payload enqueue (inline)

```text
Client → API → validate size ≤ max
  → begin TX
  → insert job row with payload_inline
  → insert outbox event
  → commit
  → ACK { job_id }
  → (async) outbox-relay notifies workers / webhooks
```

### 8.2 Large payload enqueue (externalized)

```text
Client → API → size > PAYLOAD_INLINE_THRESHOLD
  → generate blob_key (tenant-scoped)
  → BlobStore.put(payload)          # before or in careful order — see sequence
  → begin TX
  → insert job row with payload_ref, payload_sha256, payload_bytes
  → outbox
  → commit
  → ACK
```

**Ordering rule:** Prefer **upload blob → commit row pointing to blob**. If commit fails, mark blob for GC. Never ACK without Postgres commit. Never commit a row pointing to a missing blob without repair path.

### 8.3 Claim / lease

```text
Worker → claim API
  → JobRepository.select_for_claim (Postgres)
  → LeaseStore.acquire (Redis) with fence token
  → update attempt row
  → return job + payload (inline or BlobStore.get)
```

---

## 9. Sequence / Mermaid

### 9.1 Enqueue with externalized payload

```mermaid
sequenceDiagram
  autonumber
  participant C as Client/SDK
  participant API as api
  participant BS as BlobStore
  participant PG as Postgres
  participant OB as outbox-relay

  C->>API: POST enqueue (payload)
  API->>API: size > threshold?
  API->>BS: put(tenantKey, bytes, sha256)
  BS-->>API: ok(etag)
  API->>PG: BEGIN; INSERT job(payload_ref); INSERT outbox; COMMIT
  PG-->>API: committed
  API-->>C: 202/200 + job_id (ACK)
  OB->>PG: read outbox
  OB-->>OB: publish integration events
```

### 9.2 Redis outage during claim

```mermaid
sequenceDiagram
  participant W as Worker
  participant API as api
  participant PG as Postgres
  participant RD as Redis

  W->>API: claim
  API->>PG: load next eligible job
  API->>RD: SET lease NX
  RD-->>API: UNAVAILABLE
  API-->>W: 503 / retryable JOBORC-* (fail closed on lease)
  Note over API: Do not silently claim without lease fence in MVP
```

---

## 10. Database (logical)

Phase 3 owns DDL. Logical entities:

| Entity | Store | Notes |
|--------|-------|-------|
| `Organization`, `Project`, `Environment` | Postgres | Tenancy roots; `home_region` nullable for future pin |
| `Job` | Postgres | Status, schedule refs, payload_inline XOR payload_ref |
| `JobAttempt` | Postgres | Outcome, error code, timings |
| `OutboxMessage` | Postgres | Same TX as aggregate change |
| `ApiKey` | Postgres | Hashed secret (FR-SEC-03) |
| `QuotaPolicy` | Postgres | Plan limits |
| `Lease` | Redis keyspace | `lease:{project}:{job}` → worker_id, fence, expiry |
| `RateLimitBucket` | Redis | `rl:{project}:{window}` |
| `PayloadObject` | Object store | Key: `org/{org}/proj/{proj}/env/{env}/jobs/{job}/payload/{gen}` |
| `JobSearchDoc` | Search (later) | Projection of status + safe metadata |

**Payload columns (logical):**

| Field | Meaning |
|-------|---------|
| `payload_storage` | `inline` \| `object` |
| `payload_inline` | JSON/bytes nullable |
| `payload_ref` | Object key |
| `payload_sha256` | Integrity |
| `payload_bytes` | Size for quotas/billing |

---

## 11. Interfaces

### 11.1 Port contracts (schematic)

```text
JobRepository
  saveNewJob(cmd): JobId          # in TX with outbox
  transition(jobId, event): void
  getForWorker(jobId, tenant): Job
  list(dashboardQuery): Page

BlobStore
  put(key, bytes, contentType, sha256): ETag
  get(key): Bytes
  delete(key): void
  exists(key): bool

LeaseStore
  tryAcquire(jobId, workerId, ttl, fence): AcquireResult
  renew(jobId, workerId, fence, ttl): bool
  release(jobId, workerId, fence): void

RateLimiter
  checkAndConsume(tenantKey, cost): Allow|Deny

SearchIndex (future)
  upsert(doc): void
  delete(jobId): void
```

### 11.2 Config knobs

| Config | Default (MVP proposal) | Purpose |
|--------|------------------------|---------|
| `PAYLOAD_MAX_BYTES` | `262144` (256 KiB) | Hard reject (NFR-09) |
| `PAYLOAD_INLINE_THRESHOLD_BYTES` | `32768` (32 KiB) | Below → inline; above → object |
| `PAYLOAD_INLINE_THRESHOLD_BYTES=0` | — | Force all object (ops experiment) |
| `JOB_HISTORY_RETENTION_DAYS` | `7` | NFR-10 floor |
| `BLOB_GC_GRACE_HOURS` | `24` | Orphan cleanup after failed TX |
| `REDIS_LEASE_TTL_SECONDS` | `30` (+ heartbeat) | Claim fencing |
| `POSTGRES_STATEMENT_TIMEOUT_MS` | tuned | Protect enqueue p99 |

---

## 12. API Design

Storage is not a public API. Public surfaces ([`09-api-standards.md`](../01-engineering/09-api-standards.md)) remain:

| API | Storage implication |
|-----|---------------------|
| `POST .../jobs` | Persist-then-ACK; may externalize payload transparently |
| `GET .../jobs/{id}` | Resolve inline or fetch blob server-side (do not leak raw bucket URLs to untrusted clients without authz) |
| Worker claim/complete | Lease + Postgres transitions |
| Admin retention (future) | Deletes rows + blobs |

**SDK contract:** Callers always send payload bytes/JSON once; JobOrc chooses inline vs object. No customer “upload URL” required in MVP (simplifies DX for PC-01).

**Future:** Presigned upload for multi-MB payloads (Growth) — still behind `BlobStore` port.

---

## 13. Events

| Event (integration) | When | Payload (safe) |
|---------------------|------|----------------|
| `job.enqueued` | After Postgres commit | job_id, project_id, size, storage_mode |
| `job.claimed` | After lease + transition | job_id, attempt, worker_id |
| `job.completed` / `job.failed` | Terminal transition | codes, not raw payload |
| `job.payload_gc_requested` | Retention / orphan | payload_ref |

Outbox in Postgres is the **publication authority** (AR-R05). Blob existence is not an event source of truth.

---

## 14. Security

Cites [`10-security-standards.md`](../01-engineering/10-security-standards.md):

| Control | Storage implication |
|---------|---------------------|
| Tenant isolation | All queries and object keys include tenant scope; integration tests mandatory |
| Encryption at rest | Postgres, Redis (transit + at-rest where offered), S3 SSE-S3 or SSE-KMS |
| Encryption in transit | TLS to all stores |
| Secrets | DB/Redis/S3 credentials in secret manager only ([`14-deployment-topology.md`](./14-deployment-topology.md)) |
| Payload hygiene | Never log raw payloads (FR-LOG-07); store hash/size only in ops logs |
| API keys | Hashed in Postgres; not in Redis |
| Object ACL | Private buckets; no public-read; IAM least privilege per deployable |
| Backup access | Restricted role; encrypted snapshots |

**STRIDE focus:** Tampering with object pointers, cross-tenant key guessing, Redis lease theft → fence tokens + short TTL.

---

## 15. Performance

| Path | Store interaction | Budget alignment |
|------|-------------------|------------------|
| Enqueue inline | 1 Postgres TX | Primary path for NFR-01 |
| Enqueue externalized | 1 PUT + 1 Postgres TX | Still under G-PERF-1; threshold keeps most jobs inline |
| Claim | Postgres read/update + Redis SET | NFR-04 claim freshness |
| Dashboard list | Postgres indexes only | Search index later for heavy filters |

**Redis is not a write-behind cache for job state** in MVP — avoids dual-write bugs.

**Connection pooling:** API/worker use pooled Postgres; avoid per-request new connections (p99).

---

## 16. Backup, retention, recovery (high-level)

| Store | Backup | Retention | Recovery note |
|-------|--------|-----------|---------------|
| Postgres | Continuous PITR (e.g. 7–35 days window configurable) | Job rows per `JOB_HISTORY_RETENTION_DAYS`; operational backups longer | RPO for infra backup ≠ product ACK RPO; product ACK RPO ≈ 0 via sync commit |
| Redis | AOF/RDB optional; **treat as ephemeral** | Lease TTL | Rebuild from Postgres on cold start |
| Object storage | Versioning optional; cross-region later | GC with job retention + grace | Restore pointers with DB |

**Product claims placeholders** (align multi-region doc later):

- Acknowledged enqueue **RPO ≈ 0** (NFR-02).
- Platform restore from backup **RTO**: architecture placeholder **≤ 4h** Sev-1 target for single-region MVP (ops refine in Phase 8) — **not** a customer contract until GA packaging.

---

## 17. Testing

Cites [`11-testing-standards.md`](../01-engineering/11-testing-standards.md):

| Layer | What |
|-------|------|
| Unit | Payload routing (inline vs object) with fake `BlobStore` |
| Integration | Postgres repository + transactions + outbox atomicity |
| Integration | Redis lease fence / expiry |
| Integration | MinIO/S3 put-get-delete; orphan GC |
| Contract | Cross-tenant isolation queries |
| Chaos (later) | Redis down → claim fails closed; Postgres down → enqueue 5xx |

---

## 18. Future Expansion

| Capability | Storage impact | Corner-avoidance |
|------------|----------------|------------------|
| Multi-MB payloads | Presigned PUT; higher max | Keep `BlobStore` |
| Search / analytics | OpenSearch or warehouse CDC | Async only |
| BYOK / CMK | SSE-KMS per tenant | Key id on project |
| Dedicated Postgres | Separate DSN in composition root | Ports unchanged |
| Hot/cold tiering | Move old payloads to cheaper storage class | Pointer stays |
| Workflows | Additional aggregates in Postgres | Same SoR rules |

---

## 19. Implementation Order

1. Define ports in `application-jobs` (Phase 4 scaffolding).
2. `infra-jobs-postgres` + migrations for job + outbox (Phase 3/4).
3. Wire persist-then-ACK enqueue path; measure p99.
4. `infra-jobs-redis` leases + rate limits.
5. `infra-jobs-s3` + threshold config; integration tests with MinIO.
6. Retention job + blob GC.
7. Backup runbooks (Phase 8).
8. Optional `SearchIndex` when product prioritizes search.

---

## 20. Review Checklist

- [x] Postgres confirmed as sole SoR for acknowledged jobs
- [x] Redis responsibilities limited to leases/cache/rate limits
- [x] S3-compatible object storage selected for large payloads
- [x] `PAYLOAD_INLINE_THRESHOLD_BYTES` and `PAYLOAD_MAX_BYTES` documented
- [x] Ordering rule for blob put vs Postgres commit approved
- [x] Tenancy encoded in keys and repository contracts
- [x] Encryption at rest called out for all stores
- [x] Backup/retention aligned with NFR-10 and G-REL-2
- [x] Ports listed and mapped to `infra-*` packages (P1 folders)
- [x] Search index explicitly deferred (non-blocking)
- [x] Failure modes for Redis/Postgres/S3 outages documented
- [x] No IaC/app code introduced in this phase
- [x] Cross-links to Phase 0 SLOs/NFRs and Phase 1 standards present

---

## 21. References

- Phase 0: [`10-mvp-scope.md`](../00-product/10-mvp-scope.md) NFR-01…10; durability alternatives table  
- Phase 0: [`14-success-metrics.md`](../00-product/14-success-metrics.md) G-REL-2, G-PERF-1, G-SEC-1  
- Phase 0: [`11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) residency / E0 encryption  
- Phase 1: Architecture rules, folder structures, security, testing, logging  
