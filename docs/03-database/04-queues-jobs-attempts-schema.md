# Queues, Jobs, Attempts Schema — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-04` |
| **Phase** | 3 — Database Design |
| **Status** | Draft complete — awaiting data architecture review greens |
| **Owner** | Principal Data Architect / Data-plane lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md), [`01-data-architecture-tenancy.md`](./01-data-architecture-tenancy.md), [`02-core-er-diagrams.md`](./02-core-er-diagrams.md), `JOBORC-P2-03`, `JOBORC-P2-06`, `JOBORC-P2-12`, Phase 1 naming & outbox |
| **Blocks** | Phase 4 `JobRepository` / `QueueRepository` adapters; worker claim persistence; idempotent enqueue |
| **Quality bar** | Temporal execution durability · SQS visibility semantics · Stripe idempotency · Supabase row rigor |

---

## 1. Purpose

This document is the **normative physical schema** for JobOrc’s data-plane core: `queues`, `jobs`, `job_attempts`, payload storage (inline XOR blob ref), `dead_letter_jobs`, `idempotency_keys`, and `outbox_messages`. It records **job state enums**, **optimistic concurrency (`version`)**, **priority / `run_at` / visibility**, hot-path indexes, and the explicit note that **leases live in Redis** (not Postgres SoR).

This is the schema that makes **`await jobs.enqueue(...)`** (PC-01) real: persist-before-ACK in Postgres, project to Redis for claim, record attempts, retry/DLQ, idempotency.

**Documentation only.** DDL is specification. No application TypeScript. Cites Phase 2: Postgres SoR; Redis not durable SoR; S3 for large payloads (**inline ≤32 KiB** config, **max 256 KiB**); transactional outbox; control vs data plane isolation; tenant columns `organization_id` + `project_id`.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| JQ-G1 | Durable job aggregate with state machine | Enum/CHECK + transitions documented |
| JQ-G2 | Optimistic concurrency | `version` column + CAS updates |
| JQ-G3 | Payload policy encoded | XOR inline vs blob_ref; size columns |
| JQ-G4 | Idempotent enqueue | Unique `(project_id, key)` |
| JQ-G5 | Attempt history first-class | `job_attempts` append-only-ish |
| JQ-G6 | DLQ inspectable | `dead_letter_jobs` or equivalent |
| JQ-G7 | Outbox same-TX | Columns frozen |
| JQ-G8 | Hot-path indexes | Enqueue, reconcile, list, outbox drain |
| JQ-G9 | Leases non-SoR | Redis patterns only |

---

## 3. Scope

### 3.1 In scope

| Table / topic | Notes |
|---------------|-------|
| `jobs.queues` | Named queue config per project |
| `jobs.jobs` | Aggregate + payload columns (inline preferred) |
| `jobs.job_attempts` | Per-execution tries |
| `jobs.dead_letter_jobs` | Terminal parking metadata |
| `jobs.idempotency_keys` | Enqueue idempotency |
| `jobs.outbox_messages` | Integration events |
| States, version, priority, run_at | |
| Redis leases note | Visibility timeout coordination |
| Optional `job_payloads` | **Rejected as default** — columns on `jobs` |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| schedules / cron tables | P3-05 |
| Partition DDL ranges | P3-09 |
| Retention TTLs product copy | P3-10 |
| Identity tables | P3-03 |
| Physical Redis Lua scripts | Phase 4 / P2-06 |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| JQ-R01 | Enqueue inserts job (+ idempotency + outbox) in one TX before ACK | P0 | P2-03 DP-R01 |
| JQ-R02 | Support client `Idempotency-Key` unique per project | P0 | P1-09 |
| JQ-R03 | Job states: queued, running, succeeded, failed, retrying, cancelled | P0 | P2-03 |
| JQ-R04 | `version` for optimistic concurrency on transitions | P0 | This doc |
| JQ-R05 | `priority` int; higher preferred within fairness | P0 | P2-06 |
| JQ-R06 | `run_at` / available time for delay & retry | P0 | P2-06 |
| JQ-R07 | Payload ≤256 KiB; inline ≤32 KiB else S3 ref | P0 | P2-12 |
| JQ-R08 | Attempts recorded with timings and error summary | P0 | MVP |
| JQ-R09 | Exhausted attempts → failed + dead_letter record | P0 | P2-03 |
| JQ-R10 | Tenant columns on all tables | P0 | P1-02, PC-07 |
| JQ-R11 | No cross-schema FK to identity | P0 | P3-01 ADR-TA-005 |
| JQ-R12 | Redis holds lease/VT; Postgres remains lifecycle SoR | P0 | P2-06 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| JQ-NFR-01 | Enqueue TX simple | Prefer single-row job insert + outbox |
| JQ-NFR-02 | Reconcile scan | Index supports status+run_at+queue |
| JQ-NFR-03 | Dashboard list | (project_id, created_at DESC) |
| JQ-NFR-04 | Naming | snake_case plural (P1-02) |

