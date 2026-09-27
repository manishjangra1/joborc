# JobOrc — Complete Project Briefing for Admin Panel Master Plan

> **Audience:** ChatGPT / planning agent creating a master plan to implement the **complete admin panel** (org operator dashboard) with full frontend + backend functionality.  
> **Constraint:** Follow the **same design patterns, IA, visual system, and API-first architecture** as the existing `apps/dashboard`.  
> **Generated from codebase + internal docs** (as of 2026-09-27). Treat this as the single briefing source of truth for planning.

---

## 0. What you must produce

Create a **master implementation plan** for finishing / hardening the JobOrc **Admin Panel** (= the authenticated operator UI under `/app/*` in `apps/dashboard`, backed by public `/v1` APIs in `apps/api`).

The plan must:

1. Respect existing architecture (no second control plane, no privileged shadow admin API for the browser).
2. Follow **Ash & Lime** design system and current dashboard UI patterns (shell, tables, master-detail panels, MetricStrip, BFF proxy, TanStack Query, tenant context).
3. Cover **frontend + backend** gaps end-to-end (routes, use-cases, controllers, migrations if needed, dashboard pages/features, tests).
4. Prefer extending existing files/patterns over inventing parallel stacks.
5. Sequence work by dependency (domain → application → infra → API → dashboard feature).

**Out of scope unless explicitly requested later:**

- Building a separate *platform super-admin* console for JobOrc employees (operator token `/v1/internal/storage` exists but is **blocked** from the dashboard BFF on purpose).
- Native mobile apps.
- Workflow builder / audit explorer (deferred in product docs).

---

## 1. Product overview

**JobOrc** = developer-first background job platform.

North-star DX:

```ts
await joborc.jobs.enqueue('email.send', { to: 'user@example.com' });
```

JobOrc schedules, retries, observes, and scales. Developers enqueue via **SDK / CLI / REST**; operators observe and manage via the **Dashboard Admin Panel**.

### Two planes

| Plane | Responsibility |
|-------|----------------|
| **Control plane** | Identity, orgs/projects, RBAC, API keys, billing, webhooks, metrics, dashboard |
| **Data plane** | Enqueue, queues, leases, workers, retries, DLQ, schedules, payload storage |

### Clients

| Client | Path | Role |
|--------|------|------|
| Dashboard | `apps/dashboard` (:3000) | Human session UI (admin/operator panel) |
| API | `apps/api` (:8080) | Public `/v1` REST + Problem+JSON |
| Worker | `apps/worker` | Platform loops: reclaim, schedules, outbox, metrics, orphan GC |
| SDK | `packages/sdk` (`@joborc/sdk`) | Enqueue + customer worker runtime |
| CLI | `apps/cli` | Developer ops CLI |

---

## 2. Monorepo layout

**Tooling:** pnpm workspaces + Turborepo + TypeScript.

```text
JobOrc/
├── apps/
│   ├── api/          # REST /v1, composition root, controllers
│   ├── worker/       # Platform background runners
│   ├── dashboard/    # Next.js App Router admin UI
│   └── cli/
├── packages/
│   ├── domain-*/           # Pure domain (no frameworks)
│   ├── application-*/      # Use cases + ports
│   ├── infra-*/            # Adapters (Postgres, Redis, S3, Paddle, email, HTTP)
│   ├── contracts-*/        # DTOs / Zod / shared types
│   ├── db-migrations/      # Single Postgres migration clock
│   ├── sdk/
│   ├── tokens/             # @joborc/tokens (Ash & Lime)
│   ├── ui/                 # @joborc/ui primitives
│   ├── config/
│   └── testing/
├── docs/                   # Internal engineering specs (this file lives here)
├── user-docs/              # Public integration docs
└── infra/                  # Compose, k8s, observability
```

### Clean Architecture dependency law (binding)

```text
domain-*  ←  application-*  ←  infra-*  ←  apps/*
```

- `domain-*` must not import application/infra/apps/sdk/ui/frameworks.
- `application-*` must not import concrete infra packages.
- Cross-domain collaboration via contracts/events — not shared writeable tables.
- Composition roots only in `apps/*`.
- Dashboard must **not** import `domain-*` or `apps/api` packages; talk only via `/v1` (through BFF).

Enforcement: `pnpm test:boundary` (`scripts/check-boundaries.js`).

---

## 3. What “Admin Panel” means here

In JobOrc docs and code, the **Admin Panel** is the **authenticated dashboard** used by org owners/members to operate a tenant:

