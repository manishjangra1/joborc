# P6-00 — Phase 6 Screen Specs Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-00` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — monochrome + orange 2026-09-16** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Depends on** | Phase 5 complete ([`../design-system/`](../design-system/), [`../components/`](../components/)), [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md), Phase 4 `/v1` ([`../../04-backend/queue-service/api.md`](../../04-backend/queue-service/api.md), [`../../04-backend/worker-runtime/api.md`](../../04-backend/worker-runtime/api.md), [`../../04-backend/metrics/api.md`](../../04-backend/metrics/api.md)), Phase 0 **PC-01** / MVP ([`../../00-product/10-mvp-scope.md`](../../00-product/10-mvp-scope.md), [`../../00-product/00-index.md`](../../00-product/00-index.md)) |
| **Blocks** | Phase 12 dashboard implementation prompts (hard); Phase 7 SDK only **loosely** (SDK does not consume these screens; shared OpenAPI + PC-01 mental model only) |
| **App** | `apps/dashboard` — Next.js App Router |
| **Visual direction** | **Ash foundation + burnt-orange brand** `#C65D2E` (see `@joborc/tokens`; landing SoT [`17-landing.md`](./17-landing.md)); dark SideNav + light content canvas; **border-first, low-radius**; **no glassmorphism**; enterprise density |
| **Supersedes** | Ink & Signal (teal / Geist) page language from 2026-09-09 drafts |
| **Rule** | **Documentation only.** No React page implementations in this phase. Component trees name Phase 5 `@joborc/ui` + shadcn patterns only. **Never invent new visual primitives.** |

---

## 1. Purpose

Phase 6 freezes **screen specifications** for the JobOrc dashboard and marketing/auth surfaces: information architecture, route map, per-page composition contracts, view-models, API/SSE consumption, states (loading / empty / error / offline / permission / no-results / realtime), keyboard maps, mobile/narrow layout, accessibility expectations, and **recommended build order**.

This index is the **catalog of truth** for which screens exist, how they nest under the monochrome ash + burnt-orange AppShell from [`JOBORC-P5-10`](../design-system/10-layout-system.md), and how authenticated pages close the **PC-01 trust loop**:

```text
await jobs.enqueue(...)  →  see job in dashboard  →  diagnose attempts  →  retry/replay
```

Without Phase 6, Phase 12 invents page-local hex, rainbow charts, ad-hoc drawers, and privileged “admin” APIs that violate [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md). Phase 5 already locked monochrome + orange tokens and `@joborc/ui`; this phase **composes** them—it does not extend the design system with new atoms.

**Documentation only.** Pseudocode TypeScript interfaces are contracts for Phase 12. Folder trees describe intended App Router paths. Mermaid diagrams are normative for IA and layout wireframes.

Parent gate: [`../README.md`](../README.md). Redesign revision date: **2026-09-10**.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| P6-G1 | Catalog every dashboard + marketing/auth screen with MVP vs deferred cut | This index + per-page docs `01`–`21` |
| P6-G2 | Preserve PC-01 observation loop as first-class IA | Overview + Jobs + Job Detail + Queues + Workers (+ detail routes) |
| P6-G3 | Compose only `@joborc/ui` + shadcn patterns from revised Phase 5 | Every Component Hierarchy cites `01–03` + layout |
| P6-G4 | Bind every data surface to public `/v1` (+ thin BFF/SSE proxy) | No invented shadow APIs; cite P4 |
| P6-G5 | Monochrome + orange continuity: MetricCards/queue cards allowed; **jobs stay tables** | Card policy from P5-10 §8 |
| P6-G6 | Freeze recommended build order for Phase 12 | §19 order list |
| P6-G7 | Keyboard + WCAG 2.2 AA path per [`P5-09`](../design-system/09-accessibility-rules.md) | Shortcuts + review checklists on every page |
| P6-G8 | TTFV empty states + Landing/Auth/select-workspace onboarding path | Landing → Auth → select-workspace → Overview empty |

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
| Metrics, Schedules, Org, Settings, Billing, API Keys, Webhooks, Dead letter | `06`, `08`, `12`–`15`, `21`, dead-letter in catalog |
| Cut / deferred (no backend MVP) | Workflows, Workflow Builder, Logs explorer, Alerts, Audit — docs retained with CUT banner |

