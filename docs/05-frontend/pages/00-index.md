# P6-00 — Phase 6 Screen Specs Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-00` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | Phase 5 complete ([`../design-system/`](../design-system/), [`../components/`](../components/)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), Phase 4 `/v1` ([`../../04-backend/queue-service/api.md`](../../04-backend/queue-service/api.md), [`../../04-backend/worker-runtime/api.md`](../../04-backend/worker-runtime/api.md), [`../../04-backend/metrics/api.md`](../../04-backend/metrics/api.md)), Phase 0 **PC-01** / MVP ([`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md), [`../../00-product/00-index.md`](../../00-product/00-index.md)) |
| **Blocks** | Phase 12 dashboard implementation prompts (hard); Phase 7 SDK only **loosely** (SDK does not consume these screens; shared OpenAPI + PC-01 mental model only) |
| **App** | `apps/dashboard` — Next.js App Router |
| **Visual direction** | **Ink & Signal** — cool ink/slate + electric teal; tables/lists for jobs — **not** card grids |
| **Rule** | **Documentation only.** No React page implementations in this phase. Component trees name Phase 5 `@jobinn/ui` components only. **Never invent new visual primitives.** |

---

## 1. Purpose

Phase 6 freezes **screen specifications** for the Jobinn dashboard: information architecture, route map, per-page composition contracts, view-models, API/SSE consumption, states (loading / empty / error / live), keyboard maps, mobile/narrow layout, accessibility expectations, and implementation order.

This index is the **catalog of truth** for which screens exist in MVP vs deferred waves, how they nest under the AppShell from [`JOBINN-P5-10`](../design-system/10-layout-system.md), and how they close the **PC-01 trust loop**:

```text
await jobs.enqueue(...)  →  see job in dashboard  →  diagnose attempts  →  retry/replay
```

Without Phase 6, Phase 12 invents page-local hex, card mosaics for jobs, ad-hoc drawers, and privileged “admin” APIs that violate [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md). Phase 5 already locked tokens and `@jobinn/ui`; this phase **composes** them — it does not extend the design system with new atoms.

**Documentation only.** Pseudocode TypeScript interfaces are contracts for Phase 12. Folder trees describe intended App Router paths. Mermaid diagrams are normative for IA and layout wireframes.

Parent gate: [`../README.md`](../README.md). Authorization date: **2026-09-09**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P6-G1 | Catalog every authenticated dashboard screen with MVP vs deferred cut | This index + per-page docs |
| P6-G2 | Preserve PC-01 observation loop as first-class IA | Overview + Jobs + Job Detail + Queues + Workers ship in MVP wave |
| P6-G3 | Compose only `@jobinn/ui` primitives/patterns/nav from Phase 5 | Every Component Hierarchy cites `01–03` + layout |
| P6-G4 | Bind every data surface to public `/v1` (+ thin BFF/SSE proxy) | No invented shadow APIs; cite P4 |
| P6-G5 | Tables/lists for collections; Ink & Signal visual continuity | Zero job card grids in specs |
| P6-G6 | Exit criteria unblock Phase 12 prompts for dashboard; do not block SDK | Checklist green; Phase 7 remains API/SDK-led |
| P6-G7 | Keyboard + WCAG 2.2 AA path per [`P5-09`](../design-system/09-accessibility-rules.md) | Shortcuts + review checklists on every page |
| P6-G8 | TTFV empty states guide first enqueue → first visible job | Overview empty onboarding specified |

---

## 3. Scope

### 3.1 In scope (this index + Wave A docs)

| Area | Deliverable |
|------|-------------|
| Phase catalog & IA | This document |
| Overview (home) | [`01-dashboard.md`](./01-dashboard.md) |
| Queues list + drawer | [`02-queues.md`](./02-queues.md) |
| Jobs table | [`03-jobs.md`](./03-jobs.md) |
| Job detail + attempts + SSE | [`04-job-details.md`](./04-job-details.md) |
| Workers presence | [`05-workers.md`](./05-workers.md) |

### 3.2 Deferred screen docs (catalogued here; specs in later Wave B/C)