---

## 5. Architecture

### 5.1 Decision: Payload storage shape (ADR-JQ-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Separate `job_payloads` 1:1 | Narrow jobs row; easier TOAST isolation | Extra join on claim; more TX complexity | Reject MVP default |
| B. Inline columns on `jobs` (`payload_storage`, `payload_inline`, `payload_ref`, …) | One row fetch; matches P2-12 logical fields | Wide rows if abused | **Select** |
| C. Always S3 | Uniform | Latency/cost for tiny jobs | Reject (threshold exists) |

**Selected B.** Constraint: exactly one of inline or object mode populated.

### 5.2 Decision: Dead-letter table vs status-only (ADR-JQ-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `status=failed` only | Fewer tables | DLQ UX/filter weaker; reason history thin | Reject sole |
| B. `dead_letter_jobs` side table | Clear DLQ listing; reason_code; redrive metadata | Dual write on terminal fail | **Select** |
| C. Separate queue_messages DLQ | Broker-like | Duplicates job SoR | Reject |

On terminal failure: update `jobs.status='failed'`, insert `dead_letter_jobs`, outbox `job.failed` / `job.dead_lettered`.

### 5.3 Decision: Optimistic concurrency (ADR-JQ-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `SELECT FOR UPDATE` only | Simple | Hold locks longer on claim path | Use as supplement, not sole |
| B. `version` integer CAS | Clear lost-update detection; worker-safe | App must increment | **Select** |
| C. Event-sourced only | Pure | Heavy MVP | Reject |

```text
UPDATE jobs SET status=$1, version=version+1, ...
 WHERE id=$id AND organization_id=$org AND project_id=$proj AND version=$expected
 -- 0 rows ⇒ conflict / stale lease fence failure
```

### 5.4 Decision: Visibility / leases (ADR-JQ-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Postgres `visibility_timeout_until` as sole lease | One store | Hot claim contention | Reject sole |
| B. Redis lease + fence; Postgres status `running` + attempt | Fast claim; durable state | Dual-store discipline | **Select** (P2-06) |
| C. Lease table in Postgres | Auditable | Write amplification | Optional Growth audit |

**Normative:** No MVP `job_leases` table. Lease token + VT in Redis keys (P3-01 patterns). Postgres reflects `status=running`, `locked_by_worker_id`, `lock_fenced_at` **optional denormalized fields** for dashboard — see column dictionary.

### 5.5 State machine

```mermaid
stateDiagram-v2
  [*] --> queued: enqueue
  queued --> running: claim
  running --> succeeded: complete
  running --> retrying: fail_retryable
  running --> failed: fail_terminal
  retrying --> queued: run_at_reached
  queued --> cancelled: cancel
  running --> cancelled: cancel_if_supported
  failed --> queued: manual_retry
  succeeded --> [*]
  failed --> [*]
  cancelled --> [*]
```

### 5.6 Control plane isolation

Jobs schema stores `organization_id` / `project_id` as uuid values validated via ports at enqueue — **no FK** to `identity.projects` (P3-01).

---

## 6. Folder Structure (migrations layout)

```text
packages/infra-jobs-postgres/migrations/    # Phase 4+
  0001_create_schema_jobs.sql
  0002_queues.sql
  0003_jobs.sql
  0004_job_attempts.sql
  0005_dead_letter_jobs.sql
  0006_idempotency_keys.sql
  0007_outbox_messages.sql
  0008_hot_path_indexes.sql
```

---

## 7. Component Hierarchy (schema package map)

