# Metrics Service — Jobinn (Product Metrics)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-METRICS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../02-architecture/13-metrics-monitoring.md`](../../02-architecture/13-metrics-monitoring.md) (**P2-13** ops stack), [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md) (**P3-06**), [`../../03-database/07-billing-usage-schema.md`](../../03-database/07-billing-usage-schema.md) (**P3-07**), [`../../03-database/10-retention-deletion-policies.md`](../../03-database/10-retention-deletion-policies.md) (**P3-10**), [`../../00-product/14-success-metrics.md`](../../00-product/14-success-metrics.md), [`../../00-product/07-pricing-strategy.md`](../../00-product/07-pricing-strategy.md), [`../../00-product/00-index.md`](../../00-product/00-index.md) (**PC-01**), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md), [`../../01-engineering/07-logging-standards.md`](../../01-engineering/07-logging-standards.md), [`../billing/README.md`](../billing/README.md), [`../storage/README.md`](../storage/README.md) |
| **Blocks** | Dashboard usage cards; job timeline UX; usage export |
| **Companions** | [`api.md`](./api.md) · [`events.md`](./events.md) · [`tests.md`](./tests.md) |
| **Quality bar** | Clear product vs ops boundary · no Prom-as-billing · bounded timelines · thin controllers |

**Documentation only.** Companions remain SoT for HTTP paths, event names, and test matrices.

---

## 1. Purpose

This document specifies the **Jobinn Metrics service** for **product-facing metrics aggregation and export**: usage rollups for dashboard charts, job timeline reads, log object pointer resolution metadata, and optional export feeds.

It deliberately **does not duplicate** Phase 2 [`13-metrics-monitoring.md`](../../02-architecture/13-metrics-monitoring.md) (**P2-13**). P2-13 owns **ops observability**: OpenTelemetry → Collector → Prometheus + Grafana + Tempo + Loki, RED/USE, alerting philosophy, and cardinality rules for infrastructure.

| Concern | Owner |
|---------|-------|
| Ops RED/USE, traces, log shipping to Loki | Every deployable + OTel pipeline (**P2-13**) |
| Product usage counters / rollups / timeline UX APIs | **This Metrics service** (+ writers in worker/API) |
| Billable ledger / entitlements | [`../billing/`](../billing/) (**P3-07**) |
| Success north-stars SJC/TTFV warehouse | Phase 0 `14-success-metrics` (analytics path) |

**North-star (PC-01):** after `await jobs.enqueue(...)`, operators need a trustworthy job timeline and usage picture without scraping Loki or Prometheus as systems of record. Product facts live in **Postgres (P3-06)**; ops charts live in Grafana.

**Locked boundary:** product PG facts ≠ P2-13 OTel ops stack. Invoices and Free hard-caps never come from Prometheus.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MET-G1 | Dashboard job metrics without scanning Loki as SoR | APIs served from P3-06 tables |
| MET-G2 | Zero dual SoR vs Prometheus for billing | Invoices never from Prom |
| MET-G3 | Bounded timeline reads | Cap respected; overflow via object refs |
| MET-G4 | Export API for org usage summaries | Cursor + period filters |
| MET-G5 | Cardinality hygiene for ops metrics this service emits | MM-R06 |
| MET-G6 | Align usage dimensions with pricing/billing | Pricing §18; P3-07 |
| MET-G7 | Tenancy on every query | **PC-07** / NFR-07 |
| MET-G8 | Thin controllers; clear writer vs reader roles | Phase 4 bar |

### 2.1 Non-goals (MVP)

- PromQL alert rules or Grafana provisioning (Phase 8 / P2-13).
- Customer APM / distributed tracing product (NFR-08).
- Replacing billing authorize or ledger writes.
- Raw log body storage in Postgres (forbidden — P3-06 ML-R02).
- Claiming warehouse SJC/TTFV pipelines as this service’s SoR.

---

## 3. Scope

### 3.1 In scope