Metrics lite, Logs, Schedules, Workflows, Alerts, Organizations, Settings hub, Billing, API Keys, Audit, Workflow Builder — see §6 catalog.

### 3.3 Explicitly out of scope

| Topic | Why |
|-------|-----|
| React/TSX page code | Phase 12 |
| New `@jobinn/ui` primitives | Phase 5 gate; RFC lite if gap found |
| Marketing landing compositions | Separate surface; marketing hero rules do not redefine ops shell |
| Mobile native apps | Non-goal (P2-09) |
| Domain retry/backoff math in UI | Server authority (P2-09, P4 queue-service) |
| Privileged admin / God-mode UI | Rejected (ADR-DASH-002) |

---

## 4. Requirements

### 4.1 Functional (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P6-00-01 | Every Wave A screen doc includes all mandatory sections listed in §8 | P0 |
| FR-P6-00-02 | Every decision includes alternatives + tradeoffs + selected rationale | P0 |
| FR-P6-00-03 | Cite P2-09, P5 layout/a11y/components, P4 APIs, PC-01 | P0 |
| FR-P6-00-04 | Routes under `apps/dashboard` App Router `(app)` group | P0 |
| FR-P6-00-05 | Component trees name only Phase 5 catalog + feature composites (no new atoms) | P0 |
| FR-P6-00-06 | Jobs/queues/workers collections use `Table` / `DataList` — not card grids | P0 |
| FR-P6-00-07 | MVP vs deferred screens explicit | P0 |
| FR-P6-00-08 | Exit criteria distinguish Phase 7 (loose) vs Phase 12 (hard) | P0 |

### 4.2 Non-functional (product UX)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P6-00-01 | Session cookie auth; no API keys in JS storage | P2-09 ADR-DASH-004 |
| NFR-P6-00-02 | SSE via BFF proxy for live job surfaces | ADR-DASH-003 |
| NFR-P6-00-03 | Cursor pagination only for lists | P4 API-QS |
| NFR-P6-00-04 | Token-only styling (no hardcoded hex/spacing) | P5 tokens |
| NFR-P6-00-05 | Density comfortable/compact; shell collapse per P5-08/P5-10 | Ops laptop first |

---

## 5. Architecture (Phase IA)

### 5.1 Shell + feature composition

```mermaid
flowchart TB
  subgraph App["apps/dashboard (app) layout"]
    Shell[AppShell @jobinn/ui]
    Shell --> Top[TopBar + ProjectSwitcher]
    Shell --> Nav[SideNav]
    Shell --> Main["main#main"]
    Main --> Page[Phase 6 page composition]
  end
  Page --> Feat[features/* hooks + view-models]
  Page --> UI["@jobinn/ui primitives/patterns/nav"]
  Feat --> BFF[Thin BFF / RSC]
  Feat --> SSE["/api/events SSE proxy"]
  BFF --> V1["Public /v1 OpenAPI"]
  SSE --> V1
```

Binding rules from P2-09:

1. Browser → session cookie → BFF → `/v1` with user JWT.  
2. No business logic in UI beyond DTO→view-model, UX validation, optimistic reconcile.  
3. Feature composites that fetch live in `apps/dashboard/features/*`; pure reuse ≥2 features without fetch → promote to `@jobinn/ui` via RFC (Phase 5 contribution rules).

### 5.2 Decision — Wave packaging (ADR-P6-00-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Spec all 16 screens in one authorize | Complete catalog | Blocks exit; dilutes PC-01 focus | Reject for exit |
| **B. Wave A = trust-loop screens; catalog rest** | Ships TTFV path; clear backlog | Later docs still needed | **Select** |
| C. Jobs-only MVP screens | Fastest | Queues/workers are trust-critical presence | Reject |

**Selected:** Wave A documents Overview, Queues, Jobs, Job Details, Workers. Remaining screens stay catalogued with route placeholders until Wave B authorization.

### 5.3 Decision — Project scoping in URL (ADR-P6-00-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `/projects/[projectId]/jobs` in every path | Explicit | Verbose; switcher fights URL | Reject default |
| **B. Project in session/context; paths `/jobs`, `/queues`…** | Stripe-like calm | Must rebind queries on switch | **Select** |
| C. Subdomain per project | Isolation | Ops cost; cookie complexity | Reject MVP |

