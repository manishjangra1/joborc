---
name: Frontend Backend Alignment
overview: Wire missing identity HTTP routes, prune nav/routes with no backend, standardize Ash & Lime UI (sharper radius, no glassmorphism, `@jobinn/ui` + tokens), then revamp and fully wire every remaining dashboard page to live `/v1` APIs with zero mock/fallback data—updating frontend docs to match.
todos:
  - id: phase-0-docs-tokens
    content: "Update frontend docs + radius/tokens: cut non-backend screens; border-first low-radius; ban glassmorphism"
    status: completed
  - id: phase-1-api-routes
    content: Wire members/invitations/sessions/change-password HTTP routes in v1-router + tests
    status: completed
  - id: phase-2-foundation
    content: Expand @jobinn/ui, migrate dashboard primitives, TanStack Query, full api.ts, middleware auth, prune nav/stub routes
    status: completed
  - id: phase-3-public-shell
    content: Revamp Landing, Auth (magic-link, no OAuth), select-workspace, AppShell
    status: completed
  - id: phase-3-operate
    content: Revamp Overview, Queues(+detail), Jobs(+detail+timeline+logs), Dead-letter, Workers(+detail)
    status: completed
  - id: phase-3-observe-manage
    content: Revamp Schedules, Metrics(+exports), Webhooks, API keys(+rotate), Team, Billing, Settings(sessions/password)
    status: completed
  - id: phase-4-sweep
    content: Grep-remove mocks/hardcoded styles; responsive + smoke pass; docs match shipped IA
    status: completed
isProject: false
---

# Frontend–backend full alignment (page-by-page)

## Locked decisions

- **1A:** Remove routes/nav for surfaces with no backend (Workflows, Audit, standalone Alerts, synthetic Logs explorer, OAuth UI, Search). Do not ship coming-soon theater.
- **2A:** Wire missing HTTP routes for **members / invitations / session revoke / change-password**, then build Team + account Settings against them.
- **Visual:** Border-first Ash & Lime; **no glassmorphism**; **reduce radius** (token `radius.sm` / soft-rect controls; surfaces closer to `0–8px`—not 16px pill cards). Update docs + tokens together so code and docs stay consistent.

## Target IA (only what `/v1` supports)

```mermaid
flowchart TB
  subgraph public [Public]
    Landing["/"]
    Login["/login"]
    Signup["/signup"]
    Magic["/login magic-link"]
  end
  subgraph gate [Tenant]
    SelectWS["/select-workspace"]
  end
  subgraph operate [Operate]
    Overview["/app"]
    Jobs["/app/jobs"]
    JobDetail["/app/jobs/id"]
    Queues["/app/queues"]
    QueueDetail["/app/queues/name"]
    Workers["/app/workers"]
    WorkerDetail["/app/workers/id"]
    DLQ["/app/dead-letter"]
  end
  subgraph observe [Observe]
    Metrics["/app/metrics"]
    Schedules["/app/schedules"]
  end
  subgraph manage [Manage]
    Webhooks["/app/webhooks"]
    ApiKeys["/app/settings/api-keys"]
    Team["/app/organizations"]
    Billing["/app/settings/billing"]
    Settings["/app/settings"]
  end
  Landing --> Login --> SelectWS --> Overview
```

**Removed from product chrome:** `/app/workflows`, `/app/audit`, `/app/alerts`, `/app/logs`, `/app/integrations` (replaced by `/app/webhooks`), Social OAuth buttons, `/app/docs` links (or point to external docs only if already real).

**Internal-only backend (no dashboard page):** storage admin, Stripe webhook ingress, worker claim/heartbeat/complete/fail (SDK/worker).

---

## Phase 0 — Docs + design system lock

Update before / in parallel with foundation code:

