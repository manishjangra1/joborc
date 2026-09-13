# Search Service — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-SEARCH` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Owner** | Staff Backend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../../02-architecture/12-storage-architecture.md`](../../02-architecture/12-storage-architecture.md) (**P2-12**, ST-NFR-06, `SearchIndex`), [`../../03-database/04-queues-jobs-attempts-schema.md`](../../03-database/04-queues-jobs-attempts-schema.md) (**P3-04**), [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md) (**P3-06**), [`../../03-database/09-indexing-strategy.md`](../../03-database/09-indexing-strategy.md) (**P3-09** if present), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md), [`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md), [`../../00-product/00-index.md`](../../00-product/00-index.md) (**PC-01**), [`../queue-service/README.md`](../queue-service/README.md), [`../metrics/README.md`](../metrics/README.md), [`../storage/README.md`](../storage/README.md) |
| **Blocks** | Dashboard job list filters; SDK list ergonomics |
| **Companions** | [`api.md`](./api.md) · [`tests.md`](./tests.md) — **no MVP `events.md`** (no indexer worker); Growth may add events when OpenSearch ships |
| **Quality bar** | Never blocks enqueue ACK · tenant-safe · Postgres ILIKE MVP · `SearchIndex` port for OpenSearch later |

**Documentation only.** Companions remain SoT for HTTP and tests.

---

## 1. Purpose

Engineering specification for JobOrc **job/log search**: how the dashboard and API find jobs by id, status, type, time range, and simple text filters, and how log search relates to pointers/Loki without making search the system of record.

Phase 2 storage architecture (**P2-12**) states: optional search index later; **not MVP SoR**; search lag eventually consistent OK; **never blocks enqueue ACK** (**ST-NFR-06**). The **`SearchIndex` port** exists for replaceability.

**MVP decision (LOCKED):** implement search with **Postgres `ILIKE` / structured filters** (and indexes from P3-09 / P3-04), defer **OpenSearch** until query volume or full-text relevance demands it — still behind `SearchIndex`.

**North-star (PC-01):** `await jobs.enqueue(...)` returns quickly with durable ACK; search/indexing must never sit on that critical path. Finding jobs later is important UX, but secondary to enqueue trust.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SCH-G1 | Dashboard job list filters work without OpenSearch | Status/time/type queries within budget |
| SCH-G2 | Enqueue path never waits on indexer | No sync index write on ACK |
| SCH-G3 | Port allows OpenSearch later | `SearchIndex` adapter swappable |
| SCH-G4 | Tenancy enforced | Cross-tenant impossible via query tricks (**PC-07**) |
| SCH-G5 | Log “search” MVP is filter-by-job + pointer fetch | Not a global log warehouse UX |
| SCH-G6 | Public API is filter-oriented, not Lucene DSL | Portable to OS later |
| SCH-G7 | Thin controllers | Phase 4 bar |

### 2.1 Non-goals (MVP)

- Customer Elasticsearch BYO.
- SIEM / security analytics product.
- Replacing Loki for ops log search (P2-13).
- Fuzzy ML ranking / semantic search.
- Global ILIKE across all tenant log bodies in Postgres (forbidden vs P3-06).

---

## 3. Scope

### 3.1 In scope

| Capability | Notes |
|------------|-------|
| Job search/filter API | Status, queue, time, id, type, optional `q` |
| Thin Search application service | Query planning / limits |
| Postgres adapter | `PostgresSearchIndex` |
| Port methods for future index ops | `indexJob` / `deleteJob` no-op in MVP |
| Job-scoped log metadata search | Requires `job_id` or returns pointers only |

### 3.2 Out of scope

| Topic | Notes |
|-------|-------|
| OpenSearch cluster | Deferred Growth |
| Indexer worker | Deferred with OS |
| Raw SQL / DSL from clients | Reject |
| Org-wide search on Free | Team+ entitlement (api.md) |

### 3.3 Ownership note