| Nav section | Routes (live) | Purpose |
|-------------|---------------|---------|
| **Operate** | `/app`, `/app/jobs`, `/app/queues`, `/app/workers`, `/app/dead-letter` | Day-to-day job ops |
| **Observe** | `/app/metrics`, `/app/schedules` | Usage + cron |
| **Manage** | `/app/webhooks`, `/app/settings/api-keys`, `/app/organizations`, `/app/billing`, `/app/settings` | Team, keys, billing, prefs |

Navigation source of truth: `apps/dashboard/src/config/navigation.ts`.

This is **not** a God-mode platform admin. Browser never reaches `/v1/internal/*` (BFF blocks `internal/` and billing webhook ingress).

---

## 4. Design system — Ash & Lime (must follow)

**ADR-VIS-002.** Supersedes older “Ink & Signal” (teal/Geist). Do not reintroduce teal-as-brand or glassmorphism.

| Layer | Choice |
|-------|--------|
| Neutrals | Cool ash / graphite monochrome |
| Brand accent | Neon lime `#D9FF3F` — **only via tokens** (`--brand` / semantic classes like `text-brand`, `bg-brand`) |
| Typography | Inter (UI) + JetBrains Mono (IDs, metrics, code) |
| Radius | Border-first, low-radius: cards `none`/`sm` (0–4px); controls 4–8px |
| Ban | Glassmorphism, backdrop-blur, purple SaaS gradients, hardcoded hex in features |
| Themes | Light default; dark + HC via `next-themes` / `data-theme` |
| Feel targets | Stripe Dashboard · Linear · GitHub · Vercel · Supabase (discipline, not IP copy) |

### Stack

| Layer | Package / lib |
|-------|----------------|
| Tokens | `@joborc/tokens` |
| Shared UI | `@joborc/ui` |
| Local shadcn copies | `apps/dashboard/src/components/ui/*` |
| Styling | Tailwind → CSS vars (`bg-bg`, `text-fg`, `border-border`, `bg-surface`, …) |
| Server state | TanStack Query |
| Tables | TanStack Table (where used) + local `Table` primitives |
| Forms | React Hook Form + Zod |
| Charts | Recharts (constrained palette) |
| Icons | Lucide |
| Motion | Framer Motion (honor `prefers-reduced-motion`) |

### Collection rules (binding UX)

| Surface | Pattern |
|---------|---------|
| Jobs / DLQ / workers lists | **Tables**, never card grids |
| Metrics, queue tiles, webhooks, settings | **Cards / MetricStrip / MetricCard** allowed |
| Detail UX | Prefer **right-side master-detail panel** (slide-in) over separate full page when already used (Jobs, Queues, Schedules, DLQ, API keys, Webhooks) |
| Empty | `EmptyState` + primary CTA |
| Errors | Inline danger banner + Retry; Problem+JSON `detail` |

---

## 5. Dashboard architecture patterns (copy these exactly)

### 5.1 Framework & routing

- **Next.js 15 App Router** in `apps/dashboard`.
- Route groups:
  - `(marketing)/` — public landing/docs
  - `(auth)/` — login, signup, forgot/reset password, magic-link
  - `app/` — authenticated shell (`/app/...`)
  - `select-workspace/` — org/project gate
  - `invitations/accept/`
  - `api/proxy/[...path]` — thin BFF

### 5.2 Auth (browser)

- HttpOnly cookie: `joborc_session`
- Middleware (`apps/dashboard/src/middleware.ts`) gates `/app`, `/select-workspace`, invite accept; redirects authed users away from auth pages to `/select-workspace`.
- **Never** store API keys in localStorage for browsing.
- API keys: create → **show plaintext once** → discard from UI memory.

### 5.3 Thin BFF (ADR-DASH-002)

File: `apps/dashboard/src/app/api/proxy/[...path]/route.ts`

```text
Browser  --(cookie)-->  /api/proxy/*  --(Bearer session / cookie)-->  apps/api /v1/*
```

Rules:

- Forwards session cookie / Authorization, `x-organization-id`, `x-project-id`, `Idempotency-Key`.
- Blocks `internal/` and `webhooks/` (Paddle/Stripe ingress) from browser.
- No domain logic in BFF (no retry math, no entitlement invention).
- Client helper: `apps/dashboard/src/lib/api.ts` → `apiFetch` → `/api/proxy/...`.

### 5.4 Tenant context

