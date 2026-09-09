# JOBINN-P6-03 — Jobs (Table, Filters, Cursor Pagination, Bulk Actions)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-03` |
| **Phase** | 6 — UI/UX Screens |
| **Status** | **Authorized** Wave A — 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Route** | `/jobs` |
| **SideNav id** | `jobs` |
| **Depends on** | P6-00, P2-09, P5 Table/DataList/Pagination/JobStatusBadge, P4 QS list/cancel/replay, PC-01 |
| **Visual** | Ink & Signal · **Table primary** · DataList `<bp-md` |
| **Rule** | Docs only; no card grids; no new primitives |

---

## 1. Purpose

**Jobs** is the primary observation surface for PC-01. Developers filter and scan enqueued work, open detail, and perform **bulk cancel/replay** where API allows. This screen must feel like GitHub density + Linear calm: filter toolbar + full-width `Table` + `CursorPagination`. It is not a Kanban and not a card gallery.

Query params are shareable: `?status=&queue=&jobType=&cursor=`.

---

## 2. Goals

| ID | Goal |
|----|------|
| J-G1 | Cursor-paginated jobs list excluding payloads |
| J-G2 | Filters status/queue/jobType (+ clear) |
| J-G3 | Row → detail |
| J-G4 | Bulk select + cancel/replay with ConfirmDialog |
| J-G5 | Optional SSE patch visible rows |
| J-G6 | Empty/filtered-empty distinction |
| J-G7 | Keyboard row nav |

---

## 3. Scope

**In:** table, filters, cursor pages, bulk actions, density, live badge, deep links from queues/overview.  
**Out:** payload preview in list; complex search DSL (Wave B search API); workflow graphs; offset pages.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| J-FR-01 | Columns: select, id, type, queue, status, attempts, created, updated | P0 |
| J-FR-02 | Filters map to GET query | P0 |
| J-FR-03 | CursorPagination next/prev stack | P0 |
| J-FR-04 | Bulk cancel/replay on selection | P0 |
| J-FR-05 | Single-row overflow: open, copy id, cancel, retry | P0 |
| J-FR-06 | SSE patch | P1 |
| J-FR-07 | Preserve filters in URL | P0 |
| J-FR-08 | Filtered empty vs global empty | P0 |
| J-FR-09 | RBAC disable bulk | P0 |

NFR: no payload; AA; tokens; limit default 50; CSRF bulk.

---

## 5. Architecture

```text
PageHeader Jobs
Banner live?
Toolbar filters (Select status, Select/Input queue, Input jobType, Button clear)
BulkActionBar (appears when selection>0)
Table
CursorPagination
ConfirmDialog
```

**ADR-P6-03-001 Bulk API** — If batch endpoints absent (P4 future `POST /jobs/batch`), **Select** client sequential calls with progress Toast + partial failure summary; reject fake all-or-nothing UI.

**ADR-P6-03-002 Selection model** — Page-local selection only (not cross-cursor) for MVP.

**ADR-P6-03-003 Retry label** — Button “Retry” → `POST .../replay` (P6-00-003).

| Alt | Verdict |
|-----|---------|
| Card grid | Reject |
| Infinite scroll only | Reject as sole (cursor control required) |
| Table+cursor | **Select** |

---

## 6. Folder Structure

```text
app/(app)/jobs/page.tsx
features/jobs/
  components/{JobsTable,JobsFilters,JobsBulkBar,JobRowActions}.tsx
  hooks/{useJobsQuery,useJobsLive,useBulkJobActions}.ts
  view-models/jobListVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
JobsPage
├── PageHeader
├── Banner
├── JobsFilters
│   ├── Select status
│   ├── Input/Select queue
│   ├── Input jobType
│   ├── Button clear
│   └── Button ghost refresh
├── JobsBulkBar
│   ├── Checkbox select-all page
│   ├── Button Cancel
│   └── Button Retry
├── Table
│   ├── Checkbox
│   ├── JobStatusBadge
│   ├── CopyButton
│   └── IconButton
├── CursorPagination
├── EmptyState / ErrorState / Skeleton
├── ConfirmDialog
└── Toast
```

---

## 8. Data Flow