Jobs list HTTP path may live under jobs/queue API that **calls** `SearchIndex` — Search package still owns query semantics, limits, and adapter choice.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SCH-R01 | Job filter by status, queue, time, job id, job type | P0 | MVP dashboard |
| SCH-R02 | Optional text match on job type / error summary via ILIKE | P0 | ADR-SCH-001 |
| SCH-R03 | No index write on enqueue critical path | P0 | ST-NFR-06 |
| SCH-R04 | Domain uses `SearchIndex` port (Postgres impl MVP) | P0 | ST-R05 / P2-12 |
| SCH-R05 | `/v1` + cursor pagination + Problem+JSON | P0 | P1-09 / P1-06 |
| SCH-R06 | OpenSearch deferred with migration notes | P1 | P2-12 |
| SCH-R07 | Log search does not SoR in PG bodies | P0 | P3-06 |
| SCH-R08 | Tenant predicates in adapter (defense in depth) | P0 | **PC-07** |
| SCH-R09 | Cap `q` length; timeout expensive queries | P0 | api.md |
| SCH-R10 | Prefer equality/range indexes over leading-wildcard ILIKE | P0 | P3-09 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| SCH-NFR01 | Enqueue ACK | Zero wait on SearchIndex |
| SCH-NFR02 | List p95 | Within dashboard budget (Phase 8 SLO) |
| SCH-NFR03 | Ops metrics | RED + duration; no `q` text labels (P2-13) |
| SCH-NFR04 | Statement timeout | Circuit-break; `JOBORC-SEARCH-TIMEOUT` |

---

## 5. Architecture

### 5.1 Port-centric design

```mermaid
flowchart TB
  DASH[Dashboard] --> API[Search / Jobs list API]
  API --> APP[SearchApplication]
  APP --> PORT[SearchIndex port]
  PORT --> PGIMP[PostgresSearchIndex]
  PORT -.-> OSIMP[OpenSearchIndex — deferred]
  PGIMP --> PG[(Postgres jobs/attempts P3-04)]
  OSIMP -.-> OS[(OpenSearch)]
  ENQ[Enqueue PC-01] --> JR[JobRepository]
  JR --> PG
  ENQ -.->|no wait| PORT
```

### 5.2 Job search MVP query shape

Structured predicates (preferred) + optional `q` ILIKE against **bounded columns** (`job_type`, `last_error_summary`), always `organization_id` / `project_id` constrained, cursor on `(created_at, id)`.

### 5.3 Log search MVP

1. Resolve job(s) via job search.
2. Load `log_object_refs` / timeline (Metrics/P3-06).
3. Fetch bodies via Storage/Loki — **not** ILIKE across all tenant log bodies in Postgres.

### 5.4 Decision: MVP search backend (ADR-SCH-001) — LOCKED

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. OpenSearch/Elastic day-1 | Relevance, scale story | Ops cost; sync complexity; overkill for beta | **Defer** |
| B. Postgres ILIKE + btree/gin filters | Zero new datastore; fits SoR | Weak full-text; careful `%leading` patterns | **Select MVP** |
| C. Postgres full-text (`tsvector`) day-1 | Better ranking than ILIKE | Still PG load; migration later to OS anyway | Spike OK; not required if filters dominate UX |
| D. Dual-write PG + OS async MVP | Future-proof | Two systems before need | Reject until metrics say so |

**Selected: B.** Expose `SearchIndex` so Growth can ship **D** without rewriting public API.

**Tradeoffs:** Leading-wildcard ILIKE cannot use plain btree — require minimum query length, prefer suffix/equality filters, add trigram GIN only if measured need (P3-09). Cap `q` length. Timeout queries.

### 5.5 Decision: Indexing model when OpenSearch arrives (ADR-SCH-002) — LOCKED for future

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Sync index in enqueue TX | Fresh | Breaks ACK latency / PC-01 | **Reject** |
| B. Async outbox → indexer | Fits ST-NFR-06 | Lag | **Select** for future OS |
| C. CDC from PG | Decoupled | Infra heavy | Later option |

### 5.6 Decision: Public query language (ADR-SCH-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Raw SQL fragments | Power | Injection / coupling | **Reject** |
| B. Lucene string day-1 | Familiar to ES users | Leaks OS into MVP API | **Reject** |
| C. Structured filters + optional `q` | Safe; portable | Less expressive | **Select** |