`TenantProvider` (`apps/dashboard/src/components/providers/tenant-provider.tsx`):

- Loads `auth/me` + orgs + projects.
- Persists `joborc_active_org` / `joborc_active_project` in localStorage.
- Pages use `useTenant()` → `activeOrg` / `activeProject`.
- If no org → `NoOrganizationState`; if no project → `SelectProjectState`.
- **Every project-scoped query key includes `orgId` and `projectId`.**

### 5.5 Page composition pattern (canonical)

Reference implementations:

- Overview: `apps/dashboard/src/app/app/page.tsx` + `features/overview/`
- Jobs: `apps/dashboard/src/app/app/jobs/page.tsx` + `features/jobs/`

Canonical page shape:

1. `'use client'` page under `app/app/.../page.tsx`
2. `useTenant()` → gate loading / no-org / no-project
3. `useQuery` / `useMutation` with keys `['resource', orgId, projectId, filters]`
4. Map API DTOs via `apps/dashboard/src/lib/mappers.ts` → `apps/dashboard/src/types/models.ts`
5. Header: title from `config/*.ts` copy + Refresh + primary action
6. Optional filter toolbar in bordered `bg-surface` strip
7. Content: bordered table surface **or** MetricStrip + panels
8. Optional right **detail panel** (Framer Motion width animation)
9. Dialogs for create/edit
10. Copy/labels from `apps/dashboard/src/config/` — avoid hardcoded product strings scattered in JSX

### 5.6 Shell chrome

- `AppShell` = `SideNav` + `TopBar` + main max-width container
- Nav sections: Operate / Observe / Manage (`NAV_SECTIONS`)
- Top bar: org/project switcher, theme, user menu

### 5.7 Data rules

- **No mock/fallback production data** in `api.ts` (comment explicitly says so).
- Metrics and KPIs must come from API — never hardcode fake numbers.
- UI label **Retry** → API `POST .../jobs/{jobId}/replay` (not `/retry`).
- Errors: `ApiError` + RFC7807 Problem+JSON (`type`, `title`, `status`, `detail`).

### 5.8 Realtime

Architecture docs select **SSE** (ADR-DASH-003) with BFF proxy preferred.  
**Current codebase status:** job list/detail rely primarily on TanStack Query refetch / intervals (e.g. DLQ `refetchInterval: 5000`). SSE proxy is a known gap to plan if “live” UX is required.

---

## 6. Current dashboard feature inventory

### Implemented route → feature map

| Route | Feature folder | Key capabilities |
|-------|----------------|------------------|
| `/app` | `features/overview` | MetricStrip, recent jobs table, queues/workers/schedules snapshot |
| `/app/jobs` | `features/jobs` | Filters, enqueue dialog, table, cancel/replay, detail panel (timeline/logs) |
| `/app/queues` | `features/queues` | List, create, pause/resume, detail panel |
| `/app/workers` | `features/workers` | Presence table + `[workerId]` detail page |
| `/app/dead-letter` | `features/dead-letter` | DLQ list, detail, replay/cancel, replay-all |
| `/app/metrics` | `features/metrics` | Usage overview / charts |
| `/app/schedules` | `features/schedules` | CRUD-ish, pause/resume, runs, detail panel |
| `/app/webhooks` | `features/webhooks` | Endpoints, secrets show-once, deliveries, replay, notification prefs |
| `/app/settings/api-keys` | `features/api-keys` | Create/list/revoke/rotate, show-once secret |
| `/app/organizations` | `features/team` | Members, invitations, projects, ownership transfer, edit org |
| `/app/billing` (+ settings/billing) | `features/billing` | Subscription, usage, spend limit, Paddle checkout/portal, invoices |
| `/app/settings` | `features/settings` | Profile, sessions, password, TOTP, appearance, developer |

### Auth surfaces

Login / signup / magic link / forgot-reset password / OAuth (GitHub, Google, Microsoft via BFF) / invite accept / select-workspace.

### Local UI primitives (examples)

`button`, `table`, `badge`, `status-badge`, `metric-strip`, `metric-card`, `empty-state`, `skeleton`, `drawer`, `select`, `tabs`, `page-header`, `section-container`, `no-organization-state`, `select-project-state`.

---

## 7. Backend architecture (for admin panel APIs)

### 7.1 API app structure

