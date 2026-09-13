# P3-05 — Schedules & Workflows Schema

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-05` |
| **Phase** | 3 — Database Design |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../02-architecture/07-scheduler.md`](../02-architecture/07-scheduler.md), [`../02-architecture/06-queue-layer.md`](../02-architecture/06-queue-layer.md), [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md), [`../01-engineering/02-naming-conventions.md`](../01-engineering/02-naming-conventions.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) |
| **Blocks** | Phase 4 `application-schedules` / `infra-schedules-postgres`; dashboard schedules UI; Growth workflows runtime |
| **Related** | P3-04 Queues/Jobs/Attempts; P3-08 Audit & Events; P3-10 Retention |
| **Quality bar** | Croner/Quartz timezone honesty · idempotent fire keys · workflow stubs without MVP tax |

---

## 1. Purpose

This document defines the **PostgreSQL physical schema** for JobOrc’s **Schedules** bounded context and **Workflows** post-MVP stubs: `schedules`, `schedule_runs`, scheduler leader leases, and deferred workflow tables (`workflows`, `workflow_runs`, `workflow_steps`).

It freezes:

1. Cron expression storage, IANA timezone, durable `next_run_at`, and catch-up cursor semantics (Phase 2 P2-07).
2. Idempotent schedule fire keys that collapse duplicate ticks into one Jobs enqueue (ADR-SCH-003).
3. Workflow table designs that exist as **DDL stubs / nullable extension points** so MVP ships without workflow runtime tax (Phase 0 MVP WON’T + G5 extensibility).

**Documentation only** — DDL below is the specification contract for migrations; not executable migration source of truth until Phase 4.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SW-G1 | Schedules are first-class Postgres SoR; Redis never owns fire truth | Matches P2-07 / P2-12 ownership matrix |
| SW-G2 | Fire → enqueue is idempotent under leader failover | Unique `(schedule_id, fire_bucket)` + Jobs idempotency key |
| SW-G3 | Timezone + DST behavior is explicit and testable | IANA TZ column; `next_run_at` always `timestamptz` UTC |
| SW-G4 | Catch-up after downtime is policy-driven, not silent | `catch_up_policy` + durable `catch_up_cursor_at` |
| SW-G5 | Workflows designed without MVP performance tax | Tables exist as stubs; no hot-path joins; feature-gated |
| SW-G6 | Naming matches Phase 1 | `snake_case` plural tables; tenant columns; `joborc.schedules.*` events |

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| `schedules` | Cron, one-shot, pause/resume, overlap & catch-up policies, payload refs |
| `schedule_runs` | Per-`fire_bucket` durable fire attempt log |
| `scheduler_leader_leases` | Single-leader / future shard leases (ADR-SCH-002) |
| Workflow stubs | `workflows`, `workflow_definitions`, `workflow_runs`, `workflow_steps` — designed, **MVP deferred** |
| Indexes / uniqueness | Fire idempotency, due-scan, tenant isolation |
| Retention hooks | Align with NFR-10 job history floor; Enterprise audit/retention SKUs |
| Ports | Logical interfaces for repositories (cite P2-07) |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Jobs / queue / attempt physical DDL | P3-04 |
| Calendar blackouts / business calendars | Growth |
| Full Temporal-parity workflow engine | Explicit non-goal early |
| Dashboard wireframes | Phase 5/6 |
| Executable Flyway/Liquibase files | Phase 4 |

### 3.3 MVP vs designed-for

| Capability | MVP | Schema posture |
|------------|-----|----------------|
| Delayed enqueue (`available_at`) | **In** (queue clock, P2-06) | No schedule row required |
| Cron / one-shot product surface | **Deferred** (Phase 0 MVP WON’T) | **Tables designed & migratable behind feature flag** |
| Workflow runtime | **Deferred** | **Stub tables + nullable FKs on jobs; no runtime writers in MVP** |

