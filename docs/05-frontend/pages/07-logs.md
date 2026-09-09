# P6-07 — Logs

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-07` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/orgs/[orgId]/projects/[projectId]/logs` |
| **Also serves** | Cross-link from Jobs (`q` ILIKE); Log Drawer entry from Job Details |
| **Visual** | **Ink & Signal** — cool ink/slate + electric teal; tokens only; no hardcoded colors |
| **Depends on** | Phase 5 `@jobinn/ui` ([`../components/01-primitives.md`](../components/01-primitives.md)–[`03-navigation-feedback.md`](../components/03-navigation-feedback.md), [`../design-system/`](../design-system/)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`JOBINN-P4-SEARCH-API`](../../04-backend/search/api.md), [`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md) (log pointers), [`JOBINN-P3-06`](../../03-database/06-metrics-logs-schema.md) |
| **Auth model** | **Session cookie only** for dashboard (`jobinn_session` HttpOnly). **Never** store or send project API keys from the browser. |

---

## 1. Purpose

Specify the **Logs** ops surface so an engineer can implement **job search (ILIKE MVP)** and **job-scoped log pointer inspection** without inventing OpenSearch DSL, global body grep, or card mosaics of log snippets. Jobinn’s north star remains `await jobs.enqueue(...)`; this screen is how humans find work after enqueue and inspect attempt outputs safely.

The screen unifies two mental models that support engineers often confuse:

1. **Job search** — “find the failing invoice job from this morning” via `GET .../jobs` filters + bounded `q` ILIKE ([`JOBINN-P4-SEARCH-API`](../../04-backend/search/api.md)).  
2. **Log inspection** — “show stdout/stderr pointers for job X / attempt Y,” then fetch bodies via storage — pointers from [`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md) / P3-06; `logs/search` **requires `job_id` in MVP**.

Global “grep all log lines across the project” is explicitly **not** MVP. UI copy and EmptyState must teach that constraint so users do not file false bugs. Compose **Phase 5 Ink & Signal components only**. Results use **Table** + **Drawer**; never masonry of preview cards.

Realtime: when a selected job is running, merge **SSE** `job.updated` / `job.attempt` into the Drawer ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)). Search result lists are query-driven; do not re-run full project search on every job event.

**Documentation only.** No React page implementations in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| LOG-UI-G1 | Sub-2s perceived search for typical `q` + filters | Skeleton → Table |
| LOG-UI-G2 | Honest MVP capability messaging (ILIKE fields, not body) | Empty/help/Tooltip cite limits |
| LOG-UI-G3 | Job-scoped log pointers navigable to CodeBlock bodies | Drawer + CopyButton path |
| LOG-UI-G4 | Deep link `?q=&job_id=&status=&tab=` shareable | URL sync round-trip |
| LOG-UI-G5 | Feel target: GitHub Actions log calm + Linear table density | Review against anti-patterns |
| LOG-UI-G6 | Density + theme respect from Settings / shell providers | Comfortable/compact; light/dark/HC |

---

## 3. Scope

### 3.1 In scope

- Project job search via `GET /v1/projects/{project_id}/jobs` with filters + `q` (ILIKE bounded columns).
- Optional org-wide Team+ `GET /v1/organizations/{org_id}/jobs/search`.
- Job-scoped `GET /v1/projects/{project_id}/logs/search` — **MVP requires `job_id`**.
- Log pointer list from metrics logs endpoint when opening a job (`GET .../jobs/{job_id}/logs`).
- Filters: status multiselect, queue, job_type, created range.
- Result Table → row opens Job Details or side Drawer with attempts + log pointers + CodeBlock.
- Follow mode for selected running job via SSE (`job.updated` / `job.attempt`).
- Empty, loading, error, timeout, query-too-long, forbidden, and mobile DataList adaptations.
- SideNav item (label **Logs**); CommandPalette-lite entries “Logs”, “Search jobs”.

### 3.2 Out of scope