```text
apps/api/src/
├── main.ts
├── composition-root.ts          # DI wiring
├── routes/v1-router.ts          # All /v1 routing (~1288 lines)
├── middleware/
│   ├── session.middleware.ts
│   ├── authenticate-api-key.middleware.ts
│   ├── session-cookie.ts
│   ├── rate-limit.middleware.ts
│   └── error-handler.middleware.ts   # Problem+JSON
└── control/
    ├── auth/
    ├── organizations/   # orgs, projects, members, invitations
    ├── api-keys/
    ├── jobs/            # jobs, queues, dead-letter
    ├── worker/
    ├── schedules/
    ├── billing/
    ├── notifications/
    ├── metrics/
    └── storage/         # storage-admin (operator token only)
```

### 7.2 Auth principals

Router resolves (in order):

1. API key Bearer `jk_live_` / `jk_test_`
2. Session Bearer `jsess_...`
3. Cookie `joborc_session=...`

Human dashboard uses session. SDK/worker uses API keys.

### 7.3 RBAC (current MVP)

From `packages/domain-identity/src/role.ts`:

| Role | Notable permissions |
|------|---------------------|
| `owner` | `org:admin`, `org:delete`, `members:manage`, `projects:manage`, `keys:manage`, jobs/queues/schedules write-ish set |
| `member` | jobs enqueue/read/cancel/retry, queues:read, workers:run, schedules:read |

AuthZ via `AuthzPolicyEngine` (`packages/application-identity`). Controllers call `requirePermission` — **do not put RBAC math in React**.

Enterprise docs describe richer roles (Org Admin, Billing, Auditor, Project Admin, Viewer) — **not fully implemented in code yet**. Master plan may include RBAC expansion if admin panel needs it; otherwise stay compatible with `owner` | `member`.

### 7.4 Tenancy

- Shared Postgres; row-level `organization_id` + `project_id`.
- Dashboard sends `x-organization-id` + `x-project-id`.
- Nested paths preferred by dashboard client:

```text
/v1/organizations/{orgId}/projects/{projectId}/jobs
/v1/organizations/{orgId}/projects/{projectId}/queues
...
```

Also supported: `/v1/projects/{projectId}/...` with org header.

### 7.5 Public API surface used by admin panel

**Auth**

- `POST /v1/auth/signup|login|logout-ish`
- `GET /v1/auth/me`
- Magic link, password forgot/reset, email verify, TOTP enroll/confirm/disable/verify-login
- `GET/POST /v1/auth/sessions*`
- OAuth session mint

**Organizations / team**

- CRUD orgs; list/create/update/delete projects
- Members list/change role/remove; transfer ownership
- Invitations list/create/revoke; `POST /v1/invitations/accept`

**Project data plane (admin-relevant)**

- Jobs: list, get, enqueue, cancel, replay, timeline, logs
- Queues: list, get, create, patch (pause/resume)
- Dead letter: list
- Workers: list (presence)
- Schedules: CRUD-ish, pause/resume, runs
- API keys: list, create, revoke, rotate
- Metrics usage (project + org); exports

**Org manage**

- Billing: subscription, plan-change, checkout, portal, spend-limit, usage, preview, invoices
- Public `GET /v1/pricing/catalog`
- Webhook endpoints CRUD, rotate-secret, deliveries, delivery replay
- Notification preferences GET/PUT

**Internal (NOT for dashboard UI)**

- `/v1/internal/storage/*` — requires `JOBORC_OPERATOR_TOKEN`
- `/v1/webhooks/paddle` (and stripe aliases) — signature verified ingress
- Worker hot path: `POST .../worker/claim|heartbeat|complete|fail` — SDK only

Typed dashboard client covering most of the above: `apps/dashboard/src/lib/api.ts` (~687 lines).

### 7.6 Application / domain packages (extend here for new admin backends)

| Context | domain | application | infra (examples) |
|---------|--------|-------------|------------------|
| Identity | `domain-identity` | `application-identity` | `infra-identity-auth` |
| Jobs/queues/DLQ | `domain-jobs`, `domain-queues` | `application-jobs`, `application-queues` | `infra-jobs-postgres`, `infra-jobs-redis` |
| Workers | `domain-workers` | `application-workers` | (via jobs infra) |
| Schedules | `domain-schedules` | `application-schedules` | `infra-schedules-postgres` |
| Storage | `domain-storage` | `application-storage` | `infra-storage-s3`, `infra-storage-minio` |
| Billing | `domain-billing` | `application-billing` | `infra-billing-paddle`, `infra-billing-postgres` (+ stripe package exists) |
| Notifications | `domain-notifications` | `application-notifications` | `infra-notifications-http`, `email`, `postgres` |
| Metrics | `domain-metrics` | `application-metrics` | `infra-metrics-postgres` |