**Decision:** Ship schedule DDL in a gated migration (`JOBORC_FF_SCHEDULES`) so Next cut can enable without redesign. Workflow DDL may land as empty stub migration or comment-only until Growth — **selected:** create stub tables with `CHECK (false)` disabled writers via application entitlement, not DB `CHECK (false)` (avoids surprise). Prefer **present tables, unused**.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SW-R01 | Persist schedule definitions per `organization_id` + `project_id` | P0 | SCH-FR-04, PC-07 |
| SW-R02 | Store cron expression text + IANA `timezone`; never server-local TZ | P0 | SCH-FR-01, §5.7 P2-07 |
| SW-R03 | Persist `next_run_at` (`timestamptz`) as durable due cursor | P0 | SCH-FR-05 |
| SW-R04 | Persist catch-up cursor (`catch_up_cursor_at`) for misfire evaluation | P0 | ADR-SCH-004 |
| SW-R05 | `schedule_runs` unique on `(schedule_id, fire_bucket)` | P0 | ADR-SCH-003 |
| SW-R06 | Enqueue idempotency key format: `sched:{schedule_id}:fire:{fire_bucket}` | P0 | P2-07 |
| SW-R07 | Overlap policy: `forbid` \| `allow` \| `replace` (replace may be stub) | P0/P1 | SCH-FR-07 |
| SW-R08 | Catch-up policy: `skip` \| `fire_once` \| `fire_all_capped` + `max_catch_up` | P0 | ADR-SCH-004 |
| SW-R09 | Pause/resume via `paused_at` / `status` | P1 | SCH-FR-09 |
| SW-R10 | Workflow tables designed; MVP writers forbidden without entitlement | P0 design | MVP scope |
| SW-R11 | Leader lease with fencing token in Postgres | P0 | ADR-SCH-002 |
| SW-R12 | Soft-delete schedules with `deleted_at`; retain runs per retention | P1 | NFR-10 / ENT retention |

### 4.2 Non-functional

| ID | Requirement | Target | Cite |
|----|-------------|--------|------|
| SW-NFR-01 | Due-scan query uses index on `(status, next_run_at)` + tenant | Batch ≤ 500 rows / tick | SCH-NFR-01 |
| SW-NFR-02 | Fire path does not require Redis for correctness | Postgres SoR only | P2-12 |
| SW-NFR-03 | Workflow stub tables add negligible enqueue path cost | No FK from hot enqueue TX | MVP G5 |
| SW-NFR-04 | Retention: schedule_runs ≥ job history floor (7d MVP) | Align P3-10 | NFR-10 |
| SW-NFR-05 | Enterprise audit of schedule CRUD/pause | Via P3-08 | ENT-AUD-01 |

### 4.3 Decisions & alternatives

#### ADR-SW-001 — Cron storage format

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Store only precomputed next times | Simple tick | Cannot recompute after TZ/DST DB update | Reject |
| B. Store cron string + TZ + next_run_at | Auditable; portable | Need validated parser lib | **Select** |
| C. Store Quartz binary/calendar objects | Feature-rich | Opaque; polyglot hostile | Reject |

**Selected:** `cron_expression` as validated 5/6-field string (document dialect: croner-compatible); `timezone` IANA; `next_run_at` UTC.

#### ADR-SW-002 — Fire bucket identity

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Autoincrement run sequence | Simple | Ambiguous under catch-up | Reject |
| B. Nominal fire instant truncated to schedule resolution (UTC ISO) | Deterministic across leaders | Need truncation rules | **Select** |
| C. Hash(cron+payload+wall clock) | — | Non-deterministic | Reject |

**`fire_bucket`:** `to_char(nominal_fire_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')` at schedule’s tick resolution (second for cron; exact instant for one-shot).

#### ADR-SW-003 — Workflows in same schema vs separate DB

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Separate workflow database | Isolation | Cross-aggregate TX hard; ops tax | Reject early |
| B. Same Postgres, separate schema `workflows` | Clean ACL | Migration complexity | Optional Growth |
| C. Same DB, `public`/app schema tables with deferred writers | One SoR; stubs cheap | Table sprawl | **Select MVP** |

