# JOBORC-P6-05 — Workers

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-05` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/workers` |
| **SideNav id** | `workers` |
| **Depends on** | [`00-index.md`](./00-index.md), P2-09, P4 worker-runtime API, [`20-worker-details.md`](./20-worker-details.md), P5 Ash & Lime |
| **Visual** | **Ash & Lime** — Table (primary) + optional MetricCards for online/stale counts |
| **Build order** | **#11** |
| **Rule** | Documentation only. |

---

## 1. Purpose

The **Workers** screen shows **presence**: which worker connections are online for the project, last heartbeat, queues claimed, concurrency capacity, and version/build labels. It answers “is anything processing my jobs?” without exposing Redis keys or claim internals.

Ash & Lime allows summary **MetricCards** (online, stale, busy) above a **Workers Table**. Row activate opens **Worker Details**. Heartbeats are polled (not outbox-stormed); optional soft SSE tips.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| W-G1 | List workers with presence state | Table |
| W-G2 | MetricCards: online / stale / busy | API counts |
| W-G3 | Link to Worker Details | `/workers/[workerId]` |
| W-G4 | Soft freshness | Poll + Banner if stale feed |
| W-G5 | No raw Redis | DTO only |

---

## 3. Scope

**In:** MetricCards, Table, filters (status), link details, empty/error/offline/permission/no-results, keyboard, mobile.  
**Out:** Start/stop VM hosts; SSH; editing worker config as infra console; card grid of workers as sole view (Table required).

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| W-FR-01 | Columns: id/name, status, queues, concurrency, lastHeartbeat, version | P0 |
| W-FR-02 | MetricCards online/stale/busy | P1 |
| W-FR-03 | Poll interval tokenized (e.g. 10–15s) | P0 |
| W-FR-04 | Row → Worker Details | P0 |
| W-FR-05 | Filter by status | P1 |
| W-FR-06 | EmptyState when none connected | P0 |
| W-FR-07 | Optional SSE worker.* tip | P2 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb: Overview / Workers
  Title: Workers
  Description: Connected workers for this project
  Primary Actions: Docs — run a worker
  Filters: status Select + Search
  Content: MetricCards + Table + Pagination if needed
```

**ADR-P6-05-001** — Poll presence; don’t invent heartbeat SSE storm.  
**ADR-P6-05-002** — MetricCards OK; workers collection stays Table.

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(app)/workers/page.tsx
apps/dashboard/src/features/workers/
  components/{WorkersTable,WorkersMetrics}.tsx
  hooks/useWorkersQuery.ts
  view-models/workerVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
WorkersPage
├── PageFrame
│   ├── Breadcrumb / Title / Description / Actions
│   ├── Filters
│   └── Content
│       ├── MetricCard × 3
│       ├── Table + StatusBadge
│       ├── Pagination?
│       └── EmptyState | ErrorState
```

---

## 8. Data Flow

```mermaid
flowchart LR
  Page --> Q[useWorkersQuery poll]
  Q --> BFF --> GET[/v1/.../workers]
  GET --> VM --> UI
```

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as Workers
  participant A as /v1
  U->>P: open
  loop every 15s
    P->>A: GET workers
    A-->>P: presence DTO
  end
  U->>P: activate row
  P-->>U: /workers/id
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  M[MetricCards]
  T[Workers Table]
  M --> T
```

---

## 11. Database

N/A — worker-runtime presence.

---

## 12. Interfaces

```ts
export interface WorkerRowVM {
  id: string;
  displayName: string;
  status: "online" | "stale" | "offline" | "busy";
  queues: string[];
  concurrency: number;
  activeClaims: number;
  lastHeartbeatAt: string;
  version?: string;
}
```

---

## 13. API Design

`GET /v1/projects/{id}/workers` (+ cursor if paginated).

---

## 14. Events

Poll. Optional `worker.connected/disconnected` soft invalidate.

---

## 15. Security

Session; no infra secrets; RBAC read typically member+.

---

## 16. Performance

Poll backoff when tab hidden; no per-heartbeat chart thrash.

---

## 17. Testing

Empty, stale badge, navigate details, offline Banner, a11y.

---

## 18. Future Expansion

Drain controls (Enterprise); geo labels; autoscaler hints.

---

## 19. Implementation Order

Build **#11** after Workflow Details. List before Worker Details (#12).

---

## 20. Layout

PageFrame; MetricCards row; full-width Table.

---

## 21. States

| State | Behavior |
|-------|----------|
| Loading | Skeleton |
| Empty | No workers — run worker CTA |
| Error | ErrorState |
| Offline | Banner |
| Permission | Problem Banner |
| No results | Filter empty |
| Realtime | Poll freshness indicator |

---

## 22. Loading / Errors / Empty

Empty copy points to worker SDK docs — not fake “start worker” cloud button unless product ships it.

---

## 23. Keyboard

`/` search; Enter open details; `⌘K`.

---

## 24. Mobile

MetricCards 2-col; Table → DataList.

---

## 25. Review Checklist

- [ ] Ash & Lime MetricCards + Table  
- [ ] Link to Worker Details  
- [ ] No Redis keys  
- [ ] Poll semantics  
- [ ] States complete  

**End of P6-05.**
