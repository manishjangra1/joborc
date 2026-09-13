# JOBORC-P6-06 — Metrics & Analytics

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-06` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/metrics` |
| **SideNav id** | `metrics` |
| **Visual** | **Ash & Lime** — MetricCards + Recharts (gray + lime + success/danger) + breakdown **Table** |
| **Depends on** | P5 Ash & Lime, P2-09, P2-13, P4 metrics API |
| **Auth model** | Session cookie only |
| **Build order** | **#13** |

---

## 1. Purpose

**Metrics** answers whether enqueue and execution are healthy **for this tenant** — product usage rollups, constrained charts, and breakdown tables. It is **not** Prometheus/Grafana. Ash & Lime **allows MetricCards** and chart Cards; primary breakdowns remain **Tables**.

Live job second-level freshness stays on Jobs/Detail via SSE; this page **polls** usage with optional debounced `queue.stats` invalidation (≥30s) — never per-`job.updated` chart thrash.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| MET-G1 | Period usage + breakdown | MetricCards + Table |
| MET-G2 | Throughput / failure charts | Recharts constrained |
| MET-G3 | Product-vs-ops boundary clear | No PromQL UI |
| MET-G4 | Exports create/list | Modal + Table |
| MET-G5 | PageFrame template | Ash & Lime |

---

## 3. Scope

**In:** usage summary, series charts, group_by breakdown Table, exports, period filters, states.  
**Out:** Grafana embeds; APM; billing spend (see Billing); log bodies (Logs).

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| MET-R01 | Compose `@joborc/ui` + charts wrappers only | P0 |
| MET-R02 | MetricCards for KPI glance | P0 |
| MET-R03 | Charts palette constrained | P0 |
| MET-R04 | Breakdown Table (DataList mobile) | P0 |
| MET-R05 | Period + granularity + group_by | P0 |
| MET-R06 | Poll primary; debounce SSE invalidate | P0 |
| MET-R07 | Session only; no API keys in JS | P0 |
| MET-R08 | No fake hardcoded series in production | P0 |
| MET-R09 | Export Idempotency-Key | P1 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb: Overview / Metrics
  Title: Metrics
  Description: Project usage and throughput
  Primary Actions: Export | Refresh
  Filters: period, granularity, group_by
  Content:
    MetricCards
    Card AreaChart / BarChart
    Card Breakdown Table
    Card Exports Table (optional tab)
```

**ADR-P6-06-001** — MetricCards allowed (supersedes Ink & Signal card ban).  
**ADR-P6-06-002** — No Grafana proxy routes.

---

## 6. Folder Structure

```text
app/(app)/metrics/page.tsx
features/metrics/{components,hooks,view-models,api.ts}
components/charts/* wrappers
```

---

## 7. Component Hierarchy

```text
MetricsPage
├── PageFrame
│   ├── MetricCard × N
│   ├── Card → AreaChart/BarChart
│   ├── Card → Table breakdown
│   └── Exports Table + Modal
└── EmptyState / ErrorState
```

---

## 8. Data Flow

BFF → `GET .../metrics/usage` + series + org rollup tab + exports APIs.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as Metrics
  participant A as /v1
  U->>P: change period
  P->>A: GET usage + series
  A-->>P: DTOs
  P-->>U: cards + charts + table
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  M[MetricCards]
  C[Chart Cards]
  T[Breakdown Table]
  M --> C --> T
```

---

## 11. Database

N/A — metrics service.

---

## 12. Interfaces

```ts
export interface MetricsPageVM {
  cards: MetricCardVM[];
  series: { t: string; enqueued: number; succeeded: number; failed: number }[];
  breakdown: { key: string; enqueued: number; failed: number; runtimeMs?: number }[];
  period: string;
}
```

---

## 13. API Design

P4 `GET .../metrics/usage`, org usage, exports POST/GET. Cite [`../../04-backend/metrics/api.md`](../../04-backend/metrics/api.md).

---

## 14. Events

Poll; optional `queue.stats` debounce ≥30s; ignore `job.updated` for charts.

---

## 15. Security

Session; RBAC; no ops TSDB credentials in browser.

---

## 16. Performance

Cap points; memoize chart props carefully only if needed; hidden-tab pause poll.

---

## 17. Testing

Empty period, entitlement, chart a11y text summary, export idempotency.

---

## 18. Future Expansion

Custom dashboards; anomaly banners.

---

## 19. Implementation Order

Build **#13** after Worker Details. Cards+table before exports.

---

## 20. Layout

PageFrame mandatory; Cards 16px; enterprise density.

---

## 21. States

Loading skeletons; empty (no data in range); error; offline Banner; permission; no-results breakdown; realtime = poll indicator.

---

## 22–25. Keyboard `/` filters; mobile stack charts; checklist Ash & Lime, no Grafana, constrained palette, build #13.

**End of P6-06.**
