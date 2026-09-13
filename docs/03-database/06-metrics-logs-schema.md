# P3-06 — Metrics & Logs Schema

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P3-06` |
| **Phase** | 3 — Database Design |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Principal Data Architect |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../02-architecture/13-metrics-monitoring.md`](../02-architecture/13-metrics-monitoring.md), [`../02-architecture/12-storage-architecture.md`](../02-architecture/12-storage-architecture.md), [`../01-engineering/07-logging-standards.md`](../01-engineering/07-logging-standards.md), [`../01-engineering/02-naming-conventions.md`](../01-engineering/02-naming-conventions.md), [`../00-product/07-pricing-strategy.md`](../00-product/07-pricing-strategy.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), [`../00-product/11-enterprise-scope.md`](../00-product/11-enterprise-scope.md), [`../00-product/14-success-metrics.md`](../00-product/14-success-metrics.md) |
| **Blocks** | Phase 4 observability adapters; billing metering writers (P3-07); dashboard job timeline UX |
| **Related** | P3-04 Jobs; P3-07 Billing; P3-08 Audit; P3-10 Retention |
| **Quality bar** | Prometheus cardinality hygiene · raw logs out of primary Postgres · bounded job timelines |

---

## 1. Purpose

This document defines **where JobOrc stores metrics, logs, product usage counters, and job event timelines**, and the **Postgres tables** that are allowed to participate without becoming a high-cardinality telemetry warehouse.

**Binding decision:** **Raw application/worker logs are NOT stored in Postgres primary.** Postgres holds **pointers + metadata** (and tightly bounded product timeline rows). Ops metrics live in **Prometheus**; log bodies live in **Loki (or object/log store)**; traces in **Tempo** — per Phase 2 P2-13.

Product **usage counters for billing** are Postgres (or Postgres + aggregator) facts with **low cardinality dimensions**, feeding P3-07.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ML-G1 | Clear store ownership: Postgres vs Prometheus vs Loki/S3 | No dual SoR for the same signal class |
| ML-G2 | Zero unbounded `job_id` / `user_id` metric labels in SQL or Prom | Matches MM-R06 |
| ML-G3 | Dashboard job timeline is fast and bounded | Cap rows/bytes per job; spill to object store |
| ML-G4 | Billing usage counters cheap to write & aggregate | Metering COGS &lt; 2% revenue target (Phase 0 pricing P7) |
| ML-G5 | Retention align NFR-10 + Enterprise SKUs | Pointers GC with bodies |
| ML-G6 | Naming Phase 1 compliant | `snake_case` tables; stable metric/log field keys |

---

## 3. Scope

### 3.1 In scope

| Area | Coverage |
|------|----------|
| Store placement matrix | Ops metrics, traces, logs, product analytics, billing counters, job timeline |
| Postgres tables | `usage_counters`, `usage_counter_buckets` (rollups), `job_timeline_events`, `log_object_refs`, aggregation helpers |
| Cardinality rules | Forbidden dimensions in SQL hot tables |
| Retention / GC hooks | NFR-10, ENT retention |
| Interfaces | Writers/readers ports |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Full PromQL alert catalog | Phase 8 / P2-13 |
| Warehouse funnel models (SJC/TTFV) | `14-success-metrics` |
| Stripe invoice schema | P3-07 |
| Immutable security audit stream | P3-08 (distinct from job timeline) |
| Customer APM product | Explicit non-goal MVP (NFR-08) |

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| ML-R01 | Ops RED/USE metrics export to Prometheus — not Postgres time series | P0 | P2-13 |
| ML-R02 | Structured logs ship to Loki (or equivalent); Postgres stores optional `log_object_refs` only | P0 | This ADR |
| ML-R03 | Job timeline table is **bounded** per job (max events and/or bytes) | P0 | Dashboard UX |
| ML-R04 | Product usage counters for billing dimensions persist in Postgres with idempotent upserts | P0 | Phase 0 pricing; P3-07 |
| ML-R05 | Aggregation tables support period rollups (hour/day) without scanning raw logs | P0 | PR-P7 |
| ML-R06 | Forbid high-cardinality keys as indexed columns or Prom labels (`job_id`, raw URL, email) | P0 | MM-R06 |
| ML-R07 | Correlation via `request_id` / `trace_id` / `job_id` as **join keys in stores that allow it**, not Prom labels | P0 | FR-LOG-05 |
| ML-R08 | Retention sweeper deletes timeline rows + log object refs with job history | P0 | NFR-10, ST-R08 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| ML-NFR-01 | Timeline append p99 | ≤ 20 ms local region (async OK if UI eventual) |
| ML-NFR-02 | Counter increment | Idempotent; conflict-safe under retry |
| ML-NFR-03 | Prometheus series growth | Budgeted; CI lint for labels |
| ML-NFR-04 | Log body in PG | **0 bytes** policy for primary cluster |