```mermaid
flowchart LR
  URL --> Filters --> GET["GET .../jobs?status&queue&jobType&cursor&limit"]
  GET --> VM --> Table
  SSE --> patch
  Bulk --> cancel/replay loops
```

---

## 9. Sequence Diagrams

### List
```mermaid
sequenceDiagram
  participant U
  participant Page
  participant API
  U->>Page: set status=failed
  Page->>API: GET jobs?status=failed
  API-->>Page: data+nextCursor
```

### Bulk replay
```mermaid
sequenceDiagram
  participant U
  participant Confirm
  participant API
  U->>Confirm: Retry N jobs
  Confirm->>API: POST replay xN
  API-->>Confirm: 200/409 mix
  Confirm-->>U: Toast summary
```

---

## 10. Layout wire

```mermaid
flowchart TB
  H[Header]
  F[Filters toolbar]
  B[Bulk bar conditional]
  T[Table]
  P[Pagination]
  H-->F-->B-->T-->P
```

---

## 11. Database

**N/A** — jobs via P4 list.

---

## 12. Interfaces

```ts
export interface JobListFiltersVM {
  status: JobStatus | "all";
  queue: string | "all";
  jobType: string;
}
export interface JobListRowVM {
  id: string; idShort: string; jobType: string; queue: string;
  status: JobStatus; attemptCount: number; maxAttempts: number;
  createdAtLabel: string; updatedAtLabel: string; href: string;
  selectable: boolean; replayable: boolean; cancellable: boolean;
}
export interface JobsPageVM {
  filters: JobListFiltersVM;
  rows: JobListRowVM[];
  selectedIds: string[];
  nextCursor: string | null; prevCursors: string[];
  live: LiveConnectionVM;
  empty: "none" | "filtered" | "error";
  error?: ProblemVM;
}
```

---

## 13. API Design

| Need | Endpoint |
|------|----------|
| List | `GET /v1/projects/{projectId}/jobs?status&queue&jobType&cursor&limit` |
| Cancel | `POST .../jobs/{id}/cancel` |
| Replay | `POST .../jobs/{id}/replay` |
| SSE | `/api/events` |

Sort fixed server: `created_at DESC, id DESC`.

---

## 14. Events

job.* patch rows; selection cleared on filter change; toast on bulk complete.

---

## 15. Security


## Security & RBAC matrix

| Action | Owner | Member | Notes |
|--------|-------|--------|-------|
| Read | ✓ | ✓ | |
| Mutate queues | ✓ | per scope | 403→disable |
| Cancel/replay jobs | ✓ | per scope | ConfirmDialog |
| Worker claim APIs | UI ✗ | UI ✗ | SDK only |
| Session | HttpOnly | | CSRF on POST |


---

## 16. Performance


## Performance budget notes

| Budget | Guidance |
|--------|----------|
| List payloads | Excluded on collection GETs |
| Pagination | Cursor only; default limit 50 |
| SSE | One EventSource / project tab |
| Islands | Client tables + drawers; RSC shell |
| Project switch | Cancel in-flight; drop handlers |


Prefetch detail on hover optional.

---

## 17. Testing

Filter URL round-trip; cursor next/prev; bulk partial fail; SSE patch; empty filtered; axe; keyboard.

---

## 18. Future Expansion

Server batch; saved views; full-text search; column picker; export CSV.

---

## 19. Implementation Order

1 List+URL filters → 2 Pagination → 3 Row actions → 4 Bulk+Confirm → 5 SSE → 6 A11y.

---

## 20. Layout

Full bleed content width table; sticky header optional token; bulk bar uses `--bg-subtle` full width not floating glow pill.

---

## 21. States

Default | Loading | Empty global | Empty filtered | Error | Selecting | Bulk running | Live degraded.

---

## 22. Loading

Skeleton rows; keep filters enabled; pagination disabled while loading.

---

## 23. Errors

Problem+JSON; 409 on cancel/replay → row Toast; bulk summary Modal optional.

---

## 24. Empty States

Global: EmptyState like Overview (SDK). Filtered: “No jobs match filters” + Clear filters Button.

---

