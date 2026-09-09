# JOBINN-P6-02 — Queues (List + Create/Edit Drawer)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-02` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Authorized** — Wave A — 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/queues` |
| **SideNav id** | `queues` |
| **Depends on** | [`00-index.md`](./00-index.md), P2-09, P5 components/layout/a11y, [`../../04-backend/queue-service/api.md`](../../04-backend/queue-service/api.md), PC-01 (implicit `default` queue), MVP scope |
| **Visual** | Ink & Signal · **Table** for queues — not cards |
| **Rule** | Documentation only. `@jobinn/ui` only. |

---

## 1. Purpose

The **Queues** screen lets operators **list**, **inspect**, **create**, and **edit** project queues that jobs target. Queues are the routing/concurrency surface behind PC-01 enqueue (`queue?: string` defaults to `default` per P4). This page answers: What queues exist? Are any paused? What are concurrency, visibility timeout, and rate limits? How do I open jobs for a queue?

Create/edit happens in a **Drawer** (P5-C02) — not a full-page form and not a card grid of queue tiles. Numeric columns use tabular nums (IBM Plex Mono / tabular token).

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| Q-G1 | List all project queues with cursor pagination | Table |
| Q-G2 | Create queue via Drawer + validation UX | POST queues |
| Q-G3 | Edit concurrency/VT/pause/rate/description | PATCH |
| Q-G4 | Navigate to filtered jobs | `/jobs?queue=` |
| Q-G5 | Show paused + DLQ affordances | Badge + link |
| Q-G6 | RBAC-aware mutate | Disable on 403 |

---

## 3. Scope

**In:** list Table/DataList; create/edit Drawer; pause switch; link to jobs; empty; errors; keyboard; mobile.  
**Out:** DLQ full console (hint/link only); Redis depth charts as primary; deleting queues if API lacks delete (omit); drag-reorder; card tiles.

---

## 4. Requirements

### 4.1 Functional

| ID | Req | P |
|----|-----|---|
| Q-FR-01 | Table columns: name, concurrency, VT seconds, rate/s, priority default, paused, updated | P0 |
| Q-FR-02 | CursorPagination | P0 |
| Q-FR-03 | Primary “Create queue” opens Drawer | P0 |
| Q-FR-04 | Row action Edit opens Drawer with PATCH fields | P0 |
| Q-FR-05 | Pause via Switch in Drawer (and optional row IconButton) | P0 |
| Q-FR-06 | “View jobs” → `/jobs?queue={name}` | P0 |
| Q-FR-07 | Name validation mirrors API `^[a-z0-9]+(-[a-z0-9]+)*$` | P0 |
| Q-FR-08 | 409 name exists → FormField error | P0 |
| Q-FR-09 | EmptyState when no queues (rare if default implicit) | P1 |
| Q-FR-10 | Optional soft poll; SSE queue.* if exposed later | P2 |

### 4.2 Non-functional

Token-only; AA; density; no card grid; CSRF on POST/PATCH; session project bind.

---

## 5. Architecture (page IA)

```text
PageHeader (Queues) + Create button
Toolbar (search name client filter optional)
Table queues
CursorPagination
Drawer create/edit
ConfirmDialog if pause running system? (optional)
```

**ADR-P6-02-001 Drawer vs Modal** — Select Drawer for multi-field queue forms (P5 prefers Drawer for bulky forms); Modal only for tiny confirms.

**ADR-P6-02-002 Pause control** — Select Switch inside Drawer as source of truth; reject instant pause without context on touch platforms without confirm when jobs inflight (optional ConfirmDialog if `inflight>0` when metrics exist).

**ADR-P6-02-003 Default queue** — UI must not block delete of `default` if API forbids; show Tooltip “System default for enqueue”.

| Alt | Verdict |
|-----|---------|
| Card per queue | Reject |
| Full page create route | Reject MVP |
| Drawer | **Select** |

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(app)/queues/page.tsx
features/queues/
  components/{QueuesTable,QueueFormDrawer,QueueRowActions}.tsx
  hooks/{useQueuesQuery,useCreateQueue,usePatchQueue}.ts
  view-models/queueVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
QueuesPage
├── Banner?
├── PageHeader
│   └── Button primary Create queue
├── Toolbar: Input search? + density
├── Table
│   ├── Badge paused
│   ├── IconButton menu
│   └── Skeleton
├── CursorPagination
├── EmptyState | ErrorState
└── Drawer
    ├── FormField+Input name (create)
    ├── FormField+Input number concurrency
    ├── FormField VT
    ├── FormField rate
    ├── FormField Textarea description
    ├── Switch isPaused
    ├── Button Save / Create
    └── Button cancel ghost
ConfirmDialog? Toast
```

Primitives: Button, Input, Select (if needed), Switch, Checkbox(n/a), Textarea, Badge, Spinner, Tooltip, IconButton.  
Patterns: Table, EmptyState, ErrorState, Skeleton, CursorPagination, Drawer, Toast, FormField.  
Nav: PageHeader, Breadcrumbs optional, ConfirmDialog, Banner.

---

## 8. Data Flow

```mermaid
flowchart LR
  Page --> list[GET .../queues?cursor&limit]
  Drawer --> create[POST .../queues]
  Drawer --> patch[PATCH .../queues/{name}]
  list --> VM --> Table
```

---

## 9. Sequence Diagrams

### Create
```mermaid
sequenceDiagram
  participant U
  participant UI
  participant BFF
  participant API
  U->>UI: Create queue
  UI->>UI: Drawer open focus name
  U->>UI: submit
  UI->>BFF: POST CSRF
  BFF->>API: POST /v1/projects/P/queues
  API-->>UI: 201 Queue
  UI->>UI: Toast + invalidate list + close
