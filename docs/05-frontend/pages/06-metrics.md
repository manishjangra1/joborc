# P6-06 — Metrics

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-06` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/orgs/[orgId]/projects/[projectId]/metrics` |
| **Visual** | **Ink & Signal** — cool ink/slate + electric teal; tokens only; no hardcoded colors |
| **Depends on** | Phase 5 `@jobinn/ui` ([`../components/01-primitives.md`](../components/01-primitives.md)–[`03-navigation-feedback.md`](../components/03-navigation-feedback.md), [`../design-system/`](../design-system/)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`JOBINN-P2-13`](../../02-architecture/13-metrics-monitoring.md), [`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md), [`JOBINN-P3-06`](../../03-database/06-metrics-logs-schema.md) |
| **Auth model** | **Session cookie only** for dashboard (`jobinn_session` HttpOnly). **Never** store or send project API keys from the browser. |

---

## 1. Purpose

Specify the **Metrics** project surface so an engineer can implement product usage rollups, breakdown tables, and export jobs without inventing layout, KPI card grids, or a Prometheus/Grafana proxy. Jobinn’s north star remains `await jobs.enqueue(...)`; this screen answers whether enqueue and execution are healthy **for this tenant**, not whether our cluster’s RED panels are green.

This screen consumes **product usage APIs only** ([`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md)). It must honor the product-vs-ops split in [`JOBINN-P2-13`](../../02-architecture/13-metrics-monitoring.md): customer-facing usage lives behind `/v1/.../metrics/*`; internal TSDB/PromQL/Grafana remain ops-only and never appear in dashboard chrome. Live job activity that needs second-level freshness continues to use **SSE** from [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md); metrics tables themselves refresh on **poll + manual reload**, with optional debounced invalidation from `queue.stats` — never per-`job.updated` chart thrash.

Compose **Phase 5 Ink & Signal components only** (`@jobinn/ui`). Collections use **Table** / **DataList**, never card spam of KPI tiles. Cards are allowed only as **interaction containers** (Export Dialog body).

**Documentation only.** No React page implementations in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MET-UI-G1 | Operators see period usage and queue/project breakdown without leaving the shell | Toolbar + Summary DataList + Breakdown Table |
| MET-UI-G2 | Product-vs-ops boundary is obvious in copy and chrome | No PromQL, no Grafana iframe, no “infrastructure” panels |
| MET-UI-G3 | Org admins can start/list usage exports with clear status | Exports Table + Modal + Idempotency-Key |
| MET-UI-G4 | Feel target: Stripe usage tables calm + Linear density | Review against anti-patterns |
| MET-UI-G5 | Density + theme respect from Settings / shell providers | Comfortable/compact; light/dark/HC |
| MET-UI-G6 | Optional live soft-signal without chart thrash | `queue.stats` debounce ≥ 30s; ignore `job.updated` |

---

## 3. Scope

### 3.1 In scope

- Project metrics usage summary (`granularity=hour|day`, `group_by=project|queue`) via `GET /v1/projects/{project_id}/metrics/usage`.
- Org-level usage rollup tab when membership allows `GET /v1/organizations/{org_id}/metrics/usage`.
- Export create / list / status UX via org exports endpoints + `Idempotency-Key`.
- Period presets + custom range, granularity Select, group-by Select, Refresh IconButton.
- Empty, loading, error, forbidden, entitlement, and mobile DataList adaptations.
- Deep links to Queues and Jobs filtered views from breakdown rows.
- SideNav item under project ops cluster (label **Metrics**); CommandPalette-lite entry “Metrics”.

### 3.2 Out of scope