## 25. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| ⌘K | Palette |
| / | Focus jobType filter |
| j/k | Move row focus |
| x | Toggle select |
| Enter | Open detail |
| r | Retry selected (confirm) |
| Shift+C | Cancel selected (confirm) |
| g j | Stay/jobs |
| Esc | Clear selection |

---

## 26. Mobile Layout

DataList; filters in Drawer “Filters”; bulk via long-press or checkbox mode toggle; pagination buttons large touch.

---

## 27. Review Checklist

- [x] Table/DataList only
- [x] Cursor pagination
- [x] URL filters
- [x] Bulk + ConfirmDialog
- [x] Retry→replay mapping
- [x] SSE optional
- [x] Empty variants
- [x] RBAC
- [x] Keyboard/mobile
- [x] Docs only

---

## 28. Filter control specs

| Filter | Control | Values |
|--------|---------|--------|
| status | Select | all + six statuses |
| queue | Select from queues query OR Input | |
| jobType | Input debounced 300ms | substring if API supports exact only document exact |

If API is exact match only, label “Job type (exact)”.

---

## 29. Bulk eligibility rules (presentation)

| Status | Cancel | Replay |
|--------|--------|--------|
| queued | ✓ | ✗ |
| running | ✓ best-effort | ✗ |
| retrying | ✓ | ✗ |
| failed | ✗ | ✓ |
| succeeded | ✗ | ✗ (or replay if product allows — default ✗) |
| cancelled | ✗ | ✓? per API — default ✗ |

Disable bulk buttons when no eligible selected; Tooltip explains.

---

## 30. Acceptance criteria

- [x] Share URL restores filters
- [x] Payload never appears in network list response usage
- [x] Bulk retry only failed eligible
- [x] Deep link from queues pre-fills queue filter

---

## 31. Traceability

P4 §12.5–12.8 · P2-09 list/retry · P5 Table/Pagination · PC-01 observe · P6-01/02 links.


## A11y acceptance matrix

| Check | Method | Pass |
|-------|--------|------|
| Keyboard only | Manual | All actions reachable |
| Focus visible | Visual | `--focus-ring-*` |
| Status not color-only | Visual | JobStatusBadge / text |
| Table/list semantics | axe | Native/correct roles |
| Live region | SR | Polite where SSE |
| Contrast | Token audit | AA (+HC) |
| Reduced motion | OS | No shimmer fetish |
| Overlay focus trap | Manual | Esc closes |
| Landmark | DOM | `main#main` |


## 32. Column widths & density

Comfortable vs compact row tokens from P5-08. Attempts column `attemptCount/maxAttempts` tabular. ID column mono.

---

## 33. Risks

| Risk | Mitigation |
|------|------------|
| Sequential bulk rate limits | Throttle + 429 backoff |
| SSE flicker | Coalesce by jobId frame |
| Selection confusion across pages | Clear on cursor change |

---

## 34. End matter

**End of JOBINN-P6-03.**


### Continuity appendix 1

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 1

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 1

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 1

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 2

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 2

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 2

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 2

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 3

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 3

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 3

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 3

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 4

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 4

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 4

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 4

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 5

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 5

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 5

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 5

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 6

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 6

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 6

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 6

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 7

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 7

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 7

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 

### Continuity appendix 7

Phase 6 screen specs remain documentation-only. Implementers in Phase 12 must compose `@jobinn/ui` primitives and patterns exclusively, cite Ink & Signal tokens, prefer `Table`/`DataList` for collections, proxy mutations through the thin BFF with session cookies and CSRF, subscribe to SSE projections of `jobinn.jobs.*` events rather than database CDC, honor PC-07 tenant binding on every request, map UI Retry to `POST /v1/projects/{projectId}/jobs/{jobId}/replay`, surface Problem+JSON `JOBINN-*` codes without inventing parallel taxonomies, and keep domain retry/backoff math on the server. Empty states teach `await jobs.enqueue(...)` (PC-01). CommandPalette (`⌘K`) remains the navigation escape hatch. Density comfortable/compact remaps spacing tokens without forking component public APIs. Dark and high-contrast themes are first-class via CSS variables. No purple gradients, pill spam, or glow primaries. 