---

## 5. Architecture

### 5.1 Position

Schedules are an **ACL into Jobs** (Phase 1 / P2-07): the scheduler never writes queue leases; it enqueues via Jobs application command with idempotency.

```mermaid
flowchart LR
  API[API / Dashboard] --> SchedApp[application-schedules]
  Tick[Scheduler Leader] --> SchedApp
  SchedApp --> PG[(Postgres schedules SoR)]
  SchedApp -->|EnqueueJob + Idempotency-Key| Jobs[application-jobs]
  Jobs --> JobPG[(jobs / attempts)]
  Jobs --> Q[QueuePort]
  WF[workflows stubs] -.->|Growth| Jobs
```

### 5.2 Aggregate map

| Aggregate | Table(s) | Lifecycle |
|-----------|----------|-----------|
| Schedule | `schedules` | active → paused → deleted |
| ScheduleRun | `schedule_runs` | claimed → enqueued → failed_enqueue (terminal for fire) |
| SchedulerLeader | `scheduler_leader_leases` | ephemeral lease row |
| Workflow (stub) | `workflows`, `workflow_definitions` | deferred |
| WorkflowRun (stub) | `workflow_runs`, `workflow_steps` | deferred |

### 5.3 Binding invariants

1. **At-least-once fire + idempotent enqueue** — never promise exactly-once execution (ADR-SCH-003).
2. **`next_run_at` advanced in same TX** as successful `schedule_runs` insert marking + enqueue outcome when possible; if enqueue ACKs after TX, use outbox + reconcile (see P3-08).
3. **Catch-up cursor** advances past evaluated buckets even when policy is `skip`.
4. **Tenant isolation:** every query predicates `organization_id` (+ `project_id`).

---

## 6. Folder Structure

Aligned with Phase 1 folder structures + P2-07:

```text
packages/
  domain-schedules/
    src/
      schedule.ts
      schedule-run.ts
      cron-expression.ts
      catch-up-policy.ts
      overlap-policy.ts
      fire-bucket.ts
      events/
  application-schedules/
    src/ports/
      schedule-repository.ts
      schedule-run-repository.ts
      leader-election-port.ts
      job-enqueue-port.ts
  infra-schedules-postgres/
    migrations/
      00xx_schedules.sql
      00xy_schedule_runs.sql
      00xz_scheduler_leader_leases.sql
    src/
      schedule-repository.pg.ts
      schedule-run-repository.pg.ts
      leader-election.pg.ts
  domain-workflows/          # Growth — stub package optional MVP
  infra-workflows-postgres/
    migrations/
      01xx_workflow_stubs.sql

apps/
  api/src/routes/v1/schedules.ts
  worker/src/scheduler/      # or apps/scheduler
```

---

## 7. Component Hierarchy

```text
Schedules Context
├── Schedule (aggregate root)
│   ├── CronTrigger | OneShotTrigger
│   ├── OverlapPolicy
│   ├── CatchUpPolicy
│   ├── next_run_at / catch_up_cursor_at
│   └── payload_ref → Jobs enqueue template
├── ScheduleRun (entity / fire log)
│   ├── fire_bucket (natural key w/ schedule)
│   ├── status
│   ├── job_id (nullable until enqueued)
│   └── fencing_token
├── SchedulerLeaderLease
└── Ports
    ├── ScheduleRepository
    ├── ScheduleRunRepository
    ├── LeaderElectionPort
    └── JobEnqueuePort (ACL)

Workflows Context (deferred)
├── Workflow / WorkflowDefinition
├── WorkflowRun
└── WorkflowStep → Job (via job_id)
```

---

## 8. Data Flow

### 8.1 Create cron schedule

1. API validates cron + IANA TZ + policies + job type entitlement.
2. Compute initial `next_run_at` and set `catch_up_cursor_at = now()`.
3. Insert `schedules` row (tenant-scoped).
4. Emit outbox `joborc.schedules.schedule.created.v1`.