---

## 8. Persistence

### Migrations (`packages/db-migrations/migrations`)

1. `1736450000000_init_extensions_and_schemas.js`
2. `1736450001000_identity_tables.js`
3. `1736450002000_jobs_tables.js`
4. `1736450003000_jobs_indexes.js`
5. `1736450004000_schedules_tables.js`
6. `1736450005000_billing_notifications_metrics_tables.js`
7. `1736450006000_identity_magic_links_and_invitation_cols.js`
8. `1736450007000_paddle_auth_storage_foundations.js`
9. `1736450008000_align_launch_plan_catalog.js`
10. `1736450009000_password_reset_tokens.js`

### Storage strategy

| Store | Role |
|-------|------|
| **PostgreSQL 16+** | System of record (identity, jobs, attempts, outbox, billing, schedules, …) |
| **Redis 7+** | Hot queues, leases, rate limits — **not** durable SoR |
| **S3 / MinIO** | Large payloads / logs blobs |

Transactional **outbox** for cross-context events / webhooks.

---

## 9. Local bring-up (for implementers)

```bash
cp .env.example .env
docker compose up -d --build
pnpm install
pnpm --filter @joborc/db-migrations migrate:up
# API :8080  ·  Dashboard :3000
curl -sf http://localhost:8080/healthz
```

Key env (see `.env.example`): `APP_BASE_URL`, `NEXT_PUBLIC_API_URL`, Postgres/Redis/MinIO, `API_KEY_PEPPER`, `SESSION_SECRET`, `JOBORC_OPERATOR_TOKEN`, SMTP, OAuth client IDs, Paddle keys.

---

## 10. Known gaps / planning focus areas

Use these as candidate workstreams in the master plan (verify against latest code before estimating):

1. **SSE live updates** — documented (ADR-DASH-003) but not fully wired; jobs/DLQ use polling/refetch.
2. **Enterprise RBAC** — docs specify richer roles; code is `owner` | `member` only.
3. **Audit log UI** — enterprise docs; not in dashboard nav.
4. **Workflows / alerts / logs explorer** — explicitly deferred in frontend gate.
5. **Platform operator console** — storage orphan admin exists only as internal API; intentionally blocked from BFF — do **not** expose in customer admin panel without a separate ADR.
6. **API ↔ UI contract drift** — always align OpenAPI/controllers with `lib/api.ts` + mappers; prefer fixing backend or client together.
7. **Billing** — Paddle checkout/portal expected; plan-change for free downgrades; paid upgrades must use checkout (comments in `billingApi`).
8. **A11y / density / command palette** — called out in design docs as polish.
9. **Tests** — dashboard has light unit tests; API has package tests; plan should include API controller tests + Playwright journeys for critical admin flows.

---

## 11. Mandatory implementation rules for the master plan

When proposing phases/tickets, enforce:

1. **API-first:** UI only calls public `/v1` via `/api/proxy`. No direct DB from Next.
2. **No business logic in React** beyond view-models, UX validation, optimistic UI reconcile.
3. **Hexagonal changes:** new capability = domain rules → application use case → infra adapter → controller route → dashboard `api.ts` + feature + page.
4. **Copy Ash & Lime:** tokens only; border-first; tables for collections; master-detail panels where established.
5. **Tenant on every call:** org + project headers/path; query keys include tenant ids.
6. **Secrets show-once:** API keys and webhook secrets never persisted in browser storage.
7. **Idempotency:** enqueue and billing plan-change require `Idempotency-Key`.
8. **Errors:** Problem+JSON; surface `detail` to users.
9. **Config over hardcoding:** routes/labels in `apps/dashboard/src/config/*`.
10. **Docs before inventing:** prefer `docs/05-frontend/pages/*` and `docs/04-backend/*` over greenfield UX.
11. **Do not invent privileged shadow admin APIs** for the customer dashboard.
12. **UI Retry → `/replay`**.

---

## 12. Recommended page / feature pattern checklist (for each new admin screen)

