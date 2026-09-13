# Queue Service — Repositories

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-QS-REPO` |
| **Phase** | 4 — Backend Services |
| **Status** | Authorized 2026-09-09 |
| **Owner** | Staff Backend / Data-plane |
| **Depends on** | [`README.md`](./README.md), `JOBORC-P3-04`, `JOBORC-P3-01`, `JOBORC-P1-04` |
| **Blocks** | `infra-jobs-postgres` adapters; Phase 12 scaffolding |

---

## 1. Purpose

Specify **ports** `JobRepository`, `QueueRepository`, and `IdempotencyRepository` and their column mappings to Phase 3 tables so adapters cannot invent schemas or drop tenant predicates.

---

## 2. Goals

| Goal | Signal |
|------|--------|
| 1:1 port ↔ P3 tables | Every field traced |
| Tenant-safe by construction | `TenantRef` on every method |
| UoW/outbox friendly | Mutations accept `UnitOfWork` |
| Test fakes trivial | Interface-segregated |

---

## 3. Scope

In: Jobs/Queues/Idempotency ports + attempt/DLQ helpers. Out: Redis `LeaseStore` detailed algorithms (see worker-runtime + P2-06); S3 client internals.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| REPO-01 | No method without `organizationId`+`projectId` (except pure id generators) |
| REPO-02 | CAS updates require `expectedVersion` |
| REPO-03 | Idempotency unique `(project_id, key)` |
| REPO-04 | Adapters use snake_case columns; domain uses camelCase |
| REPO-05 | UUIDv7 generated in app (or pg_uuidv7) per P3-01 |

---

## 5. Architecture

```mermaid
flowchart TB
  UC[Application] --> Ports
  subgraph Ports
    JR[JobRepository]
    QR[QueueRepository]
    IR[IdempotencyRepository]
    AR[AttemptRepository]
    DR[DeadLetterRepository]
    UoW[UnitOfWork + Outbox]
  end
  JR --> PG[(jobs.jobs)]
  QR --> PG2[(jobs.queues)]
  IR --> PG3[(jobs.idempotency_keys)]
  AR --> PG4[(jobs.job_attempts)]
  DR --> PG5[(jobs.dead_letter_jobs)]
  UoW --> PG6[(jobs.outbox_messages)]
```

**Decision ADR-REPO-QS-001 — separate Attempt/DLQ ports vs JobRepository god interface**

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. One JobRepository does all | Few types | Fat; hard fakes | Reject |
| B. Segregated ports | ISP; clear TX boundaries | More types | **Select** |
| C. Generic `Repository<T>` | DRY theater | Weak typing | Reject |

---

## 6. Folder Structure

```text
packages/application-jobs/src/ports/
  job-repository.ts
  queue-repository.ts
  idempotency-repository.ts
  attempt-repository.ts
  dead-letter-repository.ts
  unit-of-work.ts
packages/infra-jobs-postgres/src/
  job-repository.pg.ts
  ...
```

---

## 7. Component Hierarchy

Application depends on ports → infra implements → composition root wires DI (`apps/api`, `apps/worker`).

---

## 8. Data Flow

```text
Enqueue:
  uow.begin()
  idempotency.reserveOrGet()
  queues.getByNameOrCreate()
  jobs.insert()
  outbox.write(enqueued)
  uow.commit()
```

---

## 9. Sequences

```mermaid
sequenceDiagram
  participant UC
  participant IR as IdempotencyRepository
  participant JR as JobRepository
  participant UoW

  UC->>UoW: begin
  UC->>IR: reserve(key, fingerprint)
  alt new
    UC->>JR: insert(job)
    UC->>UoW: outbox.enqueued
  else same fingerprint
    UC->>JR: get(existingJobId)
  else mismatch
    UC->>UoW: rollback
  end
  UC->>UoW: commit