```text
jobs (schema)
├── queues                 # routing + defaults (VT, concurrency, RL config)
├── jobs                   # aggregate + payload columns + version
├── job_attempts           # execution history
├── dead_letter_jobs       # terminal park
├── idempotency_keys       # enqueue dedupe
└── outbox_messages        # integration events

Redis (non-schema)
├── ready / delayed / inflight ZSETs
└── lease keys + fence tokens

S3 (non-schema)
└── payload objects referenced by jobs.payload_ref
```

---

## 8. Data Flow

### 8.1 Enqueue (inline payload)

```text
validate size ≤ 256KiB
if size ≤ 32KiB → payload_storage=inline
BEGIN
  optional INSERT idempotency_keys ON CONFLICT RETURN existing job_id
  INSERT jobs (...)
  INSERT outbox_messages (joborc.jobs.job.enqueued.v1)
COMMIT  → ACK
relay → Redis ready or delayed by run_at
```

### 8.2 Enqueue (externalized payload)

```text
BlobStore.put(tenant key)
BEGIN
  INSERT jobs (payload_storage=object, payload_ref, sha256, bytes)
  INSERT outbox
COMMIT → ACK
GC blob if TX failed (grace)
```

### 8.3 Claim / complete

```text
Redis lease acquire (fence)
BEGIN
  UPDATE jobs SET status=running, version=version+1 WHERE version=expected AND status=queued
  INSERT job_attempts (running)
COMMIT
… execute …
BEGIN
  UPDATE jobs succeeded/failed/retrying + version
  UPDATE/INSERT attempt finished
  optional INSERT dead_letter_jobs
  INSERT outbox
COMMIT
Redis ack/release
```

---

## 9. Sequence Diagrams

### 9.1 Idempotent enqueue

```mermaid
sequenceDiagram
  participant SDK
  participant API
  participant PG as jobs.*

  SDK->>API: POST /v1/jobs Idempotency-Key=abc
  API->>PG: BEGIN
  API->>PG: INSERT idempotency_keys
  alt conflict
    PG-->>API: existing job_id
    API->>PG: ROLLBACK/COMMIT empty
    API-->>SDK: same job representation
  else new
    API->>PG: INSERT jobs + outbox
    API->>PG: COMMIT
    API-->>SDK: new job_id
  end
```

### 9.2 Retry scheduling

```mermaid
sequenceDiagram
  participant W as Worker
  participant PG as jobs
  participant RD as Redis

  W->>PG: fail retryable (version CAS)
  PG->>PG: status=retrying, run_at=now+backoff, attempts++
  PG->>PG: outbox job.failed_attempt
  Note over RD: projector moves to delayed ZSET until run_at
  RD->>PG: reconcile/promote → status=queued when due
```

---

## 10. Mermaid ER (jobs slice)

```mermaid
erDiagram
  queues ||--o{ jobs : routes
  jobs ||--o{ job_attempts : has
  jobs ||--o| dead_letter_jobs : parks
  jobs ||--o{ outbox_messages : emits
  jobs ||--o| idempotency_keys : keyed_by

  queues {
    uuid id PK
    uuid organization_id
    uuid project_id
    text name
  }
  jobs {
    uuid id PK
    uuid organization_id
    uuid project_id
    uuid queue_id
    text status
    int version
    int priority
    timestamptz run_at
  }
  job_attempts {
    uuid id PK
    uuid job_id FK
    int attempt_number
  }
  dead_letter_jobs {
    uuid id PK
    uuid job_id FK
  }
  idempotency_keys {
    uuid id PK
    text key
    uuid job_id
  }
  outbox_messages {
    uuid id PK
    text event_type
  }
```

---

## 11. Database (full)

### 11.1 Status values (text + CHECK)

**Decision ADR-JQ-005:** Use `text` + CHECK (not PG ENUM) for `jobs.status` and attempt status — easier expand/contract (P3-11).

| jobs.status | Meaning |
|-------------|---------|
| `queued` | Eligible when `run_at <= now()` (or waiting in delayed) |
| `running` | Claimed; Redis lease should exist |
| `succeeded` | Terminal success |
| `failed` | Terminal failure (DLQ row expected) |
| `retrying` | Waiting for `run_at` before re-queue |
| `cancelled` | Terminal cancel |

| job_attempts.status | Meaning |
|---------------------|---------|
| `running` | In flight |
| `succeeded` | Attempt OK |
| `failed` | Attempt failed (job may retry) |

### 11.2 `jobs.queues`