- Prometheus / Grafana / Loki / Tempo embeds or proxies (ops — P2-13).
- Customer APM / distributed tracing UI.
- Per-job timeline chrome (Job Details; metrics may deep-link only).
- Alert rule authoring (see [`10-alerts.md`](./10-alerts.md) when authored).
- Billing spend charts and invoice ledger (see [`14-billing.md`](./14-billing.md)).
- Log body inspection (see [`07-logs.md`](./07-logs.md)).
- Widget masonry / drag-drop dashboard (Growth).
- Direct Postgres or Redis access; all data via `/v1` through BFF/session.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| MET-UI-R01 | Compose only `@jobinn/ui` primitives/patterns/nav from Phase 5 | P0 | P5-C00 |
| MET-UI-R02 | All color/spacing/radius/shadow via tokens; no hex/rgb in page CSS | P0 | P5-01/03 |
| MET-UI-R03 | Session cookie auth; never attach `Authorization: Bearer jk_…` from browser | P0 | P4-AUTH, P2-09 |
| MET-UI-R04 | Primary breakdowns are Tables (md+) / DataLists (narrow) — **ban KPI card grids** | P0 | P5-10, P5-C02 |
| MET-UI-R05 | Fetch usage with period + granularity + group_by; cursor Pagination on exports | P0 | P4-METRICS-API |
| MET-UI-R06 | Org rollup uses org usage path when tab selected | P1 | P4-METRICS-API |
| MET-UI-R07 | Exports via POST/GET + `Idempotency-Key` on create | P1 | P4-METRICS-API |
| MET-UI-R08 | No Prometheus/Grafana/Loki proxy routes in BFF for this page | P0 | P2-13 |
| MET-UI-R09 | Poll primary; optional `queue.stats` SSE invalidate debounced ≥ 30s; ignore `job.updated` | P0 | P2-09, P2-13 |
| MET-UI-R10 | Problem+JSON mapped to ErrorState / Toast / FormField | P0 | P1 error standards |
| MET-UI-R11 | Tabular numbers use IBM Plex Mono / tabular-nums token | P0 | P5 typography |
| MET-UI-R12 | Cross-tenant or missing project → 404 Empty/ErrorState (no leak) | P0 | P4-METRICS |
| MET-UI-R13 | RBAC: hide Export when user lacks export entitlement; still announce why | P0 | P4-METRICS, a11y |
| MET-UI-R14 | Live outcomes via Toast; durable entitlement via Banner | P0 | P5-C02 |
| MET-UI-R15 | WCAG 2.2 AA+ keyboard, focus, labels | P0 | P5-09 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  subgraph Shell["AppShell — P5-10"]
    Top[TopBar + Org/Project switcher]
    Nav[SideNav Metrics]
    Main[Main#main]
  end
  Main --> Page["/orgs/.../metrics — MetricsPage"]
  Page --> Toolbar[Period + Granularity + GroupBy + Refresh]
  Page --> Summary[UsageSummary — DataList]
  Page --> Tabs[Tabs: Breakdown | Exports | Org rollup?]
  Tabs --> Breakdown[Table + Pagination]
  Tabs --> Exports[Exports Table + Export Dialog]
  Page --> BFF[Next BFF session proxy]
  BFF --> API["/v1/.../metrics/*"]
  SSE["SSE /api/events P2-09"] -.->|queue.stats debounce| Page
```

**IA decisions**

| Concern | Decision |
|---------|----------|
| Summary vs cards | **DataList** (or single dense KPI Table) — never 4-up elevated cards |
| Breakdown vs Exports | **Tabs** — one job per tab; avoid mega-scroll |
| Org rollup | Optional third tab or scoped Select when entitlement allows; default project scope |
| Live freshness | Poll + Refresh; SSE only soft-invalidates |
| Settings adjacency | Settings is prefs; Metrics is project ops — keep under project routes |

---

## 6. Layout

### 6.1 Desktop (`≥ lg`)

```text
PageFrame
├── Breadcrumbs: {Org} / {Project} / Metrics
├── PageHeader
│   ├── title: Metrics
│   ├── description: Usage for {project} · {period label}
│   └── actions: Button “Export usage”, IconButton Refresh
├── optional Banner (entitlement / SSE paused / product-vs-ops help)
├── toolbar: Select(period) Select(granularity) Select(group_by)
├── MetricsSummaryList → DataList (executions, succeeded, failed, rate, p50/p95 if present)
└── Tabs
    ├── Breakdown — Table + cursor Pagination
    ├── Exports — Table + EmptyState
    └── Org rollup — Table (P1)
OverlayPortal: Export Dialog / ToastRegion (shell)
```

**Spacing:** `--space-page-*`, `--space-section`, table cell tokens. Background `--bg`; no decorative gradient panels. Accent only on primary Button / focus rings (`--accent`).

### 6.2 Summary strip rule

Use `DataList` or a single dense two-column Table for KPIs — **not** a row of four elevated cards. If a designer proposes KPI cards, reject unless each card is an interaction container (e.g., Export CTA). Default: non-card.

### 6.3 Regions

| Region | Content | Components |
|--------|---------|------------|
| Header | Title, period subtitle, Export, Refresh | `PageHeader`, `Button`, `IconButton`, `Breadcrumbs` |
| Toolbar | Period, granularity, group_by | `Select`, `Button` |
| Summary | Executions, succeeded, failed, success rate, durations | `DataList` |
| Main | Breakdown by queue/project | `Table`, `Pagination`, `Badge` |
| Exports tab | Export jobs | `Table`, `Badge`, `EmptyState` |
| Aside | None MVP | — |

**Anti-patterns:** Metric pill strips in PageHeader; purple/glow CTAs; Grafana chrome; sparkline spam above the fold.

---

## 7. Folder Structure

Per `JOBINN-P2-09` + Phase 1 App Router:

```text
apps/dashboard/src/
├── app/(app)/orgs/[orgId]/projects/[projectId]/metrics/
│   └── page.tsx                 # composition only
└── features/metrics/
    ├── components/
    │   ├── MetricsSummaryList.tsx
    │   ├── MetricsBreakdownTable.tsx
    │   ├── MetricsExportsTable.tsx
    │   ├── MetricsToolbar.tsx
    │   └── ExportMetricsDialog.tsx
    ├── hooks/
    │   ├── useMetricsUsage.ts
    │   ├── useOrgMetricsUsage.ts
    │   ├── useMetricsExports.ts
    │   └── useCreateMetricsExport.ts
    ├── view-models/
    │   ├── usage.vm.ts
    │   └── export.vm.ts
    └── api.ts                   # typed /v1 wrappers via session BFF
```

**Rule:** Feature components may fetch via hooks; pages only compose. No import of API key client. No hardcoded colors. No Prom proxy modules.

---

## 8. Component Hierarchy

```text
MetricsPage
├── Breadcrumbs
├── PageHeader + Button (Export) + IconButton (Refresh)
├── Banner? (entitlement / SSE / boundary help)
├── MetricsToolbar
│   ├── Select period
│   ├── Select granularity
│   └── Select group_by
├── MetricsSummaryList → DataList | Skeleton | ErrorState
├── Tabs
│   ├── Breakdown: Table | DataList | EmptyState | Pagination
│   ├── Exports: Table | EmptyState | ErrorState
│   └── Org rollup?: Table | EmptyState
└── ExportMetricsDialog
    └── Dialog
        ├── FormField → Select (format / period)
        └── Button (submit, loading)
ToastRegion (shell)
```

**Named `@jobinn/ui` only:** Button, IconButton, Select, Badge, Spinner, Tooltip, Table, DataList, EmptyState, ErrorState, Skeleton, Pagination, Dialog, Toast, Tabs, FormField, SideNav (shell), Breadcrumbs, PageHeader, Banner, AppShell, PageFrame.

**Forbidden:** ad-hoc KPI card grids; custom hex; raw chart libraries without tokenized wrappers (Growth ADR required); Grafana iframes.

---

## 9. Data Flow

```mermaid
flowchart LR
  Page --> Hook
  Hook --> BFF["apps/dashboard BFF / session fetch"]
  BFF --> API["GET/POST /v1/.../metrics/*"]
  API --> DTO
  DTO --> VM["view-model: rates, labels, period strings"]
  VM --> Table
  SSE["EventSource /api/events"] -.->|debounced invalidate| Hook
```

- Reads: React Query keys `['metrics','usage', projectId, period, granularity, groupBy]` with `staleTime` 30–60s.  
- Mutations: export create invalidates exports list; Toast on success; poll export status with backoff.  
- SSE ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)): subscribe `projectId` with types including `queue.stats`. On event, **invalidate** usage at most once per 30s. **Ignore** `job.updated` on this page.

---

## 10. Sequence Diagrams

### 10.1 Load usage

```mermaid
sequenceDiagram
  participant U as User
  participant UI as MetricsPage
  participant Q as ReactQuery
  participant BFF
  participant API as P4 Metrics API
  U->>UI: Open /metrics
  UI->>Q: useMetricsUsage
  Q->>BFF: GET usage (cookie session)
  Note over Q,BFF: jobinn_session only — no jk_ keys
  BFF->>API: GET /v1/projects/{id}/metrics/usage
  API-->>BFF: 200 UsageSummary
  BFF-->>Q: JSON
  Q-->>UI: data
  UI-->>U: DataList + Table
```

### 10.2 Start export

```mermaid
sequenceDiagram
  participant U as User
  participant UI as ExportDialog
  participant API as Metrics API
  U->>UI: Confirm export
  UI->>API: POST .../exports + Idempotency-Key
  API-->>UI: 201 ExportJob
  loop until ready or failed
    UI->>API: GET export_id
  end
  API-->>UI: download_url or error
  UI-->>U: Toast + link (noopener)
```

### 10.3 Optional SSE soft invalidate

```mermaid
sequenceDiagram
  participant SSE as EventSource
  participant UI as MetricsPage
  participant Q as ReactQuery
  SSE-->>UI: queue.stats
  UI->>UI: debounce ≥ 30s
  UI->>Q: invalidate usage keys
  Note over UI: job.updated ignored
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph viewport["First content viewport"]
    PH[PageHeader + Export CTA]
    TB[Toolbar Selects]
    SL[Summary DataList]
    T[Breakdown Table]
  end
  subgraph overlay["OverlayPortal"]
    D[Dialog export]
    TO[Toast stack]
  end
  viewport -.-> overlay
```

Ink surfaces: `--bg`, `--bg-elevated` for Dialog only as interaction container, `--border-subtle` row rules, `--accent` primary. No purple, no glow, no cream/terracotta broadsheet.

---

## 12. Database

**N/A at UI.** Persist via Metrics service → product rollups / export jobs per [`JOBINN-P3-06`](../../03-database/06-metrics-logs-schema.md) and [`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md). UI must not invent columns; map only public DTO fields (usage counts, rates, group keys, export status, download URL). Do not query Prometheus, ClickHouse ops warehouses, or raw attempt tables from the browser.