### 3.2 Explicitly out of scope

| Topic | Why |
|-------|-----|
| React/TSX page code | Phase 12 |
| New `@joborc/ui` primitives | Phase 5 gate; RFC lite if gap found |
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
| FR-P6-00-03 | Cite P2-09, P5 monochrome + orange layout/a11y/components, P4 APIs, PC-01 | P0 |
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
| NFR-P6-00-04 | Token-only styling (no hardcoded hex/spacing in implementation) | P5 tokens; brand SoT `#C65D2E` via `--joborc-color-brand` |
| NFR-P6-00-05 | Density comfortable/compact; dark SideNav 280 / TopBar 72 / content ≤1280 @ 1440 | P5-08/P5-10 |
| NFR-P6-00-06 | Charts: gray + orange + success + danger only (Recharts) | P5-C02 |
| NFR-P6-00-07 | Cards radius **none or sm** (0–4px); MetricCard / queue / webhook / settings surfaces allowed; **no glassmorphism / backdrop-blur** | P5-10 §8 · P5-04 |

---

## 5. Architecture (Phase IA)

### 5.1 Shell + feature composition

```mermaid
flowchart TB
  subgraph App["apps/dashboard (app) layout"]
    Shell[AppShell @joborc/ui]
    Shell --> Top[TopBar 72px light]
    Shell --> Nav["SideNav 280px dark ash + orange active"]
    Shell --> Main["main#main canvas F6F7F4"]
    Main --> Page[Phase 6 PageFrame template]
  end
  Page --> Feat[features/* hooks + view-models]
  Page --> UI["@joborc/ui + shadcn patterns"]
  Feat --> BFF[Thin BFF / RSC]
  Feat --> SSE["/api/events SSE proxy"]
  BFF --> V1["Public /v1 OpenAPI"]
  SSE --> V1
```

Binding rules from P2-09:

1. Browser → session cookie → BFF → `/v1` with user JWT.  
2. No business logic in UI beyond DTO→view-model, UX validation, optimistic reconcile.  
3. Feature composites that fetch live in `apps/dashboard/features/*`; pure reuse ≥2 features without fetch → promote to `@joborc/ui` via RFC.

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
| MetricCard, queue summary, webhook endpoint, docs CTA, settings panels | **Allowed** — one Card primitive, radius **none or sm** (0–4px), border-first |
| Primary **job** collections | **Forbidden as cards** — Table / DataList |
| Glass / translucent panels | **Forbidden** — no backdrop-blur, frosted overlays, or translucent chrome |

---

## 6. Full screen catalog

**Locked IA (MVP alignment).** Authenticated product routes live under `/app`. Only screens with a `/v1` backend ship in SideNav and §19 build order. Cut screens keep docs with a CUT banner — do not invent product features.

### 6.1 Primary screens (monochrome + orange — locked)