| Column | Type | Null | Default | Notes |
|--------|------|------|---------|-------|
| `id` | `uuid` | NO | | PK UUIDv7 |
| `organization_id` | `uuid` | NO | | Tenant |
| `project_id` | `uuid` | NO | | Tenant |
| `name` | `text` | NO | | Customer slug kebab-case |
| `description` | `text` | YES | | |
| `concurrency_limit` | `int` | NO | `10` | Per-queue worker concurrency budget |
| `default_priority` | `int` | NO | `0` | Applied when enqueue omits |
| `visibility_timeout_seconds` | `int` | NO | `30` | Default VT → Redis lease TTL seed |
| `rate_limit_per_second` | `numeric` | YES | NULL | Null = unlimited (entitlements still apply) |
| `is_paused` | `boolean` | NO | `false` | Growth; column reserved MVP |
| `created_at` | `timestamptz` | NO | `now()` | |
| `updated_at` | `timestamptz` | NO | `now()` | |
| `deleted_at` | `timestamptz` | YES | | Soft delete |

```sql
CREATE TABLE jobs.queues (
  id                           uuid PRIMARY KEY,
  organization_id              uuid NOT NULL,
  project_id                   uuid NOT NULL,
  name                         text NOT NULL,
  description                  text NULL,
  concurrency_limit            int NOT NULL DEFAULT 10,
  default_priority             int NOT NULL DEFAULT 0,
  visibility_timeout_seconds   int NOT NULL DEFAULT 30,
  rate_limit_per_second        numeric NULL,
  is_paused                    boolean NOT NULL DEFAULT false,
  created_at                   timestamptz NOT NULL DEFAULT now(),
  updated_at                   timestamptz NOT NULL DEFAULT now(),
  deleted_at                   timestamptz NULL,
  CONSTRAINT queues_name_format CHECK (name ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT queues_concurrency_chk CHECK (concurrency_limit > 0),
  CONSTRAINT queues_vt_chk CHECK (visibility_timeout_seconds > 0)
);

CREATE UNIQUE INDEX queues_project_name_active_uidx
  ON jobs.queues (project_id, name)
  WHERE deleted_at IS NULL;

CREATE INDEX queues_org_project_idx
  ON jobs.queues (organization_id, project_id)
  WHERE deleted_at IS NULL;
```

### 11.3 `jobs.jobs` — column dictionary

| Column | Type | Null | Default | Notes |
|--------|------|------|---------|-------|
| `id` | `uuid` | NO | | PK UUIDv7 — public job id |
| `organization_id` | `uuid` | NO | | Tenant |
| `project_id` | `uuid` | NO | | Tenant |
| `queue_id` | `uuid` | NO | | FK `jobs.queues` |
| `job_type` | `text` | NO | | e.g. `email.send` |
| `status` | `text` | NO | `'queued'` | CHECK enum set |
| `priority` | `int` | NO | `0` | Higher = sooner within fairness |
| `run_at` | `timestamptz` | NO | `now()` | Not leasable before this |
| `version` | `int` | NO | `1` | Optimistic concurrency |
| `attempt_count` | `int` | NO | `0` | Completed/failed attempts tally |
| `max_attempts` | `int` | NO | `5` | Snapshot policy at enqueue |
| `idempotency_key` | `text` | YES | | Denormalized copy optional |
| `payload_storage` | `text` | NO | | `inline` \| `object` |
| `payload_inline` | `jsonb` | YES | | When inline |
| `payload_ref` | `text` | YES | | S3 key when object |
| `payload_sha256` | `text` | YES | | Integrity |
| `payload_bytes` | `int` | NO | | Size for quotas |
| `timeout_seconds` | `int` | YES | | Execution timeout snapshot |
| `locked_by_worker_id` | `text` | YES | | Dashboard hint; Redis is lease SoT |
| `lock_fenced_at` | `timestamptz` | YES | | Last successful claim fence time |
| `last_error_code` | `text` | YES | | JOBORC-* or app code |
| `last_error_message` | `text` | YES | | Truncated/redacted |
| `scheduled_job_id` | `uuid` | YES | | Future FK schedules |
| `traceparent` | `text` | YES | | W3C propagation snapshot |
| `created_at` | `timestamptz` | NO | `now()` | |
| `updated_at` | `timestamptz` | NO | `now()` | |
| `started_at` | `timestamptz` | YES | | First/last run start |
| `finished_at` | `timestamptz` | YES | | Terminal time |
| `deleted_at` | `timestamptz` | YES | | Optional user hide; retention uses finished_at |