---

## 13. Interfaces (view-models)

```ts
export type MetricsGranularity = 'hour' | 'day';
export type MetricsGroupBy = 'project' | 'queue';

export interface MetricsPeriodVM {
  start: string; // ISO
  end: string;
  granularity: MetricsGranularity;
  groupBy: MetricsGroupBy;
  label: string; // “Last 7 days”
}

export interface UsageSummaryVM {
  executions: number;
  succeeded: number;
  failed: number;
  successRate: number; // 0–1
  successRateLabel: string; // “98.2%”
  p50AttemptMs?: number | null;
  p95AttemptMs?: number | null;
  period: MetricsPeriodVM;
  updatedAtLabel: string; // “Updated 2m ago”
  canExport: boolean;
}

export interface UsageBreakdownRowVM {
  id: string;
  label: string; // queue or project name
  executions: number;
  succeeded: number;
  failed: number;
  successRateLabel: string;
  hrefJobs?: string; // deep link filtered
  hrefQueues?: string;
}

export interface MetricsExportRowVM {
  id: string;
  status: 'pending' | 'running' | 'succeeded' | 'failed';
  statusLabel: string;
  createdAtLabel: string;
  downloadUrl?: string | null;
  errorMessage?: string | null;
  canDownload: boolean;
}
```

