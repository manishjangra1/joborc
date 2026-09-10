# P6-00 — Phase 6 Screen Specs Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-00` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Depends on** | Phase 5 complete ([`../design-system/`](../design-system/), [`../components/`](../components/)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), Phase 4 `/v1` ([`../../04-backend/queue-service/api.md`](../../04-backend/queue-service/api.md), [`../../04-backend/worker-runtime/api.md`](../../04-backend/worker-runtime/api.md), [`../../04-backend/metrics/api.md`](../../04-backend/metrics/api.md)), Phase 0 **PC-01** / MVP ([`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md), [`../../00-product/00-index.md`](../../00-product/00-index.md)) |
| **Blocks** | Phase 12 dashboard implementation prompts (hard); Phase 7 SDK only **loosely** (SDK does not consume these screens; shared OpenAPI + PC-01 mental model only) |
| **App** | `apps/dashboard` — Next.js App Router |
| **Visual direction** | **Ash & Lime** — monochrome ash/graphite + neon-lime `#D9FF3F`; dark SideNav + light content canvas; rounded **16px** cards where policy allows; enterprise density |
| **Supersedes** | Ink & Signal (teal / Geist) page language from 2026-09-09 drafts |
| **Rule** | **Documentation only.** No React page implementations in this phase. Component trees name Phase 5 `@jobinn/ui` + shadcn patterns only. **Never invent new visual primitives.** |

---

## 1. Purpose

Phase 6 freezes **screen specifications** for the Jobinn dashboard and marketing/auth surfaces: information architecture, route map, per-page composition contracts, view-models, API/SSE consumption, states (loading / empty / error / offline / permission / no-results / realtime), keyboard maps, mobile/narrow layout, accessibility expectations, and **recommended build order**.

This index is the **catalog of truth** for which screens exist, how they nest under the Ash & Lime AppShell from [`JOBINN-P5-10`](../design-system/10-layout-system.md), and how authenticated pages close the **PC-01 trust loop**:

```text
await jobs.enqueue(...)  →  see job in dashboard  →  diagnose attempts  →  retry/replay
```

Without Phase 6, Phase 12 invents page-local hex, rainbow charts, ad-hoc drawers, and privileged “admin” APIs that violate [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md). Phase 5 already locked **Ash & Lime** tokens and `@jobinn/ui`; this phase **composes** them — it does not extend the design system with new atoms.

**Documentation only.** Pseudocode TypeScript interfaces are contracts for Phase 12. Folder trees describe intended App Router paths. Mermaid diagrams are normative for IA and layout wireframes.

Parent gate: [`../README.md`](../README.md). Redesign revision date: **2026-09-10**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P6-G1 | Catalog every dashboard + marketing/auth screen with MVP vs deferred cut | This index + per-page docs `01`–`21` |
| P6-G2 | Preserve PC-01 observation loop as first-class IA | Overview + Jobs + Job Detail + Queues + Workers (+ detail routes) |
| P6-G3 | Compose only `@jobinn/ui` + shadcn patterns from revised Phase 5 | Every Component Hierarchy cites `01–03` + layout |
| P6-G4 | Bind every data surface to public `/v1` (+ thin BFF/SSE proxy) | No invented shadow APIs; cite P4 |
| P6-G5 | Ash & Lime continuity: MetricCards/queue cards allowed; **jobs stay tables** | Card policy from P5-10 §8 |
| P6-G6 | Freeze recommended build order for Phase 12 | §19 order list |
| P6-G7 | Keyboard + WCAG 2.2 AA path per [`P5-09`](../design-system/09-accessibility-rules.md) | Shortcuts + review checklists on every page |
| P6-G8 | TTFV empty states + Landing/Auth onboarding path | Landing → Auth → Overview empty |

---

## 3. Scope

### 3.1 In scope (full catalog)

| Area | Deliverable |
|------|-------------|
| Phase catalog & IA | This document |
| Landing (marketing) | [`17-landing.md`](./17-landing.md) |
| Authentication | [`18-authentication.md`](./18-authentication.md) |
| Overview (home) | [`01-dashboard.md`](./01-dashboard.md) |
| Queues list | [`02-queues.md`](./02-queues.md) |
| Queue details | [`19-queue-details.md`](./19-queue-details.md) |
| Jobs table | [`03-jobs.md`](./03-jobs.md) |
| Job detail + attempts + SSE | [`04-job-details.md`](./04-job-details.md) |
| Workers presence | [`05-workers.md`](./05-workers.md) |
| Worker details | [`20-worker-details.md`](./20-worker-details.md) |
| Metrics, Logs, Schedules, Workflows, Alerts, Builder, Org, Settings, Billing, API Keys, Audit, Integrations | `06`–`16`, `21` |