| Doc | Route | Nav id | Group | Purpose | Status |
|-----|-------|--------|-------|---------|--------|
| [`17-landing.md`](./17-landing.md) | `/` | — | Public | Technical landing | **Spec** |
| [`18-authentication.md`](./18-authentication.md) | `/login`, `/signup` | — | Public | Session auth | **Spec** |
| — | `/select-workspace` | — | Public / gate | Org/workspace picker before shell | **Spec** (with Auth) |
| [`01-dashboard.md`](./01-dashboard.md) | `/app` | `overview` | Operate | Greeting, health, MetricCards, chart, recent jobs | **Revised** |
| [`03-jobs.md`](./03-jobs.md) | `/app/jobs` | `jobs` | Operate | Jobs Table, filters, cursor, bulk | **Revised** |
| [`04-job-details.md`](./04-job-details.md) | `/app/jobs/[jobId]` | (via jobs) | Operate | Two-column detail, timeline, job logs, JSON, Retry/Cancel | **Revised** |
| [`02-queues.md`](./02-queues.md) | `/app/queues` | `queues` | Operate | Queue cards **or** table+metrics hybrid | **Revised** |
| [`19-queue-details.md`](./19-queue-details.md) | `/app/queues/[queueName]` | (via queues) | Operate | Queue health, depth, jobs, settings | **Spec** |
| [`05-workers.md`](./05-workers.md) | `/app/workers` | `workers` | Operate | Worker presence | **Revised** |
| [`20-worker-details.md`](./20-worker-details.md) | `/app/workers/[workerId]` | (via workers) | Operate | Heartbeats, claims, capacity | **Spec** |
| — | `/app/dead-letter` | `dead-letter` | Operate | Dead-letter jobs console (`GET .../dead-letter-jobs`) | **Spec** (PC-01) |
| [`06-metrics.md`](./06-metrics.md) | `/app/metrics` | `metrics` | Observe | Usage + charts (constrained palette) | **Revised** |
| [`08-schedules.md`](./08-schedules.md) | `/app/schedules` | `schedules` | Observe | Cron / schedule definitions | **Revised** |
| [`21-integrations.md`](./21-integrations.md) | `/app/webhooks` | `webhooks` | Manage | Webhook endpoints + notification preferences (replaces Integrations) | **Revised** |
| [`15-api-keys.md`](./15-api-keys.md) | `/app/settings/api-keys` | `api-keys` | Manage | Key create/revoke | **Revised** |
| [`12-organizations.md`](./12-organizations.md) | `/app/organizations` | `org` | Manage | Team & organization | **Revised** |
| [`14-billing.md`](./14-billing.md) | `/app/settings/billing` | `billing` | Manage | Plan / invoices | **Revised** |
| [`13-settings.md`](./13-settings.md) | `/app/settings` | `settings` | Manage | Sessions / password / preferences hub | **Revised** |

### 6.1b Cut / deferred (no backend — not in SideNav or §19)

| Doc | Former route | Reason | Status |
|-----|--------------|--------|--------|
| [`09-workflows.md`](./09-workflows.md) | `/app/workflows` | No workflow-engine MVP surface | **Cut / deferred** |
| [`11-workflow-builder.md`](./11-workflow-builder.md) | `/app/workflows/[id]/builder` | No backend | **Cut / deferred** |
| [`07-logs.md`](./07-logs.md) | `/app/logs` | No standalone logs explorer; job-detail logs remain | **Cut / deferred** |
| [`10-alerts.md`](./10-alerts.md) | `/app/alerts` | No alerts API | **Cut / deferred** |
| [`16-audit.md`](./16-audit.md) | `/app/audit` | No audit-logs API in MVP | **Cut / deferred** |
| Integrations catalog | `/app/integrations` | **Renamed → Webhooks** (`/app/webhooks`) | **Superseded** |

### 6.2 SideNav binding (dark ash, orange active)

Grouped IA. **Do not** list cut screens or coming-soon theater.

| Group | id | label | icon (Lucide via `@joborc/ui`) | Visibility |
|-------|----|-------|--------------------------------|------------|
| Operate | overview | Overview | `LayoutDashboard` | Show |
| Operate | jobs | Jobs | `ListTodo` | Show |
| Operate | queues | Queues | `Layers` | Show |
| Operate | workers | Workers | `Server` | Show |
| Operate | dead-letter | Dead letter | `Skull` / `ArchiveX` | Show |
| Observe | metrics | Metrics | `Activity` | Show |
| Observe | schedules | Schedules | `CalendarClock` | Show |
| Manage | webhooks | Webhooks | `Webhook` | Show |
| Manage | api-keys | API keys | `KeyRound` | Show (settings cluster) |
| Manage | org | Team | `Users` | Show |
| Manage | billing | Billing | `CreditCard` | Soft-gate OK |
| Manage | settings | Settings | `Settings` | Show |

**Removed from SideNav:** workflows, logs explorer, alerts, audit, integrations (use webhooks).

Active item: **brand accent block** (`#C65D2E`) + contrasting text/icon on dark SideNav (~`#111`).

---

## 7. IA sitemap (Mermaid)