View-models format rates and timestamps with tabular nums; never include API keys or PromQL. Map Problem+JSON `code` → user strings via shared `mapApiError`.

---

## 14. API Design (endpoints consumed)

Authoritative contracts: [`JOBINN-P4-METRICS-API`](../../04-backend/metrics/api.md).

| Action | Method / path | AuthZ UX |
|--------|---------------|----------|
| Project usage | `GET /v1/projects/{project_id}/metrics/usage?period_start&period_end&granularity&group_by` | `metrics:read` |
| Org usage | `GET /v1/organizations/{org_id}/metrics/usage` | org member + read |
| List exports | `GET /v1/organizations/{org_id}/metrics/exports` | export list |
| Start export | `POST /v1/organizations/{org_id}/metrics/exports` + `Idempotency-Key` | `metrics:export` / admin |
| Export status | `GET /v1/organizations/{org_id}/metrics/exports/{export_id}` | same |

**Explicit non-APIs:** no `/v1/metrics/prometheus`; no Loki LogQL; no Grafana datasource proxy. Timeline/logs endpoints belong to Job Details / Logs screens. Dashboard architecture illustrative `GET /v1/metrics/summary` ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)) is superseded by P4 `.../metrics/usage` as source of truth.

Errors: Problem+JSON (`JOBINN-FORBIDDEN`, `JOBINN-VALIDATION-*`, `JOBINN-RATE_LIMIT-*`, export failed states). Map `title`/`detail` to Toast or FormField; never invent user-facing codes.

---

## 15. Events (SSE — P2-09)