### 8.2 Leader tick / fire

1. Acquire/renew `scheduler_leader_leases` with fencing token.
2. `SELECT … FROM schedules WHERE status = 'active' AND next_run_at <= now() FOR UPDATE SKIP LOCKED LIMIT N`.
3. For each due schedule: evaluate overlap → compute missed buckets vs `catch_up_cursor_at` → apply catch-up policy.
4. `INSERT INTO schedule_runs (…) ON CONFLICT DO NOTHING`.
5. If inserted: `JobEnqueuePort` with `Idempotency-Key = sched:{id}:fire:{fire_bucket}`.
6. Update `schedule_runs.status`, `job_id`, advance `next_run_at` + `catch_up_cursor_at`.

### 8.3 Catch-up after downtime

```mermaid
flowchart TD
  A[Leader resumes] --> B[Load schedule]
  B --> C{Missed buckets vs catch_up_cursor_at?}
  C -->|none| D[Normal single fire]
  C -->|yes| E{catch_up_policy}
  E -->|skip| F[Advance cursor + next_run_at to future]
  E -->|fire_once| G[Insert run for latest bucket only]
  E -->|fire_all_capped| H[Insert up to max_catch_up buckets + jitter]
  G --> I[Enqueue via Jobs ACL]
  H --> I
  F --> J[Metric schedules_catch_up_total]
  I --> J
```

---

## 9. Mermaid / ER

```mermaid
erDiagram
  organizations ||--o{ schedules : owns
  projects ||--o{ schedules : owns
  schedules ||--o{ schedule_runs : fires
  schedules }o--|| queues : optional_target
  schedule_runs }o--o| jobs : enqueues
  scheduler_leader_leases ||--o| schedules : shards_hash

  workflows ||--o{ workflow_definitions : versions
  workflows ||--o{ workflow_runs : executes
  workflow_runs ||--o{ workflow_steps : contains
  workflow_steps }o--o| jobs : may_create

  schedules {
    uuid id PK
    uuid organization_id
    uuid project_id
    text name
    text kind
    text cron_expression
    text timezone
    timestamptz next_run_at
    timestamptz catch_up_cursor_at
    text catch_up_policy
    text overlap_policy
    text status
  }

  schedule_runs {
    uuid id PK
    uuid schedule_id FK
    text fire_bucket
    text status
    uuid job_id
    bigint fencing_token
    timestamptz created_at
  }

  workflows {
    uuid id PK
    uuid organization_id
    uuid project_id
    text name
    text status
  }

  workflow_runs {
    uuid id PK
    uuid workflow_id FK
    text status
    timestamptz started_at
  }

  workflow_steps {
    uuid id PK
    uuid workflow_run_id FK
    int step_index
    uuid job_id
    text status
  }
```

---

## 10. Database

### 10.1 Enumerations (check constraints or PG enums)

| Name | Values |
|------|--------|
| `schedule_kind` | `cron`, `one_shot` |
| `schedule_status` | `active`, `paused`, `completed`, `deleted` |
| `catch_up_policy` | `skip`, `fire_once`, `fire_all_capped` |
| `overlap_policy` | `forbid`, `allow`, `replace` |
| `schedule_run_status` | `claimed`, `enqueued`, `enqueue_failed`, `skipped_overlap`, `skipped_catch_up` |
| `workflow_status` (stub) | `draft`, `active`, `archived` |
| `workflow_run_status` (stub) | `pending`, `running`, `succeeded`, `failed`, `cancelled` |
| `workflow_step_status` (stub) | `pending`, `running`, `succeeded`, `failed`, `skipped` |

### 10.2 Table: `schedules`

