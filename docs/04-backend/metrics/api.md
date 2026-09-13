# Metrics Service — API

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-METRICS-API` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/09-api-standards.md`](../../01-engineering/09-api-standards.md), [`../../01-engineering/06-error-handling-standards.md`](../../01-engineering/06-error-handling-standards.md), [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md) |

---

## 1. Purpose

Public `/v1` product metrics & timeline read/export APIs. Not Grafana proxy.

---

## 2. Goals

Dashboard-ready JSON; cursor pagination; Problem+JSON; tenant-scoped.

---

## 3. Scope

Usage summaries, job timelines, export. Out of scope: PromQL, Loki LogQL proxy (ops).

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| MA-R01 | `/v1` OpenAPI |
| MA-R02 | Cursor pagination on lists/exports |
| MA-R03 | `X-Request-Id` |
| MA-R04 | No cross-tenant job timeline |

---

## 5. Architecture

```mermaid
flowchart LR
  DASH --> CTRL[MetricsController]
  CTRL --> UC[Query use-cases]
  UC --> PG[(P3-06)]
  UC --> BS[BlobStore for overflow]
```

---

## 6. Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/v1/organizations/{org_id}/metrics/usage` | Period usage summary (executions, etc.) |
| GET | `/v1/projects/{project_id}/metrics/usage` | Project-scoped summary |
| GET | `/v1/projects/{project_id}/jobs/{job_id}/timeline` | Bounded timeline events |
| GET | `/v1/projects/{project_id}/jobs/{job_id}/logs` | Metadata + pointers (bodies via storage) |
| GET | `/v1/organizations/{org_id}/metrics/exports` | List export jobs |
| POST | `/v1/organizations/{org_id}/metrics/exports` | Start export (`Idempotency-Key`) |
| GET | `/v1/organizations/{org_id}/metrics/exports/{export_id}` | Export status / download link |

### Usage query params

`period_start`, `period_end`, `granularity=hour|day`, `group_by=project|queue` (bounded enums only).

### Timeline response sketch

```json
{
  "object": "job_timeline",
  "job_id": "job_…",
  "events": [{ "type": "attempt.started", "at": "…", "attempt": 1 }],
  "truncated": false,
  "overflow_ref": null
}
```

### Errors

| Code | HTTP |
|------|------|
| `JOBORC-NOT-FOUND` | 404 |
| `JOBORC-FORBIDDEN` | 403 |
| `JOBORC-VALIDATION-*` | 400 |
| `JOBORC-RATE_LIMIT-*` | 429 |

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| Logs API returns pointers not bodies | Inline bodies | P3-06 forbids raw logs in PG SoR |
| No `/v1/metrics/prometheus` | Proxy | Avoid leaking ops TSDB |

---

## 8. Review Checklist

- [x] OpenAPI complete
- [x] Timeline bound fields present
- [x] Export idempotency
- [x] Tenancy checks
- [x] Problem+JSON
- [x] Thin controllers
- [x] Docs state not a Grafana API

---

**End of JOBORC-P4-METRICS-API**