| Kind | Handling |
|------|----------|
| UI | `export.started`, `export.ready`, `export.failed` → Toast |
| Domain outbox | Not subscribed directly; export completion may arrive via poll or future notification |
| SSE `queue.stats` | Debounced invalidate usage (≥ 30s) — optional soft signal |
| SSE `job.updated` / `job.attempt` | **Ignore** on Metrics (too hot; cardinality) |
| SSE `billing.entitlement.changed` | Banner if metrics export gated |
| SSE error / reconnect | Banner tone=`warning` “Live updates paused” — tables remain on last fetch |

Transport: EventSource via BFF `GET /api/events` proxying upstream SSE ([ADR-DASH-003](../../02-architecture/09-dashboard-architecture.md)). Audit writes for exports happen server-side (P3-08); UI does not POST audit rows.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Default | Summary DataList + breakdown Table; Export enabled per RBAC |
| Loading initial | Skeleton rows matching column count; summary text Skeletons |
| Refreshing | Keep previous rows; Spinner on Refresh IconButton (`aria-busy`) |
| Filtering | Toolbar Select changes refetch immediately |
| Empty period | EmptyState “No usage in this period” + widen range / View jobs |
| Empty exports | EmptyState “No exports yet” + Export CTA |
| Entitlement limited | Banner + degraded empty CTA to Billing |
| Forbidden | ErrorState 403 copy; hide Export |
| Not found | ErrorState “Project not found” (404) — no tenant leak |
| Validation | Inline FormField on period; Toast |
| Rate limited | Toast + brief Refresh disable |
| Stale | “Updated Xm ago” in header meta — not blocking |
| Offline | ErrorState + retry Button |
| Export submitting | Button `loading`; Dialog dismiss blocked |

Role/entitlement Badge tones use semantic tokens, not hardcoded colors.

---

## 17. Loading

- First paint: PageHeader chrome immediate; summary + table region Skeleton (P5 Skeleton tokens).  
- Tab switch: show Skeleton only if no cached data for that tab.  
- Soft refresh: stale-while-revalidate; do not blank shell.  
- Export Dialog submit: Button `loading`.  
- Export poll: row Badge `running` + optional Spinner in actions cell — no fake Progress bars for short polls (Progress reserved for long jobs — P5-C03).

Never blank the AppShell chrome.

---

## 18. Errors

| HTTP / code | UI |
|-------------|-----|
| 401 | Shell redirect to login (middleware) |
| 403 | ErrorState “You don’t have access to metrics”; hide Export |
| 404 | ErrorState; do not reveal other tenants |
| 422 / validation | Field-level map from Problem extensions on period |
| 429 | Toast with retry-after if present; disable Refresh briefly |
| 5xx / network | ErrorState in main with Retry |
| Export failed | Row `Badge` failed + Tooltip message |
| SSE disconnect | Banner only — do not ErrorState the tables |

Never render stack traces. Log `X-Request-Id` to client telemetry only.

---

## 19. Empty

EmptyState props (P5): icon `Activity` / `Download` from Lucide allowlist; title + one sentence; single primary action. No illustration packs, no emoji.

| Case | Title / body / CTA |
|------|---------------------|
| No executions | “No usage in this period” / widen range / “View jobs” → `/jobs` |
| No exports | “No exports yet” / opens Export Dialog |
| New project | Same as no usage; secondary docs “Enqueue your first job” |
| Org rollup empty | “No org usage for this period” |

---

## 20. Keyboard

| Shortcut / behavior | Spec |
|---------------------|------|
| Tab order | Header actions → toolbar → summary → tabs → table |
| `r` | Refresh when focus not in input |
| `e` | Open Export Dialog if permitted |
| `/` or Cmd/Ctrl+K | CommandPalette “Metrics” / jump jobs |
| Esc | Closes Dialog if allowed |
| Table sort | Header buttons; `aria-sort` |
| Enter on Export | Opens Dialog; focus first FormField |

No custom single-key deletes. Focus rings from P5 tokens only.

---

## 21. Mobile

Per [`08-responsive-rules.md`](../design-system/08-responsive-rules.md):

- SideNav drawer; PageHeader stacks actions.  
- Tables → DataList below `--bp-md`.  
- Toolbar Selects stack full-width; sticky Export optional.  
- Dialogs full-width within safe padding tokens.  
- Touch targets ≥ tokenized min.  
- Do **not** ship a separate “mobile metrics cards” layout.

---

## 22. Security