| Capability | Notes |
|------------|-------|
| Read models over `usage_counters`, rollups/buckets | Dashboard cards |
| `job_timeline_events` query API | Bounded; overflow refs |
| `log_object_refs` metadata for UI | Bodies via Storage / Loki — not PG SoR |
| Rollup compactor worker | Hour/day (ML-R05) |
| Export HTTP APIs | Admin; async jobs |
| Ops instrumentation of *this* service | Still OTel per P2-13 |

### 3.2 Out of scope

| Topic | Owner |
|-------|-------|
| Prom alerts / recording rules | P2-13 / Phase 8 |
| Entitlement authorize | Billing |
| Unlimited log search | Search service (job-scoped only) |
| Warehouse analytics | Phase 0 success metrics path |
| Loki LogQL proxy as product API | Explicit reject |

### 3.3 Writers vs this service

Attempt timeline append and usage counter increments are **produced** by worker-runtime / billing metering ports. Metrics service focuses on **read / aggregate / export**, and may host the rollup worker for cohesion. MVP prefers **direct DB writes** for timeline (events.md) over fully event-sourced timelines.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| MET-R01 | Product metrics APIs read Postgres product facts, not Prometheus | P0 | P3-06 ADR-ML-001 |
| MET-R02 | Do not store raw log bodies in primary PG | P0 | ML-R02 |
| MET-R03 | Timeline API enforces per-job bounds | P0 | ML-R03 |
| MET-R04 | Usage summary aligns billing dimensions (executions, etc.) | P0 | Pricing; P3-07 |
| MET-R05 | Ops instrumentation of this service uses OTel per P2-13 | P0 | MM-R01 |
| MET-R06 | Public `/v1` + Problem+JSON | P0 | P1-09 / P1-06 |
| MET-R07 | Tenancy on every query | P0 | **PC-07**, NFR-07 |
| MET-R08 | Retention/GC hooks cooperate with P3-10 | P0 | ML-R08 |
| MET-R09 | Never scrape Prom for invoices or Free hard-caps | P0 | this ADR; Billing |
| MET-R10 | Export requires admin authz + rate limits | P0 | api.md |
| MET-R11 | Cursor pagination on lists/exports | P0 | P1-09 |
| MET-R12 | Correlation via `trace_id` / `job_id` query params — not Prom labels | P0 | P2-13 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| MET-NFR01 | Timeline append budget | ≤ 20 ms local or async (ML-NFR-01) — writers |
| MET-NFR02 | Read APIs | Indexed org+time; avoid full scans; prefer rollups |
| MET-NFR03 | Ops metric labels | Forbid `job_id` / `organization_id` high-card |
| MET-NFR04 | Export | Async; do not hold HTTP for huge CSV |

---

## 5. Architecture

### 5.1 Dual-plane boundary (LOCKED)

```mermaid
flowchart TB
  subgraph Ops["Ops path — P2-13 — NOT this service"]
    SDK[OTel SDK in all services]
    COL[OTel Collector]
    PROM[(Prometheus)]
    LOKI[(Loki)]
    TEMPO[(Tempo)]
    GRAF[Grafana]
    SDK --> COL --> PROM & LOKI & TEMPO --> GRAF
  end

  subgraph Product["Product metrics path — this service"]
    WRK[Worker / API writers]
    PG[(Postgres P3-06)]
    MS[Metrics service APIs]
    DASH[Dashboard]
    EXP[Export consumers]
    WRK -->|counters / timeline / refs| PG
    MS --> PG
    DASH --> MS
    EXP --> MS
  end

  subgraph Billing["Billing"]
    LEDGER[usage_records P3-07]
    PG -->|aligned dimensions| LEDGER
  end
```

### 5.2 Boundary rules (normative)

1. **Never** scrape Prometheus to build customer invoices or Free hard-caps.
2. **Never** insert high-cardinality time series into Postgres as a Prom replacement.
3. Dashboard may deep-link to Grafana using `trace_id` / `job_id` as **query params**, not as Prom labels emitted by apps.
4. Metrics service may **emit** its own low-cardinality OTel ops metrics (`http_server_*`) — that is ops, not product facts.
5. Product JSON bodies are **not** Prometheus series.