### 5.7 Decision: Deploy shape (ADR-SCH-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Separate search microservice | Isolation | Hop | Reject MVP |
| B. Library module used by jobs API | Meets latency | Discipline | **Select** |

---

## 6. Folder Structure (illustrative)

```text
packages/
  domain-search/           # SearchJobsQuery value objects; limits
  app-search/              # SearchJobs use-case
  infra-search-postgres/   # PostgresSearchIndex
  infra-search-opensearch/ # STUB / deferred adapter
apps/
  api/                     # SearchController or JobsController delegating
workers/
  search-indexer/          # DEFERRED — OpenSearch phase
  search-reindexer/        # DEFERRED — backfill
```

MVP: **no indexer worker**.

---

## 7. Component Hierarchy

| Layer | Components |
|-------|------------|
| Controllers | List/search HTTP — thin |
| Application | `SearchJobs`, `SearchLogMetadata` |
| Domain | Query validation (`q` length, status enums) |
| Port | `SearchIndex` |
| Adapters | `PostgresSearchIndex`; future `OpenSearchIndex` |
| Cross-cutting | Tenancy guard; statement timeout; rate limit on `q` |

---

## 8. Data Flow

### 8.1 Dashboard job list

1. UI calls `GET /v1/projects/{project_id}/jobs?...`.
2. Controller maps query params → `SearchJobsQuery`.
3. Use-case validates enums/limits; injects auth `organization_id`.
4. `PostgresSearchIndex` builds parameterized SQL with mandatory tenancy predicates.
5. Returns cursor page of `JobSummary` (not full payloads).

### 8.2 Enqueue (non-flow into search)

Enqueue → `JobRepository` TX (job + idempotency + outbox) → 201. **No** call to `SearchIndex.indexJob` on MVP path (tests assert call count == 0).

### 8.3 Future OpenSearch path (non-MVP)

Outbox `joborc.jobs.*` → `search-indexer` → `SearchIndex.indexJob`. Reads may dual-read or cut over behind flag. Lag OK.

---

## 9. Sequence Diagrams

### 9.1 Filtered list (MVP)

```mermaid
sequenceDiagram
  participant UI as Dashboard
  participant API as Jobs/Search API
  participant APP as SearchApplication
  participant PORT as SearchIndex
  participant PG as Postgres

  UI->>API: GET jobs?status=failed&q=timeout
  API->>APP: SearchJobsQuery
  APP->>APP: validate q length + enums
  APP->>PORT: searchJobs(query)
  PORT->>PG: parameterized ILIKE + filters + tenant
  PG-->>PORT: rows
  PORT-->>APP: Page
  APP-->>UI: cursor JSON
```

### 9.2 Enqueue isolation (normative)

```mermaid
sequenceDiagram
  participant SDK as SDK PC-01
  participant QS as Queue/Jobs
  participant PG as Postgres
  participant SI as SearchIndex

  SDK->>QS: enqueue
  QS->>PG: BEGIN job+outbox COMMIT
  QS-->>SDK: 201
  Note over SI: not invoked on ACK path
```

---

## 10. Mermaid Diagrams

```mermaid
flowchart TB
  Q[SearchJobsQuery] --> V{valid?}
  V -->|no| ERR[Problem+JSON]
  V -->|yes| PLAN[Planner]
  PLAN --> EQ[Equality/range predicates]
  PLAN --> TXT{q present?}
  TXT -->|yes| ILIKE[Bounded ILIKE]
  TXT -->|no| SKIP[Skip text]
  EQ --> SQL[SQL]
  ILIKE --> SQL
  SQL --> PAGE[Cursor page]
```

```mermaid
stateDiagram-v2
  [*] --> MVP_Postgres
  MVP_Postgres --> DualWrite_Async: Growth trigger metrics
  DualWrite_Async --> OS_Primary: cutover
  OS_Primary --> [*]
```

---

## 11. Database (cite Phase 3)

| Concern | Cite | Notes |
|---------|------|-------|
| Jobs / attempts SoR | **P3-04** | Primary search source MVP |
| Indexes | **P3-09** | btree on status/time/org; avoid unplanned seq scans |
| Log bodies | **P3-06** | Pointers only — no body ILIKE SoR |
| Tenancy | **P3-01**, **PC-07** | Mandatory predicates |
| Outbox | P2-04 / P3 | Future indexer only |