### 3.2 Explicitly out of scope

| Topic | Why |
|-------|-----|
| React/TSX page code | Phase 12 |
| New `@jobinn/ui` primitives | Phase 5 gate; RFC lite if gap found |
| Mobile native apps | Non-goal (P2-09) |
| Domain retry/backoff math in UI | Server authority (P2-09, P4 queue-service) |
| Privileged admin / God-mode UI | Rejected (ADR-DASH-002) |
| Prometheus/Grafana embeds in product chrome | Ops-only (P2-13) |

---

## 4. Requirements

### 4.1 Functional (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P6-00-01 | Every screen doc includes mandatory sections listed in §8 | P0 |
| FR-P6-00-02 | Every decision includes alternatives + tradeoffs + selected rationale | P0 |
| FR-P6-00-03 | Cite P2-09, P5 Ash & Lime layout/a11y/components, P4 APIs, PC-01 | P0 |
| FR-P6-00-04 | Authenticated routes under `apps/dashboard` App Router `(app)` group | P0 |
| FR-P6-00-05 | Component trees name only Phase 5 catalog + feature composites | P0 |
| FR-P6-00-06 | Job collections use `Table` / `DataList` — **not** card grids | P0 |
| FR-P6-00-07 | Authenticated pages follow Breadcrumb → Title → Description → Primary Actions → Filters → Content | P0 |
| FR-P6-00-08 | Exit criteria distinguish Phase 7 (loose) vs Phase 12 (hard) | P0 |
| FR-P6-00-09 | States documented: loading skeleton, empty, error, offline, permission denied, no results, realtime where applicable | P0 |

### 4.2 Non-functional (product UX)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P6-00-01 | Session cookie auth; no API keys in JS storage | P2-09 ADR-DASH-004 |
| NFR-P6-00-02 | SSE via BFF proxy for live job surfaces | ADR-DASH-003 |
| NFR-P6-00-03 | Cursor pagination only for lists | P4 API-QS |
| NFR-P6-00-04 | Token-only styling (no hardcoded hex/spacing in implementation) | P5 tokens; docs may cite `#D9FF3F` as brand SoT |
| NFR-P6-00-05 | Density comfortable/compact; dark SideNav 280 / TopBar 72 / content ≤1280 @ 1440 | P5-08/P5-10 |
| NFR-P6-00-06 | Charts: gray + lime + success + danger only (Recharts) | P5-C02 |
| NFR-P6-00-07 | Cards radius 16px; MetricCard / queue / integration / settings cards allowed | P5-10 §8 |

---

## 5. Architecture (Phase IA)

### 5.1 Shell + feature composition

```mermaid
flowchart TB
  subgraph App["apps/dashboard (app) layout"]
    Shell[AppShell @jobinn/ui]
    Shell --> Top[TopBar 72px light]
    Shell --> Nav["SideNav 280px dark ash + lime active"]
    Shell --> Main["main#main canvas F6F7F4"]
    Main --> Page[Phase 6 PageFrame template]
  end
  Page --> Feat[features/* hooks + view-models]
  Page --> UI["@jobinn/ui + shadcn patterns"]
  Feat --> BFF[Thin BFF / RSC]
  Feat --> SSE["/api/events SSE proxy"]
  BFF --> V1["Public /v1 OpenAPI"]
  SSE --> V1
```

Binding rules from P2-09:

1. Browser → session cookie → BFF → `/v1` with user JWT.  
2. No business logic in UI beyond DTO→view-model, UX validation, optimistic reconcile.  
3. Feature composites that fetch live in `apps/dashboard/features/*`; pure reuse ≥2 features without fetch → promote to `@jobinn/ui` via RFC.

### 5.2 Decision — Full catalog in redesign wave (ADR-P6-00-001-R)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Keep Wave A-only docs | Fast | Leaves Landing/Auth/details unspecified | Reject for redesign |
| **B. Full IA catalog + all page specs revised** | Phase 12 build order clear | Larger doc set | **Select** |
| C. Jobs-only MVP screens | Fastest | Queues/workers/details are trust-critical | Reject |