**Selected:** TopBar project switcher binds `projectId` into query keys + SSE subscription (PC-07). Routes stay short. Deep links may optionally accept `?project=` for invite/share but session wins after switch confirm.

### 5.4 Decision — UI “Retry” vs API `replay` (ADR-P6-00-003)

P2-09 examples say `POST .../retry`. P4 queue-service freezes `POST .../jobs/{jobId}/replay` (+ `job.replayed` event). Product copy says “manual retry.”

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Invent dashboard-only `/retry` BFF alias | Matches P2 wording | Second verb; drift | Reject |
| **B. UI label “Retry”; call `/replay`** | OpenAPI truth; familiar UX word | Doc must map names | **Select** |
| C. Relabel product to “Replay” only | Literal | Confuses vs failed→retrying auto path | Reject sole |

---

## 6. Full screen catalog

### 6.1 MVP Wave A (this authorize)

| Doc | Route | Nav id | Purpose | Status |
|-----|-------|--------|---------|--------|
| [`01-dashboard.md`](./01-dashboard.md) | `/` | `overview` | Home: recent jobs, queue health, quick actions, TTFV empty | **Spec Wave A** |
| [`02-queues.md`](./02-queues.md) | `/queues` | `queues` | Queue list + create/edit Drawer | **Spec Wave A** |
| [`03-jobs.md`](./03-jobs.md) | `/jobs` | `jobs` | Jobs `Table`, filters, cursor pagination, bulk actions | **Spec Wave A** |
| [`04-job-details.md`](./04-job-details.md) | `/jobs/[jobId]` | (via jobs) | Detail, attempts timeline, SSE live, retry/cancel/replay | **Spec Wave A** |
| [`05-workers.md`](./05-workers.md) | `/workers` | `workers` | Worker connections / heartbeats presence | **Spec Wave A** |

### 6.2 MVP-adjacent / early Growth (Wave B — catalog only)

| Screen | Intended route | Nav id | Why deferred from Wave A docs |
|--------|----------------|--------|-------------------------------|
| API Keys | `/settings/api-keys` | `api-keys` | P0 product (MVP) but secondary to observation loop in this doc wave; cite P4 api-keys |
| Metrics lite | `/metrics` | `metrics` | P1 in P2-09; widgets may appear lite on Overview first |
| Settings hub | `/settings` | `settings` | Shell for keys/billing/profile |
| Billing | `/settings/billing` | `billing` | Beta-gated; Stripe later |
| Auth login/signup | `/login`, `/signup` | — | `(auth)` group; not ops shell pages |

### 6.3 Deferred / design-for (Wave C+)

| Screen | Route placeholder | Notes |
|--------|-------------------|-------|
| Schedules | `/schedules` | Out of MVP product; hide nav until P2-07 productized |
| Workflows | `/workflows` | Later; Workflow Builder separate |
| Workflow Builder | `/workflows/[id]/builder` | Later |
| Logs explorer | `/logs` | Attempt logs via job detail first |
| Alerts | `/alerts` | Notifications UX later |
| Organizations / members | `/org` | Owner/Member MVP via settings lite |
| Audit log | `/audit` | Enterprise |
| Dead-letter dedicated | `/queues/dlq` or tab | May start as Queues filter + Jobs `failed`/DLQ badge |

### 6.4 SideNav binding (labels from P5-C03)

| id | label | icon (Lucide via `@jobinn/ui`) | MVP visibility |
|----|-------|--------------------------------|----------------|
| overview | Overview | `LayoutDashboard` | Show |
| jobs | Jobs | `ListTodo` | Show |
| queues | Queues | `Layers` | Show |
| workers | Workers | `Server` | Show |
| metrics | Metrics | `Activity` | Show when Wave B; else hide |
| schedules | Schedules | `CalendarClock` | Hide until shipped |
| api-keys | API keys | `KeyRound` | Show when Wave B / interim link from Overview CTA |
| settings | Settings | `Settings` | Show hub when ready |
| billing | Billing | `CreditCard` | Hide or “Coming soon” Tooltip |
| audit | Audit log | `ScrollText` | Hide |