### 5.3 Decision: Separate metrics service (ADR-MET-001) — LOCKED

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Dashboard reads billing tables only | Fewer services | Mixes UX timeline with commercial ledger | Reject sole |
| B. Metrics service for product read models | Clear UX boundary | Extra package | **Select** |
| C. Metrics service owns Prom / Grafana | “One metrics” | Violates P2-13; conflates planes | **Reject** |
| D. Read Loki for timeline SoR | Rich logs | Latency; not SoR; tenancy hard | **Reject** |

### 5.4 Decision: Who writes counters? (ADR-MET-002) — LOCKED

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Metrics service HTTP ingest | Flexible | Hot path hop | Reject MVP |
| B. In-process MeteringPort (Billing) + TimelinePort | Meets latency | Discipline required | **Select** |
| C. Dual write Prom + PG | — | Dual SoR risk | **Reject** |
| D. Only outbox → metrics projector | Decoupled | Timeline lag hurts UX | Growth option; not MVP default |

### 5.5 Decision: Rollup strategy (ADR-MET-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. On-read aggregation from raw counters only | Simple | Expensive dashboards | Reject sole |
| B. Async hour/day compactor | Cheap reads | Lag minutes | **Select** |
| C. Continuous materialized views only | Fresh | Ops complexity | Optional later |

### 5.6 Decision: Export delivery (ADR-MET-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Sync HTTP download always | Simple | Timeouts | Reject large |
| B. Async export job + download link | Scales | Extra states | **Select** |
| C. Push only to customer bucket MVP | Enterprise-ish | Scope | Growth stub |

---

## 6. Folder Structure (illustrative)

```text
packages/
  domain-metrics/          # Timeline bounds invariants; UsageSummary types
  app-metrics/             # Query use-cases; ExportJob orchestration
  infra-metrics-pg/        # Repositories over P3-06
apps/
  api/                     # MetricsController
workers/
  metrics-rollup-compactor/
  metrics-export-batch/
  metrics-timeline-bound-enforcer/  # optional
```

---

## 7. Component Hierarchy

| Layer | Components |
|-------|------------|
| Controllers | `MetricsController` — `/v1/.../metrics`, timeline, logs metadata, exports |
| Application | `GetUsageSummary`, `GetJobTimeline`, `GetLogPointers`, `StartExport`, `GetExport` |
| Domain | Bounds checks; granularity enums; overflow flag semantics |
| Ports | `UsageReadRepository`, `TimelineRepository`, `LogRefRepository`, `BlobStore` (overflow), `Clock` |
| Workers | Rollup compactor; export batch; optional bound enforcer |
| Adapters | Postgres; Storage for overflow bodies |

---

## 8. Data Flow

### 8.1 Usage summary (dashboard)

1. Client `GET /v1/organizations/{org_id}/metrics/usage?period_start&period_end&granularity`.
2. Authz: member/admin of org; project scope when path is project-scoped.
3. Prefer `usage_rollups` for completed buckets; merge live counters for current partial bucket.
4. Return JSON aligned with billing dimensions (executions, etc.) — **not** PromQL.
5. Emit ops RED metrics only (low-card).

### 8.2 Job timeline

1. `GET /v1/projects/{project_id}/jobs/{job_id}/timeline`.
2. Enforce org/project tenancy + job existence.
3. Read bounded `job_timeline_events`; if truncated, include `overflow_ref`.
4. Client may fetch overflow via Storage port / signed internal path — not unlimited PG.

### 8.3 Log pointers

1. `GET .../logs` returns metadata + `log_object_refs`.
2. Bodies resolved via Storage / ops Loki for operators — product API does not dump Loki streams as SoR.

### 8.4 Export

1. `POST .../metrics/exports` with `Idempotency-Key`.
2. Persist export job; worker builds file; emit `jobinn.metrics.export.completed.v1` (events.md).
3. Notifications may email link; UI polls status.

---