**Selected:** Document all routes in §6; freeze build order in §19.

### 5.3 Decision — Project scoping in URL (ADR-P6-00-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. `/projects/[projectId]/jobs` in every path | Explicit | Verbose; switcher fights URL | Reject default |
| **B. Project in session/context; paths `/jobs`, `/queues`…** | Stripe-like calm | Must rebind queries on switch | **Select** |
| C. Subdomain per project | Isolation | Ops cost; cookie complexity | Reject MVP |

**Selected:** TopBar project switcher binds `projectId` into query keys + SSE subscription. Routes stay short.

### 5.4 Decision — UI “Retry” vs API `replay` (ADR-P6-00-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Invent dashboard-only `/retry` BFF alias | Matches casual wording | Second verb; drift | Reject |
| **B. UI label “Retry”; call `/replay`** | OpenAPI truth; familiar UX word | Doc must map names | **Select** |
| C. Relabel product to “Replay” only | Literal | Confuses vs auto retrying | Reject sole |

### 5.5 Decision — Card policy for pages (ADR-P6-00-004)

Inherited from P5-10 §8 / ADR-P5-LAY-003:

| Surface | Policy |
|---------|--------|
| MetricCard, queue summary, integration, docs CTA, settings panels | **Allowed** — one Card primitive, radius 16px |
| Primary **job** collections | **Forbidden as cards** — Table / DataList |
| Workflow canvas | Node editor — not card grid |

---

## 6. Full screen catalog

### 6.1 Primary screens (Ash & Lime redesign)

| Doc | Route | Nav id | Purpose | Status |
|-----|-------|--------|---------|--------|
| [`17-landing.md`](./17-landing.md) | `/` (marketing) or marketing app | — | Technical landing | **Spec** |
| [`18-authentication.md`](./18-authentication.md) | `/login`, `/signup` | — | Session auth | **Spec** |
| [`01-dashboard.md`](./01-dashboard.md) | `/` (app) or `/overview` | `overview` | Greeting, health, MetricCards, chart, recent jobs, alerts | **Revised** |
| [`02-queues.md`](./02-queues.md) | `/queues` | `queues` | Queue cards **or** table+metrics hybrid | **Revised** |
| [`19-queue-details.md`](./19-queue-details.md) | `/queues/[queueName]` | (via queues) | Queue health, depth, jobs, settings | **Spec** |
| [`03-jobs.md`](./03-jobs.md) | `/jobs` | `jobs` | Jobs Table, filters, cursor, bulk | **Revised** |
| [`04-job-details.md`](./04-job-details.md) | `/jobs/[jobId]` | (via jobs) | Two-column detail, timeline, logs, JSON, Retry/Cancel | **Revised** |
| [`08-schedules.md`](./08-schedules.md) | `/schedules` | `schedules` | Cron / schedule definitions | **Revised** |
| [`11-workflow-builder.md`](./11-workflow-builder.md) | `/workflows/[id]/builder` | (via workflows) | Graph editor | **Revised** |
| [`09-workflows.md`](./09-workflows.md) | `/workflows`, `/workflows/[id]` | `workflows` | List + **Workflow Details** | **Revised** |
| [`05-workers.md`](./05-workers.md) | `/workers` | `workers` | Worker presence | **Revised** |
| [`20-worker-details.md`](./20-worker-details.md) | `/workers/[workerId]` | (via workers) | Heartbeats, claims, capacity | **Spec** |
| [`06-metrics.md`](./06-metrics.md) | `/metrics` | `metrics` | Usage + charts (constrained palette) | **Revised** |
| [`07-logs.md`](./07-logs.md) | `/logs` | `logs` | Logs explorer | **Revised** |
| [`10-alerts.md`](./10-alerts.md) | `/alerts` | `alerts` | Alert rules / inbox | **Revised** |
| [`15-api-keys.md`](./15-api-keys.md) | `/settings/api-keys` | `api-keys` | Key create/revoke | **Revised** |
| [`21-integrations.md`](./21-integrations.md) | `/integrations` | `integrations` | Integration catalog cards | **Spec** |
| [`12-organizations.md`](./12-organizations.md) | `/org` | `org` | Team & organization | **Revised** |
| [`14-billing.md`](./14-billing.md) | `/settings/billing` | `billing` | Plan / invoices | **Revised** |
| [`13-settings.md`](./13-settings.md) | `/settings` | `settings` | Preferences hub | **Revised** |
| [`16-audit.md`](./16-audit.md) | `/audit` | `audit` | Audit log table | **Revised** |