```sql
CREATE TABLE jobs.jobs (
  id                   uuid PRIMARY KEY,
  organization_id      uuid NOT NULL,
  project_id           uuid NOT NULL,
  queue_id             uuid NOT NULL REFERENCES jobs.queues (id),
  job_type             text NOT NULL,
  status               text NOT NULL DEFAULT 'queued',
  priority             int NOT NULL DEFAULT 0,
  run_at               timestamptz NOT NULL DEFAULT now(),
  version              int NOT NULL DEFAULT 1,
  attempt_count        int NOT NULL DEFAULT 0,
  max_attempts         int NOT NULL DEFAULT 5,
  idempotency_key      text NULL,
  payload_storage      text NOT NULL,
  payload_inline       jsonb NULL,
  payload_ref          text NULL,
  payload_sha256       text NULL,
  payload_bytes        int NOT NULL,
  timeout_seconds      int NULL,
  locked_by_worker_id  text NULL,
  lock_fenced_at       timestamptz NULL,
  last_error_code      text NULL,
  last_error_message   text NULL,
  scheduled_job_id     uuid NULL,
  traceparent          text NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  started_at           timestamptz NULL,
  finished_at          timestamptz NULL,
  deleted_at           timestamptz NULL,

  CONSTRAINT jobs_status_chk CHECK (status IN (
    'queued', 'running', 'succeeded', 'failed', 'retrying', 'cancelled'
  )),
  CONSTRAINT jobs_payload_storage_chk CHECK (payload_storage IN ('inline', 'object')),
  CONSTRAINT jobs_payload_xor_chk CHECK (
    (payload_storage = 'inline'
      AND payload_inline IS NOT NULL
      AND payload_ref IS NULL)
    OR
    (payload_storage = 'object'
      AND payload_ref IS NOT NULL
      AND payload_inline IS NULL)
  ),
  CONSTRAINT jobs_payload_bytes_chk CHECK (payload_bytes >= 0 AND payload_bytes <= 262144),
  CONSTRAINT jobs_max_attempts_chk CHECK (max_attempts > 0),
  CONSTRAINT jobs_version_chk CHECK (version > 0),
  CONSTRAINT jobs_attempt_count_chk CHECK (attempt_count >= 0)
);
```

**Hot-path indexes:**

```sql
-- Dashboard / API list
CREATE INDEX jobs_project_created_at_idx
  ON jobs.jobs (project_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- Tenant isolation helper
CREATE INDEX jobs_org_project_id_idx
  ON jobs.jobs (organization_id, project_id, id);

-- Reconcile / delayed promotion (Postgres fallback & rebuild)
CREATE INDEX jobs_claim_reconcile_idx
  ON jobs.jobs (queue_id, status, run_at, priority DESC, created_at)
  WHERE status IN ('queued', 'retrying') AND deleted_at IS NULL;

-- Worker/job get
-- PK suffices for id; always AND org/project in queries

-- Optional: running stuck detection
CREATE INDEX jobs_running_lock_idx
  ON jobs.jobs (lock_fenced_at)
  WHERE status = 'running';
```

### 11.4 `jobs.job_attempts`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `organization_id` | `uuid` | NO | Tenant |
| `project_id` | `uuid` | NO | Tenant |
| `job_id` | `uuid` | NO | FK jobs |
| `attempt_number` | `int` | NO | 1-based |
| `status` | `text` | NO | running\|succeeded\|failed |
| `worker_id` | `text` | YES | |
| `lease_token` | `text` | YES | Redis fence correlator (not SoR) |
| `error_code` | `text` | YES | |
| `error_message` | `text` | YES | Truncated |
| `started_at` | `timestamptz` | NO | |
| `finished_at` | `timestamptz` | YES | |
| `duration_ms` | `int` | YES | |
| `created_at` | `timestamptz` | NO | |