```sql
-- SPEC ONLY (Phase 4 migrates)
CREATE TABLE schedules (
  id                    uuid PRIMARY KEY,
  organization_id       uuid NOT NULL,
  project_id            uuid NOT NULL,
  name                  text NOT NULL,
  description           text NULL,
  kind                  text NOT NULL CHECK (kind IN ('cron', 'one_shot')),
  -- cron: required; one_shot: null
  cron_expression       text NULL,
  timezone              text NOT NULL DEFAULT 'UTC',  -- IANA
  run_at                timestamptz NULL,             -- one_shot
  queue_name            text NULL,                    -- customer queue slug
  job_type              text NOT NULL,                -- dotted job type
  -- payload: inline JSONB under threshold OR object pointer (P2-12)
  payload_inline        jsonb NULL,
  payload_blob_key      text NULL,
  payload_content_type  text NULL,
  payload_byte_size     int NULL,
  priority              int NOT NULL DEFAULT 0,
  catch_up_policy       text NOT NULL DEFAULT 'fire_once'
                          CHECK (catch_up_policy IN ('skip', 'fire_once', 'fire_all_capped')),
  max_catch_up          int NOT NULL DEFAULT 10
                          CHECK (max_catch_up >= 0 AND max_catch_up <= 1000),
  overlap_policy        text NOT NULL DEFAULT 'forbid'
                          CHECK (overlap_policy IN ('forbid', 'allow', 'replace')),
  next_run_at           timestamptz NULL,             -- null when completed/deleted
  catch_up_cursor_at    timestamptz NOT NULL,         -- last evaluated wall/cursor
  last_fire_at          timestamptz NULL,
  last_job_id           uuid NULL,                    -- UI convenience
  status                text NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'paused', 'completed', 'deleted')),
  paused_at             timestamptz NULL,
  created_by_actor_id   uuid NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  deleted_at            timestamptz NULL,
  metadata              jsonb NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT schedules_cron_fields_chk CHECK (
    (kind = 'cron' AND cron_expression IS NOT NULL AND run_at IS NULL)
    OR (kind = 'one_shot' AND run_at IS NOT NULL)
  ),
  CONSTRAINT schedules_name_tenant_uq UNIQUE (organization_id, project_id, name)
);

CREATE INDEX schedules_due_idx
  ON schedules (status, next_run_at)
  WHERE deleted_at IS NULL AND status = 'active';

CREATE INDEX schedules_tenant_idx
  ON schedules (organization_id, project_id, created_at DESC);
```

**Notes:**

- `catch_up_cursor_at` is the **durable misfire cursor** — not equal to `next_run_at` under `skip`/`fire_once` after downtime.
- Default TZ `UTC` if unspecified (P2-07 forbidden: server local TZ).

### 10.3 Table: `schedule_runs`

```sql
CREATE TABLE schedule_runs (
  id                    uuid PRIMARY KEY,
  organization_id       uuid NOT NULL,
  project_id            uuid NOT NULL,
  schedule_id           uuid NOT NULL REFERENCES schedules(id),
  fire_bucket           text NOT NULL,               -- deterministic nominal fire key
  nominal_fire_at       timestamptz NOT NULL,
  status                text NOT NULL
                          CHECK (status IN (
                            'claimed', 'enqueued', 'enqueue_failed',
                            'skipped_overlap', 'skipped_catch_up'
                          )),
  job_id                uuid NULL,
  idempotency_key       text NOT NULL,               -- sched:{id}:fire:{bucket}
  fencing_token         bigint NOT NULL,
  error_code            text NULL,
  error_message         text NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT schedule_runs_fire_uq UNIQUE (schedule_id, fire_bucket),
  CONSTRAINT schedule_runs_idem_uq UNIQUE (organization_id, idempotency_key)
);

CREATE INDEX schedule_runs_schedule_created_idx
  ON schedule_runs (schedule_id, created_at DESC);

CREATE INDEX schedule_runs_tenant_created_idx
  ON schedule_runs (organization_id, project_id, created_at DESC);
```

**Idempotent fire keys (binding):**

```text
idempotency_key = "sched:" + schedule_id + ":fire:" + fire_bucket
```