### 6.2 SideNav binding (Ash & Lime — dark ash, lime active)

| id | label | icon (Lucide via `@jobinn/ui`) | Visibility |
|----|-------|--------------------------------|------------|
| overview | Overview | `LayoutDashboard` | Show |
| jobs | Jobs | `ListTodo` | Show |
| queues | Queues | `Layers` | Show |
| workers | Workers | `Server` | Show |
| metrics | Metrics | `Activity` | Show when metrics wave ready |
| schedules | Scheduler | `CalendarClock` | Show when productized; else hide |
| workflows | Workflows | `GitBranch` | Show when productized; else hide |
| logs | Logs | `ScrollText` | Show when explorer ships |
| alerts | Alerts | `Bell` | Show when alerts ship |
| integrations | Integrations | `Puzzle` | Show when catalog ships |
| api-keys | API keys | `KeyRound` | Show (settings cluster) |
| org | Team | `Users` | Show |
| billing | Billing | `CreditCard` | Soft-gate OK |
| settings | Settings | `Settings` | Show |
| audit | Audit log | `FileSearch` | Enterprise / soft-gate |

Active item: **lime `#D9FF3F` block** + dark text/icon on dark SideNav (~`#111`).

---

## 7. IA sitemap (Mermaid)

```mermaid
flowchart TB
  Landing["Landing (marketing)"]
  Login["(auth)/login"]
  Signup["(auth)/signup"]
  Landing --> Login
  Landing --> Signup
  Login --> Overview
  Signup --> Overview

  subgraph Shell["(app) AppShell — dark SideNav + light main"]
    Overview["/ Overview"]
    Queues["/queues"]
    QueueDetail["/queues/[queueName]"]
    Jobs["/jobs"]
    JobDetail["/jobs/[jobId]"]
    Schedules["/schedules"]
    Workflows["/workflows"]
    WfDetail["/workflows/[id]"]
    WfBuilder["/workflows/[id]/builder"]
    Workers["/workers"]
    WorkerDetail["/workers/[workerId]"]
    Metrics["/metrics"]
    Logs["/logs"]
    Alerts["/alerts"]
    Integrations["/integrations"]
    Settings["/settings"]
    ApiKeys["/settings/api-keys"]
    Billing["/settings/billing"]
    Org["/org"]
    Audit["/audit"]
  end

  Overview --> Jobs
  Overview --> Queues
  Overview --> Workers
  Overview --> Alerts
  Queues --> QueueDetail
  Jobs --> JobDetail
  Workers --> WorkerDetail
  Workflows --> WfDetail
  WfDetail --> WfBuilder
  Settings --> ApiKeys
  Settings --> Billing
```

---

## 8. Mandatory page-doc template

Every screen **must** include:

| Section | Notes |
|---------|-------|
| Purpose | Screen job-to-be-done |
| Goals | Measurable |
| Scope | In / out |
| Requirements | FR / NFR tables |
| Architecture | Page IA + PageFrame slots |
| Folder Structure | Next.js route + feature folder |
| Component Hierarchy | `@jobinn/ui` + `features/*` + shadcn |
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
| Implementation Order | Align with §19 where applicable |
| **Layout** | Ash & Lime page template |
| **States** | loading, empty, error, offline, permission, no-results, realtime |
| **Loading / Errors / Empty** | Skeleton, ErrorState, EmptyState |
| **Keyboard Shortcuts** | |
| **Mobile Layout** | |
| **Review Checklist** | `- [ ]` items |
| Decisions | Alternatives + tradeoffs |

---

## 9. Folder Structure (dashboard app — feature-first)

Align with Phase 1 / P2-09 feature-first dashboard structure while consuming monorepo packages:

```text
apps/dashboard/
├── src/
│   ├── app/
│   │   ├── (marketing)/          # optional marketing host
│   │   │   └── page.tsx          # Landing → 17
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx        # AppShell + SideNav + TopBar
│   │   │   ├── page.tsx          # Overview → 01
│   │   │   ├── queues/
│   │   │   │   ├── page.tsx      # 02
│   │   │   │   └── [queueName]/page.tsx  # 19
│   │   │   ├── jobs/
│   │   │   │   ├── page.tsx      # 03
│   │   │   │   └── [jobId]/page.tsx      # 04
│   │   │   ├── workers/
│   │   │   │   ├── page.tsx      # 05
│   │   │   │   └── [workerId]/page.tsx    # 20
│   │   │   ├── schedules/page.tsx
│   │   │   ├── workflows/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [workflowId]/
│   │   │   │       ├── page.tsx          # details
│   │   │   │       └── builder/page.tsx  # 11
│   │   │   ├── metrics/page.tsx
│   │   │   ├── logs/page.tsx
│   │   │   ├── alerts/page.tsx
│   │   │   ├── integrations/page.tsx
│   │   │   ├── org/page.tsx
│   │   │   ├── audit/page.tsx
│   │   │   └── settings/
│   │   │       ├── page.tsx
│   │   │       ├── api-keys/page.tsx
│   │   │       └── billing/page.tsx
│   │   └── api/
│   │       ├── auth/[...]/route.ts
│   │       ├── proxy/[...path]/route.ts
│   │       └── events/route.ts           # SSE proxy
│   ├── features/                         # domain composites + TanStack Query
│   │   ├── overview/
│   │   ├── queues/
│   │   ├── jobs/
│   │   ├── workers/
│   │   ├── metrics/
│   │   ├── logs/
│   │   ├── schedules/
│   │   ├── workflows/
│   │   ├── alerts/
│   │   ├── integrations/
│   │   ├── org/
│   │   ├── settings/
│   │   ├── billing/
│   │   ├── api-keys/
│   │   ├── audit/
│   │   └── auth/
│   ├── components/
│   │   ├── ui/                           # shadcn copies skinned to tokens
│   │   ├── layout/                       # AppShell wiring if not in @jobinn/ui
│   │   └── charts/                       # Recharts wrappers
│   ├── hooks/
│   ├── lib/                              # api-client, sse, session, cn
│   ├── services/                         # BFF client facades
│   ├── store/                            # UI-only (density, filters UI)
│   ├── types/
│   ├── config/
│   └── styles/                           # globals + token bridge
packages/
├── tokens/                               # @jobinn/tokens
└── ui/                                   # @jobinn/ui
```

**Dependency rule:** pages compose features + `@jobinn/ui` / `components/ui`; features must not invent hex or duplicate Button/Card.

---

## 10. Navigation map

| From | Action | To |
|------|--------|-----|
| Landing CTA | Sign in / Start | `/login` / `/signup` |
| Auth success | redirect | Overview `/` |
| SideNav Overview | click | `/` |
| SideNav Jobs / Queues / Workers | click | matching routes |
| Overview recent job row | activate | `/jobs/[jobId]` |
| Overview MetricCard Queues | click | `/queues` |
| Queues card/row | activate | `/queues/[queueName]` |
| Queue details “View jobs” | click | `/jobs?queue={name}` |
| Jobs row | activate | `/jobs/[jobId]` |
| Workers row | activate | `/workers/[workerId]` |
| Workflows row | activate | `/workflows/[id]` → Builder |
| CommandPalette | `⌘K` / `Ctrl+K` | Navigate by label |
| Project switcher | change | Rebind queries + SSE; same route if valid |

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
  Hook-->>Page: render MetricCards/Table/Detail
  Page->>SSE: EventSource cookie
  SSE-->>Hook: job.* / worker tips
  Hook->>Hook: merge into TanStack Query cache
```

**Database:** N/A for dashboard. SoR remains Postgres via queue-service / worker-runtime / metrics (P3/P4). Session store is Identity — not product job tables.

**Data rules:** API-driven; typed interfaces; **no fake hardcoded metrics in production code** (docs may show example shapes). Session cookie auth; **no API keys in JS**.

---

## 12. Interfaces (shared view-model stubs)

```ts
// DOCUMENTATION ONLY — shared across screens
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