---

## 7. IA sitemap (Mermaid)

```mermaid
flowchart TB
  Login["(auth)/login"]
  Signup["(auth)/signup"]
  Login --> Overview
  Signup --> Overview

  subgraph Shell["(app) AppShell"]
    Overview["/ Overview"]
    Jobs["/jobs"]
    JobDetail["/jobs/[jobId]"]
    Queues["/queues"]
    Workers["/workers"]
    Metrics["/metrics Wave B"]
    Settings["/settings Wave B"]
    ApiKeys["/settings/api-keys"]
    Billing["/settings/billing"]
  end

  Overview --> Jobs
  Overview --> Queues
  Overview --> Workers
  Overview --> ApiKeys
  Jobs --> JobDetail
  Queues -.->|filter| Jobs
  Workers -.->|diagnose stall| JobDetail
```

---

## 8. Mandatory page-doc template

Every Wave A screen **must** include:

| Section | Notes |
|---------|-------|
| Purpose | Screen job-to-be-done |
| Goals | Measurable |
| Scope | In / out |
| Requirements | FR / NFR tables |
| Architecture | Page IA |
| Folder Structure | Next.js route path under `apps/dashboard` |
| Component Hierarchy | Tree naming `@jobinn/ui` + `features/*` |
| Data Flow | API `/v1` + SSE where relevant |
| Sequence Diagrams | Mermaid |
| Mermaid | Layout wire |
| Database | **N/A** — cite APIs |
| Interfaces | View-models |
| API Design | Endpoints consumed |
| Events | SSE / UI events |
| Security | Session / RBAC |
| Performance | |
| Testing | |
| Future Expansion | |
| Implementation Order | |
| **Layout** | Page-specific |
| **States** | |
| **Loading** | |
| **Errors** | |
| **Empty States** | |
| **Keyboard Shortcuts** | |
| **Mobile Layout** | |
| **Review Checklist** | `- [ ]` items |
| Decisions | Alternatives + tradeoffs |

---

## 9. Folder Structure (dashboard app — Phase 6 map)

```text
apps/dashboard/src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx                 # AppShell + SideNav + TopBar
│   │   ├── page.tsx                   # Overview → 01-dashboard
│   │   ├── jobs/
│   │   │   ├── page.tsx               # 03-jobs
│   │   │   └── [jobId]/page.tsx       # 04-job-details
│   │   ├── queues/page.tsx            # 02-queues
│   │   ├── workers/page.tsx           # 05-workers
│   │   ├── metrics/page.tsx           # Wave B
│   │   └── settings/
│   │       ├── api-keys/page.tsx      # Wave B
│   │       └── billing/page.tsx       # Wave B
│   └── api/
│       ├── auth/[...]/route.ts
│       ├── proxy/[...path]/route.ts
│       └── events/route.ts            # SSE proxy
├── features/
│   ├── overview/
│   ├── jobs/
│   ├── queues/
│   ├── workers/
│   ├── auth/
│   └── settings/
└── shared/
    ├── lib/api-client.ts
    ├── lib/sse.ts
    └── lib/session.ts
```

**Dependency rule:** pages compose features + `@jobinn/ui`; features must not import domain packages or invent hex.

---

## 10. Navigation map

| From | Action | To |
|------|--------|-----|
| SideNav Overview | click | `/` |
| SideNav Jobs | click | `/jobs` |
| SideNav Queues | click | `/queues` |
| SideNav Workers | click | `/workers` |
| Overview recent job row | activate | `/jobs/[jobId]` |
| Overview “View all jobs” | click | `/jobs` |
| Overview “Create API key” CTA | click | `/settings/api-keys` (Wave B) or interim modal |
| Queues row | activate | optional inspector Drawer; “View jobs” → `/jobs?queue={name}` |
| Jobs row | activate | `/jobs/[jobId]` |
| Job detail breadcrumb Jobs | click | `/jobs` (preserve filters via sessionStorage/query) |
| CommandPalette | `⌘K` / `Ctrl+K` | Navigate by label |
| Project switcher | change | Rebind all queries + SSE; stay on same route if valid |

---

## 11. Data Flow (cross-cutting)