- **Session only** in browser: cookie `jobinn_session` / BFF; CSRF per P4-AUTH.  
- **No API keys** in localStorage, memory caches, or Metrics page fetches.  
- Tenant path binding: `orgId` / `projectId` from route must match session membership; mismatches → 404 UX.  
- Export download URLs short-lived; open with `rel=noopener`.  
- RBAC enforced server-side; UI hide of Export is convenience only.  
- Never proxy Prom/Grafana credentials through the dashboard BFF for this route.  
- Clipboard not used for secrets on this page.

---

## 23. Performance

| Concern | Rule |
|---------|------|
| Query | Single usage fetch per toolbar change; staleTime 30–60s |
| Table | Cursor pages ≤ 50–100 on exports; no virtualization MVP |
| SSE | Debounce invalidation ≥ 30s; ignore job events |
| Export poll | Exponential backoff 1s → 8s cap; stop on terminal status |
| Bundle | No heavy chart lib in MVP route |
| Defer | Org rollup and Exports tab fetch until tab selected |

---

## 24. Testing

| Layer | Cases |
|-------|-------|
| Unit | VM rate math; period label helpers; error map |
| Component | Breakdown columns; EmptyState CTAs; Export Dialog validation |
| Integration | MSW usage 200/403/429; export poll happy/fail |
| A11y | axe on page; keyboard Export; tabular nums contrast |
| Contract | MSW fixtures from OpenAPI metrics paths |
| RBAC | Member without export cannot see Export Button |
| Boundary | Assert no Prom/Grafana fetch in network log |

Cite P1 testing standards; no flaky timing on Toast.

---

## 25. Observability

Client spans: `ui.metrics.usage`, `ui.metrics.export`, `ui.metrics.refresh` with `project_id` / `org_id` (non-PII beyond ids), `request_id`, `granularity`. Track SSE invalidate count (should be rare). Error rate on 403/429. Do not log download URL query tokens in breadcrumbs.

---

## 26. CI/CD

- Storybook/visual: MetricsBreakdownTable light/dark/HC + density.  
- Typecheck against OpenAPI metrics client.  
- Lint ban on hex colors in `features/metrics`.  
- ESLint/custom rule: forbid imports of grafana/prometheus client packages in dashboard features.  
- Playwright smoke behind session fixture: load usage, open export Dialog.

---

## 27. Compatibility

- Browsers: last two Chrome/Firefox/Safari/Edge.  
- API: `/v1` only; tolerate unknown JSON fields on read.  
- Density + theme from providers (P5-07/08).  
- EventSource required for optional SSE; page fully usable without it (poll-only).

---

## 28. Migration / rollout

1. Ship read-only project usage behind flag `ff_metrics_ui`.  
2. Enable Breakdown Table + toolbar.  
3. Enable Exports tab + Dialog.  
4. Enable optional `queue.stats` debounce.  
5. Enable Org rollup tab.  
Feature flag soft-gate does not replace RBAC or P2-13 boundary.

---

## 29. Future Expansion

- Tokenized area charts under Breakdown tab — still **no** Prometheus.  
- Compare periods (WoW) as second Table or column set.  
- Saved views / pinned periods.  
- Alert-from-metric deep link into Alerts screen.  
- Export formats beyond CSV (Parquet) when API ships.

---

## 30. Implementation Order

1. Route + PageHeader + usage query + summary DataList.  
2. Breakdown Table + Pagination + Empty/Error.  
3. Toolbar period/granularity/group_by.  
4. Exports tab + Dialog + poll.  
5. SSE debounce optional + entitlement Banner.  
6. Org rollup tab.  
7. Mobile DataList + a11y pass.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Exact p50/p95 fields on usage DTO day-one? | Show if present; hide rows if null |
| OQ-2 | Org rollup as tab vs scope Select? | Tab when entitlement; else hide |
| OQ-3 | Auto-refresh interval without SSE? | Manual + focus revalidate; optional 60s later |
| OQ-4 | Export notify via email vs in-app only? | Poll + Toast MVP; email is Notifications |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Product API only | Embed Grafana iframe | **Product `/v1` tables** | P2-13 / P4 forbid ops TSDB leak; tenancy clearer |
| Tables over KPI cards | 4-up metric cards | **DataList + Table** | P5 card ban; denser ops scan |
| Poll metrics, ignore job SSE | Chart every `job.updated` | **Poll + optional queue.stats debounce** | Cardinality + UX calm |
| P4 usage path over P2-09 summary name | Keep `/metrics/summary` | **`.../metrics/usage`** | OpenAPI SoT |
| Export at org scope | Project-only export | **Org exports API as specified** | Matches P4; filter in body |
| Charts deferred | MVP sparklines | **Tables first** | Bundle + design risk |