- [`docs/05-frontend/pages/00-index.md`](docs/05-frontend/pages/00-index.md): revise screen catalog + §19 build order to match Target IA; mark Workflows/Audit/Alerts/Logs-explorer as **cut** (no backend).
- [`docs/05-frontend/design-system/04-spacing-radius-shadow.md`](docs/05-frontend/design-system/04-spacing-radius-shadow.md), [`10-layout-system.md`](docs/05-frontend/design-system/10-layout-system.md), [`11-redesign-ash-lime.md`](docs/05-frontend/design-system/11-redesign-ash-lime.md), [`README.md`](docs/05-frontend/README.md): replace “16px cards / glass” language with **border-first, low-radius** rules; ban backdrop-blur / translucent panels.
- Per-page specs (`01`–`21`): rewrite API binding sections to cite real `/v1` only; delete or archive cut pages; rename Integrations → Webhooks; add Dead Letter + Account sessions.
- Tokens: tighten [`packages/tokens/src/primitives/radius.ts`](packages/tokens/src/primitives/radius.ts) semantic mapping (e.g. card/surface → `none`/`sm`; controls → `sm`/`md`; reserve `full` for true pills only).

---

## Phase 1 — Backend route completion (2A)

In [`apps/api/src/routes/v1-router.ts`](apps/api/src/routes/v1-router.ts) (controllers already exist):

| Method | Path | Controller |
|--------|------|------------|
| GET | `/v1/organizations/{orgId}/members` | `MembersController.list` |
| PATCH | `/v1/organizations/{orgId}/members/{userId}` | `changeRole` |
| DELETE | `/v1/organizations/{orgId}/members/{userId}` | `remove` |
| POST | `/v1/organizations/{orgId}/transfer-ownership` | `transferOwnership` |
| POST/GET | `/v1/organizations/{orgId}/invitations` | invite / list |
| DELETE | `/v1/organizations/{orgId}/invitations/{id}` | revoke |
| POST | `/v1/invitations/accept` | accept |
| GET | `/v1/auth/sessions` | already partially routed — verify |
| DELETE | `/v1/auth/sessions/{sessionId}` | `revokeSession` |
| POST | `/v1/auth/sessions/revoke-all` | `revokeAllSessions` |
| POST | `/v1/auth/change-password` | `changePassword` |

Match paths to [`docs/04-backend/organizations/api.md`](docs/04-backend/organizations/api.md) / auth docs if present. Add thin API tests alongside existing controller coverage. **No new domain logic**—route wiring only.

---

## Phase 2 — Frontend foundation (once, then every page uses it)

**Packages / shared UI**

- Expand [`packages/ui`](packages/ui) to the primitives pages need: `Button`, `Badge`, `Card`, `PageHeader`, `EmptyState`, `Skeleton`, `StatusBadge`, plus `Input`, `Table`, `Tabs`, `Select`/`Dropdown`, `Modal`/`Dialog`, `PageFrame` (Breadcrumb → Title → Description → Actions → Filters → Content), `MetricCard`.
- Migrate `apps/dashboard` off local one-off skins in [`apps/dashboard/src/components/ui`](apps/dashboard/src/components/ui); re-export from `@jobinn/ui` or delete duplicates. Keep app-only pieces (Logo, ThemeToggle, NoOrganizationState) if they are product-specific.
- Install/wire **TanStack Query** in dashboard (docs normative; currently missing). Feature hooks own fetching—never inside `@jobinn/ui`.

**API client** — expand [`apps/dashboard/src/lib/api.ts`](apps/dashboard/src/lib/api.ts) to cover every public dashboard endpoint (typed, no silent defaults inventing empty arrays as “success”):

- Auth: magic-link request/redeem, sessions, revoke, change-password  
- Members / invitations  
- Jobs: timeline, logs; DLQ list  
- Queues: create/get where exposed  
- Schedules: create, get, patch, runs  
- Billing: catalog, plan-change, spend-limit, usage, preview, invoices  
- Notifications: prefs, webhook CRUD, rotate-secret, deliveries, replay  
- Metrics: org + project usage, exports CRUD/get  
- API keys: rotate  

**Hard rules in code**

- No mock datasets, no fabricated overview “deployments/apiUsage”, no client-invented alerts.
- Empty / error / loading via shared components only—**never** fake rows.
- No hardcoded hex/spacing/radius; token classes only.
- [`apps/dashboard/src/middleware.ts`](apps/dashboard/src/middleware.ts): gate `/app/*` + `/select-workspace` on session cookie; redirect unauthenticated users to `/login`.
- Prune [`apps/dashboard/src/config/navigation.ts`](apps/dashboard/src/config/navigation.ts) to Target IA; delete stub page files for cut routes.
- BFF [`apps/dashboard/src/app/api/proxy/[...path]/route.ts`](apps/dashboard/src/app/api/proxy/[...path]/route.ts): keep blocking `internal/` + Stripe ingress; allow all session-auth `/v1` paths the UI needs.