```mermaid
sequenceDiagram
  participant U as User
  participant Page as Page RSC/CSR
  participant Hook as Feature hook
  participant BFF as Next BFF
  participant API as /v1
  participant SSE as /api/events

  U->>Page: navigate
  Page->>Hook: mount with projectId
  Hook->>BFF: GET proxy resource
  BFF->>API: Bearer user JWT + tenant
  API-->>BFF: DTO cursor/detail
  BFF-->>Hook: JSON
  Hook->>Hook: map ViewModel
  Hook-->>Page: render Table/Detail
  Page->>SSE: EventSource cookie
  SSE-->>Hook: job.* / worker presence tips
  Hook->>Hook: merge into query cache
```

**Database:** N/A for dashboard. SoR remains Postgres via queue-service / worker-runtime / metrics (P3/P4). Session store is Identity — not product job tables.

---

## 12. Interfaces (shared view-model stubs)

```ts
// DOCUMENTATION ONLY — shared across Wave A screens
export type JobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "retrying"
  | "cancelled";

export interface CursorPageVM<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface LiveConnectionVM {
  state: "connecting" | "live" | "reconnecting" | "offline";
  lastEventAt: string | null;
}

export interface ProblemVM {
  code: string; // JOBINN-*
  title: string;
  detail?: string;
  upgradeHint?: string;
}
```

Status → `JobStatusBadge` tone mapping uses P5-03 tokens (`--jobinn-color-job-*`). Never invent a seventh status color.

---

## 13. API Design (cross-cutting consumers)

| Need | Endpoint (P4) |
|------|----------------|
| List/get jobs | `GET /v1/projects/{projectId}/jobs`, `.../jobs/{jobId}` |
| Cancel | `POST .../jobs/{jobId}/cancel` |
| Retry (UI) | `POST .../jobs/{jobId}/replay` |
| Queues CRUD | `GET/POST/PATCH .../queues` |
| DLQ | `GET .../dead-letter-jobs` |
| Workers presence | `GET .../workers` |
| Timeline | `GET .../jobs/{jobId}/timeline` |
| Usage lite | `GET .../metrics/usage` |
| Auth me | `GET /v1/auth/me` |
| SSE | `GET /v1/events` proxied as `GET /api/events` |

Enqueue from dashboard is **not** Wave A primary (SDK is PC-01). Overview may deep-link docs + API key create; optional “Try enqueue” playground is Future Expansion only.

---

## 14. Events

| Source | Types | UI effect |
|--------|-------|-----------|
| Queue-service outbox → SSE bridge | `job.enqueued`, `job.started`, `job.succeeded`, `job.failed`, `job.dead_lettered`, `job.cancelled`, `job.replayed` | Patch jobs list/detail caches |
| Worker presence | Best-effort Redis TTL; optional SSE tip `worker.connected/disconnected` | Workers table freshness |
| Billing | `billing.entitlement.changed` | Banner (Wave B) |
| UI | `ui.project.switched`, `ui.command.open`, toast intents | Local |

Heartbeats are **not** outbox-stormed (P4 worker-runtime ADR); Workers page polls presence + optional soft refresh.

---

## 15. Security

| Control | Phase 6 implication |
|---------|---------------------|
| Session HttpOnly + CSRF on mutations | All Drawers/ConfirmDialogs POST via BFF |
| RBAC Owner/Member MVP | Hide/disable queue mutate & replay if API 403; do not invent roles |
| Tenant | Project switcher rebinds; never trust client-only project header |
| No API keys in localStorage | API key reveal is show-once Modal (Wave B) |
| CSP / XSS | React defaults; CodeBlock for payloads is escaped |
| Audit | Mutations leave server audit; UI does not fake trails |

---

## 16. Performance

- RSC shell + auth gate; client islands for Tables + SSE.  
- Cursor pages `limit` default 50; never unbounded.  
- One SSE multiplex per project tab; exponential backoff.  
- Prefetch job detail on row hover optional (Jobs).  
- No CDN cache of tenant job JSON.

---

## 17. Testing (phase-level)

