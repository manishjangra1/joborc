# JOBORC-P6-03 — Jobs

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-03` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/jobs` |
| **SideNav id** | `jobs` |
| **Depends on** | [`00-index.md`](./00-index.md), P2-09, P5 Ash & Lime, P4 queue-service API, [`04-job-details.md`](./04-job-details.md) |
| **Visual** | **Ash & Lime** — **Table only** for job collections (TanStack Table); filters in PageFrame |
| **Build order** | **#6** |
| **Rule** | Documentation only. |

---

## 1. Purpose

The **Jobs** screen is the primary observation surface for the PC-01 trust loop: list, filter, and open jobs for the session project. It is a dense **enterprise Table** — never a card grid. Operators triage by status, queue, type, and time; bulk cancel/replay where RBAC allows; deep-link from Queues and Overview.

Ash & Lime chrome (dark SideNav, light canvas, 16px filter/toolbar cards if wrapped) must not dilute table primacy.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| J-G1 | Cursor-paginated job list | TanStack Table |
| J-G2 | Filters sync to URL query | shareable links |
| J-G3 | Row → Job Details | `/jobs/[jobId]` |
| J-G4 | Bulk actions Cancel / Retry | ConfirmDialog + replay API |
| J-G5 | SSE soft live for visible rows | patch status |
| J-G6 | Column visibility + density | compact/comfortable |

---

## 3. Scope

**In:** Table, filters, search, cursor pagination, selection, bulk actions, empty/error/offline/permission/no-results/realtime, keyboard, mobile DataList.  
**Out:** Payload preview columns (detail only); enqueue form; card mosaics; offset pagination.

---

## 4. Requirements

### 4.1 Functional

| ID | Req | P |
|----|-----|---|
| J-FR-01 | Columns: select, id (mono+copy), type, queue, status, attempts, priority, created/updated, actions | P0 |
| J-FR-02 | Filters: status multi, queue, jobType, time range | P0 |
| J-FR-03 | Search by job id (exact/prefix per API) | P0 |
| J-FR-04 | CursorPagination Next | P0 |
| J-FR-05 | Row activate → detail | P0 |
| J-FR-06 | Bulk cancel / retry with ConfirmDialog | P1 |
| J-FR-07 | SSE merge for mounted page | P1 |
| J-FR-08 | Preserve filters when returning from detail | P0 |
| J-FR-09 | Deep link `?queue=` from Queues | P0 |

### 4.2 Non-functional

Token-only; tabular nums; AA; no payload in list; session auth; CSRF on mutations.

---

## 5. Architecture

```text
PageFrame
  Breadcrumb: Overview / Jobs
  Title: Jobs
  Description: All jobs in this project
  Primary Actions: (optional) Docs link — not enqueue
  Filters: Search + status + queue + type + time + Reset
  Content:
    Card (optional toolbar wrap) OR flush Table
    Table sticky header
    Bulk action bar when selection > 0
    Pagination
```

**ADR-P6-03-001** — Jobs = Table forever (P5-10).  
**ADR-P6-03-002** — URL is source of truth for filters.  
**ADR-P6-03-003** — UI Retry → `POST .../replay`.

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(app)/jobs/page.tsx
apps/dashboard/src/features/jobs/
  components/{JobsTable,JobsFilters,JobsBulkBar}.tsx
  hooks/{useJobsQuery,useJobsLive,useJobMutations}.ts
  view-models/jobRowVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
JobsPage
├── PageFrame
│   ├── Breadcrumb / Title / Description / Actions
│   ├── Filters (Search, Select, DateRange)
│   └── Content
│       ├── JobsBulkBar (Button danger / primary)
│       ├── Table (TanStack)
│       │   ├── StatusBadge / QueueBadge
│       │   ├── Checkbox / Dropdown
│       │   └── Skeleton rows
│       ├── Pagination
│       └── EmptyState | ErrorState
└── ConfirmDialog
```

---

## 8. Data Flow

```mermaid
flowchart LR
  URL --> Filters --> useJobsQuery --> BFF --> GET[/v1/.../jobs]
  SSE --> cache
  Mutations --> replay/cancel
```

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as Jobs
  participant A as /v1
  U->>P: filter failed
  P->>A: GET jobs?status=failed&cursor=
  A-->>P: page
  U->>P: select rows + Retry
  P->>A: POST replay × N
  A-->>P: invalidate + Toast
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  PF[PageFrame]
  PF --> F[Filters toolbar]
  PF --> T[Full-width Table]
  PF --> P[Cursor pagination]
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface JobRowVM {
  id: string;
  jobType: string;
  queue: string;
  status: JobStatus;
  attempt: number;
  maxAttempts: number;
  priority: number;
  createdAt: string;
  updatedAt: string;
}
```

---

## 13. API Design

| Call | Use |
|------|-----|
| `GET .../jobs` | List + filters + cursor |
| `POST .../jobs/{id}/cancel` | Cancel |
| `POST .../jobs/{id}/replay` | Retry (UI) |

---

## 14. Events

`job.*` SSE patches rows. Bulk completion → Toast. Offline Banner.

---

## 15. Security

Session; CSRF; RBAC hide bulk; no payloads in network-minimized list DTOs.

---

## 16. Performance

limit 50; virtualize if needed later; debounce search; one SSE per tab.

---

## 17. Testing

Filter URL sync, empty, no-results, bulk confirm, 403, SSE patch, a11y grid nav.

---

## 18. Future Expansion

Saved views; org search; export CSV (entitlement).

---

## 19. Implementation Order

Build **#6** after Queue Details. Table + filters before bulk + SSE.

---

## 20. Layout

PageFrame; Table full content width; optional Card only as filter container — not job tiles.

---

## 21. States

| State | Behavior |
|-------|----------|
| Loading | Skeleton rows |
| Empty | No jobs in project |
| No results | Filters matched zero |
| Error | ErrorState |
| Offline | Banner + stale data |
| Permission | Bulk hidden |
| Realtime | Live chip + row patch |

---

## 22. Loading / Errors / Empty

Distinguish Empty vs No results copy. ErrorState retry refetches.

---

## 23. Keyboard

| Key | Action |
|-----|--------|
| `/` | Focus search |
| `j` / `k` | Move row |
| Enter | Open detail |
| `x` | Toggle select |
| `⌘K` | Command |

---

## 24. Mobile

DataList cards **of list items** are OK as responsive adaptation of rows — not marketing job cards. Prefer horizontal scroll Table if density required.

---

## 25. Review Checklist

- [ ] No job card grid  
- [ ] Ash & Lime PageFrame  
- [ ] Cursor only  
- [ ] Retry→replay  
- [ ] States complete  

**End of P6-03.**