---

## Phase 3 — Page-by-page revamp (build order)

Each page: **delete hardcoded UI → compose PageFrame + `@jobinn/ui` → wire Query hooks → loading/empty/error → responsive shell**. No page advances until previous is API-honest.

| # | Route | Wire to | Key work |
|---|-------|---------|----------|
| 1 | `/` Landing | Static + CTAs only | Tokenize layout; remove claims that require fake metrics; fix broken `/app/docs` links |
| 2 | `/login`, `/signup` | auth login/signup + magic-link | Remove OAuth/`SocialLogin`; magic-link flow; real Problem+JSON errors |
| 3 | `/select-workspace` | orgs + projects | Already live—standardize layout; no fallback tenant inventing |
| 4 | Shell | nav + topbar | Org/project switcher, logout, theme; drop dead search-as-feature |
| 5 | `/app` Overview | jobs, queues, workers, schedules, metrics usage | Only real aggregates; remove synthetic workflow/deployment/apiUsage/alert theater |
| 6 | `/app/queues` | queues list | Cards/table per policy; create if API allows |
| 7 | `/app/queues/[queueName]` | get/patch + jobs filtered by queue | Pause/resume; job table |
| 8 | `/app/jobs` | jobs list | TanStack Table; status filters; cursor if API returns it |
| 9 | `/app/jobs/[jobId]` | get, cancel, replay, **timeline**, **logs** | Real attempt timeline + log refs; Retry label → `replay` |
| 10 | `/app/dead-letter` | `GET .../dead-letter-jobs` | New Operate page; replay/cancel where API supports |
| 11 | `/app/workers` | workers list | Table only |
| 12 | `/app/workers/[workerId]` | list → select by id (no get-by-id API) | Honest empty if missing; no fake worker fields |
| 13 | `/app/schedules` | list/create/patch/pause/resume/runs | Full CRUD + runs panel; remove create no-ops |
| 14 | `/app/metrics` | usage + exports | Chart from API series only; exports list/start/get |
| 15 | `/app/webhooks` | notification prefs + webhook endpoints + deliveries | Replaces Integrations; rotate secret + delivery replay |
| 16 | `/app/settings/api-keys` | list/create/revoke/**rotate** | Show plaintext once on create/rotate |
| 17 | `/app/organizations` | members, invitations, projects | Invite/revoke/role/remove/transfer; projects modals stay API-backed |
| 18 | `/app/settings/billing` | subscription, catalog, plan-change, spend-limit, usage, preview, invoices | Full billing surface; empty invoices if API returns `[]` (honest stub) |
| 19 | `/app/settings` | hub + account | Change password; sessions list/revoke/revoke-all; theme; links to keys/billing/team |

**Landing/auth marketing components:** restyle to same tokens (no glass cards, no oversized radius); keep motion restrained per motion docs.

---

## Phase 4 — Sweep + consistency gate

- Grep dashboard for: `mock`, `fake`, `fallback`, hardcoded `#`, `backdrop-blur`, `rounded-2xl`/`rounded-3xl`, `Math.random`, fabricated arrays.
- Ensure every nav href resolves; no orphan components.
- Responsive: sidebar collapse / PageFrame stacking per [`docs/05-frontend/design-system/08-responsive-rules.md`](docs/05-frontend/design-system/08-responsive-rules.md).
- Smoke: auth → workspace → each Operate/Observe/Manage page against running API (session cookie via BFF).

---

## Explicit non-goals (this effort)

- Implementing Search, Secrets, Workflow engine, Audit log backends.
- Storage admin UI.
- Real-time SSE if not already exposed (prefer poll via TanStack Query until SSE BFF exists; do not fake live streams).
- Redesigning `@jobinn/cli` / SDK.

---

## Success criteria

- Every **routed** public `/v1` dashboard-relevant feature has a page or clear section wired to it.
- No dashboard route exists without a backend.
- Zero mock/fallback data paths in `apps/dashboard`.
- UI comes from `@jobinn/ui` + tokens; pages share PageFrame; radius/glass rules match updated docs.
- Members, invitations, sessions, change-password work end-to-end after route wiring.