- LogQL / Loki UI; OpenSearch query DSL in the browser.
- Global log body full-text across the project (Growth / Enterprise).
- Streaming tail of all project logs.
- Editing or deleting historical logs.
- Full job lifecycle actions (retry/cancel) — Jobs / Job Details own those.
- Metrics usage charts (see [`06-metrics.md`](./06-metrics.md)).
- Audit trail of who searched (Growth).
- Direct Postgres or Redis; all data via `/v1` through BFF/session.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| LOG-UI-R01 | Compose only `@jobinn/ui` primitives/patterns/nav from Phase 5 | P0 | P5-C00 |
| LOG-UI-R02 | All color/spacing/radius/shadow via tokens; no hex/rgb in page CSS | P0 | P5-01/03 |
| LOG-UI-R03 | Session cookie auth; never attach `Authorization: Bearer jk_…` from browser | P0 | P4-AUTH, P2-09 |
| LOG-UI-R04 | Primary results = Table (md+) / DataList (narrow); **ban log preview card grids** | P0 | P5-10, P5-C02 |
| LOG-UI-R05 | `q` max length enforced client-side matching API (64–128) | P0 | P4-SEARCH-API |
| LOG-UI-R06 | Show `JOBINN-SEARCH-QUERY-TOO-LONG` / `JOBINN-SEARCH-TIMEOUT` distinctly | P0 | P4-SEARCH-API |
| LOG-UI-R07 | Logs search without `job_id` shows guided EmptyState, not silent fail | P0 | P4-SEARCH-API |
| LOG-UI-R08 | Log bodies via storage pointers — never assume PG inline bodies | P0 | P3-06, P4-METRICS-API |
| LOG-UI-R09 | SSE for selected job live status in Drawer | P1 | P2-09 |
| LOG-UI-R10 | CodeBlock + CopyButton for fetched log chunks | P0 | P5-C02 |
| LOG-UI-R11 | URL sync for q/filters/cursor/job_id/tab | P0 | P2-09 |
| LOG-UI-R12 | Explicit Search button (Enter submits) MVP — not debounce-all | P0 | P4-SEARCH cost |
| LOG-UI-R13 | Cursor Pagination; no invented page numbers | P0 | P5-C02, P4-SEARCH |
| LOG-UI-R14 | Org-wide search hidden without Team+ entitlement | P1 | P4-SEARCH |
| LOG-UI-R15 | WCAG 2.2 AA+ keyboard, focus, labels; `role="search"` | P0 | P5-09 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  subgraph Shell["AppShell — P5-10"]
    Top[TopBar + Org/Project switcher]
    Nav[SideNav Logs]
    Main[Main#main]
  end
  Main --> Page["/orgs/.../logs — LogsPage"]
  Page --> Toolbar[Input q + Filters + Search]
  Page --> Tabs[Tabs: Jobs | Logs for job]
  Tabs --> JobsTable[Table JobSummary]
  Tabs --> LogsPane[job_id + Pointer Table]
  Page --> Drawer[Drawer JobLogInspector]
  Drawer --> Pointers["GET .../jobs/{id}/logs"]
  Drawer --> LogsSearch["GET .../logs/search?job_id="]
  Drawer --> Blob[Signed storage GET via BFF]
  SSE["SSE /api/events P2-09"] --> Drawer
```

**IA decisions**

| Concern | Decision |
|---------|----------|
| Combined route vs Jobs-only | **Dedicated `/logs`** — room for inspector + honest empty |
| Drawer vs always navigate | **Drawer + “Open full” link** — triage without losing results |
| Tabs | Jobs results vs Logs-for-job — teach job scope |
| Search trigger | Explicit Search / Enter — protect ILIKE cost |
| Global body search | Guided EmptyState — align P4 |

---

## 6. Layout

### 6.1 Desktop (`≥ lg`)

```text
PageFrame
├── Breadcrumbs: {Org} / {Project} / Logs
├── PageHeader
│   ├── title: Logs
│   ├── description: Find jobs and inspect job-scoped logs (ILIKE fields — not full log text)
│   └── actions: link Button “Open jobs”
├── optional Banner (MVP limits / SSE / entitlement)
├── JobSearchToolbar
│   ├── FormField Input q
│   ├── Select status (multi)
│   ├── Select queue / job_type
│   ├── range created_after / created_before
│   └── Button Search + Button ghost Clear
├── Tabs
│   ├── Jobs — Table + Pagination
│   └── Logs for job — job_id FormField + Pointer Table
└── Drawer (optional)
    ├── compact header + JobStatusBadge + Live Badge?
    ├── DataList attempt summary
    ├── Table log segments
    └── CodeBlock + CopyButton
OverlayPortal: ToastRegion (shell)
```

**Spacing:** `--space-page-*`, `--space-section`, table cell tokens. Background `--bg`. Accent on primary Search / links only. First viewport: title, one honest subtitle, search controls, table — **no** hero cards of recent errors.

### 6.2 Tabs semantics

| Tab | When enabled | Content |
|-----|--------------|---------|
| Jobs | Always | Job search results Table |
| Logs for job | Enabled when `job_id` selected or in query | Pointer Table + open body |

Switching to Logs without `job_id` → EmptyState “Select a job from results or paste a job id.”

### 6.3 Regions

| Region | Content | Components |
|--------|---------|------------|
| Header | Title, ILIKE honesty subtitle | `PageHeader`, `Breadcrumbs` |
| Toolbar | `q` + filters + Search | `FormField`, `Input`, `Select`, `Button` |
| Main | Results | `Table`, `Pagination`, `JobStatusBadge`, `EmptyState` |
| Inspector | Pointers + body | `Drawer`, `DataList`, `CodeBlock`, `CopyButton` |
| Banner | Limits / SSE / Team+ | `Banner` |

**Anti-patterns:** Masonry log snippet cards; purple glow; fake “searching all logs…” spinner without `job_id`.

---

## 7. Folder Structure

Per `JOBINN-P2-09` + Phase 1 App Router:

```text
apps/dashboard/src/
├── app/(app)/orgs/[orgId]/projects/[projectId]/logs/
│   └── page.tsx                 # composition only
└── features/logs/
    ├── components/
    │   ├── JobSearchToolbar.tsx
    │   ├── JobSearchResultsTable.tsx
    │   ├── JobLogPointersTable.tsx
    │   ├── JobLogInspectorDrawer.tsx
    │   └── LogsMvpLimitsBanner.tsx
    ├── hooks/
    │   ├── useJobSearch.ts
    │   ├── useJobLogsSearch.ts
    │   ├── useJobLogPointers.ts
    │   └── useLogBody.ts
    ├── view-models/
    │   ├── jobSearch.vm.ts
    │   └── logPointer.vm.ts
    ├── logs.url-state.ts
    └── api.ts                   # typed /v1 wrappers via session BFF
```

**Rule:** Feature components may fetch via hooks; pages only compose. No API key client. No OpenSearch DSL builders in the browser. No hardcoded colors.

---

## 8. Component Hierarchy

```text
LogsPage
├── Breadcrumbs
├── PageHeader + Button (link to Jobs)
├── Banner? (MVP limits / SSE / entitlement)
├── JobSearchToolbar
│   ├── FormField → Input (q) + character counter
│   ├── Select status (multi)
│   ├── Select queue
│   ├── FormField datetime range
│   ├── Button Search (primary, loading)
│   └── Button Clear (ghost)
├── Tabs
│   ├── Jobs → Table | DataList | Skeleton | EmptyState | ErrorState | Pagination
│   └── Logs → FormField job_id + Table pointers | EmptyState
└── JobLogInspectorDrawer
    └── Drawer
        ├── Badge status + Live?
        ├── DataList attempts
        ├── Table segments
        ├── CodeBlock + CopyButton
        └── Spinner while body loads
ToastRegion (shell)
```

**Named `@jobinn/ui` only:** Button, Input, Select, Badge, IconButton, Spinner, Tooltip, Table, DataList, EmptyState, ErrorState, Skeleton, Pagination, Drawer, Toast, Tabs, FormField, CodeBlock, CopyButton, SideNav (shell), Breadcrumbs, PageHeader, Banner, AppShell, PageFrame, JobStatusBadge (pattern).

**Forbidden:** log preview card grids; custom hex; LogQL editors; infinite-scroll result walls as MVP default.

---

## 9. Data Flow

```mermaid
flowchart LR
  URL["?q&status&cursor&job_id&tab"] --> Parse
  Parse --> Toolbar
  Toolbar --> HookSearch
  HookSearch --> BFF["BFF session fetch"]
  BFF --> JobsAPI["GET /v1/projects/.../jobs"]
  JobsAPI --> VM --> Table
  RowClick --> Drawer
  Drawer --> PointersAPI["GET .../jobs/{id}/logs"]
  Drawer --> LogsSearchAPI["GET .../logs/search?job_id="]
  Drawer --> Blob["BFF signed GET storage"]
  SSE["EventSource"] -.->|selected jobId only| Drawer
```

- Reads: React Query keys include projectId + serialized filters + cursor.  
- Mutations: none for search; body fetch is read via BFF.  
- Cursor pagination: next/prev per P5 Pagination — **not** infinite scroll (ops need stable positions).  
- SSE: patch Drawer for matching `jobId` only; do not invalidate full search on every event.

---

## 10. Sequence Diagrams

### 10.1 ILIKE job search

```mermaid
sequenceDiagram
  participant U as User
  participant UI as LogsPage
  participant BFF
  participant API as P4 Search / Jobs
  U->>UI: Enter q + filters; Search / Enter
  UI->>UI: Validate len(q) ≤ max
  alt too long
    UI-->>U: Inline FormField QUERY-TOO-LONG
  else ok
    UI->>BFF: GET /jobs?q&status&cursor (cookie)
    Note over UI,BFF: jobinn_session only
    BFF->>API: forward session
    alt timeout
      API-->>BFF: 504 SEARCH-TIMEOUT
      BFF-->>UI: Problem+JSON
      UI-->>U: ErrorState retryable
    else ok
      API-->>BFF: Page JobSummary
      BFF-->>UI: JSON
      UI-->>U: Table
    end
  end
```

### 10.2 Open log body

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Drawer
  participant Meta as P4 Metrics logs API
  participant BFF
  participant Store as Blob storage
  U->>UI: Open job logs
  UI->>Meta: GET .../jobs/{id}/logs
  Meta-->>UI: pointers[]
  U->>UI: View segment
  UI->>BFF: signed GET proxy
  BFF->>Store: fetch bytes
  Store-->>BFF: text
  BFF-->>UI: chunk (size-capped)
  UI-->>U: CodeBlock
```

### 10.3 SSE patch selected job

```mermaid
sequenceDiagram
  participant SSE as EventSource
  participant UI as Drawer
  SSE-->>UI: job.updated {jobId}
  alt matches open Drawer
    UI->>UI: patch Badge + attempts
  else other job
    UI->>UI: ignore
  end
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph viewport["First content viewport"]
    PH[PageHeader + honest subtitle]
    TB[Search toolbar]
    T[Jobs results Table]
  end
  subgraph overlay["OverlayPortal / Drawer"]
    DR[Drawer pointers + CodeBlock]
    TO[Toast stack]
  end
  viewport --> DR
  viewport -.-> TO
```

Ink surfaces: `--bg`, `--bg-elevated` for Drawer as interaction surface, `--border-subtle` row rules, `--accent` on Search. Mono for job ids and CodeBlock (IBM Plex Mono). No purple, no glow, no cream/terracotta.

---

## 12. Database

**N/A at UI.** Job search hits Search/Jobs APIs backed by Postgres ILIKE + indexes ([`JOBINN-P4-SEARCH-API`](../../04-backend/search/api.md), P3-09). Log metadata/pointers SoR is P3-06 via [`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md). Bodies live in object storage — UI must not invent inline `payload` columns or assume PG body ILIKE. Map only public DTO fields.

---

## 13. Interfaces (view-models)

```ts
export type JobStatus =
  | 'queued' | 'running' | 'succeeded' | 'failed' | 'canceled' | 'dead';

export interface JobSearchQueryVM {
  q: string;
  status: JobStatus[];
  queueId?: string;
  jobType?: string;
  createdAfter?: string;
  createdBefore?: string;
  cursor?: string;
  limit: number;
  tab: 'jobs' | 'logs';
  jobId?: string;
}

export interface JobSearchRowVM {
  id: string;
  status: JobStatus;
  statusLabel: string;
  jobType: string;
  queueName: string;
  createdAtLabel: string;
  finishedAtLabel?: string | null;
  hrefDetails: string;
}

export interface LogPointerRowVM {
  id: string;
  attempt: number;
  stream: 'stdout' | 'stderr' | 'system';
  streamLabel: string;
  sizeBytes: number;
  sizeLabel: string;
  createdAtLabel: string;
  redacted: boolean;
  // body fetched lazily
}

export interface LogBodyVM {
  text: string;
  truncated: boolean;
  downloadUrl?: string | null;
}
```

View-models never include API keys or raw signed URL query tokens in logs/telemetry. Map Problem+JSON via shared `mapApiError`.

---

## 14. API Design (endpoints consumed)

| Action | Method / path | AuthZ UX |
|--------|---------------|----------|
| Job results | `GET /v1/projects/{project_id}/jobs` — `status`, `queue_id`, `job_type`, `created_after`, `created_before`, `q`, `cursor`, `limit` | project member |
| Org search | `GET /v1/organizations/{org_id}/jobs/search` | Team+ entitlement |
| Logs search | `GET /v1/projects/{project_id}/logs/search` — **MVP requires `job_id`** | project member |
| Log pointers | `GET /v1/projects/{project_id}/jobs/{job_id}/logs` | project member |
| Log body | BFF → short-lived signed storage GET | session + tenancy |

Authoritative: [`JOBINN-P4-SEARCH-API`](../../04-backend/search/api.md), [`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md).

Errors: `JOBINN-SEARCH-QUERY-TOO-LONG` (400), `JOBINN-SEARCH-TIMEOUT` (prefer 504 retryable), `JOBINN-VALIDATION-*`, `JOBINN-FORBIDDEN`, storage 404 for expired segments.

**MVP honesty Tooltip:** “Search matches job id, type, and related fields with ILIKE. It does not search inside log file contents yet.”

---

## 15. Events (SSE — P2-09)

| Kind | Handling |
|------|----------|
| UI | `search.completed` (live region count), `log.body.loaded` → silent; copy Toast optional |
| SSE `job.updated` / `job.attempt` | If Drawer open for that id → patch status Badge + attempt list |
| SSE `job.completed` / failed | Refresh pointers once for that job |
| SSE disconnect | Banner on Drawer only (“Live updates paused”) |
| SSE other project jobs | Ignore — do not re-run full search |

Transport: EventSource via BFF `GET /api/events` ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)). No audit POST from UI for search MVP.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Idle no query | EmptyState with examples; focus CTA → `q` |
| Querying | Skeleton rows; Search Button `loading` |
| Results | Table populated; result count live region |
| No matches | EmptyState “No jobs match” + Clear filters |
| Logs tab no job | Guided EmptyState (job-scoped MVP) |
| Drawer open | Pointers Table; body Spinner on segment click |
| Follow live | Badge “Live” + SSE patches |
| Query too long | Inline under Input; character counter |
| Timeout | ErrorState retryable |
| Forbidden | ErrorState permission |
| Org search gated | Hide org scope control; Banner if navigated |
| Offline | ErrorState + retry |
| Partial pointers | Table + Banner warning |

