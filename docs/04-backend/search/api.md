# Search Service — API

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SEARCH-API` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md) |

---

## 1. Purpose

HTTP contracts for job (and job-scoped log metadata) search. Thin controllers.

---

## 2. Goals

Cursor-paginated filtered lists; stable Problem+JSON; no OpenSearch-specific query DSL leaked to public MVP API.

---

## 3. Scope

Public search/list endpoints. Internal `SearchIndex` port methods documented for implementers.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| SA-R01 | `/v1` OpenAPI |
| SA-R02 | Cursor pagination |
| SA-R03 | `q` max length enforced |
| SA-R04 | Tenant from auth + path |

---

## 5. Architecture

```mermaid
flowchart LR
  C[Client] --> CTRL[SearchController]
  CTRL --> UC[SearchJobs]
  UC --> PORT[SearchIndex]
  PORT --> PG[PostgresSearchIndex]
```

---

## 6. Endpoints

| Method | Path | Notes |
|--------|------|-------|
| GET | `/v1/projects/{project_id}/jobs` | Primary list/search (jobs API may own path; Search port underneath) |
| GET | `/v1/organizations/{org_id}/jobs/search` | Optional org-wide Team+ |
| GET | `/v1/projects/{project_id}/logs/search` | MVP: requires `job_id` or returns pointers only — **not** global body search |

### Query parameters (jobs)

| Param | Type | Notes |
|-------|------|-------|
| `status` | enum multiselect | queued, running, succeeded, failed, … |
| `queue_id` | id | |
| `job_type` | string | equality preferred |
| `created_after` / `created_before` | time | |
| `q` | string | ILIKE bounded columns; max 64–128 chars |
| `cursor` / `limit` | pagination | |

### Errors

| Code | HTTP |
|------|------|
| `JOBINN-VALIDATION-*` | 400 |
| `JOBINN-SEARCH-QUERY-TOO-LONG` | 400 |
| `JOBINN-SEARCH-TIMEOUT` | 504 or 400 with retryable | Prefer **504** + retryable true for timeout |
| `JOBINN-FORBIDDEN` | 403 |

---

## 7. In-process port

```text
SearchIndex.searchJobs(SearchJobsQuery) -> Page<JobSummary>
SearchIndex.searchJobs(...)  // Postgres MVP
# Future: indexJob(JobDocument), deleteJob(job_id) for OS adapter
```

MVP Postgres adapter ignores `indexJob` or no-ops; OS adapter implements later.

---

## 8. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| Keep public query as filters not raw SQL/DSL | Lucene string | Safer; portable to OS later |
| Org-wide search Team+ | Free org-wide | Entitlement alignment |

---

## 9. Review Checklist

- [x] OpenAPI params documented
- [x] `q` length limit
- [x] Timeout error code
- [x] No OS DSL in public API
- [x] Tenancy
- [x] Cursor pagination
- [x] Thin controllers
- [x] Port method list includes future index ops as optional

---

**End of JOBINN-P4-SEARCH-API**