| Layer | Focus |
|-------|-------|
| Unit | View-model mappers status → badge |
| Component | MSW `/v1` for each page state matrix |
| Hook | SSE merge / reconnect |
| E2E | Login → Overview empty → (fixture jobs) → Jobs → Detail → Replay |
| A11y | axe + keyboard maps per page checklist |
| Visual | Light/dark/HC smoke on Tables |

---

## 18. Future Expansion

- Wave B screen specs (API Keys, Metrics, Settings, Billing).  
- Dedicated DLQ console.  
- Org-wide job search (Team+).  
- WebSocket upgrade only if collaborative needs appear (unlikely).  
- Workflow builder still API-driven when product ships.

---

## 19. Implementation Order (Phase 12, after P6 exit)

1. App shell + auth session BFF + project switcher.  
2. OpenAPI typed client.  
3. Jobs list + detail + replay/cancel + SSE.  
4. Queues list + Drawer.  
5. Workers presence.  
6. Overview composition + empty TTFV.  
7. API keys + metrics lite (Wave B).  
8. Polish density, command palette routes, a11y CI.

Matches P2-09 §19 with Overview last-composited after data features exist.

---

## 20. Exit criteria

### 20.1 Phase 6 Wave A exit (this authorize slice)

- [x] Docs `00`–`05` present with mandatory sections  
- [x] IA sitemap + nav map agreed  
- [x] MVP vs deferred catalog explicit  
- [x] No new visual primitives invented  
- [x] All collections specify Table/DataList  
- [x] Replay/retry naming ADR recorded  
- [x] Review checklists exist on each page (may be unchecked until peer review)  
- [x] Frontend README updated to Phase 6 authorized / Wave A in progress  

### 20.2 Relationship to other phases

| Phase | Relationship |
|-------|----------------|
| **Phase 7 SDK** | **Loose.** SDK implements PC-01 against P4 OpenAPI. Screen specs do not block SDK verbs. Shared: job status enum, idempotency story, dashboard observation expectations in docs. |
| **Phase 12 prompts** | **Hard gate** for `apps/dashboard` page implementation prompts until Wave A (and eventually full P6) exit. |
| Phase 5 | Hard prerequisite — already green. |
| Phase 4 | API SoT — screens cite; do not redefine DTO fields. |

---

## 21. Component Hierarchy (index-level)

```text
AppShell
├── TopBar (project switcher, CommandPalette trigger, user menu)
├── SideNav (overview, jobs, queues, workers, …)
├── Banner? (SSE disconnect / session)
└── main#main
    ├── Breadcrumbs?
    ├── PageHeader
    └── {Page content — see 01–05}
OverlayPortal
├── Drawer | Modal | ConfirmDialog
├── Toast region
└── CommandPalette-lite
```

All names from [`../components/01-primitives.md`](../components/01-primitives.md), [`02-patterns.md`](../components/02-patterns.md), [`03-navigation-feedback.md`](../components/03-navigation-feedback.md), [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md).

---

## 22. Mermaid — reading order

```mermaid
flowchart LR
  P5[Phase 5 tokens + UI] --> IDX[P6-00 index]
  P209[P2-09 dashboard] --> IDX
  P4[P4 /v1 APIs] --> IDX
  PC01[PC-01 trust loop] --> IDX
  IDX --> D01[01 Overview]
  IDX --> D02[02 Queues]
  IDX --> D03[03 Jobs]
  IDX --> D04[04 Job Details]
  IDX --> D05[05 Workers]
  D03 --> D04
  D01 --> D03
```

---

## 23. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P6-00-001 | Wave A = trust-loop screens; catalog rest |
| ADR-P6-00-002 | Project in session context; short routes |
| ADR-P6-00-003 | UI “Retry” → `POST .../replay` |
| (inherited) ADR-DASH-001…005 | Next.js, BFF, SSE, session, presentation-only |

---

## 24. Review Checklist

- [x] Purpose cites PC-01 + P2-09 + Phase 5 gate  
- [x] Authorized date 2026-09-09 recorded  
- [x] Full screen catalog MVP vs deferred  
- [x] IA sitemap Mermaid present  
- [x] Navigation map complete for Wave A  
- [x] Exit criteria separate Phase 7 loose vs Phase 12 hard  
- [x] Folder structure under `apps/dashboard`  
- [x] No React implementations  
- [x] No invented primitives  
- [x] Ink & Signal + table/list policy stated  
- [x] Template §8 enforced on Wave A pages  
- [x] Traceability to P4 endpoints  