Status Badge tones use semantic tokens + text, not color alone.

---

## 17. Loading

- First paint: PageHeader + toolbar chrome immediate.  
- Table body → Skeleton rows matching columns.  
- Prefer not to unmount toolbar on refetch.  
- Drawer body fetch → Spinner + “Loading log…”.  
- Soft SSE patches must not flash full Skeleton over the Drawer.  
- No fake Progress for search (P5-C03 Progress reserved for long jobs).

Never blank the AppShell chrome.

---

## 18. Errors

| HTTP / code | UI |
|-------------|-----|
| 401 | Shell redirect to login |
| 403 | ErrorState permission; hide org search |
| 404 job | Drawer ErrorState “Job not found”; no tenant leak |
| 400 QUERY-TOO-LONG | Inline FormField; do not fire request |
| 504 / SEARCH-TIMEOUT | ErrorState “Search timed out — narrow filters” + Retry |
| 422 validation | Field-level map |
| 429 | Toast + brief Search disable |
| Storage 404 | Toast “Log segment expired or missing” |
| Network | ErrorState retry |

Never render stack traces. Log `X-Request-Id` to client telemetry only.

---

## 19. Empty

EmptyState props (P5): icon `Search` / `ScrollText` from Lucide allowlist; title + one sentence; single primary action. No emoji.