Trigram/`pg_trgm` GIN: **only if measured** need for leading-wildcard — not default cargo-cult.

---

## 12. Interfaces

### 12.1 `SearchIndex` port (normative sketch)

```text
searchJobs(SearchJobsQuery) -> Page<JobSummary>
# Future / optional:
indexJob(JobDocument) -> void     # no-op MVP Postgres
deleteJob(job_id) -> void         # no-op MVP
reindex(org_id|project_id) -> void # deferred worker
```

### 12.2 Responsibilities

| Owns | Does not own |
|------|----------------|
| Search port + Postgres adapter | Job lifecycle mutations |
| Query planning / limits | Billing / entitlements (except Team+ gate for org-wide) |
| Future OS indexer worker | Ops Loki query UX |
| Public filter semantics | Raw payload search across blobs |

---

## 13. API Design

See [`api.md`](./api.md).

| Method | Path | Notes |
|--------|------|-------|
| GET | `/v1/projects/{project_id}/jobs` | Primary list/search |
| GET | `/v1/organizations/{org_id}/jobs/search` | Optional Team+ |
| GET | `/v1/projects/{project_id}/logs/search` | MVP requires `job_id` or pointers only |

Params: `status`, `queue_id`, `job_type`, `created_after` / `created_before`, `q` (max 64–128), `cursor` / `limit`.

Errors: `JOBORC-VALIDATION-*`, `JOBORC-SEARCH-QUERY-TOO-LONG`, `JOBORC-SEARCH-TIMEOUT` (prefer **504** retryable), `JOBORC-FORBIDDEN`.

---

## 14. Events

**MVP:** no Notifications-style events file required — no indexer. When OpenSearch ships, add `joborc.search.index.*` carefully; consume job lifecycle outbox asynchronously (ADR-SCH-002). Do not invent sync domain events solely for MVP search.

---

## 15. Security

- Tenant predicates mandatory in adapter even if API already checked.
- Strip null bytes; limit `q` length; rate-limit expensive text queries.
- No raw SQL from clients.
- Org-wide search entitlement-gated (Team+).
- Do not return payloads large enough to become exfil channel — summaries only; payload fetch is separate authorized get-job path (Storage/Queue).
- Audit not required for every search; rate-limit + authz sufficient MVP.

---

## 16. Performance

- Prefer indexed equality/range filters; text secondary.
- Circuit-break on statement timeout.
- Never hold enqueue locks for search.
- Avoid `LIKE '%foo%'` without trigram when hot; encourage UI to use structured filters.
- Cursor pagination stable under inserts (`created_at, id`).
- Connection pool: search queries share PG — protect with timeouts so search cannot starve enqueue (PC-01).

---

## 17. Testing

See [`tests.md`](./tests.md). Critical: enqueue with `FakeSearchIndex` asserts `indexJobs == 0` on ACK path; tenancy isolation; `q` length; timeout mapping; ILIKE injection escapes (parameterized); cursor integrity.

---

## 18. Future Expansion

- OpenSearch adapter + async indexer + reindexer.
- Saved searches.
- Log full-text across retention window (Enterprise) — still not PG body SoR.
- Cross-project search for Team+.
- Relevance tuning / synonyms.
- Optional `tsvector` bridge before OS if needed.

---

## 19. Implementation Order

1. Structured job filter repository queries (may start inside jobs module).
2. Extract `SearchIndex` port + Postgres adapter.
3. Optional `q` ILIKE with limits + tests.
4. Document OpenSearch adapter stub interfaces (`indexJob` no-op).
5. Wire dashboard filters.
6. (Growth) Async indexer + OS adapter + dual-write cutover plan.
7. Measure; only then trigram/GIN.

---

## 20. Review Checklist