```sql
CREATE TABLE jobs.job_attempts (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  project_id       uuid NOT NULL,
  job_id           uuid NOT NULL REFERENCES jobs.jobs (id),
  attempt_number   int NOT NULL,
  status           text NOT NULL,
  worker_id        text NULL,
  lease_token      text NULL,
  error_code       text NULL,
  error_message    text NULL,
  started_at       timestamptz NOT NULL,
  finished_at      timestamptz NULL,
  duration_ms      int NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT job_attempts_status_chk CHECK (status IN ('running', 'succeeded', 'failed')),
  CONSTRAINT job_attempts_number_chk CHECK (attempt_number > 0)
);

CREATE UNIQUE INDEX job_attempts_job_number_uidx
  ON jobs.job_attempts (job_id, attempt_number);

CREATE INDEX job_attempts_job_id_idx ON jobs.job_attempts (job_id, started_at DESC);
CREATE INDEX job_attempts_project_started_idx
  ON jobs.job_attempts (project_id, started_at DESC);
```

**Policy:** Attempts are append-mostly; updates finish the running row. Do not delete except retention GC with parent job.

### 11.5 `jobs.dead_letter_jobs`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `organization_id` | `uuid` | NO | |
| `project_id` | `uuid` | NO | |
| `job_id` | `uuid` | NO | UNIQUE FK |
| `queue_id` | `uuid` | NO | Denormalized |
| `reason_code` | `text` | NO | `max_attempts` \| `poison` \| `cancelled_policy` \| … |
| `reason_detail` | `text` | YES | Truncated |
| `last_attempt_id` | `uuid` | YES | |
| `dead_lettered_at` | `timestamptz` | NO | |
| `redriven_at` | `timestamptz` | YES | Manual retry cleared |
| `created_at` | `timestamptz` | NO | |

```sql
CREATE TABLE jobs.dead_letter_jobs (
  id                uuid PRIMARY KEY,
  organization_id   uuid NOT NULL,
  project_id        uuid NOT NULL,
  job_id            uuid NOT NULL REFERENCES jobs.jobs (id),
  queue_id          uuid NOT NULL,
  reason_code       text NOT NULL,
  reason_detail     text NULL,
  last_attempt_id   uuid NULL,
  dead_lettered_at  timestamptz NOT NULL DEFAULT now(),
  redriven_at       timestamptz NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dead_letter_jobs_job_uid UNIQUE (job_id)
);

CREATE INDEX dead_letter_jobs_project_idx
  ON jobs.dead_letter_jobs (project_id, dead_lettered_at DESC)
  WHERE redriven_at IS NULL;
```

### 11.6 `jobs.idempotency_keys`

| Column | Type | Null | Notes |
|--------|------|------|-------|
| `id` | `uuid` | NO | PK |
| `organization_id` | `uuid` | NO | |
| `project_id` | `uuid` | NO | |
| `key` | `text` | NO | Client Idempotency-Key |
| `job_id` | `uuid` | NO | Created job |
| `request_hash` | `text` | YES | Optional body hash to detect mismatch |
| `created_at` | `timestamptz` | NO | |
| `expires_at` | `timestamptz` | NO | GC |

```sql
CREATE TABLE jobs.idempotency_keys (
  id               uuid PRIMARY KEY,
  organization_id  uuid NOT NULL,
  project_id       uuid NOT NULL,
  key              text NOT NULL,
  job_id           uuid NOT NULL REFERENCES jobs.jobs (id),
  request_hash     text NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  expires_at       timestamptz NOT NULL,
  CONSTRAINT idempotency_keys_key_len CHECK (char_length(key) BETWEEN 1 AND 256)
);

CREATE UNIQUE INDEX idempotency_keys_project_key_uidx
  ON jobs.idempotency_keys (project_id, key);

CREATE INDEX idempotency_keys_expires_at_idx
  ON jobs.idempotency_keys (expires_at);
```

**Semantics:** Same key + same request_hash → return same job. Same key + different hash → `409` conflict (`JOBORC-*`). Insert idempotency row **after** job id known, same TX; or insert reservation pattern — **Select:** insert job first with temp, or use INSERT job + idempotency in one TX with deterministic job id pre-allocated (UUIDv7 generated in app before INSERT).

### 11.7 `jobs.outbox_messages`

```sql
CREATE TABLE jobs.outbox_messages (
  id                uuid PRIMARY KEY,
  organization_id   uuid NOT NULL,
  project_id        uuid NULL,
  aggregate_type    text NOT NULL,
  aggregate_id      uuid NOT NULL,
  event_type        text NOT NULL,
  payload           jsonb NOT NULL,
  headers           jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at       timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  published_at      timestamptz NULL,
  publish_attempts  int NOT NULL DEFAULT 0,
  available_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX jobs_outbox_unpublished_idx
  ON jobs.outbox_messages (available_at, created_at)
  WHERE published_at IS NULL;

CREATE INDEX jobs_outbox_aggregate_idx
  ON jobs.outbox_messages (aggregate_type, aggregate_id, created_at);
```