| Case | Title / body / CTA |
|------|---------------------|
| Idle | “Search jobs by id, type, or filters” / “Log content search comes later.” / focus `q` |
| No matches | “No jobs match these filters.” / Clear |
| Logs without job | “Logs are job-scoped in MVP. Select a job or enter a job id.” |
| No pointers | “No log segments for this job yet.” |
| Redacted | Placeholder row “Redacted by policy” — no body fetch |

Secondary CTA → `/jobs` where helpful.

---

## 20. Keyboard

| Shortcut / behavior | Spec |
|---------------------|------|
| `/` | Focus `q` Input |
| Enter | Submit search from toolbar |
| Esc | Clear `q` if focused; else close Drawer |
| Tab order | Toolbar → tabs → table → row actions → Drawer |
| Cmd/Ctrl+Enter | Open selected row Job Details (if row focused) |
| `c` | Copy job id when row focused (optional MVP+) |
| Cmd/Ctrl+K | CommandPalette “Logs” / “Search jobs” |

No `j`/`k` vim navigation in MVP (Growth). Focus rings from P5 tokens only.

---

## 21. Mobile

Per [`08-responsive-rules.md`](../design-system/08-responsive-rules.md):

- SideNav drawer; toolbar fields stack; sticky Search Button.  
- Results as DataList (title=`jobType`, meta=status+time).  
- Inspector as full-height Drawer.  
- CodeBlock horizontal scroll; CopyButton always visible.  
- Touch targets ≥ tokenized min.  
- Do not invent a card waterfall of log previews for mobile.