export interface MetricCardVM {
  id: string;
  label: string;
  value: string; // formatted tabular
  delta?: string;
  tone?: "neutral" | "success" | "danger" | "brand";
  href?: string;
}
```

Status → `StatusBadge` / `JobStatusBadge` tone mapping uses P5-03 Ash & Lime tokens. Never invent a seventh status color.

---

## 13. API Design (cross-cutting consumers)

| Need | Endpoint (P4) |
|------|----------------|
| List/get jobs | `GET /v1/projects/{projectId}/jobs`, `.../jobs/{jobId}` |
| Cancel | `POST .../jobs/{jobId}/cancel` |
| Retry (UI) | `POST .../jobs/{jobId}/replay` |
| Queues CRUD | `GET/POST/PATCH .../queues` |
| Queue by name | `GET .../queues/{queueName}` |
| DLQ | `GET .../dead-letter-jobs` |
| Workers presence | `GET .../workers`, `GET .../workers/{workerId}` |
| Timeline | `GET .../jobs/{jobId}/timeline` |
| Usage / series | `GET .../metrics/usage`, series endpoints as published |
| Auth me | `GET /v1/auth/me` |
| SSE | `GET /v1/events` proxied as `GET /api/events` |

Enqueue from dashboard is **not** primary (SDK is PC-01). Overview may deep-link docs + API key create.

---

## 14. Events

| Source | Types | UI effect |
|--------|-------|-----------|
| Queue-service → SSE | `job.enqueued`, `job.started`, `job.succeeded`, `job.failed`, `job.dead_lettered`, `job.cancelled`, `job.replayed` | Patch jobs list/detail caches |
| Worker presence | Optional `worker.connected/disconnected` | Workers freshness |
| Billing | `billing.entitlement.changed` | Banner |
| UI | `ui.project.switched`, `ui.command.open`, toast intents | Local |

---

## 15. Security

| Control | Phase 6 implication |
|---------|---------------------|
| Session HttpOnly + CSRF on mutations | Drawers/ConfirmDialogs POST via BFF |
| RBAC Owner/Member MVP | Hide/disable mutate & replay on 403 |
| Tenant | Project switcher rebinds; never trust client-only project header |
| No API keys in localStorage | API key reveal is show-once Modal |
| CSP / XSS | React defaults; JSONViewer / CodeViewer escaped |
| Audit | Mutations leave server audit; UI does not fake trails |

---

## 16. Performance

- RSC shell + auth gate; client islands for Tables, charts, SSE.  
- Cursor pages `limit` default 50; never unbounded.  
- One SSE multiplex per project tab; exponential backoff.  
- Recharts series capped; no per-`job.updated` chart thrash.  
- No CDN cache of tenant job JSON.

---

## 17. Testing (phase-level)

| Layer | Focus |
|-------|-------|
| Unit | View-model mappers status → badge |
| Component | MSW `/v1` for each page state matrix |
| Hook | SSE merge / reconnect; Query cache |
| E2E | Landing → Auth → Overview → Jobs → Detail → Replay |
| A11y | axe + keyboard maps per page checklist |
| Visual | Light content + dark SideNav; dark/HC smoke |

---

## 18. Future Expansion

- Dedicated DLQ console.  
- Org-wide job search (Team+).  
- WebSocket upgrade only if collaborative needs appear.  
- White-label themes (Enterprise).  
- Widget masonry customization (Growth — optional; not MVP).

---

## 19. Recommended build order (FROZEN)

Phase 12 implements screens in this order:

1. **Landing Page** — [`17-landing.md`](./17-landing.md)  
2. **Authentication** — [`18-authentication.md`](./18-authentication.md)  
3. **Dashboard (Overview)** — [`01-dashboard.md`](./01-dashboard.md)  
4. **Queues** — [`02-queues.md`](./02-queues.md)  
5. **Queue Details** — [`19-queue-details.md`](./19-queue-details.md)  
6. **Jobs** — [`03-jobs.md`](./03-jobs.md)  
7. **Job Details** — [`04-job-details.md`](./04-job-details.md)  
8. **Scheduler** — [`08-schedules.md`](./08-schedules.md)  
9. **Workflow Builder** — [`11-workflow-builder.md`](./11-workflow-builder.md)  
10. **Workflow Details** — note in [`09-workflows.md`](./09-workflows.md)  
11. **Workers** — [`05-workers.md`](./05-workers.md)  
12. **Worker Details** — [`20-worker-details.md`](./20-worker-details.md)  
13. **Metrics & Analytics** — [`06-metrics.md`](./06-metrics.md)  
14. **Logs Explorer** — [`07-logs.md`](./07-logs.md)  
15. **Alerts** — [`10-alerts.md`](./10-alerts.md)  
16. **API Keys** — [`15-api-keys.md`](./15-api-keys.md)  
17. **Integrations** — [`21-integrations.md`](./21-integrations.md)  
18. **Team & Organization** — [`12-organizations.md`](./12-organizations.md)  
19. **Billing** — [`14-billing.md`](./14-billing.md)  
20. **Settings** — [`13-settings.md`](./13-settings.md)  
21. **Audit Logs** — [`16-audit.md`](./16-audit.md)  

Shell (AppShell, SideNav, TopBar, PageFrame, BFF session, OpenAPI client) is a **prerequisite** before Overview and must ship with Authentication.

---

## 20. Exit criteria

### 20.1 Phase 6 redesign exit

- [ ] Docs `00`–`21` present with Ash & Lime language  
- [ ] Build order frozen in §19  
- [ ] Page template mandatory on authenticated pages  
- [ ] Card policy: MetricCards/queues/integrations OK; jobs = tables  
- [ ] No new visual primitives invented  
- [ ] Replay/retry naming ADR retained  
- [ ] Review checklists on each page  

### 20.2 Relationship to other phases

| Phase | Relationship |
|-------|----------------|
| **Phase 7 SDK** | **Loose.** Screen specs do not block SDK verbs. |
| **Phase 12 prompts** | **Hard gate** for `apps/dashboard` page implementation. |
| Phase 5 | Hard prerequisite — Ash & Lime green. |
| Phase 4 | API SoT — screens cite; do not redefine DTO fields. |

---

## 21. Component Hierarchy (index-level)

```text
AppShell
├── TopBar (72px light — project switcher, CommandPalette, user menu)
├── SideNav (280px dark — lime active item)
├── Banner? (SSE disconnect / entitlement)
└── main#main
    └── PageFrame
        ├── Breadcrumb
        ├── Title
        ├── Description
        ├── Primary Actions
        ├── Filters
        └── Content (Cards / Tables / Panels)