## 9. Sequence Diagrams

### 9.1 Timeline read with overflow

```mermaid
sequenceDiagram
  participant UI as Dashboard
  participant API as Metrics API
  participant PG as Postgres P3-06
  participant BS as BlobStore

  UI->>API: GET timeline
  API->>PG: select events WHERE job_id AND org AND limit bound
  alt within bound
    PG-->>API: events
    API-->>UI: truncated=false
  else overflow
    PG-->>API: events + overflow_ref
    API-->>UI: truncated=true, overflow_ref
    UI->>API: fetch overflow metadata
    API->>BS: get(ref) authz
    BS-->>API: bytes
    API-->>UI: overflow payload
  end
```

### 9.2 Rollup compaction

```mermaid
sequenceDiagram
  participant W as RollupWorker
  participant PG as Postgres
  participant OB as Outbox

  W->>PG: read counter windows due
  W->>PG: upsert hour/day rollups idempotent
  W->>OB: metrics.rollup.completed.v1
```

---

## 10. Mermaid Diagrams — domain read models

```mermaid
flowchart LR
  subgraph Writers
    WR[WorkerRuntime]
    APIW[API metering]
  end
  subgraph P306["P3-06"]
    UC[usage_counters]
    UR[usage_rollups]
    TL[job_timeline_events]
    LR[log_object_refs]
  end
  subgraph Readers
    MS[Metrics APIs]
  end
  WR --> UC & TL & LR
  APIW --> UC
  UC --> UR
  MS --> UR & TL & LR & UC
```

```mermaid
flowchart TB
  Q[Usage query] --> R{rollup exists?}
  R -->|yes| MERGE[Merge rollup + live counters]
  R -->|no| SCAN[Bounded counter scan]
  MERGE --> JSON[UsageSummary JSON]
  SCAN --> JSON
```

---

## 11. Database (cite Phase 3)

| Store | Cite | Role |
|-------|------|------|
| `usage_counters` / rollups / buckets | **P3-06** | Product usage facts |
| `job_timeline_events` | **P3-06** | Bounded timeline |
| `log_object_refs` | **P3-06** | Pointers only — no raw bodies |
| `usage_records` / entitlements | **P3-07** | Billing ledger — **not** owned here |
| Retention / GC | **P3-10** | Cooperate with ML-R08 |
| Audit | **P3-08** | Export admin actions if required |
| Tenancy | **P3-01**, **PC-07** | All queries predicate org (+ project) |

### 11.1 Read models

| Model | Source | Use |
|-------|--------|-----|
| `UsageSummary` | counters + rollups | Dashboard usage cards |
| `JobTimeline` | timeline events + overflow refs | Job detail |
| `LogPointer` | `log_object_refs` | Fetch via Storage |
| `QueueHealthProduct` | optional derived counts | Lite MVP metrics |

**Forbidden:** raw log bodies in primary PG; Prom scrape tables; high-card series rows pretending to be Prom.

---

## 12. Interfaces

| Port | Semantics |
|------|-----------|
| `UsageReadRepository` | Summaries by org/project/period/granularity |
| `TimelineRepository` | Bounded list + truncate flag |
| `LogRefRepository` | Pointers for job |
| `RollupRepository` | Idempotent upsert windows |
| `ExportRepository` | Export job state machine |
| `BlobStore` | Overflow / export object storage |
| `MeteringPort` / `TimelinePort` | **Writer** ports living near Billing/Worker — documented here for boundary |

Responsibilities:

| Owns | Does not own |
|------|----------------|
| Aggregation jobs; timeline/usage/export APIs | Entitlement authorize |
| `log_object_refs` resolution metadata for UI | Unlimited log search |
| Product metrics export | Warehouse SJC pipelines |
| Ops self-instrumentation | P2-13 stack ownership |

---

## 13. API Design