```

---

## 10. Database mapping

### 10.1 `QueueRepository` ↔ `jobs.queues`

| Port field | Column |
|------------|--------|
| id | `id` |
| organizationId | `organization_id` |
| projectId | `project_id` |
| name | `name` |
| description | `description` |
| concurrencyLimit | `concurrency_limit` |
| defaultPriority | `default_priority` |
| visibilityTimeoutSeconds | `visibility_timeout_seconds` |
| rateLimitPerSecond | `rate_limit_per_second` |
| isPaused | `is_paused` |
| createdAt | `created_at` |
| updatedAt | `updated_at` |
| deletedAt | `deleted_at` |

Methods: `insert`, `getByName`, `list`, `update`, `softDelete`.

### 10.2 `JobRepository` ↔ `jobs.jobs`

| Port field | Column |
|------------|--------|
| id | `id` |
| organizationId | `organization_id` |
| projectId | `project_id` |
| queueId | `queue_id` |
| jobType | `job_type` |
| status | `status` |
| priority | `priority` |
| runAt | `run_at` |
| version | `version` |
| attemptCount | `attempt_count` |
| maxAttempts | `max_attempts` |
| idempotencyKey | `idempotency_key` |
| payloadStorage | `payload_storage` |
| payloadInline | `payload_inline` |
| payloadRef | `payload_ref` |
| payloadSha256 | `payload_sha256` |
| payloadBytes | `payload_bytes` |
| timeoutSeconds | `timeout_seconds` |
| lockedByWorkerId | `locked_by_worker_id` |
| lockFencedAt | `lock_fenced_at` |
| lastErrorCode | `last_error_code` |
| lastErrorMessage | `last_error_message` |
| scheduledJobId | `scheduled_job_id` |
| traceparent | `traceparent` |
| timestamps | `created_at`/`updated_at`/`started_at`/`finished_at`/`deleted_at` |

Methods:

```ts
interface JobRepository {
  insert(job: NewJob, uow: UnitOfWork): Promise<Job>;
  get(tenant: TenantRef, id: Uuid): Promise<Job | null>;
  list(tenant: TenantRef, q: ListJobsQuery): Promise<CursorPage<JobSummary>>;
  casUpdate(tenant: TenantRef, id: Uuid, expectedVersion: number, patch: JobPatch, uow: UnitOfWork): Promise<Job>;
  listRunnableForReconcile(batch: number): Promise<Job[]>; // internal worker; still tenant-aware rows
}
```

`casUpdate` SQL shape (cite P3-04):

```sql
UPDATE jobs.jobs SET status=$1, version=version+1, ... , updated_at=now()
WHERE id=$id AND organization_id=$org AND project_id=$proj AND version=$expected;
-- 0 rows → concurrency conflict
```

### 10.3 `IdempotencyRepository` ↔ `jobs.idempotency_keys`

| Port field | Column |
|------------|--------|
| id | `id` |
| organizationId | `organization_id` |
| projectId | `project_id` |
| key | `key` |
| requestFingerprint | `request_fingerprint` (or equiv hash column per P3-04) |
| jobId | `job_id` |
| expiresAt | `expires_at` |
| createdAt | `created_at` |

```ts
interface IdempotencyRepository {
  /** Insert; on conflict return existing row for compare */
  tryInsert(row: NewIdempotency, uow: UnitOfWork): Promise<IdempotencyResult>;
  get(tenant: TenantRef, key: string): Promise<IdempotencyRecord | null>;
}
```

Unique: `(project_id, key)`.

### 10.4 Attempts ↔ `jobs.job_attempts`

| Port field | Column |
|------------|--------|
| id | `id` |
| jobId | `job_id` |
| organizationId / projectId | tenant cols |
| attemptNumber | `attempt_number` |
| status | `status` |
| workerId | `worker_id` |
| startedAt / finishedAt | timestamps |
| errorCode / errorMessage | error cols |

Unique `(job_id, attempt_number)`.

### 10.5 DLQ ↔ `jobs.dead_letter_jobs`

Map `jobId`, tenant, `reasonCode`, `lastError*`, `deadLetteredAt`; unique on `job_id`.

### 10.6 Outbox ↔ `jobs.outbox_messages`

Not a “repository” for product reads; `UnitOfWork.outbox.append(...)`.

---

## 11. Interfaces (full port sketches)

```ts
type TenantRef = { organizationId: Uuid; projectId: Uuid };

type Uuid = string; // UUIDv7

interface QueueRepository {
  insert(q: NewQueue, uow: UnitOfWork): Promise<Queue>;
  getByName(tenant: TenantRef, name: string): Promise<Queue | null>;
  getById(tenant: TenantRef, id: Uuid): Promise<Queue | null>;
  list(tenant: TenantRef, cursor: Cursor): Promise<CursorPage<Queue>>;
  update(tenant: TenantRef, name: string, patch: QueuePatch, uow: UnitOfWork): Promise<Queue>;
}