**Tradeoff:** Operators who want PromQL must use internal Grafana — correct boundary, occasional support confusion mitigated by help copy: “These are Jobinn usage metrics for your project, not infrastructure monitors.”

---

## 33. References

- [`../../04-backend/metrics/api.md`](../../04-backend/metrics/api.md) — `JOBINN-P4-METRICS-API`  
- [`../../02-architecture/13-metrics-monitoring.md`](../../02-architecture/13-metrics-monitoring.md) — product vs ops  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) — SSE / BFF  
- [`../../03-database/06-metrics-logs-schema.md`](../../03-database/06-metrics-logs-schema.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md) — Table, Dialog, FormField, EmptyState  
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md) — PageHeader, Banner  
- [`../design-system/07-theme-rules.md`](../design-system/07-theme-rules.md), [`10-layout-system.md`](../design-system/10-layout-system.md)  
- [`./07-logs.md`](./07-logs.md) — log pointers / search (not usage)

---

## 34. Review Checklist

- [ ] Purpose distinguishes product vs ops metrics (P2-13) and ties to enqueue health
- [ ] Goals measurable; Ink & Signal called out
- [ ] Scope excludes Prom/Grafana, billing charts, log bodies, alerts appropriately
- [ ] Requirements cite P4-METRICS-API, P2-09 SSE, P5 components; session-only auth
- [ ] Architecture IA + Tabs justified; poll + optional queue.stats debounce
- [ ] Layout wire avoids KPI card grids and hardcoded colors
- [ ] Folder structure matches P2-09 features vs pages
- [ ] Component hierarchy names only Phase 5 `@jobinn/ui` pieces
- [ ] Data flow session/BFF → `/v1` clear; no Prom proxy
- [ ] Sequence diagrams for load + export + SSE debounce
- [ ] Mermaid layout present
- [ ] Database N/A; P3-06 / P4-METRICS cited
- [ ] View-models exclude secrets and PromQL
- [ ] API table complete vs P4-METRICS-API (usage + exports)
- [ ] Events / SSE stance documented (ignore job.updated)
- [ ] States / Loading / Errors / Empty specified
- [ ] Keyboard + Mobile covered
- [ ] Security: no API keys in browser; export URL noopener
- [ ] Performance / Testing / Observability / CI
- [ ] Compatibility / rollout / future / order
- [ ] Open questions + decisions with tradeoffs
- [ ] References linked
- [ ] Checklist left unchecked for parent Phase 6 gate

---

**End of JOBINN-P6-06**


---

## 35. Appendix — RBAC / entitlement matrix (UI)

| Action | metrics:read | metrics:export / admin | member (no export) | UI treatment if denied |
|--------|--------------|------------------------|--------------------|------------------------|
| View project usage | ✓ | ✓ | ✓ if read | 404/403 ErrorState |
| Change period/granularity | ✓ | ✓ | ✓ | — |
| View breakdown Table | ✓ | ✓ | ✓ | — |
| View org rollup | ✓ org | ✓ | hide tab if no org read | Hide tab |
| Open Export Dialog | — | ✓ | — | Hide Export Button |
| Download export | — | ✓ | — | Hide download IconButton |
| See SSE Banner | ✓ | ✓ | ✓ | Informational only |

Server authorization remains authoritative. UI matrix prevents frustration, not attacks.

---

## 36. Appendix — Copy deck (Ink & Signal tone)

| Surface | Copy |
|---------|------|
| Title | Metrics |
| Subtitle | Usage for {project} · {period label} |
| Boundary Banner | Usage metrics from Jobinn — not infrastructure APM or Grafana. |
| Empty usage title | No usage in this period |
| Empty usage body | Try a wider range, or enqueue jobs and check back after rollup. |
| Empty exports title | No exports yet |
| Empty exports body | Export CSV/JSON of usage for finance or offline analysis. |
| Export Dialog title | Export usage |
| Export success Toast | Export ready |
| Export failed Toast | Export failed — see row details |
| Refresh aria | Refresh usage |
| Forbidden | You do not have permission to view metrics for this project. |
| SSE paused | Live updates paused — showing last fetched usage. |
| Rate limited | Too many refreshes. Try again in a moment. |

Tone: calm, specific verbs (export, refresh, view). No emoji. No hype. No “observability platform” marketing.

---

## 37. Appendix — Acceptance scenarios

