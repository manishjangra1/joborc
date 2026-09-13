# JOBORC-P6-19 — Queue Details

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-19` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/queues/[queueName]` |
| **SideNav** | via Queues |
| **Depends on** | [`02-queues.md`](./02-queues.md), P4 queue-service, Ash & Lime PageFrame |
| **Visual** | **Ash & Lime** — MetricCards + settings Card + recent jobs **Table** |
| **Build order** | **#5** |

---

## 1. Purpose

**Queue Details** is the deep view for a single queue: health, depth/failed hints, concurrency and pause settings, and a slice of recent jobs. It bridges Queues list → Jobs filtered list → Job Details without making operators guess from a drawer alone.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| QD-G1 | Show queue config + health | Overview Card + MetricCards |
| QD-G2 | Edit via Drawer or inline settings Card | PATCH |
| QD-G3 | Recent jobs Table for this queue | link detail |
| QD-G4 | CTA View all jobs filtered | `/jobs?queue=` |
| QD-G5 | Pause / resume | Switch + Confirm |

---

## 3. Scope

**In:** header, metrics, settings, recent jobs, DLQ hint, states.  
**Out:** Full metrics analytics; DLQ console; job card grids.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| QD-FR-01 | Load queue by name; 404 ErrorState | P0 |
| QD-FR-02 | MetricCards: depth, running, failed, paused | P0 |
| QD-FR-03 | Settings: concurrency, VT, rate, description | P0 |
| QD-FR-04 | Recent jobs Table limit ≤25 | P0 |
| QD-FR-05 | Primary: Edit, Pause, View jobs | P0 |
| QD-FR-06 | Breadcrumb Queues / {name} | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb: Overview / Queues / {queueName}
  Title: {queueName} + paused Badge
  Description: concurrency · VT
  Primary Actions: Edit | Pause | View jobs
  Filters: none (jobs slice fixed)
  Content:
    MetricCards
    Card Settings summary
    Card Recent jobs Table
```

**ADR-P6-19-001** — Dedicated route over drawer-only detail.

---

## 6. Folder Structure

```text
app/(app)/queues/[queueName]/page.tsx
features/queues/components/{QueueDetailMetrics,QueueDetailSettings,QueueRecentJobs}.tsx
```

---

## 7. Component Hierarchy

```text
QueueDetailsPage
├── PageFrame
│   ├── MetricCard × N
│   ├── Card Settings + Button Edit
│   └── Card → Table recent jobs
└── QueueFormDrawer / ConfirmDialog
```

---

## 8. Data Flow

GET queue + GET jobs?queue=&limit=25 → VM. PATCH via Drawer.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as QueueDetail
  participant A as /v1
  U->>P: open
  P->>A: GET queue + jobs
  U->>P: Pause
  P->>A: PATCH paused=true
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  M[MetricCards]
  S[Settings Card]
  J[Recent jobs Table]
  M --> S --> J
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface QueueDetailVM {
  name: string;
  paused: boolean;
  concurrency: number;
  visibilityTimeoutSeconds: number;
  ratePerSecond: number | null;
  description?: string;
  metrics: MetricCardVM[];
  recentJobs: JobRowVM[];
}
```

---

## 13. API Design

`GET/PATCH .../queues/{queueName}`; `GET .../jobs?queue=`.

---

## 14. Events

Soft poll metrics; optional SSE invalidate.

---

## 15. Security

Session; CSRF; RBAC on PATCH.

---

## 16. Performance

Parallel GET; no unbounded jobs.

---

## 17. Testing

404, pause, edit validation, jobs link, empty recent.

---

## 18. Future Expansion

Depth chart sparkline; DLQ tab.

---

## 19. Implementation Order

Build **#5** after Queues list.

---

## 20. Layout

PageFrame two-section stack; Cards 16px.

---

## 21. States

Loading skeleton; empty recent jobs section; error 404; offline Banner; permission disable edit; no-results N/A; realtime poll.

---

## 22–25. Loading / Keyboard / Mobile / Checklist

Skeleton MetricCards+table; `e` edit; `p` pause; mobile stack; checklist: Ash & Lime, Table for jobs, PageFrame, build #5.

**End of P6-19.**