interface AttemptRepository {
  insertRunning(a: NewAttempt, uow: UnitOfWork): Promise<Attempt>;
  finalize(tenant: TenantRef, attemptId: Uuid, result: AttemptResult, uow: UnitOfWork): Promise<Attempt>;
  listForJob(tenant: TenantRef, jobId: Uuid): Promise<Attempt[]>;
}

interface DeadLetterRepository {
  insert(row: NewDeadLetter, uow: UnitOfWork): Promise<DeadLetter>;
  list(tenant: TenantRef, cursor: Cursor): Promise<CursorPage<DeadLetter>>;
  getByJobId(tenant: TenantRef, jobId: Uuid): Promise<DeadLetter | null>;
}
```

---

## 12. API Design

Repositories are internal; HTTP never calls SQL. Presenters map `Job` → API DTO (queue name join via `QueueRepository` or denormalized read model).

---

## 13. Events

Repositories do not emit events; use-cases append outbox via UoW after successful mutations.

---

## 14. Security

- Adapters **must** include tenant predicates on every SQL.
- Integration tests attempt cross-tenant get-by-id → null/404 path.
- No string-concat SQL; parameterized only.
- Soft-delete queues: unique index filtered `deleted_at IS NULL` (P3-04).

---

## 15. Performance

| Concern | Approach |
|---------|----------|
| List jobs | Covering index; summary DTO without payload |
| Reconcile scan | `status IN ('queued','retrying') AND run_at<=now()` batched |
| Idempotency | Hot unique index `(project_id, key)` |
| CAS | Single-row updates; avoid long transactions spanning Redis |

**Decision:** Redis lease ops **outside** PG transaction; order = PG commit then Redis, or lease then PG with compensating reclaim — selected pattern documented in README claim recipe (lease Redis → CAS PG; on PG fail release Redis).

---

## 16. Testing

| Test | Detail |
|------|--------|
| Fake in-memory repos | Unit use-cases |
| PG integration | Unique idempotency; CAS 0-row; tenant isolation |
| Migration conformance | Columns exist per P3-04 |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Read models / CQRS projections | List dashboards |
| Partitioned `jobs` | P3-09 |
| RLS | Optional enterprise (P3-01 deferred) |

---

## 18. Implementation Order

1. `TenantRef` + UoW.
2. QueueRepository.
3. IdempotencyRepository.
4. JobRepository insert/get/list.
5. casUpdate + AttemptRepository.
6. DeadLetterRepository.
7. Outbox append helper.

---

## 19. Review Checklist

- [x] Purpose maps ports to P3
- [x] Segregated ports ADR
- [x] Full column maps for queues/jobs/idempotency
- [x] CAS SQL cited
- [x] TenantRef mandatory
- [x] Attempts + DLQ included
- [x] Security predicates
- [x] Performance notes
- [x] Implementation order
- [x] Checklist `- [ ]`

---

## 20. UnitOfWork Contract

```ts
interface UnitOfWork {
  begin(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  /** Same SQL transaction connection */
  getClient(): DbClient;
  outbox: OutboxWriter;
}
```

Rules:

1. Repositories accepting `uow` must use `uow.getClient()`, never a free pool client.
2. Nested use-case calls share the same UoW only when explicitly passed — no thread-local magic without documentation.
3. Redis lease operations are **not** part of UoW; document compensation.

---

## 21. Mapping Tests (contractual)

Every column in P3-04 dictionaries for queues/jobs/idempotency/attempts/DLQ must appear in an adapter select/insert list test (`expect(sql).toContain('organization_id')` style or snapshot of column arrays). This prevents silent drift.

---

## 22. Soft Delete Behavior

| Entity | Soft delete | Unique behavior |
|--------|-------------|-----------------|
| queues | `deleted_at` | Partial unique on active names |
| jobs | optional hide | Retention uses `finished_at` primarily |
| idempotency | expire via `expires_at` | Sweeper deletes expired |

---

## 23. Review Checklist (expanded)

- [x] UoW contract defined
- [x] Column mapping tests required
- [x] Soft delete notes present