---

## 22. Security

- **Session only** in browser: cookie `jobinn_session` / BFF; CSRF per P4-AUTH.  
- **No API keys** in localStorage or Logs feature fetches.  
- Tenant path binding: route `orgId`/`projectId` must match membership; cross-tenant → 404 UX.  
- Signed storage URLs only via BFF; short TTL; never log full signed query strings.  
- If server marks `redacted=true`, show placeholder — do not fetch or display body.  
- Org-wide search hidden without Team+ entitlement.  
- Clipboard copy is for job ids / log text the user already can view — not for secrets server redacted.

---

## 23. Performance

| Concern | Rule |
|---------|------|
| Search trigger | Explicit Search / Enter — fewer accidental ILIKE scans |
| Debounce | Not default MVP; if enabled later, ≥ 300ms + min length |
| Page size | default 25–50 |
| Log body | Lazy; cap preview (e.g., first 512KB) + “Download full” |
| Timeout UX | Immediate ErrorState; do not spin beyond API timeout |
| SSE | Patch selected job only; no full-list invalidate storm |
| Defer | Pointers fetch only when Drawer/Logs tab active |

---

## 24. Testing

| Layer | Cases |
|-------|-------|
| Unit | `q` length validation; URL state parse/serialize; error map |
| Component | Toolbar submit; EmptyState CTAs; Drawer CodeBlock |
| Integration | MSW 200 page, empty, 400 too long, 504 timeout; pointers → body |
| A11y | axe; `role="search"`; table caption “Job search results” |
| Contract | Fixtures from OpenAPI search + metrics logs paths |
| Entitlement | Org search control hidden on Free |
| SSE | Drawer badge updates only for matching jobId |