Jobs idempotency store (P3-04) **must** accept the same key so duplicate leaders / retries collapse.

### 10.4 Table: `scheduler_leader_leases`

```sql
CREATE TABLE scheduler_leader_leases (
  shard_id              text PRIMARY KEY,            -- 'default' MVP; hash shard later
  holder_id             text NOT NULL,               -- replica identity
  fencing_token         bigint NOT NULL,
  expires_at            timestamptz NOT NULL,
  renewed_at            timestamptz NOT NULL DEFAULT now(),
  metadata              jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX scheduler_leader_leases_expires_idx
  ON scheduler_leader_leases (expires_at);
```

**MVP:** single row `shard_id = 'default'`. Growth: `shard_id = 's:' || (hash(schedule_id) % N)`.

### 10.5 Workflow stubs (post-MVP; tables designed)

```sql
CREATE TABLE workflows (
  id                    uuid PRIMARY KEY,
  organization_id       uuid NOT NULL,
  project_id            uuid NOT NULL,
  name                  text NOT NULL,
  status                text NOT NULL DEFAULT 'draft'
                          CHECK (status IN ('draft', 'active', 'archived')),
  current_version       int NOT NULL DEFAULT 1,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  deleted_at            timestamptz NULL,
  CONSTRAINT workflows_name_tenant_uq UNIQUE (organization_id, project_id, name)
);

CREATE TABLE workflow_definitions (
  id                    uuid PRIMARY KEY,
  workflow_id           uuid NOT NULL REFERENCES workflows(id),
  version               int NOT NULL,
  definition_json       jsonb NOT NULL,              -- steps graph; Growth schema
  created_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT workflow_definitions_ver_uq UNIQUE (workflow_id, version)
);

CREATE TABLE workflow_runs (
  id                    uuid PRIMARY KEY,
  organization_id       uuid NOT NULL,
  project_id            uuid NOT NULL,
  workflow_id           uuid NOT NULL REFERENCES workflows(id),
  definition_version    int NOT NULL,
  status                text NOT NULL DEFAULT 'pending',
  trigger_type          text NOT NULL,               -- api|schedule|job
  trigger_ref           text NULL,
  started_at            timestamptz NULL,
  finished_at           timestamptz NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE workflow_steps (
  id                    uuid PRIMARY KEY,
  organization_id       uuid NOT NULL,
  workflow_run_id       uuid NOT NULL REFERENCES workflow_runs(id),
  step_key              text NOT NULL,
  step_index            int NOT NULL,
  job_id                uuid NULL,                   -- set when step enqueued
  status                text NOT NULL DEFAULT 'pending',
  attempt_count         int NOT NULL DEFAULT 0,
  started_at            timestamptz NULL,
  finished_at           timestamptz NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT workflow_steps_run_key_uq UNIQUE (workflow_run_id, step_key)
);

-- Optional extension on jobs (P3-04): nullable parent pointers — no MVP writers
-- jobs.workflow_run_id uuid NULL
-- jobs.workflow_step_id uuid NULL
-- jobs.parent_job_id uuid NULL
```

**MVP rule:** application must not insert into workflow_* without `workflows` entitlement; metering of steps aligns with Phase 0 pricing (steps → executions) when enabled.

### 10.6 Retention hooks

| Data | MVP default | Enterprise | Mechanism |
|------|-------------|------------|-----------|
| `schedule_runs` | ≥ 7 days (NFR-10 floor; prefer match job history) | SKU-configurable (ENT-AUD / retention) | Partition by `created_at` month (Growth) or batched DELETE |
| `schedules` soft-deleted | 30d tombstone then hard delete | Longer | GC job |
| Workflow stubs | N/A until enabled | Align job retention | Same sweeper framework (P3-10) |

Cite Phase 0 enterprise retention configurability ([`11-enterprise-scope.md`](../00-product/11-enterprise-scope.md) ENT-AUD-05) and product job history NFR-10.

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY — mirrors P2-07 ports with persistence shapes

