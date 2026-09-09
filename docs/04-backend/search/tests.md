# Search Service — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P4-SEARCH-TESTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`api.md`](./api.md), [`../../01-engineering/11-testing-standards.md`](../../01-engineering/11-testing-standards.md) |

---

## 1. Purpose

Tests for Postgres search filters, tenancy, query limits, and proof enqueue does not call indexer synchronously.

---

## 2. Goals

Correct filters; cross-tenant isolation; timeout/limit behavior; port fake for OS future.

---

## 3. Scope

Unit/integration/contract. OpenSearch integration when adapter exists.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| ST-R01 | Status/time filters return expected fixtures |
| ST-R02 | `q` over length → 400 |
| ST-R03 | Org A cannot find Org B jobs |
| ST-R04 | Enqueue unit/integration asserts no SearchIndex.index wait |

---

## 5. Architecture

```mermaid
flowchart TB
  T[Tests] --> PG[(Postgres)]
  T --> FAKE[FakeSearchIndex]
  ENQ[Enqueue tests] --> FAKE
```

---

## 6. Cases

| Layer | Case | Expect |
|-------|------|--------|
| Unit | Query builder adds org predicate always | SQL contains org_id |
| Integration | Seed jobs; filter failed | only failed |
| Integration | ILIKE job_type fragment | matches |
| Integration | Cross-tenant | empty/403 |
| Contract | OpenAPI query params | |
| Architecture | Enqueue with FakeSearchIndex counting calls | indexJobs == 0 on ACK path |

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| FakeSearchIndex in enqueue tests | Skip | Guards ST-NFR-06 regression |

---

## 8. Review Checklist

- [x] Tenancy tests mandatory
- [x] Query length test
- [x] Enqueue non-blocking assertion
- [x] Filter correctness fixtures
- [x] Contract tests
- [x] No OpenSearch required for MVP CI

---

**End of JOBINN-P4-SEARCH-TESTS**