### 4.3 Decision — Store placement (ADR-ML-001)

| Signal class | Store | Postgres role | Forbidden |
|--------------|-------|---------------|-----------|
| Ops metrics (RED/USE) | **Prometheus** | None as TSDB | Scraping into PG |
| Traces | **Tempo** | None | Span tables in PG |
| Raw logs | **Loki** / object log store | **Pointer/metadata only** | Log body / line tables as SoR |
| Product analytics (SJC, funnels) | Event stream → warehouse | Optional mirror facts later | Prom as product north-star |
| Billing usage | **Postgres** counters + rollups | SoR for billable aggregates | Deriving invoices from Prom |
| Job event timeline (product UX) | **Postgres bounded** + overflow object | SoR for recent capped events | Unlimited append |
| Security audit | Postgres append-only (P3-08) | Separate from timeline | Mixing audit with debug logs |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. All telemetry in Postgres | One query language | Melts primary; ruins NFR-01 | **Reject** |
| B. Timescale/hypertable for everything | Familiar SQL | Ops complexity; still wrong for Prom signals | Reject MVP |
| C. Split: Prom + Loki + PG product facts | Matches P2-12/13 | More systems | **Select** |
| D. Raw logs in PG “for MVP convenience” | Fast dashboard join | Cardinality + retention disaster | **Reject** |

**Selected:** C. **Raw logs NOT in Postgres primary — pointer/metadata only.**

---

## 5. Architecture

```mermaid
flowchart TB
  subgraph Emit["Emitters"]
    API[api]
    WRK[worker]
    SCH[scheduler]
  end

  subgraph OTel["OTel Collector"]
    COL[collector]
  end

  subgraph Ops["Ops backends"]
    PROM[(Prometheus)]
    LOKI[(Loki / log store)]
    TEMPO[(Tempo)]
  end

  subgraph PG["Postgres SoR subset"]
    UC[usage_counters]
    AGG[usage_rollups]
    TL[job_timeline_events]
    REF[log_object_refs]
  end

  subgraph Bill["Billing"]
    P307[P3-07 usage_records]
  end

  API & WRK & SCH --> COL
  COL --> PROM & LOKI & TEMPO
  WRK -->|bounded timeline| TL
  WRK -->|usage increment| UC
  UC --> AGG --> P307
  WRK -->|large log blob| S3[(S3)]
  S3 --> REF
  LOKI -.->|query by job_id label carefully| GRAF[Grafana]
```

### 5.1 Product timeline vs audit vs logs

| Stream | Audience | Mutability | Examples |
|--------|----------|------------|----------|
| `job_timeline_events` | Developer dashboard | Append; capped; GC with job | `enqueued`, `attempt_started`, `retry_scheduled`, `completed` |
| Raw logs | Ops + optional customer log view | Immutable in Loki/S3 | Handler `console` / SDK log lines |
| `audit_logs` (P3-08) | Security / Enterprise | Append-only | API key revoke, role change |

Do **not** conflate these three.

---

## 6. Folder Structure

```text
packages/
  domain-observability/          # timeline event types; no OTel SDK
  application-observability/
    src/ports/
      job-timeline-repository.ts
      usage-counter-repository.ts
      log-ref-repository.ts
  infra-observability-postgres/
    migrations/
      02xx_usage_counters.sql
      02xy_job_timeline_events.sql
      02xz_log_object_refs.sql
      02ya_usage_rollups.sql
  infra-observability-otel/      # metrics/log exporters — not SQL

apps/
  api/           # read timeline for dashboard
  worker/        # append timeline + increment counters
  outbox-relay/  # optional usage projection
```

---

## 7. Component Hierarchy

```text
Observability Data Plane
├── Ops Telemetry (non-SQL SoR)
│   ├── Prometheus metrics
│   ├── Loki logs
│   └── Tempo traces
├── Product Timeline
│   └── JobTimelineRepository → job_timeline_events (+ overflow blob)
├── Log Pointers
│   └── LogRefRepository → log_object_refs
└── Usage Metering (feeds Billing)
    ├── UsageCounterRepository → usage_counters
    └── UsageRollupRepository → usage_rollups_hourly / daily
```