**Payload hygiene:** outbox `payload` must **not** include raw job payload body; include ids, status, sizes, storage mode, error codes.

### 11.8 Redis leases (normative note — not DDL)

```text
Key:  joborc:{env}:lease:{organization_id}:{project_id}:{job_id}
Value JSON/hash: { worker_id, fence/lease_token, visibility_deadline, attempt_id }
TTL:  visibility timeout (renewed by heartbeat)
```

| Concern | Rule |
|---------|------|
| SoR | Postgres `jobs.status` |
| Exclusivity | Redis SET NX / Lua |
| Loss of Redis | Jobs stay `running` until reconciler uses `lock_fenced_at` + VT policy to requeue — **design carefully** (P2-08); never delete job |
| Visibility | VT from queue default or per-job override |

---

## 12. Interfaces (repository port field maps)

### 12.1 `JobRepository.saveNew` / enqueue

| Domain field | Column |
|--------------|--------|
| `id` | `jobs.id` |
| `organizationId` | `organization_id` |
| `projectId` | `project_id` |
| `queueId` | `queue_id` |
| `type` | `job_type` |
| `priority` | `priority` |
| `runAt` | `run_at` |
| `maxAttempts` | `max_attempts` |
| `payload` | `payload_*` |
| `traceparent` | `traceparent` |
| outbox | `outbox_messages.*` |
| idempotency | `idempotency_keys.*` |

### 12.2 `JobRepository.transition` (CAS)

| Input | SQL |
|-------|-----|
| `expectedVersion` | `WHERE version = $expected` |
| new status / errors / run_at | SET columns, `version = version + 1` |

### 12.3 `JobRepository.recordAttempt`

| Domain | Columns |
|--------|---------|
| start | INSERT attempt `running` |
| finish | UPDATE status, finished_at, duration_ms, errors |

### 12.4 `QueueRepository`

| Method | Table |
|--------|-------|
| `upsert(name, config)` | queues |
| `getByName(projectId, name)` | queues unique index |

### 12.5 `LeaseStore` (Redis)

| Method | Persistence |
|--------|-------------|
| `tryAcquire` | Redis only (+ optional jobs.lock_* update in same app TX after) |
| `renew` / `release` | Redis |

### 12.6 `BlobStore`

| Method | Column touch |
|--------|--------------|
| `put` | precedes INSERT `payload_ref` |
| `get` | when `payload_storage=object` |

---

## 13. API Design (ID formats)

| Resource | ID | Notes |
|----------|-----|-------|
| Job | UUIDv7 | `/v1/jobs/{jobId}` |
| Queue | name in API; uuid internal | `/v1/queues/{name}` under project |
| Attempt | UUIDv7 | Subresource `/v1/jobs/{id}/attempts` |
| Idempotency | Header string | Not a public resource id |

**N/A:** Full OpenAPI catalog — Phase 4.

---

## 14. Events

| event_type | TX with |
|------------|---------|
| `joborc.jobs.job.enqueued.v1` | INSERT jobs |
| `joborc.jobs.job.claimed.v1` | optional; may be skippable if high volume — **MVP SHOULD emit sparingly or metric-only** |
| `joborc.jobs.job.completed.v1` | success transition |
| `joborc.jobs.job.failed.v1` | terminal fail + DLQ |
| `joborc.jobs.job.retry_scheduled.v1` | retrying |
| `joborc.jobs.job.cancelled.v1` | cancel |
| `joborc.jobs.job.payload_gc_requested.v1` | retention |

Outbox columns: §11.7.

---

## 15. Security

| Control | Detail |
|---------|--------|
| Tenant predicates | Every query includes `organization_id` AND `project_id` from auth scope |
| Payload | Never log raw payload; store hash/bytes; redact error messages |
| Outbox | No secret bodies |
| Blob keys | Server-composed tenant paths (P3-01) |
| Cross-plane | No FK to identity; validate project via port at enqueue |
| Cancel/retry authz | Control plane RBAC via API before repository call |

---

## 16. Performance

