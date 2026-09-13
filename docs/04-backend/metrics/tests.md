# Metrics Service — Tests

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-METRICS-TESTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`api.md`](./api.md), [`../../01-engineering/11-testing-standards.md`](../../01-engineering/11-testing-standards.md), [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md) |

---

## 1. Purpose

Tests for product metrics reads, rollup idempotency, timeline bounds, tenancy, and proof that APIs do not require Prometheus.

---

## 2. Goals

Correct summaries; truncated timelines; cross-tenant deny; rollup safe under retry.

---

## 3. Scope

Unit/integration/contract. Not Grafana e2e.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| MT-R01 | Usage summary matches seeded counters |
| MT-R02 | Timeline respects max events |
| MT-R03 | Tenancy isolation |
| MT-R04 | Rollup worker idempotent |

---

## 5. Architecture

```mermaid
flowchart TB
  T[Tests] --> API
  T --> PG[(Postgres fixtures)]
  T -.->|must not need| PROM[Prometheus]
```

---

## 6. Cases

| Layer | Case | Expect |
|-------|------|--------|
| Unit | Rollup math hour→day | totals match |
| Integration | Seed counters → GET usage | JSON equals |
| Integration | Seed &gt; cap timeline events | `truncated: true` |
| Integration | Org A cannot read Org B job timeline | 403/404 |
| Integration | Rollup twice | idempotent |
| Contract | OpenAPI usage schema | |
| E2E | Job runs → timeline visible in API | critical path observe |

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| No Prom in test deps for product APIs | Dual-source tests | Enforces boundary |

---

## 8. Review Checklist

- [x] Boundary test: APIs work with PG only
- [x] Timeline truncation covered
- [x] Tenancy mandatory
- [x] Rollup idempotency
- [x] Contract tests in CI
- [x] Aligns P3-06 forbidden raw logs (no test inserts log bodies into PG SoR)

---

**End of JOBORC-P4-METRICS-TESTS**