```

### Pause
```mermaid
sequenceDiagram
  participant U
  participant Drawer
  participant API
  U->>Drawer: Switch paused on
  U->>Drawer: Save
  Drawer->>API: PATCH isPaused true
  API-->>Drawer: 200
```

---

## 10. Mermaid — layout wire

```mermaid
flowchart TB
  PH[PageHeader + Create]
  TB[Toolbar]
  T[Table full width]
  P[CursorPagination]
  D[Drawer overlay right]
  PH-->TB-->T-->P
  PH -.-> D
```

---

## 11. Database

**N/A** — `jobs.queues` via API (P3-04 / P4 QS).

---

## 12. Interfaces

```ts
export interface QueueRowVM {
  id: string; name: string; description?: string;
  concurrencyLimit: number; defaultPriority: number;
  visibilityTimeoutSeconds: number; rateLimitPerSecond: number | null;
  isPaused: boolean; createdAtLabel: string; updatedAtLabel: string;
  jobsHref: string; canEdit: boolean;
}
export interface QueueFormVM {
  mode: "create" | "edit";
  name: string; // locked in edit
  concurrencyLimit: number; visibilityTimeoutSeconds: number;
  defaultPriority: number; rateLimitPerSecond: number | null;
  description: string; isPaused: boolean;
  errors: Record<string, string>;
  submitting: boolean;
}
export interface QueuesPageVM {
  rows: QueueRowVM[]; nextCursor: string | null; live?: LiveConnectionVM;
  error?: ProblemVM; empty: boolean;
}
```

---

## 13. API Design

| Need | Endpoint |
|------|----------|
| List | `GET /v1/projects/{projectId}/queues?cursor&limit=50` |
| Create | `POST /v1/projects/{projectId}/queues` |
| Get | `GET /v1/projects/{projectId}/queues/{queueName}` |
| Patch | `PATCH /v1/projects/{projectId}/queues/{queueName}` |
| Jobs jump | client nav `/jobs?queue=` |
| DLQ | `GET .../dead-letter-jobs` (secondary link) |

Body fields per P4 Queue DTO. No dashboard-invented fields.

---

## 14. Events

UI: drawer open/close, toast success/error, table invalidate.  
Server: queue config events if SSE later — MVP poll on focus/reconnect.  
Job events do not rewrite queue rows except optional depth widgets (future).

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


CSRF on create/patch; validate name client-side then server; do not echo secrets.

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


---

## 17. Testing

Create validation; 409 duplicate; pause patch; pagination; keyboard Drawer focus trap; axe; Member 403 disables Create.

---

## 18. Future Expansion

Dedicated DLQ; depth columns from metrics; bulk pause; queue delete with drain guard; per-queue SSE stats.

---

## 19. Implementation Order

1 List Table + pagination → 2 Create Drawer → 3 Edit/PATCH → 4 Pause + Toast → 5 Jobs link → 6 RBAC → 7 A11y.

---

## 20. Layout

Full-width Table; Drawer width token `--drawer-width-md`; PageHeader one primary; toolbar not card.

---

## 21. States

Default populated | Empty | Loading skeleton | Error | Drawer open create/edit | Submitting | Forbidden mutate.

---

## 22. Loading

Skeleton rows; Drawer submit Button loading; list refresh Spinner optional inline.

---

## 23. Errors

409 name; 400 field map to FormField; 403 Toast+disable; 5xx ErrorState.

---

## 24. Empty States

EmptyState “No queues yet” + Create CTA. If API auto-creates `default` on first enqueue, empty is rare — still specify.

---

## 25. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| ⌘K | Palette |
| c | Create queue (when not in input) |
| / | Focus search |
| Enter | Edit focused row |
| Esc | Close Drawer |
| g q | Go queues |

---

## 26. Mobile Layout

DataList of queues; Drawer full-screen sheet token; numeric fields stacked FormFields; horizontal scroll avoided via list meta.

---

## 27. Review Checklist

- [x] Table not cards
- [x] Drawer create/edit
- [x] P4 endpoints
- [x] Validation regex
- [x] Pause Switch
- [x] Jobs deep link
- [x] CSRF/RBAC
- [x] Empty/error/loading
- [x] Keyboard/mobile
- [x] Docs only / no new primitives

---

## 28. Form field dictionary

| Field | Control | Rules |
|-------|---------|-------|
| name | Input | create-only; pattern; max length per API |
| concurrencyLimit | Input type number | >0 |
| visibilityTimeoutSeconds | Input number | ≥ heartbeat guidance copy link docs |
| rateLimitPerSecond | Input number optional | null clears |
| defaultPriority | Input number | int |
| description | Textarea | optional |
| isPaused | Switch | |

Helper text tokens `--fg-muted`. Never invent backoff fields on queue form (job policy server-side).

---

## 29. Row actions menu

IconButton ellipsis → menu items: Edit, View jobs, Copy name. Destructive omit unless API delete ships.

---

## 30. Acceptance criteria

- [x] Create emails queue appears in table without reload hacks (invalidate)
- [x] Pause reflects Badge
- [x] Invalid name blocked before submit when possible
- [x] Member without write sees read-only

---

## 31. Traceability

P4 QS §12.1–12.3 · P2-09 · P5 Drawer/Table · PC-01 default queue · P6-00 catalog.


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


## 32. Copy guidelines

Paused Badge label “Paused”. Rate null displays “—”. VT displayed as `{n}s`. Avoid exclamation-heavy pause warnings; use ConfirmDialog body if needed.

---

## 33. Risks

| Risk | Mitigation |
|------|------------|
| Users pause prod accidentally | Confirm when inflight known |
| Name typos | Pattern helper + examples `emails`, `billing` |
| Depth envy | Don’t fake metrics |

---

## 34. End matter

**End of JOBINN-P6-02.**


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