---

## 8. Data Flow

### 8.1 Attempt lifecycle → timeline + usage

1. Attempt enters `running` → append timeline `attempt_started` → increment `usage_counters` dimension `executions` (idempotent key per attempt).
2. Attempt ends → timeline `attempt_finished` + compute bucket counter (Phase 0 duration buckets).
3. Handler logs → OTel/log bridge → Loki; if customer “download logs” needs durable export, write S3 object + `log_object_refs` row (metadata only).
4. Hourly job rolls `usage_counters` into `usage_rollups_hourly` for billing period close (P3-07).

### 8.2 Dashboard read path

```mermaid
sequenceDiagram
  participant UI as Dashboard
  participant API
  participant PG as Postgres
  participant Loki
  participant S3

  UI->>API: GET /v1/jobs/{id}/timeline
  API->>PG: SELECT job_timeline_events WHERE job_id ORDER BY at LIMIT N
  API-->>UI: bounded events
  UI->>API: GET /v1/jobs/{id}/logs
  API->>PG: SELECT log_object_refs
  alt refs present
    API->>S3: presigned GET
  else live tail Growth
    API->>Loki: query by tenant+job_id (rate-limited)
  end
```

---

## 9. Mermaid / ER

```mermaid
erDiagram
  organizations ||--o{ usage_counters : meters
  projects ||--o{ usage_counters : meters
  jobs ||--o{ job_timeline_events : has
  jobs ||--o{ log_object_refs : points
  usage_counters ||--o{ usage_rollups_hourly : aggregates
  usage_rollups_hourly ||--o{ usage_rollups_daily : aggregates

  usage_counters {
    uuid organization_id
    uuid project_id
    text dimension
    text bucket_key
    date period_start
    bigint quantity
  }

  job_timeline_events {
    uuid id
    uuid job_id
    text event_type
    timestamptz occurred_at
    jsonb attrs
  }

  log_object_refs {
    uuid id
    uuid job_id
    text blob_key
    bigint byte_size
    timestamptz created_at
  }
```

---

## 10. Database

### 10.1 Cardinality rules (SQL)

**Allowed dimension columns / counter keys:**

- `organization_id`, `project_id`, `environment` (low-N)
- `dimension` enum-like: `executions`, `compute_bucket_*`, `retention_byte_days`, `seats`, …
- `period_start` (hour/day truncated)
- `queue_name` only if customer queues are capped per project (enforce max queues)

**Forbidden as PG counter dimensions or unique keys:**

- `job_id`, `attempt_id`, `request_id`, `trace_id`, `user_email`, full payload hashes as dimensions
- Unbounded `job_type` free text without registry (prefer allowlisted types or hash-bucket)

`job_id` **is allowed** on `job_timeline_events` and `log_object_refs` (row-oriented, GC’d) — not on rollup counters.

### 10.2 Table: `usage_counters` (hot billing facts)

```sql
-- SPEC ONLY
CREATE TABLE usage_counters (
  id                  uuid PRIMARY KEY,
  organization_id     uuid NOT NULL,
  project_id          uuid NOT NULL,
  -- billing period alignment: UTC day or hour floor
  period_start        timestamptz NOT NULL,
  period_grain        text NOT NULL CHECK (period_grain IN ('hour', 'day')),
  dimension           text NOT NULL,  -- executions | compute_b1 | compute_b2 | ...
  -- low-cardinality attribute pack (validated JSON keys)
  dims                jsonb NOT NULL DEFAULT '{}'::jsonb,
  quantity            bigint NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  -- idempotency for writers (e.g. attempt meter once)
  -- separate table preferred for event idempotency — see usage_counter_dedupe
  updated_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT usage_counters_uq UNIQUE (
    organization_id, project_id, period_start, period_grain, dimension, dims
  )
);

-- Expression unique on dims requires jsonb canonicalization in app
CREATE INDEX usage_counters_org_period_idx
  ON usage_counters (organization_id, period_start DESC);
```

**Practical unique key:** canonicalize `dims` in application (sorted keys) before upsert. Alternative Growth: generated column `dims_hash`.

### 10.3 Table: `usage_counter_dedupe`

Idempotent usage writes (align P3-07):

```sql
CREATE TABLE usage_counter_dedupe (
  organization_id     uuid NOT NULL,
  dedupe_key          text NOT NULL,  -- e.g. usage:exec:{attempt_id}
  counter_id          uuid NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, dedupe_key)
);
```

### 10.4 Aggregation tables