- [x] ADR-SCH-001 Postgres ILIKE MVP recorded with tradeoffs
- [x] OpenSearch deferred path via `SearchIndex` port
- [x] Enqueue never blocks on search (ST-NFR-06)
- [x] P2-12 cited
- [x] P3-04 / P3-06 / P3-09 cited appropriately
- [x] P3-06 no raw log ILIKE SoR
- [x] P1-09/06 API/error standards
- [x] Tenancy defense in depth (**PC-07**)
- [x] Query limits / timeouts
- [x] Companion api.md + tests.md (events.md absence noted for MVP)
- [x] Cardinality-safe ops metrics
- [x] Cursor pagination
- [x] Controllers thin
- [x] Trigram/GIN only if measured
- [x] Dashboard MVP filters covered
- [x] PC-01 cited (ACK path sacred)
- [x] Public API has no Lucene/OS DSL
- [x] `indexJob` no-op documented for MVP
- [x] Org-wide Team+ gate
- [x] FakeSearchIndex enqueue regression test required
- [x] Parameterized SQL only
- [x] JobSummary not full payload
- [x] Log search requires job scope
- [x] Rate-limit on `q`
- [x] Statement timeout → stable error code
- [x] Future async indexer selected over sync
- [x] Dual-write rejected until metrics justify
- [x] Search cannot starve enqueue pool (timeouts)
- [x] Folder structure includes deferred OS package stub
- [x] Ownership: jobs API may call port; semantics owned here
- [x] No SIEM claims
- [x] No customer BYO ES MVP
- [x] Implementation order actionable
- [x] Growth cutover state diagram acknowledged

---

## 21. Deep Dive — Why ILIKE is acceptable for MVP

Beta customers filter primarily by status, queue, and time — selective btree predicates. Free-text is a convenience for `job_type` / short error summaries, not a Google-over-logs product. Shipping OpenSearch day-1 violates YAGNI and adds failure modes beside Postgres SoR. The port keeps the escape hatch honest.

---

## 22. Deep Dive — ST-NFR-06 and PC-01

PC-01’s social contract is “enqueue returns when durable.” Sync secondary indexes in the same TX or after-commit wait both threaten p99. Even “fast” local HTTP to a search cluster is unacceptable on the ACK path. Async eventual consistency is the only design that preserves trust.

---

## 23. Deep Dive — Log search confusion

Engineers often want “search all logs for string X.” That is Loki/ops or a future Enterprise log product — not P3-06. MVP log search means: find the job, then open pointers/timeline. Metrics owns timeline reads; Storage owns bytes; Search owns job discovery.

---

## 24. Configuration

| Variable | Notes |
|----------|-------|
| `SEARCH_Q_MAX_LENGTH` | 64–128 |
| `SEARCH_STATEMENT_TIMEOUT_MS` | Protect PG |
| `SEARCH_DEFAULT_LIMIT` / `MAX_LIMIT` | Cursor page sizes |
| `SEARCH_BACKEND` | `postgres` (MVP) / `opensearch` (future) |

---

## 25. Failure modes

| Failure | Behavior |
|---------|----------|
| Timeout | 504 retryable Problem+JSON |
| `q` too long | 400 `JOBORC-SEARCH-QUERY-TOO-LONG` |
| Missing tenant | 403/404 per policy |
| OS down (future) | Failover read PG or degrade | Design at cutover |
| Trigram missing | Queries still correct, possibly slow — monitor |

---

## 26. Interaction matrix

| Peer | Interaction |
|------|-------------|
| Queue/Jobs | SoR rows; enqueue isolation |
| Metrics | Timeline/pointers after job found |
| Storage | Payload/log bytes — not search SoR |
| Billing | Entitlement for org-wide search |
| P2-13 Loki | Ops only |
| Notifications | Unrelated MVP |

---

## 27. Observability

Ops: search API RED; query duration histogram; `result=ok|timeout|invalid` — **no** `q` text as label. Slow query logs sampled with redaction. Traces: `search.jobs` span with filter keys (not free text).

---

## 28. Acceptance criteria (MVP)

1. Dashboard filters by status/time/type without OS.
2. `q` ILIKE works on bounded columns with length cap.
3. Enqueue tests prove zero SearchIndex index calls.
4. Cross-tenant list returns empty/forbidden.
5. Timeout surfaces stable error.
6. Port stub for OS compiles/types without cluster.