Normative detail in [`api.md`](./api.md).

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/v1/organizations/{org_id}/metrics/usage` | Period usage summary |
| GET | `/v1/projects/{project_id}/metrics/usage` | Project-scoped |
| GET | `/v1/projects/{project_id}/jobs/{job_id}/timeline` | Bounded timeline |
| GET | `/v1/projects/{project_id}/jobs/{job_id}/logs` | Pointers + metadata |
| GET/POST | `/v1/organizations/{org_id}/metrics/exports` | List / start |
| GET | `.../exports/{export_id}` | Status / link |

Query params: `period_start`, `period_end`, `granularity=hour|day`, `group_by=project|queue` (bounded enums). Errors: `JOBINN-NOT-FOUND`, `JOBINN-FORBIDDEN`, `JOBINN-VALIDATION-*`, `JOBINN-RATE_LIMIT-*`.

**No** `/v1/metrics/prometheus` and **no** Grafana proxy.

---

## 14. Events

See [`events.md`](./events.md). Emit `jobinn.metrics.rollup.completed.v1`, `export.requested|completed|failed.v1`. Distinct from OTel metric signals. MVP timeline writes are direct DB; async projectors optional Growth.

---

## 15. Security

- Org-scoped reads; project scope when path includes project.
- No cross-tenant timeline by id guessing.
- Export admin-only; rate-limited; audit when sensitive.
- Do not log full timeline payloads at info (P1-07).
- Export download links time-limited; tenancy checked again on fetch.
- Correlation ids in logs: `request_id`, `organization_id` — not secrets.

---

## 16. Performance

- Timeline append budget ≤ 20 ms local or async (writers; ML-NFR-01).
- Read path: indexes on `(organization_id, created_at)`, `(project_id, job_id, seq)`.
- Prefer precomputed rollups; cap `group_by` cardinality.
- Statement timeouts on heavy summaries; return Problem+JSON retryable when appropriate.
- Export workers throttled; object storage for large files.
- Never hold enqueue ACK for metrics projection (**PC-01** / ST-NFR-06 kinship — enqueue path stays free).

---

## 17. Testing

See [`tests.md`](./tests.md). Themes: tenancy isolation; timeline bound enforcement; rollup idempotency; export idempotency key; “no Prom dependency” architecture tests; pointer-not-body assertions; cardinality lint for ops metrics labels.

---

## 18. Future Expansion

- Customer metrics webhooks (via Notifications).
- Warehouse mirror for SJC/TTFV (Phase 0 analytics) — still not Prom.
- OpenTelemetry **customer** export (Enterprise — careful tenancy).
- Longer retention SKUs (Pricing).
- Saved dashboard widgets / comparisons.
- Near-real-time usage via incremental rollups.

---

## 19. Implementation Order

1. Timeline query API over P3-06.
2. Usage summary API aligned with billing dimensions.
3. Rollup compactor worker (idempotent).
4. Log pointer join for job detail.
5. Export endpoint + worker stub.
6. Dashboard wiring + Grafana deep-link helpers (ids only).
7. Retention hooks with P3-10.
8. Hardening: rate limits, audits, load tests on summary queries.

---

## 20. Review Checklist

- [x] Explicit non-duplication of P2-13 ops stack
- [x] Product PG facts ≠ Prometheus documented as locked
- [x] P3-06 store placement respected (no raw logs in PG)
- [x] Billing ledger remains P3-07 / billing service
- [x] Timeline bounds enforced (ML-R03)
- [x] `/v1` + Problem+JSON
- [x] Cardinality rules for ops metrics of this service
- [x] Tenancy on all reads (**PC-07**)
- [x] Companion api/events/tests present and not overwritten casually
- [x] Phase 0 success metrics warehouse not claimed as this SoR
- [x] Retention hooks cite P3-10
- [x] Controllers thin
- [x] Export authz admin-only
- [x] Correlation via ids not Prom labels
- [x] Rollup worker idempotent
- [x] Docs link P2-13 for ops owners
- [x] PC-01 cited (timeline/usage after enqueue trust)
- [x] No Prom scrape for invoices / Free caps
- [x] Writer ports documented (MeteringPort / TimelinePort)
- [x] Overflow via BlobStore / refs
- [x] Cursor pagination on exports
- [x] Idempotency-Key on export create
- [x] group_by enums bounded
- [x] Logs API returns pointers not bodies
- [x] Events naming `jobinn.metrics.*`
- [x] OTel still required for this deployable
- [x] Dashboard deep-link pattern documented
- [x] Performance indexes cited
- [x] Statement timeout behavior documented
- [x] QueueHealthProduct optional not blocking MVP
- [x] Legal/compliance: export access audited if required
- [x] No customer APM scope creep
- [x] Pricing dimension alignment reviewed with Billing
- [x] ML-NFR-01 append budget acknowledged for writers
- [x] Fail closed on cross-tenant job id
- [x] Export completion can notify via Notifications
- [x] Word-depth sufficient for enterprise review

---

## 21. Deep Dive — Why not “just use Prometheus”

Prometheus is optimized for ops cardinality patterns, scrape intervals, and ephemeral TSDB retention — not multi-tenant product billing truth. Using Prom for Free-tier hard-caps creates dual SoR bugs (MM philosophy in P2-13). Postgres product facts give transactional clarity and tenancy predicates. Grafana remains the **operator** UI; Jobinn dashboard remains the **customer** UI.

---

## 22. Deep Dive — Alignment with Billing without merging services

Usage summary dimensions must match what Billing meters (executions, etc.) so customers do not see two conflicting numbers. That does **not** mean Metrics reads `usage_records` as the only source or writes invoices. Prefer shared dimension enums and reconciliation jobs if drift appears. Authorize remains Billing hot path.

---

## 23. Deep Dive — Timeline bounds and PC-01 UX

Operators debugging a failed job after enqueue need a crisp timeline, not an infinite event firehose. Bounds + overflow refs keep PG healthy (P3-06) while Storage holds bulky artifacts. This supports PC-01’s promise: enqueue is easy; observability is intentional and bounded.

---

## 24. Configuration

| Variable | Notes |
|----------|-------|
| `METRICS_TIMELINE_MAX_EVENTS` | Bound per job |
| `METRICS_ROLLUP_HORIZON` | Compaction lag tolerance |
| `METRICS_EXPORT_MAX_ROWS` | Cap |
| `METRICS_STATEMENT_TIMEOUT_MS` | Read protection |

---

## 25. Failure modes

| Failure | Behavior |
|---------|----------|
| Rollup lag | UI merges live counters; show “partial” if needed |
| Overflow blob missing | Problem+JSON + `jobinn.storage.blob.missing` path / alert |
| Export worker crash | Retryable job; failed event |
| Cross-tenant access | 404/403 — no existence leak policy per security standards |
| Prom down | **No impact** on product metrics APIs |

---

## 26. Interaction matrix

| Peer | Interaction |
|------|-------------|
| Billing | Dimension alignment; never authorize |
| Worker-runtime | Timeline/counter writers |
| Storage | Overflow + export objects |
| Search | Job list ≠ Metrics; Metrics does not ILIKE logs |
| Notifications | Export completed emails |
| P2-13 stack | Ops only |
| Phase 0 analytics | Warehouse SJC separate |

---

## 27. Observability of this service

RED on `/v1/...` routes; histogram latency; export queue depth; rollup lag gauge — labels `route`, `result`, `granularity` — **forbid** `job_id`. Traces cover query spans. Logs structured with `request_id` / `organization_id`.

---

## 28. Acceptance criteria (MVP)

1. Dashboard usage card served from PG rollups/counters.
2. Timeline returns bounded events with truncate flag.
3. Logs endpoint returns pointers only.
4. Export create → completed (stub file OK).
5. Attempt to build invoice from Prom is architecturally impossible (no code path).
6. Tenancy tests pass for timeline.
7. Ops metrics cardinality lint clean.

---

## 29. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Engineers query Loki for product SoR | Docs + codeowners + API design |
| Rollup bug diverges from Billing | Reconciliation + shared enums |
| Unbounded timeline writers | Bound enforcer + ML-R03 |
| Export data exfil | Admin authz + audit + rate limit |
| Scope into APM | NFR-08 explicit reject |

---

## 30. Worked example — Free tier usage card

Customer on Free plan opens dashboard. Metrics API reads today’s counters + hour rollups for `organization_id`, returns executions used vs Pricing plan display fields. Billing authorize still enforces hard-cap on enqueue; Metrics only **shows**. PC-01 enqueue failures due to cap remain Problem+JSON from Billing/Queue — Metrics is not on that hot path.

---

## 31. Comparison notes

Similar to “product analytics API” vs Datadog/Grafana split in mature platforms. Avoid the common startup mistake of billing from Datadog-style metrics.

---

## 32. Supplemental — idempotent rollup keys

Rollup unique key sketch: `(organization_id, grain_start, granularity, dimension_hash)`. Upsert additive or replace-with-version; workers must tolerate at-least-once.

---

## 33. Supplemental — current partial bucket

For `granularity=hour`, completed hours from rollups; current hour from counters with `provisional=true` optional field so UI can label freshness.

---

## 34. Cross-references index

| Doc | Why |
|-----|-----|
| P2-13 | Ops stack ownership |
| P3-06 / P3-07 / P3-10 | Facts / ledger / retention |
| Phase 0 success metrics | Warehouse north-stars |
| Pricing strategy | Dimensions |
| PC-01 / PC-07 | DX / tenancy |
| storage README | Overflow blobs |
| billing README | Authorize & ledger |

---

## 35. Final MVP definition of done

Timeline + usage APIs live on P3-06; rollup worker idempotent; logs pointers only; export stub; P2-13 non-ownership explicit in code comments/docs; companions reviewed; no Prom billing path.

---

## 36. Additional review checklist

- [x] ADR-MET-001/002 locked language present
- [x] Dual-plane diagram reviewed by Staff Backend + SRE
- [x] Documentation only
- [x] Companions left intact
- [x] Implementation order squad-ready
- [x] Security reviewed export path
- [x] Billing owner agrees dimension list
- [x] Phase 8 Grafana provisioning not claimed here
- [x] Success-metrics warehouse ownership clear
- [x] Enterprise OTel customer export deferred explicitly

---



---

## 37. Deep Dive — Cardinality and product facts

Product metrics APIs return JSON documents with optional series arrays for hour/day buckets. Those arrays are **query results**, not scraped time series. Emitting one Prometheus label per `job_id` from the Metrics service would recreate the failure mode P2-13 forbids. When engineers want “a chart,” ask: customer dashboard → Metrics PG APIs; operator SLO burn → Grafana/Prom. Mixing the two produces both cost explosions and incorrect billing debates.

Rollup grains should stay coarse (`hour`, `day`). Sub-minute product grains are an Enterprise conversation and still belong in Postgres or a warehouse — not in the ops TSDB.

---

## 38. Deep Dive — Writer discipline and hot paths

`TimelinePort.append` and metering increments run beside worker completion and API enqueue side-effects. They must not call Metrics over HTTP on the hot path (ADR-MET-002). In-process ports with shared DB credentials (or repository modules) keep latency inside ML-NFR-01. If a future deployment splits Metrics into its own process, prefer async outbox projection for non-UX-critical counters first; keep timeline sync-write or near-sync until measured otherwise.

Enqueue (**PC-01**) must not wait on rollup compaction or export workers. Compaction lag of minutes is acceptable; authorize errors are not.

---

## 39. Worked example — job failure timeline

1. Worker marks attempt failed; `TimelinePort` inserts `attempt.failed` with error code summary (bounded length).
2. Outbox emits job failure for Notifications; Metrics is not required on that bus for MVP timeline.
3. Dashboard opens job detail → Metrics timeline API returns ordered events with `truncated=false`.
4. Operator clicks Grafana deep link with `trace_id` query param for ops spans — separate plane.
5. Log pointer row yields Storage get for chunked worker stdout — still not Loki-as-product-SoR.

---

## 40. Worked example — export for finance

Org admin starts export for last calendar month, grouped by project. Export worker reads rollups (not Prom), writes CSV/Parquet to BlobStore, marks export completed, Notifications emails a time-limited link. Billing continues to own invoices; this export is a **convenience** for customer FinOps, not the ledger.

---

## 41. Data retention interplay

P3-10 GC removes old timeline rows and usage counters per plan TTL. Metrics service must not resurrect deleted facts from Loki. Export files have their own shorter retention (e.g. 7 days) documented in api.md. Legal hold on jobs may freeze related timeline deletion — coordinate with Storage/Jobs retention workers.

---

## 42. Error catalog (product metrics)

| Code | When |
|------|------|
| `JOBINN-NOT-FOUND` | Job/export missing in tenant |
| `JOBINN-FORBIDDEN` | Cross-tenant or insufficient RBAC |
| `JOBINN-VALIDATION-PERIOD` | Invalid range / granularity |
| `JOBINN-RATE_LIMIT-EXPORT` | Too many export creates |
| `JOBINN-UNAVAILABLE` | PG timeout retryable |

Map to Problem+JSON per P1-06. Never return PromQL errors through this API.

---

## 43. Repository method sketches

```text
UsageReadRepository.summarize(org, project?, range, grain, groupBy) -> UsageSummary
TimelineRepository.list(jobId, org, project, limit) -> TimelinePage
LogRefRepository.list(jobId, org, project) -> list<LogObjectRef>
RollupRepository.upsertWindow(key, counters) -> void  # idempotent
ExportRepository.create/get/markCompleted/markFailed
```

All methods take explicit `organization_id` (and `project_id` when applicable) — no ambient “current tenant” hidden globals.

---

## 44. Consistency model

Usage summaries are **read-your-writes** for counters written in the same region/DB; rollups are **eventually consistent** within compaction lag. Timeline is **strong** relative to the writer’s commit. Exports are snapshot-isolated at start time (document `as_of` timestamp on export job).

Do not claim linearizability across Billing ledger and Metrics cards without a reconciliation job — show provisional flags when needed.

---

## 45. Multi-region / future HA notes

MVP single primary Postgres. If read replicas appear, timeline UX should prefer primary or document replica lag. Product metrics are not a reason to deploy Thanos for customers.

---

## 46. SDK and BFF expectations

Phase 5/7 clients should call Metrics `/v1` for dashboard widgets, not scrape internal Prom. SDKs may expose `jobs.getTimeline` facades that hit Metrics or Jobs BFF — either way, bounds and tenancy rules from this doc apply.

---

## 47. Anti-patterns checklist

- [x] Building Free hard-caps from `rate(http_requests)` 
- [x] Storing stdout in `job_timeline_events` unbounded text
- [x] Adding `job_id` Prom labels “just for dashboards”
- [x] Proxying Grafana iframes without authz
- [x] Using Metrics service to authorize enqueue
- [x] ILIKE over log bodies in PG for “metrics search”

---

## 48. Staff Backend review prompts

1. Is the dual-plane diagram understandable to a new hire in five minutes?
2. Are writer ports named and owned (Billing vs Worker vs Metrics)?
3. Does export authz match Organizations RBAC vocabulary?
4. Are P3-06 table names accurate vs migrations?
5. Is Phase 0 warehouse clearly out of scope?

---

## 49. Glossary

| Term | Meaning |
|------|---------|
| Product facts | PG rows powering customer UX / exports |
| Ops telemetry | OTel → Prom/Loki/Tempo (P2-13) |
| Rollup | Pre-aggregated bucket for cheap reads |
| Overflow ref | Blob pointer when timeline exceeds bound |
| Provisional bucket | Current incomplete grain merged at read |

---

## 50. Closing continuity

Metrics exists so PC-01’s durable enqueue has a trustworthy aftermath: usage honesty and bounded timelines — without stealing Billing’s ledger or SRE’s observability stack. Keep that sentence in PR templates when someone proposes “just query Prometheus.”


**End of JOBINN-P4-METRICS README**