1. **Happy load:** Session user opens `/orgs/{org}/projects/{proj}/metrics`; summary DataList and breakdown Table render from usage API; no Prom network calls.
2. **Toolbar change:** Switch granularity to `hour` → refetch; Skeleton only if no cache; previous data retained during soft refresh.
3. **Empty period:** Zero executions → EmptyState with “View jobs” CTA; no fake zero KPI cards.
4. **Export happy:** Admin opens Export Dialog, submits with Idempotency-Key; row appears `pending`→`succeeded`; download opens with noopener; Toast.
5. **Export forbidden:** Member without export sees no Export Button; cannot POST via UI.
6. **403:** Usage 403 → ErrorState; shell remains.
7. **SSE debounce:** Flood of `queue.stats` → at most one invalidate per 30s; `job.updated` does not refetch.
8. **Keyboard:** `e` opens Export; Esc closes; Tab order reaches table headers.
9. **Theme:** Toggle dark/HC; tables still AA via tokens; no hex regressions.
10. **Mobile:** Breakdown as DataList; toolbar stacked; Export Dialog usable with on-screen keyboard.
11. **Session expiry:** Mid-view 401 → shell login redirect; no API key fallback.
12. **Org rollup:** Entitled user opens Org tab → org usage Table; unentitled user sees no tab.

---

## 38. Appendix — Anti-patterns (reject in review)

- Four elevated KPI “cards” with glow shadows as the first viewport.
- Grafana iframe or “Open in Prometheus” primary CTA on this page.
- Chart thrash redrawing on every `job.updated` SSE event.
- Hardcoding `#0d9488` instead of `--accent`.
- Offset pagination (`?page=2`) against cursor export APIs.
- Purple Upgrade pills in PageHeader (billing owns upsell).
- Showing raw PromQL or metric label cardinality warnings meant for ops.
- Silent failure when export POST fails.
- Using `window.confirm` instead of Dialog patterns.
- Fetching with raw API keys from env exposed to client bundle.
- Masonry widget dashboard in MVP.
- Mixing billing invoice charts into Metrics Tabs.

---

## 39. Appendix — Accessibility deep dive

- Page `h1` exactly one via PageHeader.
- Summary rates announced as text, not color alone; failed counts use tone tokens + text (“12 failed”).
- Tabs: arrow key navigation per Tabs pattern; `aria-controls` panels.
- Sortable columns expose `aria-sort`.
- Refresh IconButton has accessible name “Refresh usage”; `aria-busy` while fetching.
- Export Dialog: labelled FormFields; focus first field on open; focus return to Export Button on close.
- Live region: Toast polite for export ready; avoid assertive spam on poll ticks.
- Reduced motion: Dialog opacity transitions respect `prefers-reduced-motion` (P5-05).
- High contrast: Badge tones remain distinguishable via text labels, not color alone.

---

## 40. Appendix — Engineering rationale

Metrics UI is where **product truth** meets operator anxiety. If we leak Grafana into the customer dashboard, we confuse tenancy, explode cardinality education, and train users to treat Jobinn as an APM. [`JOBINN-P2-13`](../../02-architecture/13-metrics-monitoring.md) draws a hard line: product usage APIs for customers; Prometheus for us. This page is the UX enforcement of that line.

Tables and DataLists win over KPI card grids because ops scanning is comparative (“which queue failed more?”), not poster-like. Phase 5 card policy forbids decorative elevation without interaction; Export Dialog is a legitimate card-like container because it collects input. Everything else stays flat ink surfaces with teal only on primary actions.

Poll-first freshness avoids the trap of wiring every job lifecycle event into rollup charts. Rollups are inherently delayed; pretending otherwise creates thrash and support tickets. Optional `queue.stats` debounce is a courtesy soft-signal, not a series source. SSE transport remains the P2-09 EventSource BFF path — session cookie, never `jk_` keys.

Session-only browser auth is non-negotiable. API keys exist for workers and CI, not React trees. Export download links are short-lived capabilities; opening them with `noopener` and omitting tokens from analytics breadcrumbs keeps the blast radius small.

Ink & Signal keeps the page operational: Geist for UI, IBM Plex Mono for counts and ids, density from the shell so a 50-queue breakdown remains scannable. Growth can add tokenized charts later without rewriting IA—still no Prom proxy.

Implementers should treat this document as law for composition. If a designer proposes metric mosaics or an embedded ops stack, cite P2-13, P5 layout rules, and this checklist. The product promise stays enqueue-first; Metrics is a calm usage ledger, not a second Grafana.