---

## 25. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Enqueue trust loop observed in dashboard |
| MVP scope | List/detail/retry/queues/workers |
| P2-09 | Next, BFF, SSE, session, folders |
| P5-C00–C03 | Component names |
| P5-08/09/10 | Responsive, a11y, layout |
| P4 QS/WR/Metrics | `/v1` contracts |
| P5-03 | Job status colors |

---

## 26. Word-budget note

Wave A page specs target **~4000–6000 words** each (dense tables OK). This index is the catalog spine; depth lives in `01`–`05`.

---

## 27. Persona → screen emphasis (PC-03)

| Persona | Primary screens | Emphasis |
|---------|-----------------|----------|
| Indie hacker / solo | Overview empty → API key CTA → Jobs | TTFV ≤ 15m; minimal chrome |
| Full-stack product eng | Jobs filters, Job Detail SSE, Replay | Diagnose failed charge jobs fast |
| Backend / platform | Queues concurrency/pause, Workers presence | Depth, VT, stall signals |
| SRE on-call | Job Detail timeline, Workers heartbeats, failed filters | Incident calm; Banner for SSE loss |
| Team lead / CTO demo | Overview health strip + recent succeeded | Trust narrative without Grafana |

Phase 6 does **not** ship persona themes. Density + clarity serve all (P5-00 G5-5).

---

## 28. Anti-patterns (normative reject list)

| Anti-pattern | Why rejected |
|--------------|--------------|
| Job card grid / masonry | Violates P5-10 LAY-R05 and P5-C00 card ban |
| Purple/indigo marketing gradients in shell | Violates Ink & Signal |
| Embedding API keys in localStorage for “faster demo” | Violates ADR-DASH-004 |
| Direct Postgres from RSC | Violates API-first |
| WebSocket-only MVP without SSE | Violates ADR-DASH-003 |
| Offset pagination `page=3` | Violates P4 cursor contract |
| Inventing `RetryButton` primitive in `@jobinn/ui` | Use `Button` + feature wrapper |
| Per-page custom focus rings | Use `--focus-ring-*` tokens |
| Floating promo stickers over Tables | Violates Banner placement hierarchy |
| Showing raw Redis keys in Workers UI | Presence DTO only |

---

## 29. Quality bar & feel targets

Feel targets (discipline only — no IP copy): **Stripe Dashboard** data honesty, **Linear** realtime calm, **GitHub** table density, **Vercel** restraint, **Raycast** command reachability. Phase 6 screens must feel like an **ops instrument**, not a marketing site and not a card-based “project board.”

Motion: cite [`../design-system/05-motion.md`](../design-system/05-motion.md) — presence for SSE row updates, hierarchy for Drawer open, feedback for Toast after replay. Honor `prefers-reduced-motion`.

---

## 30. Cross-links (implementer cheat sheet)

| Need | Open |
|------|------|
| Tokens | `design-system/01`–`04`, `07` |
| A11y / responsive / layout | `design-system/08`–`10`, `09` |
| Components | `components/01`–`03` |
| Dashboard architecture | `02-architecture/09-dashboard-architecture.md` |
| Jobs/Queues API | `04-backend/queue-service/api.md` |
| Jobs events | `04-backend/queue-service/events.md` |
| Workers API | `04-backend/worker-runtime/api.md` |
| Timeline | `04-backend/metrics/api.md` |
| MVP cut | `00-product/10-mvp-scope.md` |
| PC-01 | `00-product/00-index.md` |

---

## 31. Authorization record

| Field | Value |
|-------|-------|
| Phrase | **Authorize Phase 6** |
| Date | 2026-09-09 |
| Scope authorized | Wave A screen specs (`00`–`05`) |
| Not authorized | Phase 12 code generation for dashboard pages (awaits Wave A exit + review) |
| Notes | Phase 7 SDK may proceed from P4 OpenAPI independently |

**End of P6-00.**
