# JOBINN-P6-02 — Queues

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-02` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/queues` |
| **SideNav id** | `queues` |
| **Depends on** | [`00-index.md`](./00-index.md), P2-09, P5 Ash & Lime components/layout/a11y, [`../../04-backend/queue-service/api.md`](../../04-backend/queue-service/api.md), PC-01, [`19-queue-details.md`](./19-queue-details.md) |
| **Visual** | **Ash & Lime** — queue **summary cards** OR **table + metrics hybrid**; radius 16px Card |
| **Build order** | **#4** |
| **Rule** | Documentation only. `@jobinn/ui` only. |

---

## 1. Purpose

The **Queues** screen lets operators **list**, **inspect**, **create**, and **edit** project queues that jobs target. Queues are the routing/concurrency surface behind PC-01 enqueue (`queue?: string` defaults to `default` per P4).

Ash & Lime revises presentation: **queue summary cards** are allowed (P5-10), or a **table + metrics hybrid**. Both link to **Queue Details** (`/queues/[queueName]`). Create/edit remains a **Drawer**. Jobs for a queue remain a filtered **Jobs Table**, never a job card grid on this page.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| Q-G1 | List project queues with search/filters | Cards or Table hybrid |
| Q-G2 | Show per-queue metrics (depth, failed, paused, concurrency) | Metric slots on card/row |
| Q-G3 | Health glance (healthy / paused / hot depth) | Badge + tone |
| Q-G4 | Create/edit via Drawer | POST/PATCH |
| Q-G5 | Navigate to Queue Details + filtered jobs | `/queues/[name]`, `/jobs?queue=` |
| Q-G6 | RBAC-aware mutate | Disable on 403 |

---

## 3. Scope

**In:** list (cards **or** table+metrics); create/edit Drawer; pause; search/filters; health; link to details & jobs; empty/error/offline/permission/no-results; keyboard; mobile.  
**Out:** Full DLQ console (hint only); Redis depth charts as sole UI; inventing per-page card skins; job mosaics.

---

## 4. Requirements

### 4.1 Functional

| ID | Req | P |
|----|-----|---|
| Q-FR-01 | Present queues as Card grid **or** Table+metrics hybrid (product toggle or density rule — default **hybrid Table** on dense; **cards** on comfortable overview-like) | P0 |
| Q-FR-02 | Fields: name, concurrency, VT, rate, priority default, paused, depth/failed hints, updated | P0 |
| Q-FR-03 | CursorPagination | P0 |
| Q-FR-04 | Search + filters (paused, name) | P0 |
| Q-FR-05 | Primary “Create queue” → Drawer | P0 |
| Q-FR-06 | Row/card activate → `/queues/[queueName]` | P0 |
| Q-FR-07 | Actions: Edit, Pause, View jobs, Open details | P0 |
| Q-FR-08 | Name validation `^[a-z0-9]+(-[a-z0-9]+)*$` | P0 |
| Q-FR-09 | 409 → FormField error | P0 |
| Q-FR-10 | EmptyState when no queues | P1 |
| Q-FR-11 | Soft poll; optional SSE queue tips later | P2 |

### 4.2 Non-functional

Token-only; AA; density; Card radius 16; CSRF on POST/PATCH; session project bind; no fake depths.

---

## 5. Architecture (page IA)

```text
PageFrame
  Breadcrumb: Overview / Queues
  Title: Queues
  Description: Routing and concurrency for this project
  Primary Actions: Create queue
  Filters: Search + paused Select + view Toggle (cards|table)
  Content:
    Metric strip optional (total queues, paused count)
    QueueCards OR QueuesTable
    CursorPagination
Drawer create/edit
ConfirmDialog for risky pause (optional)
```

**ADR-P6-02-001 Presentation** — Allow cards for queue summaries (Ash & Lime). Prefer Table hybrid when >12 queues for scan speed.

**ADR-P6-02-002 Drawer vs Modal** — Drawer for multi-field forms; Modal only for tiny confirms.

**ADR-P6-02-003 Details route** — Card/row opens Queue Details; inspector-only Drawer is secondary (edit), not the sole detail path.

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(app)/queues/page.tsx
apps/dashboard/src/features/queues/
  components/{QueuesToolbar,QueueCard,QueuesTable,QueueFormDrawer}.tsx
  hooks/{useQueuesQuery,useQueueMutation}.ts
  view-models/queueVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