```sql
CREATE TABLE usage_rollups_hourly (
  organization_id     uuid NOT NULL,
  project_id          uuid NOT NULL,
  hour_start          timestamptz NOT NULL,
  dimension           text NOT NULL,
  quantity            bigint NOT NULL,
  PRIMARY KEY (organization_id, project_id, hour_start, dimension)
);

CREATE TABLE usage_rollups_daily (
  organization_id     uuid NOT NULL,
  project_id          uuid NOT NULL,
  day_start           date NOT NULL,
  dimension           text NOT NULL,
  quantity            bigint NOT NULL,
  PRIMARY KEY (organization_id, project_id, day_start, dimension)
);
```

Rollups are **derived**; billing period close reads daily (or hourly sum). Source of truth for in-period live quota may be `usage_counters` + Redis cache (Redis not SoR long-term — P2-12).

### 10.5 Table: `job_timeline_events` (bounded)

```sql
CREATE TABLE job_timeline_events (
  id                  uuid PRIMARY KEY,
  organization_id     uuid NOT NULL,
  project_id          uuid NOT NULL,
  job_id              uuid NOT NULL,
  attempt_id          uuid NULL,
  event_type          text NOT NULL,  -- enqueued|leased|attempt_started|...
  occurred_at         timestamptz NOT NULL,
  -- STRICT size budget: small attrs only (error code, queue, schedule_id)
  attrs               jsonb NOT NULL DEFAULT '{}'::jsonb,
  request_id          text NULL,
  trace_id            text NULL,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX job_timeline_job_idx
  ON job_timeline_events (job_id, occurred_at);

CREATE INDEX job_timeline_tenant_idx
  ON job_timeline_events (organization_id, project_id, occurred_at DESC);
```

**Bounding policy (binding):**

| Cap | MVP default | Behavior when exceeded |
|-----|-------------|------------------------|
| Max events per job | **200** | Drop oldest debug-level; keep lifecycle milestones; or spill summary to S3 |
| Max `attrs` JSON bytes | **2 KiB** | Reject/truncate with flag `attrs_truncated` |
| Max error message in attrs | **512 chars** | Truncate |

Milestone events (`enqueued`, `completed`, `failed`, `dead_lettered`) are **never dropped** before retention GC.

### 10.6 Table: `log_object_refs` (pointer/metadata only)

```sql
CREATE TABLE log_object_refs (
  id                  uuid PRIMARY KEY,
  organization_id     uuid NOT NULL,
  project_id          uuid NOT NULL,
  job_id              uuid NOT NULL,
  attempt_id          uuid NULL,
  blob_key            text NOT NULL,     -- S3 key; opaque
  content_type        text NOT NULL DEFAULT 'application/x-ndjson',
  byte_size           bigint NOT NULL CHECK (byte_size >= 0),
  content_sha256      text NULL,
  compression         text NULL,         -- gzip|zstd|null
  retention_expires_at timestamptz NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT log_object_refs_key_uq UNIQUE (blob_key)
);

CREATE INDEX log_object_refs_job_idx
  ON log_object_refs (job_id, created_at DESC);
```

**Invariant:** No `body text` / `lines jsonb` column. Fetch body via `BlobStore`.

### 10.7 What is explicitly NOT in Postgres

```text
REJECTED TABLES (do not create):
  raw_logs
  log_lines
  span_events
  prometheus_samples
  metric_series
```

### 10.8 Retention hooks

| Data | MVP | Enterprise | Cite |
|------|-----|------------|------|
| Job timeline | ≥ 7 days with job history | SKU retention days | NFR-10 |
| Log objects + refs | Same as job / retention tier | Longer SKUs; SIEM export later | Pricing retention dimension; ENT |
| Usage counters/rollups | ≥ 13 months (billing disputes) | Per finance policy | P3-07 |
| Prom/Loki | Ops retention separate (e.g. 15–30d) | — | P2-13 |

---

## 11. Interfaces

```ts
// DOCUMENTATION ONLY

export interface JobTimelineRepository {
  append(event: {
    organizationId: string;
    projectId: string;
    jobId: string;
    attemptId?: string;
    eventType: string;
    occurredAt: Date;
    attrs?: Record<string, unknown>;
    requestId?: string;
    traceId?: string;
  }): Promise<'ok' | 'dropped_cap' | 'truncated'>;

  list(jobId: string, tenant: TenantScope, opts: { limit: number }): Promise<TimelineEvent[]>;
}

export interface UsageCounterRepository {
  incrementIdempotent(input: {
    organizationId: string;
    projectId: string;
    periodStart: Date;
    periodGrain: 'hour' | 'day';
    dimension: string;
    dims?: Record<string, string>;
    quantity: number;
    dedupeKey: string;
  }): Promise<{ applied: boolean; quantity: number }>;
}

export interface LogRefRepository {
  putMeta(ref: LogObjectRef): Promise<void>;
  listForJob(jobId: string, tenant: TenantScope): Promise<LogObjectRef[]>;
}
```