Cite P1 testing standards; no flaky Toast timing.

---

## 25. Observability

Client spans: `ui.logs.search`, `ui.logs.pointers`, `ui.logs.body`, `ui.logs.drawer_open` with `project_id`, `request_id`, `has_q` (boolean — not raw `q` if PII policy), result count. Track timeout and too-long rates. Do not put log body contents into breadcrumbs.

---

## 26. CI/CD

- Storybook/visual: JobSearchResultsTable + Drawer light/dark/HC + density.  
- Typecheck against OpenAPI search/metrics clients.  
- Lint ban on hex in `features/logs`.  
- Playwright: too-long inline error; timeout ErrorState; open Drawer → CodeBlock.  
- Bundle budget: no OpenSearch browser client.

---

## 27. Compatibility

- Browsers: last two Chrome/Firefox/Safari/Edge.  
- API: `/v1` only; tolerate unknown JSON fields.  
- Density + theme from providers (P5-07/08).  
- EventSource for Drawer live; page usable without SSE.  
- CodeBlock must remain readable in HC themes (P5-07).

---

## 28. Migration / rollout

1. Ship job search Table + URL state behind `ff_logs_ui`.  
2. Enable filters + Empty/Error (too-long, timeout).  
3. Enable Drawer pointers.  
4. Enable body fetch + CodeBlock + size cap.  
5. Enable SSE patch for selected job.  
6. Enable org search entitlement gate.  
Feature flag soft-gate does not replace RBAC or ILIKE honesty.

---

## 29. Future Expansion

- OpenSearch-backed full-text with same public filters (no DSL leak to browser).  
- Cross-job log search Team+ with strict tenancy.  
- Saved searches.  
- Tail follow for attempt streams (SSE or chunked GET).  
- Optional `j`/`k` row movement.  
- Trigram GIN when P3-09 metrics justify (still not body ILIKE SoR).

---

## 30. Implementation Order

1. URL state + job search Table wired to GET jobs.  
2. Filters + Empty/Error (length, timeout).  
3. Drawer pointers from metrics logs API.  
4. Body fetch via BFF + CodeBlock + CopyButton.  
5. Logs tab job_id gate + guided EmptyState.  
6. SSE patch selected job.  
7. Org search entitlement.  
8. Mobile DataList + a11y pass.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Exact `q` max (64 vs 128)? | Match OpenAPI; client mirror |
| OQ-2 | Search-as-you-type later? | Only after ILIKE cost SLOs green |
| OQ-3 | Auto-open Drawer on single exact id match? | Yes if one row and `q` looks like id |
| OQ-4 | Org search as Select vs separate route? | Select/scope toggle on same page |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Explicit Search vs debounce-all | Always debounce | **Enter/Search button MVP** | Protects ILIKE cost; clearer intent |
| Combined Logs route vs Jobs-only | Keep search only on `/jobs` | **Dedicated `/logs`** | Inspector + honest empty |
| Drawer vs navigate always | Always Job Details | **Drawer + “Open full”** | Faster triage |
| No global body search MVP | Fake grepping UX | **Guided EmptyState** | Align P4; trust |
| Pointers before bodies | Inline PG blobs | **Pointers + storage** | P3-06 SoR |
| Table + Drawer vs cards | Snippet card grid | **Table + Drawer** | P5 card ban |

**Tradeoff:** Users from Datadog expect greppable logs day one; we trade that for correct tenancy and cost, documenting the gap as Growth. Honesty in EmptyState beats a lying spinner.

---

## 33. References

- [`../../04-backend/search/api.md`](../../04-backend/search/api.md) — `JOBINN-P4-SEARCH-API`  
- [`../../04-backend/metrics/api.md`](../../04-backend/metrics/api.md) — log pointers  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) — SSE / BFF  
- [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md) — Table, Drawer, CodeBlock, EmptyState  
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md) — PageHeader, Banner  
- [`../design-system/07-theme-rules.md`](../design-system/07-theme-rules.md), [`08-responsive-rules.md`](../design-system/08-responsive-rules.md), [`10-layout-system.md`](../design-system/10-layout-system.md)  
- [`./06-metrics.md`](./06-metrics.md) — usage (not logs)  
- [`./04-jobs.md`](./04-jobs.md) — lifecycle sibling (when present)