OverlayPortal
├── Drawer | Modal | ConfirmDialog
├── Toast region
└── CommandPalette
```

All names from [`../components/01-primitives.md`](../components/01-primitives.md), [`02-patterns.md`](../components/02-patterns.md), [`03-navigation-feedback.md`](../components/03-navigation-feedback.md), [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md).

---

## 22. Mermaid — reading order

```mermaid
flowchart LR
  P5[Phase 5 Ash and Lime] --> IDX[P6-00 index]
  P209[P2-09 dashboard] --> IDX
  P4[P4 /v1 APIs] --> IDX
  PC01[PC-01 trust loop] --> IDX
  IDX --> L17[17 Landing]
  IDX --> A18[18 Auth]
  IDX --> D01[01 Overview]
  IDX --> D02[02 Queues]
  IDX --> D19[19 Queue Details]
  IDX --> D03[03 Jobs]
  IDX --> D04[04 Job Details]
  IDX --> D05[05 Workers]
  IDX --> Rest[06-16 + 20-21]
```

---

## 23. Decisions summary

| ADR | Decision |
|-----|----------|
| ADR-P6-00-001-R | Full catalog + build order for Ash & Lime redesign |
| ADR-P6-00-002 | Project in session context; short routes |
| ADR-P6-00-003 | UI “Retry” → `POST .../replay` |
| ADR-P6-00-004 | Card policy per P5-10 (MetricCards OK; jobs = tables) |
| (inherited) ADR-DASH-001…005 | Next.js, BFF, SSE, session, presentation-only |
| (inherited) ADR-VIS-002 | Ash & Lime supersedes Ink & Signal |

---

## 24. Review Checklist

- [ ] Purpose cites PC-01 + P2-09 + Ash & Lime Phase 5  
- [ ] Status **Revised — Redesign 2026-09-10**  
- [ ] Full screen catalog including Landing/Auth/details/integrations  
- [ ] Build order §19 frozen  
- [ ] Page template Breadcrumb→…→Content  
- [ ] Folder structure feature-first + `@jobinn/tokens` / `@jobinn/ui`  
- [ ] Exit criteria Phase 7 loose vs Phase 12 hard  
- [ ] No React implementations  
- [ ] No invented primitives  
- [ ] Jobs remain tables; MetricCards/queue cards allowed  

---

## 25. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Enqueue trust loop observed in dashboard |
| MVP scope | List/detail/retry/queues/workers |
| P2-09 | Next, BFF, SSE, session, folders |
| P5-C00–C03 | Component names (Ash & Lime) |
| P5-07–10 | Theme, responsive, a11y, layout + card policy |
| P4 QS/WR/Metrics | `/v1` contracts |
| ADR-VIS-002 | Ash & Lime brand |

---

## 26. Stack (normative for Phase 12)

| Layer | Choice |
|-------|--------|
| Framework | **Next.js App Router** + TypeScript |
| Styling | **Tailwind CSS** + `@jobinn/tokens` CSS variables |
| Primitives | **shadcn/ui** + **`@jobinn/ui`** wrappers |
| Tables | **TanStack Table** |
| Server state | **TanStack Query** |
| Forms | **React Hook Form** + **Zod** |
| Charts | **Recharts** (gray + lime + success + danger) |
| Icons | **Lucide** via `@jobinn/ui` registry |
| Motion | **Framer Motion** (honor reduced-motion) |
| Themes | **next-themes** |

---

## 27. Persona → screen emphasis (PC-03)

| Persona | Primary screens | Emphasis |
|---------|-----------------|----------|
| Indie hacker / solo | Landing → Auth → Overview empty → API key | TTFV; calm lime accents |
| Full-stack product eng | Jobs filters, Job Detail SSE, Retry | Diagnose failed jobs fast |
| Backend / platform | Queues + Queue Details, Workers | Concurrency, VT, stall |
| SRE on-call | Job Detail timeline, Logs, Alerts, Workers | Incident calm; Banner for SSE loss |
| Team lead / CTO demo | Overview MetricCards + throughput chart | Trust narrative without Grafana |

Phase 6 does **not** ship persona themes. Density + clarity serve all.

---

## 28. Anti-patterns (normative reject list)

| Anti-pattern | Why rejected |
|--------------|--------------|
| Job card grid / masonry | Violates P5-10 card policy |
| Purple/indigo SaaS gradients in shell | Violates Ash & Lime |
| Warm cream + terracotta marketing cliché | Violates Ash & Lime |
| Rainbow Recharts series | Charts constrained palette |
| Embedding API keys in localStorage | Violates ADR-DASH-004 |
| Direct Postgres from RSC | Violates API-first |
| Offset pagination `page=3` | Violates P4 cursor contract |
| Hardcoded fake metrics in production | Data rules |
| Inventing page-local Card skins | One Card primitive, 16px |
| Teal/Geist Ink & Signal leftovers | Superseded 2026-09-10 |

---

## 29. Quality bar & feel targets

Feel targets (discipline only — no IP copy): **Stripe Dashboard** data honesty, **Linear** realtime calm, **GitHub** table density, **Vercel** restraint, **Raycast** command reachability — expressed as **enterprise infrastructure SaaS** under Ash & Lime (dark nav, light canvas, scarce lime accent).

Motion: cite [`../design-system/05-motion.md`](../design-system/05-motion.md) — presence for SSE updates, hierarchy for Drawer open, feedback for Toast after replay. Honor `prefers-reduced-motion`.

---

## 30. Cross-links (implementer cheat sheet)

| Need | Open |
|------|------|
| Tokens / theme / layout | `design-system/01`–`10` |
| Components | `components/01`–`03` |
| Dashboard architecture | `02-architecture/09-dashboard-architecture.md` |
| Jobs/Queues API | `04-backend/queue-service/api.md` |
| Workers API | `04-backend/worker-runtime/api.md` |
| Metrics API | `04-backend/metrics/api.md` |
| MVP cut | `00-product/10-mvp-scope.md` |

---

## 31. Revision record

| Field | Value |
|-------|-------|
| Phrase | **Revised — Redesign 2026-09-10** |
| Date | 2026-09-10 |
| Scope | Full Phase 6 page catalog rebased to Ash & Lime; Landing/Auth/Queue Details/Worker Details/Integrations added; build order frozen |
| Prior | Ink & Signal Wave A authorize 2026-09-09 |
| Not authorized | Phase 12 code generation until redesign review green |

**End of P6-00.**