---

## 12. API Design

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/v1/jobs/{jobId}/timeline` | Bounded product timeline from Postgres |
| `GET` | `/v1/jobs/{jobId}/logs` | Returns refs + presigned URLs — **not** log bodies inline by default |
| `GET` | `/v1/billing/usage` | Reads rollups/counters (owned with P3-07) |
| — | Prometheus `/metrics` | Scrape only; not public product API |

Rate-limit Loki proxy queries heavily if exposed.

---

## 13. Events

| Event | Wire type | Purpose |
|-------|-----------|---------|
| Timeline is local append | — | Usually no outbox per event (volume) |
| Usage threshold | `joborc.billing.quota.warning.v1` | At 80/100% (P3-07) |
| Log object sealed | `joborc.observability.log_object.created.v1` | Optional for export pipelines |

Prefer **not** emitting outbox for every timeline row — volume anti-pattern.

---

## 14. Security

| Control | Detail |
|---------|--------|
| Tenant isolation | All PG reads predicate org/project |
| Presigned URLs | Short TTL; key paths include org/project prefix (P2-12 ST-R07) |
| PII | Timeline attrs deny-list emails/tokens; logs may contain PII — retention + access RBAC |
| Cross-signal | `request_id` correlation OK; do not expose other tenants’ Loki streams |
| Cardinality attacks | Cap custom timeline event types from SDK |

---

## 15. Performance

| Path | Strategy |
|------|----------|
| Timeline append | Single INSERT; async batch optional; never block enqueue ACK on Loki |
| Usage increment | UPSERT + dedupe row in one TX; Redis cache for hot quota reads |
| Rollup | Offline worker hourly; not on enqueue path |
| Indexes | Job-local timeline index; avoid GIN on unbounded attrs |

---

## 16. Testing

| Case | Expected |
|------|----------|
| 250 timeline appends | Cap enforced; milestones retained |
| Duplicate `dedupe_key` usage | Second increment `applied=false` |
| Migration attempting `log_lines` table | Rejected in design review |
| Prom metric with `job_id` label | CI cardinality lint fail |
| Job GC | Timeline + log refs + blobs deleted together |
| Cross-tenant timeline GET | 404/empty |

---

## 17. Future Expansion

| Item | Notes |
|------|-------|
| Customer log search | OpenSearch — P2-12 optional search; never Prom |
| Continuous profiling | Separate store |
| Usage → warehouse | CDC rollups for finance analytics |
| Per-attempt NDJSON always in S3 | Default on Team+ |
| OpenTelemetry customer export | Enterprise |

---

## 18. Implementation Order

1. Document store matrix in runbooks; configure OTel → Prom/Loki/Tempo (Phase 8 wiring).
2. Migrate `job_timeline_events` + cap logic in workers.
3. Migrate `usage_counters` + `usage_counter_dedupe`; wire attempt metering.
4. Hourly rollup job → `usage_rollups_*`.
5. `log_object_refs` + BlobStore when log download ships.
6. Dashboard timeline API; logs via refs.
7. Retention sweeper aligned with P3-10 / NFR-10.
8. Cardinality CI checks for metrics.

---

## 19. Review Checklist

- [x] ADR-ML-001 accepted: raw logs NOT in Postgres primary — pointer/metadata only
- [x] Prometheus owns ops metrics; Loki/Tempo own logs/traces
- [x] `job_timeline_events` bounded (max events + attrs size)
- [x] Usage counters use low-cardinality dimensions aligned with Phase 0 pricing
- [x] Idempotent usage dedupe table specified
- [x] Aggregation/rollup tables present for billing periods
- [x] High-cardinality IDs forbidden as counter dimensions / Prom labels
- [x] Retention hooks cite NFR-10 and Enterprise retention SKUs
- [x] Timeline ≠ audit_logs (P3-08) separation explicit
- [x] Phase 1 naming (`snake_case`, tenant columns) applied
- [x] Decisions include alternatives + tradeoffs
- [x] Cites P2-12 storage and P2-13 metrics monitoring