---

## 34. Review Checklist

- [ ] Purpose states ILIKE MVP + no global body search; ties to enqueue findability
- [ ] Goals measurable; Ink & Signal called out
- [ ] Scope excludes LogQL/OpenSearch DSL, global body grep, lifecycle mutations
- [ ] Requirements cite P4-SEARCH-API, P4-METRICS pointers, P2-09 SSE, P5; session-only auth
- [ ] Architecture IA + Tabs + Drawer justified
- [ ] Layout wire is Table + Drawer — no card spam
- [ ] Folder structure matches P2-09 features vs pages
- [ ] Component hierarchy names only Phase 5 `@jobinn/ui` pieces
- [ ] Data flow session/BFF → `/v1` clear; logs/search requires job_id
- [ ] Sequence diagrams for ILIKE search + body fetch + SSE patch
- [ ] Mermaid layout present
- [ ] Database N/A; P3-06 / P4 cited
- [ ] View-models exclude secrets and signed URL tokens
- [ ] API table complete vs Search + Metrics logs
- [ ] Events / SSE stance documented (selected job only)
- [ ] States / Loading / Errors / Empty specified (too-long + timeout)
- [ ] Keyboard + Mobile covered
- [ ] Security: session only; redaction; BFF signed GET
- [ ] Performance / Testing / Observability / CI
- [ ] Compatibility / rollout / future / order
- [ ] Open questions + decisions with tradeoffs
- [ ] URL sync specified
- [ ] References linked
- [ ] Checklist left unchecked for parent Phase 6 gate



---

## 35. Appendix — Operator scenarios

| Scenario | Flow |
|----------|------|
| Incident | Filter `status=failed`, `created_after=1h`, scan Table, open Drawer, copy stderr |
| Support | Paste customer job id into `q`, open Logs tab, view pointers |
| False expectation | User types stack trace fragment → Empty + help explains ILIKE field limits |
| Live failure | Drawer open on running job → SSE flips Badge to failed → refresh pointers once |
| Entitlement | Free plan user does not see org-wide search control |

---

## 36. Appendix — Copy deck (Ink & Signal tone)

| Surface | Copy |
|---------|------|
| Title | Logs |
| Subtitle | Find jobs and inspect job-scoped logs |
| Search placeholder | Job id, type, or keyword (field search) |
| Limits Banner | MVP search uses ILIKE on job fields — not full log text across the project. |
| Timeout | Search timed out. Narrow your filters and try again. |
| Query too long | Shorten your query (max {n} characters). |
| No body search | Can’t search inside log contents yet — open a job to view its logs. |
| Logs Empty (no job) | Logs are job-scoped in MVP. Select a job or enter a job id. |
| No matches | No jobs match these filters. |
| Segment missing Toast | Log segment expired or missing. |
| Live Badge | Live |
| SSE paused | Live updates paused |
| Copy job id Toast | Job id copied |
| Forbidden | You do not have permission to search this project. |

Tone: calm, specific, honest about limits. No emoji. No “AI log insights” hype.

---

## 37. Appendix — Acceptance scenarios

1. **Happy search:** Enter `q=invoice`, filters status=failed, Search → Table rows; URL updates; polite live region announces count.
2. **Too long:** Paste 200-char `q` → inline error; no network call.
3. **Timeout:** MSW 504 → ErrorState retryable with “narrow filters” copy.
4. **Select job:** Row opens Drawer → pointers Table from metrics logs API.
5. **Body:** Click segment → CodeBlock; truncated note if over cap; CopyButton works.
6. **Logs tab without job:** Guided EmptyState; pasting job id enables fetch.
7. **SSE:** While Drawer open, `job.updated` for that id patches Badge; other ids ignored; search Table stable.
8. **Redacted:** Pointer `redacted=true` → placeholder; no body request.
9. **Keyboard:** `/` focuses q; Enter searches; Esc closes Drawer; focus returns.
10. **Mobile:** DataList results; full-height Drawer; CodeBlock scrolls horizontally.
11. **Session expiry:** 401 mid-search → shell login; no `jk_` fallback.
12. **Org search:** Team+ sees scope; Free does not; deep-link without entitlement shows Banner not data leak.

---

## 38. Appendix — Anti-patterns (reject in review)

- Masonry / card grid of log preview snippets.
- Claiming “searching all logs” when `job_id` is absent.
- Embedding LogQL / OpenSearch DSL query builders in MVP.
- Hardcoding teal hex instead of `--accent`.
- Infinite scroll that loses operator place during incidents.
- Re-fetching full project search on every SSE `job.updated`.
- Showing signed storage URLs in Toast or analytics.
- Using `window.confirm` or raw `alert` for errors.
- Fetching with API keys from client bundle.
- Purple glow “AI summarize this log” sticky promos.
- Mixing Metrics usage charts into Logs Tabs.
- Silent empty when API returns 400 for missing `job_id`.

