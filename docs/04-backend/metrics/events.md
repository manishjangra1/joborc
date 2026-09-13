# Metrics Service — Events

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P4-METRICS-EVENTS` |
| **Phase** | 4 — Backend Services |
| **Status** | **Draft** — authorized 2026-09-09 |
| **Depends on** | [`README.md`](./README.md), [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md), [`../../03-database/08-audit-events-schema.md`](../../03-database/08-audit-events-schema.md) |

---

## 1. Purpose

Events consumed/produced by the product Metrics service for rollups and exports. Distinct from OTel metric signals (P2-13).

---

## 2. Goals

Idempotent rollup triggers; export lifecycle events for notifications/dashboard.

---

## 3. Scope

Outbox types `joborc.metrics.*`. Does not redefine ops telemetry.

---

## 4. Requirements

| ID | Requirement |
|----|-------------|
| ME-R01 | Naming `joborc.metrics.<entity>.<event>.vN` |
| ME-R02 | Export completion may notify via Notifications |
| ME-R03 | No high-cardinality payloads as Prom labels |

---

## 5. Architecture

```mermaid
sequenceDiagram
  participant W as RollupWorker
  participant OB as Outbox
  participant N as Notifications
  W->>OB: metrics.rollup.completed.v1
  W->>OB: metrics.export.completed.v1
  OB->>N: optional email
```

---

## 6. Catalog

| event_type | When | Consumers |
|------------|------|-----------|
| `joborc.metrics.rollup.completed.v1` | Hour/day compact done | Ops dashboard internal |
| `joborc.metrics.export.requested.v1` | User starts export | Worker |
| `joborc.metrics.export.completed.v1` | File ready | Notifications, UI |
| `joborc.metrics.export.failed.v1` | Export fail | Notifications |

### Consumed (optional)

Timeline/usage writes typically **direct DB** from producers; Metrics may consume `joborc.jobs.*` only if building denormalized read models asynchronously (Growth). MVP: **direct write preferred** for timeline.

---

## 7. Decisions & Tradeoffs

| Decision | Select | Why |
|----------|--------|-----|
| MVP timeline sync write | Async event-sourced timeline | Latency UX; simpler |
| Export events | Silent only | Need UI/email |

---

## 8. Review Checklist

- [x] Events not confused with OTel
- [x] Export lifecycle covered
- [x] Naming conventions
- [x] Audit export request (P3-08) noted for admin exports
- [x] Idempotent export ids

---

**End of JOBORC-P4-METRICS-EVENTS**