- [ ] Route under `apps/dashboard/src/app/app/.../page.tsx`
- [ ] Feature module under `apps/dashboard/src/features/<name>/`
- [ ] Nav entry in `config/navigation.ts` (only if API is live)
- [ ] Copy in `config/*.ts`
- [ ] Models in `types/models.ts` + mappers in `lib/mappers.ts`
- [ ] API methods in `lib/api.ts`
- [ ] Backend: controller method + `v1-router.ts` route + application use case + tests
- [ ] Loading skeletons, empty state, error+retry
- [ ] Tenant gates (`NoOrganizationState` / `SelectProjectState`)
- [ ] Query invalidation after mutations
- [ ] AuthZ permissions checked server-side
- [ ] Match visual density of Jobs / Queues pages (compact headers, mono filter controls, bordered surfaces)

---

## 13. Canonical code references (read these first)

| Concern | Path |
|---------|------|
| Nav IA | `apps/dashboard/src/config/navigation.ts` |
| Shell | `apps/dashboard/src/components/layout/app-shell.tsx` |
| Tenant | `apps/dashboard/src/components/providers/tenant-provider.tsx` |
| API client | `apps/dashboard/src/lib/api.ts` |
| BFF proxy | `apps/dashboard/src/app/api/proxy/[...path]/route.ts` |
| Middleware | `apps/dashboard/src/middleware.ts` |
| Jobs page pattern | `apps/dashboard/src/app/app/jobs/page.tsx` |
| Overview pattern | `apps/dashboard/src/app/app/page.tsx` |
| V1 router | `apps/api/src/routes/v1-router.ts` |
| Composition root | `apps/api/src/composition-root.ts` |
| Roles | `packages/domain-identity/src/role.ts` |
| Dashboard architecture ADR | `docs/02-architecture/09-dashboard-architecture.md` |
| Frontend gate | `docs/05-frontend/README.md` |
| Ash & Lime | `docs/05-frontend/design-system/11-redesign-ash-lime.md` |
| System architecture | `docs/ARCHITECTURE.md` |
| Dependency rules | `docs/01-engineering/05-dependency-rules.md` |
| Security / AuthZ | `docs/01-engineering/10-security-standards.md` |

---

## 14. Prompt instructions for ChatGPT (paste with this doc)

```text
You are a principal engineer planning JobOrc’s complete Admin Panel.

Using ONLY the briefing document provided:

1. Produce a MASTER PLAN with:
   - Current-state assessment (what already works)
   - Gap analysis (frontend + backend)
   - Phased roadmap (P0 → P3) with dependencies
   - Per-phase work packages: files to touch, APIs, UI screens, acceptance criteria
   - Testing strategy (unit/integration/e2e)
   - Risks & non-goals

2. Every UI proposal MUST follow existing dashboard patterns:
   Ash & Lime tokens, AppShell, TenantProvider, BFF /api/proxy,
   TanStack Query, master-detail panels, tables for job-like collections,
   config-driven copy, no domain logic in React.

3. Every backend proposal MUST follow hexagonal layers and public /v1 only
   for the customer admin panel.

4. Do NOT propose a separate privileged browser admin API.
5. Do NOT redesign the visual system.
6. Prefer completing/hardening existing /app routes and APIs over new products.
7. Call out where enterprise docs exceed current owner/member RBAC and propose
   a minimal path.

Output format:
- Executive summary (≤10 lines)
- Architecture constraints (bullet list)
- Gap matrix (Feature | Backend | Frontend | Priority)
- Phased plan with checklists
- Definition of Done for “complete admin panel”
```

---

## 15. Definition of Done (suggested for the plan)

The Admin Panel is “complete” when:

1. All nav items in `APP_NAV` work end-to-end against live `/v1` with real tenant data (no mocks).
2. Critical operator journeys pass E2E: signup → workspace → enqueue/observe job → retry/replay → DLQ redrive → create API key → invite member → webhook endpoint → billing portal/checkout path.
3. AuthZ enforced server-side; UI hides/disables forbidden actions on 403.
4. Visual consistency with Jobs/Queues Ash & Lime patterns.
5. Secrets never re-shown after create/rotate.
6. Boundary lint + API tests + key dashboard journeys green.
7. No internal/operator routes exposed through the BFF.

---

## 16. Quick glossary

| Term | Meaning |
|------|---------|
| PC-01 | North-star enqueue DX |
| PC-07 | Tenant isolation |
| Replay | Server retry/redrive of a job (UI: Retry) |
| DLQ | Dead-letter queue / dead-letter jobs |
| BFF | Next.js route handlers proxying `/v1` |
| Outbox | Transactional event publication pattern |
| Ash & Lime | Current design system |
| Owner / Member | Current MVP org roles |

---

**End of briefing.** Use this document as the sole planning input unless deeper file reads are needed for a specific work package.