| Path | Index / design |
|------|----------------|
| Enqueue | PK insert + outbox partial index write; idempotency unique |
| List jobs | `(project_id, created_at DESC)` |
| Reconcile | `(queue_id, status, run_at, priority DESC)` partial |
| Outbox drain | partial `published_at IS NULL` |
| Attempts list | `(job_id, started_at DESC)` |
| TOAST | Keep most payloads ≤32 KiB inline; large → S3 |
| Avoid | Sequential scans for claim on huge `jobs` — Redis primary |

**Priority + run_at:** Redis ZSET score encodes priority bucket + availableAt (P2-06); Postgres index supports rebuild fairness approximately.

---

## 17. Testing

| Case | Expect |
|------|--------|
| Payload XOR | Reject row with both inline and ref |
| Payload >256 KiB | Reject before TX |
| Idempotency same key | Same job_id |
| Idempotency hash mismatch | Conflict |
| Version CAS conflict | 0-row update → retry domain error |
| Terminal fail | jobs.failed + dead_letter row |
| Tenant isolation | Cannot load other project job by id |
| Redis flush | Reconcile restores ready from queued/retrying |
| Outbox atomicity | Crash before COMMIT → no ACK & no published event |

---

## 18. Future Expansion

| Feature | Schema impact |
|---------|---------------|
| Partitions on `jobs` by `created_at` | P3-09 |
| `job_leases` audit table | Optional |
| Workflow spawn edges | `parent_job_id` / workflow_run_id columns |
| Per-attempt payloads | Rare; avoid |
| Search index projection | Outbox consumer → OpenSearch |
| Environments | `environment_id` on jobs/queues |

---

## 19. Implementation Order

1. `jobs` schema + `queues`.
2. `jobs` table with constraints + hot indexes.
3. `job_attempts`, `dead_letter_jobs`.
4. `idempotency_keys`, `outbox_messages`.
5. Wire BlobStore + Redis LeaseStore adapters (Phase 4).
6. Reconciler + outbox relay.
7. Retention GC (P3-10) last.

---

## 20. Review Checklist

- [x] Purpose cites PC-01 and Phase 2 SoR/Redis/S3/outbox/planes
- [x] Goals JQ-G1…G9 covered
- [x] Scope / out-of-scope clear; documentation-only
- [x] Requirements JQ-R01…R12 mapped to DDL
- [x] ADR payload inline-on-jobs selected
- [x] ADR dead_letter table selected
- [x] ADR version CAS selected
- [x] ADR Redis leases (no lease SoR table) selected
- [x] Folder structure migrations layout present
- [x] Component hierarchy includes Redis/S3 non-schema
- [x] Data flows enqueue/claim documented
- [x] Sequence diagrams idempotency + retry present
- [x] Mermaid ER present
- [x] Full column dictionaries for queues/jobs/attempts/DLQ/idempotency/outbox
- [x] State CHECKs documented
- [x] Payload XOR + 32KiB/256KiB constraints in DDL
- [x] Hot-path indexes specified
- [x] Interfaces port field maps complete
- [x] API Design ID formats stated
- [x] Events list + outbox columns
- [x] Security tenant + payload hygiene
- [x] Performance notes for claim vs list
- [x] Testing cases include CAS, idempotency, XOR
- [x] Future expansion listed
- [x] Implementation order clear
- [x] No application TypeScript
- [x] Phase 1 snake_case plural naming honored

---

## 21. Column quick reference — concurrency & scheduling

| Concern | Columns |
|---------|---------|
| Optimistic concurrency | `jobs.version` |
| Delay / retry wake | `jobs.run_at`, status `retrying`→`queued` |
| Priority | `jobs.priority` (+ queue `default_priority`) |
| Visibility | Redis TTL; seed from `queues.visibility_timeout_seconds`; optional `jobs.lock_fenced_at` |
| Attempts budget | `attempt_count`, `max_attempts` |

---

## 22. Consistency matrix (binding)

| Operation | Postgres | Redis | S3 |
|-----------|----------|-------|-----|
| Enqueue ACK | COMMIT job+outbox(+idem) | Async project | Optional put before COMMIT |
| Claim | status running + attempt + version++ | Lease set | get if object |
| Complete | terminal + outbox | ack/delete inflight | retain until retention |
| Redis loss | SoR intact | Rebuild | Intact |
| S3 miss after ACK | Repair/fail job | — | Put should precede ACK |

---

**End of JOBORC-P3-04**