export type CatchUpPolicy = 'skip' | 'fire_once' | 'fire_all_capped';
export type OverlapPolicy = 'forbid' | 'allow' | 'replace';

export interface ScheduleRecord {
  id: string;
  organizationId: string;
  projectId: string;
  kind: 'cron' | 'one_shot';
  cronExpression: string | null;
  timezone: string;           // IANA
  nextRunAt: Date | null;
  catchUpCursorAt: Date;
  catchUpPolicy: CatchUpPolicy;
  maxCatchUp: number;
  overlapPolicy: OverlapPolicy;
  status: 'active' | 'paused' | 'completed' | 'deleted';
}

export interface ScheduleRepository {
  insert(schedule: ScheduleRecord): Promise<void>;
  updateDefinition(id: string, patch: Partial<ScheduleRecord>, tenant: TenantScope): Promise<void>;
  claimDue(input: {
    now: Date;
    limit: number;
    fencingToken: number;
  }): Promise<ScheduleRecord[]>;
  advanceAfterFire(input: {
    scheduleId: string;
    nextRunAt: Date | null;
    catchUpCursorAt: Date;
    lastJobId?: string;
  }): Promise<void>;
}

export interface ScheduleRunRepository {
  tryInsertFire(input: {
    scheduleId: string;
    organizationId: string;
    projectId: string;
    fireBucket: string;
    nominalFireAt: Date;
    idempotencyKey: string;
    fencingToken: number;
  }): Promise<'inserted' | 'duplicate'>;
  markEnqueued(runId: string, jobId: string): Promise<void>;
  markFailed(runId: string, code: string, message: string): Promise<void>;
}

export function buildScheduleFireIdempotencyKey(
  scheduleId: string,
  fireBucket: string,
): string {
  return `sched:${scheduleId}:fire:${fireBucket}`;
}
```

---

## 12. API Design

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/v1/schedules` | Create cron/one-shot; Idempotency-Key optional for create |
| `GET` | `/v1/schedules` | List by project |
| `GET` | `/v1/schedules/{scheduleId}` | |
| `PATCH` | `/v1/schedules/{scheduleId}` | Update cron/TZ/policies/payload |
| `POST` | `/v1/schedules/{scheduleId}/pause` | |
| `POST` | `/v1/schedules/{scheduleId}/resume` | Recompute `next_run_at` |
| `DELETE` | `/v1/schedules/{scheduleId}` | Soft delete |
| `GET` | `/v1/schedules/{scheduleId}/runs` | Fire history (bounded) |
| `POST` | `/v1/workflows` | **Growth / entitlement-gated**; 404/403 in MVP |
| `GET` | `/v1/workflows/{workflowId}/runs` | Stub |

Headers per Phase 1: `Authorization`, `Idempotency-Key`, `X-JobOrc-Request-Id`.

---

## 13. Events

| Domain | Wire `event_type` | When |
|--------|-------------------|------|
| `ScheduleCreated` | `joborc.schedules.schedule.created.v1` | Insert |
| `ScheduleUpdated` | `joborc.schedules.schedule.updated.v1` | Patch |
| `SchedulePaused` | `joborc.schedules.schedule.paused.v1` | Pause |
| `ScheduleResumed` | `joborc.schedules.schedule.resumed.v1` | Resume |
| `ScheduleFired` | `joborc.schedules.schedule.fired.v1` | Run enqueued (SCH-FR-10) |
| `ScheduleFireFailed` | `joborc.schedules.schedule.fire_failed.v1` | Enqueue failure |
| `WorkflowRunStarted` | `joborc.workflows.workflow_run.started.v1` | Growth |

All integration events via **transactional outbox** (`outbox_messages`, P3-08 / P2-12 ST-R06).

---

## 14. Security