---

## 29. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Leading-wildcard meltdown | Limits + prefer structured filters + measure before trigram |
| Accidental sync index | Architecture tests on enqueue |
| API leaks OS DSL early | ADR-SCH-003 review |
| Search load impacts enqueue | Timeouts + pool isolation if needed |
| Scope into SIEM | Explicit non-goals |

---

## 30. Worked example — find failed billing jobs

Operator filters `status=failed`, `created_after=…`, `q=spend`. Postgres uses status+time indexes; ILIKE applies to error summary. Operator opens job → Metrics timeline → Storage log pointer. No OpenSearch required. Enqueue path for other clients unaffected.

---

## 31. Comparison notes

Similar to early Sidekiq/Resque UIs (SQL filters) before Elasticsearch add-ons. Stripe-style list filters over fancy search boxes for MVP.

---

## 32. Supplemental — cursor design

Cursor encodes `(created_at, id)` tenant-scoped; signed/HMAC’d per P1-09 guidance to prevent tampering. Never accept client-supplied OFFSET for deep pages.

---

## 33. Supplemental — JobSummary fields

Include ids, status, type, queue, timestamps, short error summary — exclude inline payload and secrets. Full job get is a different authorized path.

---

## 34. Cross-references index

| Doc | Why |
|-----|-----|
| P2-12 | SearchIndex, ST-NFR-06 |
| P3-04 / P3-06 / P3-09 | Schema / logs / indexes |
| PC-01 / PC-07 | Enqueue / tenancy |
| queue-service README | Jobs list ownership |
| metrics / storage | Post-discovery reads |

---

## 35. Final MVP definition of done

Postgres `SearchIndex` serves dashboard filters; enqueue isolation proven; `q` limited; OS deferred behind port; companions api/tests reviewed; no events worker claimed.

---

## 36. Additional review checklist

- [x] Locked decisions (ILIKE MVP, OS via port, no ACK indexing) explicit
- [x] Documentation only
- [x] Companions left as-is
- [x] Staff Backend + SRE agree timeout budgets
- [x] Product agrees Team+ org-wide gate
- [x] Growth trigger metrics defined informally (QPS, p95, ILIKE share)
- [x] No events.md required note preserved
- [x] Implementation order clear
- [x] Security reviewed injection posture
- [x] Word-depth sufficient for enterprise review

---



---

## 37. Deep Dive — Query planner heuristics

The Postgres adapter should build SQL in layers:

1. **Mandatory**: `organization_id = $1` and `project_id = $2` (or org-wide with entitlement).
2. **Selective filters first**: `status = ANY($n)`, `queue_id = $n`, time range on `created_at`.
3. **Equality `job_type`** before ILIKE.
4. **Optional `q`**: `job_type ILIKE $q OR last_error_summary ILIKE $q` with escaped `%`/`_` user wildcards policy (prefer stripping wildcards from user input and wrapping once).
5. **ORDER BY created_at DESC, id DESC** with keyset cursor.

Reject empty `q` after trim. Reject `q` shorter than 2–3 chars if it would force leading-wildcard scans. Prefer returning “use structured filters” validation messaging over melting PG.

---

## 38. Deep Dive — Index expectations (P3-09)

Illustrative (non-substituting Phase 3):

- `(project_id, created_at DESC, id DESC)` for list cursors.
- `(project_id, status, created_at DESC)` for status filters.
- `(project_id, queue_id, created_at DESC)` when queue filter common.
- Partial indexes for hot statuses if measured.

Do not add `pg_trgm` in MVP migrations “just in case.” Record a Growth ticket when `pg_stat_statements` shows ILIKE dominant and p95 broken.

---

## 39. Worked example — SDK list parity

SDK `jobs.list({ status: ['failed'], createdAfter })` maps 1:1 to Search query object. No SDK method should accept raw SQL or OpenSearch DSL. When OpenSearch arrives, SDK stays identical; only server adapter changes — protecting Phase 7 stability and PC-01 mental model (“jobs,” not “indexes”).

---

## 40. Worked example — Growth cutover

