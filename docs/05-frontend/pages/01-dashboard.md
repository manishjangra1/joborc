# JOBORC-P6-01 — Overview (Dashboard Home)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-01` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/` (`apps/dashboard/src/app/(app)/page.tsx`) |
| **SideNav id** | `overview` |
| **Depends on** | [`00-index.md`](./00-index.md), [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md), Phase 5 Ash & Lime `@joborc/ui` ([`../components/01-primitives.md`](../components/01-primitives.md)–[`03`](../components/03-navigation-feedback.md)), [`../design-system/09-accessibility-rules.md`](../design-system/09-accessibility-rules.md), [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md), P4 APIs, Phase 0 **PC-01** |
| **Visual** | **Ash & Lime** — MetricCards allowed; jobs remain **Table**; Recharts gray + lime + success/danger |
| **Build order** | **#3** (after Landing + Authentication) |
| **Rule** | **Documentation only.** No new visual primitives. |

---

## 1. Purpose

The **Overview** screen is JobOrc’s authenticated home under Ash & Lime. It operationalizes the **PC-01 trust loop**: after `await jobs.enqueue(...)`, developers must **see** recent work, sense **system health**, scan **throughput**, and know the **next action**. For brand-new projects it is the dashboard half of **TTFV** — empty onboarding that teaches the SDK path instead of inventing a second control-plane “create job” form ([`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md)).

Overview is an **enterprise ops instrument**: time-aware greeting, system health strip, MetricCards (Jobs/min, Queues, Failures, Workers, Runtime), throughput chart, recent jobs table, alerts/activity, and quick actions. It is **not** a marketing mosaic and **not** a job card grid.

Colors and spacing come only from `@joborc/tokens`. Brand lime `#D9FF3F` appears via semantic tokens (active nav, scarce chart accent) — never hardcoded in features.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| OV-G1 | Greeting + project context in one scan | “Good morning, {name}” + project label |
| OV-G2 | System health visible without Metrics page | Health banner/strip + MetricCards |
| OV-G3 | Throughput chart honest (API series) | Recharts Area/Line constrained palette |
| OV-G4 | Recent jobs ≤2 interactions after login | Table ≤25 rows |
| OV-G5 | Alerts / activity glance | ActivityFeed or compact alerts panel |
| OV-G6 | TTFV empty onboarding when zero jobs | EmptyState + ordered CTAs + CodeViewer |
| OV-G7 | Live-enough freshness | Optional SSE patch of recent rows + live chip |
| OV-G8 | A11y + keyboard parity | Checklist green |

---

## 3. Scope

### 3.1 In scope

PageFrame IA; greeting; system health; MetricCards; throughput chart; recent jobs Table; alerts/activity panel; quick actions; empty TTFV; loading/error/partial/offline/permission; SSE soft live; keyboard; narrow layout; view-models; endpoints.

### 3.2 Out of scope

Full `/metrics` analytics depth; in-dashboard enqueue as primary CTA; billing widgets; job card grids; worker claim controls; rainbow charts; fake hardcoded KPI numbers in production.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| OV-FR-01 | Time-aware greeting using session user display name | P0 |
| OV-FR-02 | System health summary (degraded/paused queues, worker offline hints) | P0 |
| OV-FR-03 | MetricCards: Jobs/min, Queues, Failures, Workers online, Runtime (avg or p95 lite) | P0 |
| OV-FR-04 | Throughput chart from metrics series (hour/day) — gray + lime + success/danger only | P0 |
| OV-FR-05 | Recent jobs Table: id (mono+copy), jobType, queue, StatusBadge, updatedAt → detail | P0 |
| OV-FR-06 | Alerts/activity panel (compact) linking to `/alerts` when available | P1 |
| OV-FR-07 | Quick actions: Jobs, Queues, Workers, API keys, Docs | P0 |
| OV-FR-08 | EmptyState when zero jobs with SDK-first copy | P0 |
| OV-FR-09 | SSE merge `job.*` while mounted; Banner on offline/reconnect | P1 |
| OV-FR-10 | Hide/disable forbidden CTAs on 403 | P0 |
| OV-FR-11 | Partial section errors without blanking whole page | P0 |
| OV-FR-12 | Project switch rebinds all queries | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| OV-NFR-01 | No list payloads in job rows | P4 |
| OV-NFR-02 | Token-only styling; Inter + JetBrains Mono | P5 |
| OV-NFR-03 | WCAG 2.2 AA | P5-09 |
| OV-NFR-04 | Density comfortable/compact | P5-08 |
| OV-NFR-05 | Fixed recent limit ≤25 (cursor not required on home) | limit≤25 |
| OV-NFR-06 | No CDN cache of tenant data | P2-09 |
| OV-NFR-07 | Metric values from API — never hardcode production KPIs | Data rules |

---

## 5. Architecture (page IA)

```text
AppShell → main#main
  Banner? (SSE / entitlement)
  PageFrame
    Breadcrumb (Home / Overview — optional single crumb)
    Title: Overview
    Description: project ops snapshot
    Primary Actions: View all jobs | Create API key
    Filters: period Select (1h / 24h / 7d) for cards+chart
    Content:
      Greeting row
      SystemHealth strip
      MetricCard grid (5)
      Card: Throughput chart (Recharts)
      Two-column (≥ lg):
        Card → RecentJobs Table
        Card → Alerts/Activity + QuickActions
      OR EmptyState (zero jobs)
```

### Decisions

**ADR-P6-01-001 MetricCards** — Select MetricCards for KPI glance (Ash & Lime P5-10 allows). Reject absolute “no cards” from Ink & Signal drafts.

**ADR-P6-01-002 Jobs remain Table** — Recent jobs never become a card mosaic.

**ADR-P6-01-003 Empty gating** — EmptyState only when job count is zero; zeros in MetricCards are calm numbers, not empty page.

**ADR-P6-01-004 Enqueue CTA** — Docs + API key path; reject in-UI enqueue form as MVP primary.

**ADR-P6-01-005 Aggregation** — Thin BFF fan-in of GETs; reject privileged `/internal/overview` domain API.

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| No MetricCards (strip only) | Dense | Weak scan for demos | Reject |
| MetricCards + Table | Enterprise clarity | Slightly more chrome | **Select** |
| Single overview RPC in public API | Fewer calls | Extra backend surface | Defer; BFF facade OK |

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(app)/page.tsx
apps/dashboard/src/features/overview/
  components/
    OverviewGreeting.tsx
    OverviewHealth.tsx
    OverviewMetricCards.tsx
    OverviewThroughputChart.tsx
    OverviewRecentJobs.tsx
    OverviewActivity.tsx
    OverviewQuickActions.tsx
    OverviewEmptyOnboarding.tsx
  hooks/{useOverviewQuery,useOverviewLive}.ts
  view-models/overviewVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
OverviewPage
├── Banner (@joborc/ui)
├── PageFrame
│   ├── Breadcrumb
│   ├── PageHeader Title / Description / Primary Actions
│   ├── Filters (Select period)
│   └── Content
│       ├── OverviewGreeting
│       ├── OverviewHealth (Badge + text)
│       ├── OverviewMetricCards
│       │   └── MetricCard × 5 (Card slots, radius 16)
│       ├── Card
│       │   └── AreaChart / LineChart (Recharts wrapper)
│       ├── Grid
│       │   ├── Card → OverviewRecentJobs → Table + StatusBadge + CopyButton
│       │   └── Card → OverviewActivity (ActivityFeed) + OverviewQuickActions (Button)
│       └── OverviewEmptyOnboarding
│           ├── EmptyState
│           └── CodeViewer + CopyButton
└── overlays: Toast, CommandPalette
```

**Forbidden:** Rainbow chart series, job card grids, page-local StatTile skins, teal Ink & Signal leftovers.

---

## 8. Data Flow

```mermaid
flowchart LR
  Page --> Q[useOverviewQuery]
  Q --> BFF
  BFF --> Jobs[GET .../jobs?limit=25]
  BFF --> Queues[GET .../queues]
  BFF --> Workers[GET .../workers]
  BFF --> Usage[GET .../metrics/usage]
  BFF --> Series[GET .../metrics series]
  Live[useOverviewLive] --> SSE[/api/events]
  SSE --> Cache[TanStack Query]
  Jobs --> VM --> UI
```

---

## 9. Sequence Diagrams

### 9.1 Returning user

```mermaid
sequenceDiagram
  participant U as User
  participant P as Overview
  participant B as BFF
  participant A as /v1
  U->>P: GET /
  par
    B->>A: jobs
  and
    B->>A: queues
  and
    B->>A: workers
  and
    B->>A: metrics/usage + series
  end
  A-->>P: DTOs→VM
  P-->>U: Greeting+MetricCards+Chart+Table
```

### 9.2 TTFV empty

```mermaid
sequenceDiagram
  participant U as User
  participant P as Overview EmptyState
  participant K as API Keys
  participant S as SDK
  participant A as POST /jobs
  U->>P: lands empty
  U->>K: create key show-once
  U->>S: enqueue via SDK
  S->>A: job created
  U->>P: refresh / SSE → recent row appears
```

---

## 10. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph Page["PageFrame content ≤1280"]
    G[Greeting]
    H[System health]
    M[MetricCards row]
    C[Throughput Card]
    subgraph Row["lg: 8/4 grid"]
      T[Recent jobs Table Card]
      A[Activity + Quick actions Card]
    end
  end
  G --> H --> M --> C --> Row
```

---

## 11. Database

**N/A.** Cite P4 queue-service, worker-runtime, metrics APIs. No direct DB access from dashboard.

---

## 12. Interfaces

```ts
export interface OverviewVM {
  greeting: { salutation: string; displayName: string };
  health: {
    level: "healthy" | "degraded" | "critical";
    summary: string;
    pausedQueues: number;
    workersOnline: number;
  };
  metrics: MetricCardVM[]; // Jobs/min, Queues, Failures, Workers, Runtime
  throughput: {
    points: { t: string; enqueued: number; succeeded: number; failed: number }[];
    period: "1h" | "24h" | "7d";
  };
  recentJobs: RecentJobRowVM[];
  activity: ActivityItemVM[];
  live: LiveConnectionVM;
  empty: boolean;
}

export interface RecentJobRowVM {
  id: string;
  jobType: string;
  queue: string;
  status: JobStatus;
  updatedAt: string;
}
```

Example metric shape (docs only — production values from API):

```ts
// example shape — do not hardcode in app
{ id: "jobs_per_min", label: "Jobs/min", value: "128", delta: "+4%", tone: "brand" }
```

---

## 13. API Design

| Call | Purpose |
|------|---------|
| `GET /v1/projects/{id}/jobs?limit=25&sort=updated_desc` | Recent jobs |
| `GET /v1/projects/{id}/queues` | Queue count / paused |
| `GET /v1/projects/{id}/workers` | Workers online |
| `GET /v1/projects/{id}/metrics/usage` | Failures / runtime rollups |
| Metrics series (as published in P4) | Throughput chart |
| `GET /api/events` | SSE soft live |

---

## 14. Events

| Event | UI |
|-------|-----|
| `job.*` | Patch recent jobs row / bump MetricCards invalidate (debounced) |
| SSE disconnect | Banner + live chip → offline |
| `ui.project.switched` | Full remount queries |

---

## 15. Security

Session cookie only. No API keys in JS. RBAC: hide Create API key if forbidden. CSRF on any mutation CTAs that POST.

---

## 16. Performance

Parallel BFF fan-in; staleTime sensible for metrics (≥15–30s); chart points capped; SSE does not redraw entire chart per job event (debounce invalidate).

---

## 17. Testing

| Case | Expect |
|------|--------|
| Empty project | EmptyState + CTAs; MetricCards may show 0 |
| Populated | Table + chart series from MSW |
| Partial metrics fail | Chart ErrorState; jobs still render |
| SSE offline | Banner |
| 403 api-keys | CTA hidden/disabled |
| a11y | MetricCards labeled; chart has text summary |

---

## 18. Future Expansion

Sparklines inside MetricCards; customizable card order; org-roll health; “Try enqueue” playground (non-primary).

---

## 19. Implementation Order

1. Shell + auth (build #1–2)  
2. Overview queries + MetricCards + recent Table  
3. Throughput chart wrapper  
4. Activity panel  
5. Empty onboarding  
6. SSE soft live  

Aligns with index build order **#3**.

---

## 20. Layout

Mandatory PageFrame order (P5-10 §9). Canvas `#F6F7F4`; elevated Cards white, radius 16, padding 24. MetricCards in responsive grid (2→3→5). Chart Card full width. Below lg stack activity under table.

---

## 21. States

| State | Behavior |
|-------|----------|
| Loading | Skeleton for greeting line, MetricCards, chart, table rows |
| Empty | Zero jobs → EmptyState onboarding (health/metrics may still show) |
| Error | Section-level ErrorState + retry |
| Offline | Banner; show last good data if any |
| Permission denied | Hide forbidden actions; ProblemVM Banner |
| No results | N/A for fixed recent (empty covers) |
| Realtime | Live chip; row patch on `job.*` |

---

## 22. Loading / Errors / Empty States

- **Loading:** `Skeleton` matching MetricCard and Table density.  
- **Errors:** `ErrorState` per section; Toast for mutation failures only.  
- **Empty:** SDK snippet in `CodeViewer`; primary → API keys; secondary → docs.

---

## 23. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `⌘K` / `Ctrl+K` | CommandPalette |
| `g` then `j` | Go Jobs |
| `g` then `q` | Go Queues |
| `g` then `w` | Go Workers |
| Row Enter | Open job detail |

---

## 24. Mobile Layout

MetricCards 2-col; chart full bleed within padding 16; Table → DataList or horizontal scroll with sticky first column; activity below; SideNav drawer.

---

## 25. Review Checklist

- [ ] Ash & Lime language; no Ink & Signal teal  
- [ ] MetricCards allowed; jobs Table only  
- [ ] Chart palette constrained  
- [ ] PageFrame template order  
- [ ] No hardcoded production metrics  
- [ ] States matrix complete  
- [ ] Session auth; no keys in JS  
- [ ] Cites P2-09 + P4 + P5-10  

---

## 26. Traceability

PC-01 · P2-09 · P5-C02 MetricCard/Table/Charts · P5-10 card policy · P4 jobs/queues/workers/metrics · Build order #3 in P6-00.

**End of P6-01.**