QueuesPage
├── PageFrame
│   ├── Breadcrumb
│   ├── Title / Description / Primary Actions (Button primary)
│   ├── Filters (Search, Select, ToggleGroup)
│   └── Content
│       ├── MetricCard × N (optional summary)
│       ├── QueueCard grid OR Table
│       │   ├── QueueBadge / StatusBadge (paused)
│       │   ├── Dropdown actions
│       │   └── Skeleton
│       ├── Pagination
│       ├── EmptyState / ErrorState
│       └── QueueFormDrawer
│           └── FormField × N (RHF+Zod)
└── ConfirmDialog?
```

---

## 8. Data Flow

```mermaid
flowchart LR
  Page --> Q[useQueuesQuery]
  Q --> BFF --> API[GET .../queues]
  Mut[useQueueMutation] --> BFF --> POSTPATCH[POST/PATCH queues]
  API --> VM --> CardsOrTable
```

---

## 9. Sequence Diagrams

```mermaid
sequenceDiagram
  participant U as User
  participant P as Queues
  participant D as Drawer
  participant A as /v1
  U->>P: open /queues
  P->>A: GET queues
  A-->>P: cursor page
  U->>D: Create queue
  U->>D: submit
  D->>A: POST queue
  A-->>P: invalidate list
  U->>P: activate card
  P-->>U: navigate Queue Details
```

---

## 10. Mermaid — layout

```mermaid
flowchart TB
  PF[PageFrame]
  PF --> F[Filters]
  PF --> M[Optional MetricCards]
  PF --> V{View}
  V -->|cards| C[Card grid 16px]
  V -->|table| T[Table + metric cols]
```

---

## 11. Database

N/A — P4 queue-service.

---

## 12. Interfaces

```ts
export interface QueueListItemVM {
  name: string;
  concurrency: number;
  visibilityTimeoutSeconds: number;
  ratePerSecond: number | null;
  defaultPriority: number;
  paused: boolean;
  depthHint?: number | null;
  failedHint?: number | null;
  health: "healthy" | "paused" | "hot" | "unknown";
  updatedAt: string;
}
```

---

## 13. API Design

| Method | Path |
|--------|------|
| GET | `/v1/projects/{id}/queues` |
| POST | `/v1/projects/{id}/queues` |
| PATCH | `/v1/projects/{id}/queues/{queueName}` |

---

## 14. Events

Soft poll default. Future `queue.*` SSE may invalidate list. UI: `ui.queue.created`.

---

## 15. Security

Session + CSRF. RBAC disable Create/Edit/Pause. Never expose Redis internals.

---

## 16. Performance

Cursor pagination; client search only on current page or server `q` if API supports; avoid N+1 depth calls — batch via BFF if needed.

---

## 17. Testing

Create validation, 409, pause Switch, navigate to details, empty, 403, cards↔table toggle.

---

## 18. Future Expansion

DLQ console; depth sparklines on cards; drag reorder (reject unless API supports).

---

## 19. Implementation Order

Build order **#4** after Overview. Ship Table hybrid first; cards as progressive enhancement.

---

## 20. Layout

PageFrame mandatory. Cards: white, border subtle, shadow-card, radius 16, padding 24. Grid 1→2→3 cols.

---

## 21. States

| State | Behavior |
|-------|----------|
| Loading | Skeleton cards or table rows |
| Empty | EmptyState + Create CTA |
| Error | ErrorState + retry |
| Offline | Banner |
| Permission denied | Mutate disabled + Banner |
| No results | Filter EmptyState (“No queues match”) |
| Realtime | Optional soft refresh |

---

## 22. Loading / Errors / Empty

Skeleton mirrors chosen view. Form errors on FormField. Empty distinguishes zero queues vs no filter matches.

---

## 23. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `c` | Create queue (if allowed) |
| `/` | Focus search |
| Enter | Open details |
| `⌘K` | CommandPalette |

---

## 24. Mobile Layout

Prefer cards stacked; Drawer full-height; filters in Sheet/Drawer.

---

## 25. Review Checklist

- [ ] Ash & Lime; queue cards allowed  
- [ ] Links to `/queues/[queueName]`  
- [ ] Jobs never card-gridded here  
- [ ] PageFrame template  
- [ ] Drawer create/edit  
- [ ] States complete  

**End of P6-02.**