| Control | Detail |
|---------|--------|
| Tenant isolation | Every query includes `organization_id` (+ `project_id`); unique indexes tenant-scoped where names collide |
| AuthZ | Schedule CRUD requires project role; fire path is internal service identity |
| Payload | No raw payload in audit by default (ENT-AUD OUT); store refs only |
| Leader fencing | Reject fire writes if `fencing_token` stale |
| Workflows | Entitlement gate; prevent unmetered step fan-out |
| Injection | Cron expression validated by allowlisted parser — never `eval` |

---

## 15. Performance

| Concern | Design |
|---------|--------|
| Due scan | Partial index `schedules_due_idx`; `SKIP LOCKED`; batch size config |
| Hot partitions | Growth: hash-shard leases; list-partition `schedule_runs` by month |
| Thundering herd | Jitter on catch-up enqueues; per-tenant fire rate cap (P2-07 SCH-NFR-04) |
| Payload | Inline vs blob per P2-12 threshold (256 KiB default) |
| MVP tax | Workflow tables idle; no triggers on `jobs` for workflows in MVP |

---

## 16. Testing

| Case | Expected |
|------|----------|
| Duplicate leader fire same bucket | Second `schedule_runs` insert no-op; Jobs replay same job id |
| DST spring-forward gap | Documented skip of non-existent local time |
| DST fall-back ambiguous hour | Documented pick (earlier) per croner policy |
| Catch-up `skip` after 1h downtime on `*/5` | Cursor jumps; no backlog storm |
| Catch-up `fire_once` | Exactly one new run for latest bucket |
| Catch-up `fire_all_capped` max=3 | ≤ 3 runs; remainder skipped with metric |
| Overlap `forbid` with running job | `skipped_overlap` |
| Cross-tenant read | Denied / empty |
| Workflow insert without entitlement | Application reject (Growth) |
| Schema: unique `(schedule_id, fire_bucket)` | Migration test |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Sharded leaders | Multiple `scheduler_leader_leases` rows |
| `replace` overlap | Needs cooperative cancel primitive |
| Calendar blackouts | Side table `schedule_blackout_windows` |
| Schedule → workflow trigger | `trigger_type=schedule` on `workflow_runs` |
| Multi-region next_run | Pin schedule to region (P2-15); single-region MVP |
| Customer cron dialects | Quartz vs unix — version `cron_dialect` column later |

---

## 18. Implementation Order

1. Migrations: `schedules`, `schedule_runs`, `scheduler_leader_leases` behind `JOBORC_FF_SCHEDULES`.
2. Domain + repository adapters; pure cron next-fire tests.
3. Leader election + fire loop in worker/scheduler.
4. Jobs ACL enqueue + idempotency key contract tests with P3-04.
5. API CRUD + pause/resume; dashboard Next.
6. Outbox events + metrics (`schedules_fire_lag`, `catch_up_total`).
7. Retention sweeper hooks (P3-10).
8. Workflow stub migration (empty writers) before Growth runtime.
9. Enable feature flag for design partners; then GA schedules.

---

## 19. Review Checklist

- [x] Cron + IANA timezone + UTC `next_run_at` documented and constrained
- [x] `catch_up_cursor_at` distinct from `next_run_at` with policy matrix (skip / fire_once / fire_all_capped)
- [x] Idempotent fire key `sched:{scheduleId}:fire:{fireBucket}` aligned with Jobs idempotency
- [x] `UNIQUE (schedule_id, fire_bucket)` and tenant columns present (Phase 1 naming)
- [x] Leader lease + fencing token in Postgres (no Redis SoR for schedules)
- [x] Scheduler enqueues only via Jobs ACL (cites P2-06 / P2-07)
- [x] Workflow tables stubbed; MVP writers gated; nullable job parent hooks noted
- [x] Retention hooks cite NFR-10 and Enterprise ENT-AUD retention
- [x] Outbox event types use `joborc.schedules.*.v1` (Phase 1)
- [x] MVP feature-flag / deferred product surface explicit vs schema readiness
- [x] Decisions include alternatives + tradeoffs (ADR-SW-001..003, P2 ADRs cited)
- [x] No executable app code in this phase — DDL is spec only