1. Metrics show ILIKE share > X% and p95 > budget for two weeks.
2. Ship `infra-search-opensearch` + indexer consuming outbox (ADR-SCH-002).
3. Dual-write/index async; reads still PG.
4. Shadow-compare result sets for sampled queries.
5. Feature-flag read path to OS for one org.
6. Cut over; keep PG SoR for jobs; OS is derived.
7. Reindexer backfills historical window.

Never make OS the job state SoR.

---

## 41. Error catalog

| Code | HTTP | Notes |
|------|------|-------|
| `JOBORC-SEARCH-QUERY-TOO-LONG` | 400 | `q` cap |
| `JOBORC-SEARCH-TIMEOUT` | 504 | retryable true |
| `JOBORC-VALIDATION-*` | 400 | bad enums/dates |
| `JOBORC-FORBIDDEN` | 403 | tenancy / Team+ |
| `JOBORC-NOT-FOUND` | 404 | optional for single-id |

---

## 42. Rate limiting strategy

- Per-org token bucket on endpoints with `q` present (stricter).
- Softer limits on pure structured filters.
- Platform admin bypass only for support tools with audit.

Search abuse must not degrade enqueue (**PC-01**): use separate DB statement timeout and consider separate pool/role `joborc_search_readonly` with timeout.

---

## 43. Read-only DB role (recommended)

Grant Search adapter a role that can `SELECT` jobs/attempts summary columns only — not secrets, not billing tables. Defense in depth if a query builder bug appears.

---

## 44. Pagination edge cases

- Jobs created at identical timestamps → tie-break `id`.
- Cursor from another tenant → reject.
- Filter change mid-pagination → client must reset cursor (document).
- `limit` clamp to max 100 (illustrative).

---

## 45. Log search endpoint semantics

`GET .../logs/search?job_id=` returns pointer metadata and maybe timeline snippet ids — **not** full body text search. Without `job_id`, MVP returns `400` asking for job scope (or empty with message). Enterprise global log search is a different product surface.

---

## 46. Anti-patterns

- [x] `SearchIndex.index` inside enqueue TX
- [x] Accepting Lucene query string in MVP public API
- [x] ILIKE on `payload_inline`
- [x] Returning full payloads in list results
- [x] Using OFFSET deep pagination
- [x] Putting user `q` into metric labels
- [x] Treating Loki as dashboard job search

---

## 47. Staff review prompts

1. Is ST-NFR-06 proven with an automated test?
2. Are P3 indexes real or aspirational — linked to migrations?
3. Is Team+ gate consistent with Billing entitlements?
4. Is OS port surface complete enough to avoid API churn?
5. Does docs say “no events.md MVP” clearly?

---

## 48. Glossary

| Term | Meaning |
|------|---------|
| SearchIndex | Port abstracting PG vs OS |
| JobSummary | List projection without heavy payload |
| Structured filter | Equality/range/enum predicate |
| Derived index | OS copy — not SoR |
| Keyset cursor | `(created_at, id)` pagination |

---

## 49. Consistency & lag story (future OS)

Customers may see a job in PG get-by-id before it appears in OS list for a few seconds. Document “list eventually consistent when search backend = opensearch.” MVP Postgres lists are read-your-writes for committed jobs.

---

## 50. Closing continuity

Search is how humans find work after PC-01 enqueue — never how enqueue becomes durable. Postgres ILIKE MVP keeps the system honest; `SearchIndex` keeps the future open.




---

## 51. Supplemental — FakeSearchIndex contract for enqueue tests

Queue-service and worker integration suites must inject a `FakeSearchIndex` that increments counters on `indexJob` / `deleteJob`. Enqueue ACK-path assertions require `indexJobCalls == 0`. List/search tests use a real `PostgresSearchIndex` against ephemeral PG. This dual-fake strategy prevents ST-NFR-06 regressions when someone “helpfully” adds sync indexing during a performance spike. Document the fake in `tests.md` and keep it package-visible to jobs/search tests only.

Also verify that feature flags named `SEARCH_BACKEND=opensearch` cannot be enabled in MVP environments without the indexer worker healthy — fail closed to Postgres rather than empty lists.


**End of JOBORC-P4-SEARCH README**
