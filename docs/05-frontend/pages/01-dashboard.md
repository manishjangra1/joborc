# JOBINN-P6-01 — Overview (Dashboard Home)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-01` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Authorized** — Wave A — 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/` (`apps/dashboard/src/app/(app)/page.tsx`) |
| **SideNav id** | `overview` |
| **Depends on** | [`00-index.md`](./00-index.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), Phase 5 `@jobinn/ui` ([`../components/01-primitives.md`](../components/01-primitives.md)–[`03`](../components/03-navigation-feedback.md)), [`../design-system/09-accessibility-rules.md`](../design-system/09-accessibility-rules.md), [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md), P4 [`queue-service/api.md`](../../04-backend/queue-service/api.md), [`worker-runtime/api.md`](../../04-backend/worker-runtime/api.md), [`metrics/api.md`](../../04-backend/metrics/api.md), Phase 0 **PC-01**, [`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md) |
| **Visual** | Ink & Signal · tables/lists — **not** card grids |
| **Rule** | **Documentation only.** No new visual primitives. |

---

## 1. Purpose

The **Overview** screen is Jobinn’s authenticated home. It operationalizes the **PC-01 trust loop** for browser users: after `await jobs.enqueue(...)`, developers must **see** recent work, sense **queue/worker health**, and know the **next action** (open Jobs, create an API key, read quickstart). For brand-new projects it is the dashboard half of **TTFV** — empty onboarding that teaches the SDK path instead of inventing a second control-plane “create job” form ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) DASH-G1).

Overview is an ops instrument, not a SaaS card mosaic. Health signals use `Table`/`DataList` density. Colors and spacing come only from `@jobinn/tokens` (ink/slate + teal). Status uses `JobStatusBadge` mapped from the domain enum in P5-03.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| OV-G1 | Show recent jobs ≤2 interactions after login | Table of last ≤25 jobs |
| OV-G2 | Communicate queue + worker health without Metrics page | HealthStrip signals |
| OV-G3 | TTFV empty onboarding when zero jobs | EmptyState + ordered CTAs + CodeBlock |
| OV-G4 | Remain API-first observation surface | Only `/v1` + BFF/SSE |
| OV-G5 | Live-enough freshness | Optional SSE patch of recent rows |
| OV-G6 | A11y + keyboard parity with Jobs | Checklist green |
| OV-G7 | No invented primitives | Tree ⊆ Phase 5 catalog |

---

## 3. Scope

### 3.1 In scope
Page IA; recent jobs collection; queue health strip; workers online count; quick actions; empty TTFV; loading/error/partial; SSE soft live; keyboard; narrow layout; view-models; endpoints.

### 3.2 Out of scope
Full `/metrics` charts; API key Modal internals (Wave B link OK); in-dashboard enqueue primary; billing widgets; card grids; worker claim controls.

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| OV-FR-01 | List last 10–25 jobs newest first for session project | P0 |
| OV-FR-02 | Columns: id (mono+copy), jobType, queue, JobStatusBadge, updatedAt, open detail | P0 |
| OV-FR-03 | HealthStrip: queue paused/concurrency + optional depth/failed/DLQ hints | P0 |
| OV-FR-04 | Workers online count → link `/workers` | P0 |
| OV-FR-05 | Quick actions: Jobs, Queues, Workers, API keys, Docs | P0 |
| OV-FR-06 | EmptyState when zero jobs with SDK-first copy | P0 |
| OV-FR-07 | Row activate → `/jobs/[jobId]` | P0 |
| OV-FR-08 | SSE merge job.* while mounted | P1 |
| OV-FR-09 | Banner on SSE reconnect/offline | P1 |
| OV-FR-10 | Hide/disable forbidden CTAs on 403 | P0 |
| OV-FR-11 | Partial section errors without blanking whole page | P0 |
| OV-FR-12 | Project switch rebinds all queries | P0 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| OV-NFR-01 | No list payloads | P4 |
| OV-NFR-02 | Token-only styling | P5 |
| OV-NFR-03 | WCAG 2.2 AA | P5-09 |
| OV-NFR-04 | Density comfortable/compact | P5-08 |
| OV-NFR-05 | Cursor not required on home (fixed limit) | limit≤25 |
| OV-NFR-06 | No CDN cache of tenant data | P2-09 |

---

## 5. Architecture (page IA)

```text
AppShell → main#main
  Banner?
  PageHeader (Overview)
  QuickActions (Buttons)
  HealthStrip (Table/DataList)
  RecentJobs (Table/DataList) OR EmptyState
```

### Decisions

**ADR-P6-01-001 Health UI** — Select non-card HealthStrip (`DataList`/`Table`) over metric cards (rejects SaaS card clutter / P5-10).

**ADR-P6-01-002 Empty gating** — EmptyState only when job count is zero; zeros in health are calm numbers, not empty page.

**ADR-P6-01-003 Enqueue CTA** — Select docs + API key path; reject in-UI enqueue form as MVP primary (protects PC-01).

**ADR-P6-01-004 Aggregation** — Allow thin BFF fan-in of GETs; reject privileged `/internal/overview` domain API.

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Metric cards | Pretty | Card ban | Reject |
| HealthStrip | Dense | Less flashy | **Select** |
| Single RPC overview DTO in public API | Fewer calls | Extra backend surface | Defer; BFF facade OK |

---

## 6. Folder Structure

```text
apps/dashboard/src/app/(app)/page.tsx
apps/dashboard/src/features/overview/
  components/{OverviewHealthStrip,OverviewQuickActions,OverviewRecentJobs,OverviewEmptyOnboarding}.tsx
  hooks/{useOverviewQuery,useOverviewLive}.ts
  view-models/overviewVM.ts
  api.ts
```

---

## 7. Component Hierarchy

```text
OverviewPage
├── Banner (@jobinn/ui)
├── PageHeader
│   └── Button primary "View all jobs"
├── OverviewQuickActions
│   └── Button secondary × N + Tooltip
├── OverviewHealthStrip
│   └── Table | DataList + Badge
├── OverviewRecentJobs
│   ├── Table
│   │   ├── JobStatusBadge
│   │   ├── CopyButton
│   │   └── Skeleton rows
│   └── ErrorState?
└── OverviewEmptyOnboarding
    ├── EmptyState
    └── CodeBlock + CopyButton
```

Overlay: Toast, CommandPalette-lite, ConfirmDialog (none required for read-only MVP).  
**Forbidden new atoms:** StatCard, InsightTile, HeroMetric, SoftGlowPanel.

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
  Live[useOverviewLive] --> SSE[/api/events]
  SSE --> Cache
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
    B->>A: metrics/usage
  end
  A-->>P: DTOs→VM
  P-->>U: Table+Health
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
  U->>S: enqueue
  S->>A: Idempotency-Key
  A-->>S: 201
  U->>P: refresh/SSE
  P-->>U: recent row
```

### 9.3 Live patch
```mermaid
sequenceDiagram
  participant SSE
  participant Hook
  participant Table
  SSE-->>Hook: job.succeeded
  Hook->>Table: patch JobStatusBadge
```

---

## 10. Mermaid — layout wire

```mermaid
flowchart TB
  H[PageHeader Overview]
  A[Quick actions]
  S[HealthStrip]
  R[Recent jobs Table]
  H --> A --> S --> R
```

---

## 11. Database

**N/A** — cite APIs only. Postgres jobs/queues (P3-04); Redis worker presence (P4-WR); metrics store (P3-06). Dashboard owns no product DB.

---

## 12. Interfaces (view-models)

```ts
export interface OverviewJobRowVM {
  id: string; idShort: string; jobType: string; queue: string;
  status: JobStatus; updatedAtLabel: string; href: string;
}
export interface OverviewQueueSignalVM {
  name: string; isPaused: boolean; concurrencyLimit: number;
  readyCount: number | null; inflightCount: number | null; href: string;
}
export interface OverviewHealthVM {
  queues: OverviewQueueSignalVM[]; workersOnline: number;
  failedRecent: number | null; dlqHintCount: number | null; asOf: string;
}
export interface OverviewQuickActionVM {
  id: string; label: string; href: string;
  variant: "primary" | "secondary" | "ghost";
  disabled?: boolean; disabledReason?: string;
}
export interface OverviewPageVM {
  projectName: string; health: OverviewHealthVM;
  recentJobs: OverviewJobRowVM[]; actions: OverviewQuickActionVM[];
  live: LiveConnectionVM; empty: boolean;
  sectionErrors: Partial<Record<"jobs"|"queues"|"workers"|"metrics", ProblemVM>>;
}
```

---

## 13. API Design

| Need | Endpoint |
|------|----------|
| Recent jobs | `GET /v1/projects/{projectId}/jobs?limit=25` |
| Queues | `GET /v1/projects/{projectId}/queues` |
| Workers | `GET /v1/projects/{projectId}/workers` |
| Usage | `GET /v1/projects/{projectId}/metrics/usage` |
| DLQ hint | `GET /v1/projects/{projectId}/dead-letter-jobs?limit=1` |
| SSE | `GET /api/events` → `/v1/events` |

---

## 14. Events

`job.enqueued|started|succeeded|failed|dead_lettered|cancelled|replayed` → patch rows; SSE disconnect → Banner; `ui.project.switched` → remount.

---

## 15. Security

Session cookie; project from session; CSRF if mutations added; no API keys in snippets; RBAC hide; CSP defaults.


## Security & RBAC matrix

| Action | Owner | Member | Notes |
|--------|-------|--------|-------|
| Read jobs/queues/workers | ✓ | ✓ | |
| Create/patch queue | ✓ | ✗/✓ per product | Hide on 403 |
| Cancel job | ✓ | ✓ if scope | ConfirmDialog |
| Replay/retry | ✓ | ✓ if scope | ConfirmDialog |
| Claim worker APIs | ✗ UI | ✗ UI | SDK only |
| View payloads | ✓ | ✓ | Redact secrets if server marks |
| Switch project | ✓ | membership | Session bind |


## 16. Performance

Fan-in ≤4 GETs; exclude payloads; pause SSE when document hidden; full-width table; no CDN tenant cache.


## Performance budget notes

| Budget | Guidance |
|--------|----------|
| JS island | Feature hooks + table only; shell RSC |
| List payload | Exclude job payload on list endpoints |
| Render | Virtualization only if P5 ADR enables (≥ threshold rows) |
| Network | Parallel GET; dedupe React Query keys by projectId |
| SSE | Single EventSource per project tab; backoff 1s→30s |
| Memory | Drop SSE handlers on unmount; cancel in-flight on project switch |


## 17. Testing

| Case | Expect |
|------|--------|
| Zero jobs | EmptyState |
| Partial metrics fail | Jobs still render |
| SSE succeed | Badge updates |
| Axe | Clean |
| Keyboard | Header→actions→table |

E2E: login → empty → fixture enqueue → row appears → open detail.

---

## 18. Future Expansion

Metrics sparklines; enqueue playground flag; pinned queues; org rollup.

---

## 19. Implementation Order

1 Query+VM+skeletons → 2 Recent Table → 3 HealthStrip → 4 Empty+CodeBlock → 5 Section errors → 6 SSE → 7 A11y/E2E.

---

## 20. Layout

PageHeader title Overview; quick actions with `--space-2` gaps; HealthStrip full width bordered by `--border-subtle` only; Recent subsection `text-title-sm`; mono ids (IBM Plex Mono). No elevation-2 card stacks.

---

## 21. States

Default | Empty | Partial error | Live | Project-switching skeleton.

---

## 22. Loading

Skeleton rows ×8; health bar skeletons; no blocking full-page Spinner over shell.

---

## 23. Errors

401→login; 403→switch project; 429 Toast+Banner; 5xx section ErrorState+Retry; map Problem+JSON.

---

## 24. Empty States

EmptyState title “Enqueue your first job”; description cites `await jobs.enqueue(...)`; primary Create API key; secondary quickstart; CodeBlock sample; ordered checklist 1–5.

---

## 25. Keyboard Shortcuts

| Key | Action |
|-----|--------|
| ⌘K / Ctrl+K | CommandPalette |
| g o | Go Overview |
| g j | Go Jobs |
| Enter | Activate row |
| Tab | Header→actions→health→table |

---

## 26. Mobile Layout

`<bp-lg` nav drawer; `<bp-md` DataList + stacked health; touch targets tokenized.

---

## 27. Review Checklist

- [x] PC-01 + TTFV cited
- [x] No StatCards / job cards
- [x] Phase 5 components only
- [x] P4 endpoints cited
- [x] Empty onboarding SDK-first
- [x] SSE + Banner
- [x] DB N/A
- [x] VMs complete
- [x] ADRs recorded
- [x] Keyboard + mobile
- [x] Security/RBAC
- [x] Tokens only
- [x] Impl order
- [x] Docs only

---

## 28. Column & copy specs (Recent jobs)

| Column | Width hint | Content |
|--------|------------|---------|
| Job | flex | `idShort` mono + CopyButton; Tooltip full UUID |
| Type | 12rem | `jobType` truncate |
| Queue | 8rem | queue name link → `/jobs?queue=` |
| Status | 7rem | JobStatusBadge |
| Updated | 8rem | relative; `title` absolute ISO |

Copy tone: calm, precise, no emoji. Failed emphasis via badge + optional danger text for `lastErrorCode` not shown on Overview (detail only).

---

## 29. HealthStrip field dictionary

| Signal | Source | Display |
|--------|--------|---------|
| Queue name | queues API | text + paused Badge |
| Concurrency | queues API | tabular num |
| Ready/inflight | metrics if present else “—” | tabular |
| Workers online | workers.length | link |
| Failed (period) | metrics/usage | link `/jobs?status=failed` |
| DLQ | dead-letter head/count | link |

---

## 30. Quick actions map

| id | Label | href | variant |
|----|-------|------|---------|
| jobs | View all jobs | `/jobs` | primary (if not in header) |
| queues | Queues | `/queues` | secondary |
| workers | Workers | `/workers` | secondary |
| keys | API keys | `/settings/api-keys` | secondary |
| docs | Quickstart | external docs | ghost |

Max one primary in header (P5-C03).

---

## 31. Acceptance criteria (product)

- [x] New account sees EmptyState not blank table
- [x] After first enqueue, job visible without hunting Settings
- [x] Paused queue visible on Overview
- [x] Zero workers shows 0 not error
- [x] Click row opens detail

---

## 32. Traceability

PC-01 · P2-09 · P4 QS/WR/Metrics · P5-03/08/09/10 · P5-C01–C03 · MVP §dashboard.


## A11y acceptance matrix (shared pattern)

| Check | Method | Pass criteria |
|-------|--------|---------------|
| Keyboard only | Manual | All primary actions reachable |
| Focus visible | Visual | Token ring on all controls |
| Status not color-only | Visual | JobStatusBadge text+icon |
| Table semantics | axe + SR | `role=table` or native table |
| Live region | SR | Polite status change announced once |
| Contrast | Token audit | AA light/dark; HC targets |
| Reduced motion | OS toggle | No shimmer / no distracting pulse |
| Drawer/Modal focus trap | Manual | Tab cycles; Esc closes |
| Confirm destructive | Manual | ConfirmDialog required |
| Landmark | DOM | `main#main` present |


## 33. Content design — EmptyState microcopy variants

| Variant | When | Title | Description |
|---------|------|-------|-------------|
| A Default | Zero jobs | Enqueue your first job | Use the SDK — `await jobs.enqueue(...)` — then refresh. |
| B No workers yet | Zero jobs + 0 workers | Enqueue — and run a worker | Jobs stay queued until a worker claims them. |
| C Key missing | Zero jobs + no keys | Create an API key first | Keys unlock the SDK; the dashboard observes results. |

Choose highest-priority variant server-side via lightweight checks (`GET api-keys` head when Wave B exists; else default A).

---

## 34. Motion

Per P5-05: Drawer N/A; row status change uses short opacity crossfade disabled under reduced motion; Toast for copy only.

---

## 35. Risks & mitigations

| Risk | Mitigation |
|------|------------|
| Overview becomes junk-drawer | Strict section budget: header, actions, health, recent |
| Depth metrics unavailable MVP | Show “—” not fake zeros |
| Users try to enqueue in UI | Empty copy + docs CTA |
| SSE storms | Patch by id only; coalesce |

---

## 36. End matter

**End of JOBINN-P6-01.** Peer review against P6-00 template §8 before Phase 12 prompts.


### Continuity note 1

Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. 

### Continuity note 2

Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. 

### Continuity note 3

Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. 

### Continuity note 4

Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. 

### Continuity note 5

Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. 

### Continuity note 6

Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. 

### Continuity note 7

Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. Implementers must keep PC-01 enqueue semantics visible in dashboard copy and empty states, preserve tenant predicates on every `/v1` call (PC-07), map Problem+JSON `JOBINN-*` codes without inventing parallel error taxonomies, and refuse card grids for job collections per P5-10. SSE merges are projections of `job.*` integration events — never raw CDC. Session cookies remain HttpOnly; CSRF protects mutation routes on BFF. Density tokens comfortable/compact must not fork component APIs. Focus rings use `--focus-ring-*`. CommandPalette remains the Raycast-speed escape hatch. Ink & Signal forbids purple gradients, cream-terracotta-serif clichés, glow primaries, and emoji status. Retry UI labels call `POST .../replay` (ADR-P6-00-003). Cursor pagination is mandatory; offset pages are forbidden. Feature composites that fetch stay in `apps/dashboard/features/*`; `@jobinn/ui` stays presentation-only. 