```mermaid
flowchart TB
  Landing["/"]
  Login["/login"]
  Signup["/signup"]
  SelectWS["/select-workspace"]
  Landing --> Login
  Landing --> Signup
  Login --> SelectWS
  Signup --> SelectWS
  SelectWS --> Overview

  subgraph Operate["Operate"]
    Overview["/app"]
    Jobs["/app/jobs"]
    JobDetail["/app/jobs/[jobId]"]
    Queues["/app/queues"]
    QueueDetail["/app/queues/[queueName]"]
    Workers["/app/workers"]
    WorkerDetail["/app/workers/[workerId]"]
    DLQ["/app/dead-letter"]
  end

  subgraph Observe["Observe"]
    Metrics["/app/metrics"]
    Schedules["/app/schedules"]
  end

  subgraph Manage["Manage"]
    Webhooks["/app/webhooks"]
    ApiKeys["/app/settings/api-keys"]
    Org["/app/organizations"]
    Billing["/app/settings/billing"]
    Settings["/app/settings"]
  end

  Overview --> Jobs
  Overview --> Queues
  Overview --> Workers
  Overview --> DLQ
  Queues --> QueueDetail
  Jobs --> JobDetail
  Workers --> WorkerDetail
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
| Component Hierarchy | `@joborc/ui` + `features/*` + shadcn |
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
| **Layout** | Monochrome + orange page template |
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
│   │   ├── (marketing)/
│   │   │   └── page.tsx          # Landing → 17
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   └── select-workspace/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx        # AppShell + SideNav + TopBar
│   │   │   ├── page.tsx          # Overview → 01 (/app)
│   │   │   ├── queues/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [queueName]/page.tsx
│   │   │   ├── jobs/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [jobId]/page.tsx
│   │   │   ├── workers/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [workerId]/page.tsx
│   │   │   ├── dead-letter/page.tsx
│   │   │   ├── schedules/page.tsx
│   │   │   ├── metrics/page.tsx
│   │   │   ├── webhooks/page.tsx
│   │   │   ├── organizations/page.tsx
│   │   │   └── settings/
│   │   │       ├── page.tsx
│   │   │       ├── api-keys/page.tsx
│   │   │       └── billing/page.tsx
│   │   └── api/
│   │       ├── auth/[...]/route.ts
│   │       ├── proxy/[...path]/route.ts
│   │       └── events/route.ts
│   ├── features/                 # domain composites + TanStack Query
│   │   ├── overview/
│   │   ├── queues/
│   │   ├── jobs/
│   │   ├── workers/
│   │   ├── dead-letter/
│   │   ├── metrics/
│   │   ├── schedules/
│   │   ├── webhooks/
│   │   ├── organizations/
│   │   ├── settings/
│   │   ├── billing/
│   │   ├── api-keys/
│   │   └── auth/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   └── styles/
packages/
├── tokens/                       # @joborc/tokens
└── ui/                           # @joborc/ui
```

**Cut folders (do not ship):** `workflows/`, `logs/`, `alerts/`, `audit/`, `integrations/` (use `webhooks/`).

**Dependency rule:** pages compose features + `@joborc/ui` / `components/ui`; features must not invent hex or duplicate Button/Card.

---

## 10. Navigation map

| From | Action | To |
|------|--------|-----|
| Landing CTA | Sign in / Start | `/login` / `/signup` |
| Auth success | redirect | `/select-workspace` then `/app` |
| SideNav Overview | click | `/app` |
| SideNav Jobs / Queues / Workers / Dead letter | click | matching `/app/...` routes |
| Overview recent job row | activate | `/app/jobs/[jobId]` |
| Overview MetricCard Queues | click | `/app/queues` |
| Queues card/row | activate | `/app/queues/[queueName]` |
| Queue details “View jobs” | click | `/app/jobs?queue={name}` |
| Jobs row | activate | `/app/jobs/[jobId]` |
| Workers row | activate | `/app/workers/[workerId]` |
| CommandPalette | `⌘K` / `Ctrl+K` | Navigate by label (locked IA only) |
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
  code: string; // JOBORC-*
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

Status → `StatusBadge` / `JobStatusBadge` tone mapping uses P5-03 semantic tokens. Never invent a seventh status color.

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
| E2E | Landing → Auth → select-workspace → Overview → Jobs → Detail → Replay |
| A11y | axe + keyboard maps per page checklist |
| Visual | Light content + dark SideNav; dark/HC smoke |

---

## 18. Future Expansion

- Org-wide job search (Team+).  
- WebSocket upgrade only if collaborative needs appear.  
- White-label themes (Enterprise).  
- Workflows / alerts / audit / logs explorer — only when `/v1` backends ship (currently **Cut**).  
- Widget masonry customization (Growth — optional; not MVP).

---

## 19. Recommended build order (FROZEN)

Phase 12 implements screens in this order (locked IA only — cut screens omitted):

1. **Landing Page** — [`17-landing.md`](./17-landing.md)  
2. **Authentication** — [`18-authentication.md`](./18-authentication.md)  
3. **Select workspace + AppShell** — `/select-workspace` + SideNav/TopBar/PageFrame/BFF session  
4. **Dashboard (Overview)** — [`01-dashboard.md`](./01-dashboard.md) → `/app`  
5. **Queues** — [`02-queues.md`](./02-queues.md)  
6. **Queue Details** — [`19-queue-details.md`](./19-queue-details.md)  
7. **Jobs** — [`03-jobs.md`](./03-jobs.md)  
8. **Job Details** — [`04-job-details.md`](./04-job-details.md)  
9. **Dead letter** — `/app/dead-letter`  
10. **Workers** — [`05-workers.md`](./05-workers.md)  
11. **Worker Details** — [`20-worker-details.md`](./20-worker-details.md)  
12. **Schedules** — [`08-schedules.md`](./08-schedules.md)  
13. **Metrics** — [`06-metrics.md`](./06-metrics.md)  
14. **Webhooks** — [`21-integrations.md`](./21-integrations.md) → `/app/webhooks`  
15. **API Keys** — [`15-api-keys.md`](./15-api-keys.md)  
16. **Team** — [`12-organizations.md`](./12-organizations.md) → `/app/organizations`  
17. **Billing** — [`14-billing.md`](./14-billing.md)  
18. **Settings** — [`13-settings.md`](./13-settings.md) (sessions / password)  

**Not in build order (Cut / deferred):** Workflows, Workflow Builder, Logs explorer, Alerts, Audit, Integrations catalog.

Shell (AppShell, SideNav, TopBar, PageFrame, BFF session, OpenAPI client) ships with step **3** before Overview.

---

## 20. Exit criteria

### 20.1 Phase 6 redesign exit

- [ ] Docs `00`–`21` use current monochrome + orange language; cut screens marked **Cut / deferred**
- [ ] Build order frozen in §19 (locked IA only)  
- [ ] Page template mandatory on authenticated pages  
- [ ] Card policy: MetricCards/queues/webhooks OK at **none/sm** radius; jobs = tables; **no glass**  
- [ ] No new visual primitives invented  
- [ ] Replay/retry naming ADR retained  
- [ ] Review checklists on each page  

### 20.2 Relationship to other phases

| Phase | Relationship |
|-------|----------------|
| **Phase 7 SDK** | **Loose.** Screen specs do not block SDK verbs. |
| **Phase 12 prompts** | **Hard gate** for `apps/dashboard` page implementation. |
| Phase 5 | Hard prerequisite—current design-system tokens validated. |
| Phase 4 | API SoT — screens cite; do not redefine DTO fields. |

---

## 21. Component Hierarchy (index-level)

```text
AppShell
├── TopBar (72px light — project switcher, CommandPalette, user menu)
├── SideNav (280px dark — orange active item)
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
  P5[Phase 5 monochrome and orange] --> IDX[P6-00 index]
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
| ADR-P6-00-001-R | Full catalog + build order for monochrome + orange redesign |
| ADR-P6-00-002 | Project in session context; short routes |
| ADR-P6-00-003 | UI “Retry” → `POST .../replay` |
| ADR-P6-00-004 | Card policy per P5-10 (MetricCards OK; jobs = tables) |
| (inherited) ADR-DASH-001…005 | Next.js, BFF, SSE, session, presentation-only |
| (inherited) ADR-VIS-002 | Monochrome + orange supersedes Ink & Signal |

---

## 24. Review Checklist

- [ ] Purpose cites PC-01 + P2-09 + current Phase 5 design system
- [ ] Status **Revised — Redesign 2026-09-10**  
- [ ] Full screen catalog including Landing/Auth/select-workspace/dead-letter/webhooks; cut screens listed separately  
- [ ] Build order §19 frozen (18 steps; no workflows/logs/alerts/audit)  
- [ ] Page template Breadcrumb→…→Content  
- [ ] Folder structure feature-first + `@joborc/tokens` / `@joborc/ui`  
- [ ] Exit criteria Phase 7 loose vs Phase 12 hard  
- [ ] No React implementations  
- [ ] No invented primitives  
- [ ] Jobs remain tables; MetricCards/queue cards allowed at **none/sm**; no glass  

---

## 25. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Enqueue trust loop observed in dashboard |
| MVP scope | List/detail/retry/queues/workers |
| P2-09 | Next, BFF, SSE, session, folders |
| P5-C00–C03 | Component names and semantic color roles |
| P5-07–10 | Theme, responsive, a11y, layout + card policy |
| P4 QS/WR/Metrics | `/v1` contracts |
| ADR-VIS-002 | Monochrome + orange brand |

---

## 26. Stack (normative for Phase 12)

| Layer | Choice |
|-------|--------|
| Framework | **Next.js App Router** + TypeScript |
| Styling | **Tailwind CSS** + `@joborc/tokens` CSS variables |
| Primitives | **shadcn/ui** + **`@joborc/ui`** wrappers |
| Tables | **TanStack Table** |
| Server state | **TanStack Query** |
| Forms | **React Hook Form** + **Zod** |
| Charts | **Recharts** (gray + orange + success + danger) |
| Icons | **Lucide** via `@joborc/ui` registry |
| Motion | **Framer Motion** (honor reduced-motion) |
| Themes | **next-themes** |

---

## 27. Persona → screen emphasis (PC-03)

| Persona | Primary screens | Emphasis |
|---------|-----------------|----------|
| Indie hacker / solo | Landing → Auth → select-workspace → Overview empty → API key | TTFV; calm orange accents |
| Full-stack product eng | Jobs filters, Job Detail SSE, Retry | Diagnose failed jobs fast |
| Backend / platform | Queues + Queue Details, Workers, Dead letter | Concurrency, VT, stall, DLQ |
| SRE on-call | Job Detail timeline + job logs, Workers, Dead letter | Incident calm; Banner for SSE loss |
| Team lead / CTO demo | Overview MetricCards + throughput chart | Trust narrative without Grafana |

Phase 6 does **not** ship persona themes. Density + clarity serve all.

---

## 28. Anti-patterns (normative reject list)

| Anti-pattern | Why rejected |
|--------------|--------------|
| Job card grid / masonry | Violates P5-10 card policy |
| Purple/indigo SaaS gradients in shell | Violates monochrome + orange |
| Warm cream + terracotta marketing cliché | Violates monochrome + orange |
| Rainbow Recharts series | Charts constrained palette |
| Embedding API keys in localStorage | Violates ADR-DASH-004 |
| Direct Postgres from RSC | Violates API-first |
| Offset pagination `page=3` | Violates P4 cursor contract |
| Hardcoded fake metrics in production | Data rules |
| Inventing page-local Card skins | One Card primitive; radius **none/sm** only |
| **16px / large card radius** | Violates low-radius lock (P5-04) |
| **Glassmorphism / backdrop-blur / translucent panels** | Banned — border-first opaque surfaces |
| SideNav entries for cut screens (workflows, logs, alerts, audit, integrations) | No backend — do not ship coming-soon theater |
| Teal/Geist Ink & Signal leftovers | Superseded 2026-09-10 |

---

## 29. Quality bar & feel targets

Feel targets (discipline only—no IP copy): **Stripe Dashboard** data honesty, **Linear** realtime calm, **GitHub** table density, **Vercel** restraint, **Raycast** command reachability—expressed as enterprise infrastructure software under monochrome ash with scarce burnt-orange execution accents.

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
| Scope | Locked IA under `/app` (Operate / Observe / Manage); cut non-backend screens; Webhooks replaces Integrations; Dead letter + select-workspace; border-first low-radius; build order frozen |
| Prior | Ink & Signal Wave A authorize 2026-09-09 |
| Not authorized | Phase 12 code generation until redesign review green |

**End of P6-00.**