---

## 39. Appendix — Accessibility deep dive

- Page `h1` exactly one via PageHeader.
- Search form `role="search"` with labelled controls; character counter announced.
- Status via JobStatusBadge (icon + text + tone) — never color alone.
- Table caption “Job search results”; sortable headers `aria-sort` if sorting ships.
- Drawer: focus trap; Esc closes; return focus to invoking row/button.
- CodeBlock is a readable region; ensure contrast in dark/HC; provide CopyButton with accessible name.
- Live region polite for result count (“24 jobs”); avoid assertive spam on SSE ticks.
- Reduced motion: Drawer transitions respect `prefers-reduced-motion` (P5-05).
- Redacted content announced as “Redacted by policy,” not empty silence.

---

## 40. Appendix — Engineering rationale

Logs UI is where honesty compounds trust. Operators coming from Datadog will ask for greppable bodies on day one. Shipping a fake global search against Postgres would melt the SoR and violate P3-06 pointer architecture. [`JOBINN-P4-SEARCH-API`](../../04-backend/search/api.md) locks ILIKE on bounded job fields; `logs/search` requires `job_id`. This page’s EmptyStates and Tooltips are not apologetic footnotes — they are the product contract made visible.

Table + Drawer beats snippet cards because incident response is comparative and sequential: filter → pick row → inspect streams. Phase 5 forbids decorative card spam; the Drawer is a legitimate interaction surface. CodeBlock + CopyButton give power users speed without inventing a second IDE.

Explicit Search (Enter) protects ILIKE cost better than debounce-all. Cursor pagination keeps positions stable when paging failed jobs at 02:00. SSE from [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) patches only the open job so the results list does not jitter — Metrics can optionally debounce `queue.stats`; Logs listens to hot job events **narrowly**.

Session-only browser auth is non-negotiable. Signed URLs stay on the BFF; redaction flags are honored client-side as a courtesy and server-side as law. Org-wide search remains entitlement-gated so Free tiers do not discover cross-project leakage UX.

Ink & Signal keeps the page operational: Geist UI, Plex Mono for ids and bodies, teal only on Search. Density settings keep a 50-row failure list scannable. Growth can swap in OpenSearch behind the same filters without teaching DSL to the browser.

Implementers should treat this document as law for composition. If a designer proposes log card mosaics or a Loki embed, cite P4-SEARCH, P3-06, P5 layout rules, and this checklist. The product promise stays enqueue-first; Logs is how humans find and read what already ran — calmly, tenant-safely, and without lying about MVP.

## 41. Appendix — URL contract detail

```text
/logs?q=&status=&status=&queue_id=&job_type=&created_after=&created_before=&cursor=&job_id=&tab=jobs|logs
```

Invalid enums are stripped once with a polite Toast (“Ignored unknown status filter”). Cursor opaque — never decode in UI. When `tab=logs` and `job_id` present, auto-open Drawer after pointers load. When only `job_id` present, still land Jobs tab but highlight row if in current page; otherwise show Banner “Job not on this page — open inspector” with Button opening Drawer by id.

---

## 42. Appendix — Filter semantics

| Filter | Behavior |
|--------|----------|
| status multi | OR within statuses; AND with other filters |
| queue_id | Equality |
| job_type | Equality preferred; `q` may also ILIKE type |
| created range | Inclusive ISO bounds; validate from ≤ to |
| q | Bounded ILIKE; empty q + filters still valid list |

Clear resets all including cursor and closes Drawer.

---

## 43. Appendix — Relationship to Jobs & Job Details

| Concern | Logs | Jobs (`03-jobs.md`) | Job Details (`04-job-details.md`) |
|---------|------|---------------------|-----------------------------------|
| Primary job | Find + inspect logs | Manage lifecycle list | Single job deep dive |
| Mutations | None | Retry/cancel bulk later | Retry/cancel/replay |
| SSE | Selected job only | List soft update optional | Primary live detail |
| Search API | Same jobs list/search | Same | N/A |

Deep link “Open full” from Drawer uses Job Details route with `job_id`. Do not duplicate attempt timeline chrome on Logs beyond summary DataList.

---

## 44. Appendix — Failure taxonomy for QA

1. Validation before network (too long, bad dates).  
2. Retryable transport (timeout, 5xx, offline).  
3. AuthZ (403).  
4. Missing resources (404 pointer/body).  
5. Entitlement soft-gate (org search).  

Each maps to exactly one of: FormField, ErrorState, Toast, Banner — not all four at once.

---

**End of JOBINN-P6-07**
