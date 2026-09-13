# P2-09 — Dashboard Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P2-09` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | **Revised — Redesign 2026-09-10** (architecture ADRs hold; visual consumption → Ash & Lime) |
| **Owner** | Principal Software Architect (+ Principal Frontend collaborator) |
| **Last updated** | 2026-09-10 |
| **Depends on** | [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-01, PC-03, PC-07**, [`../05-frontend/README.md`](../05-frontend/README.md) (`JOBORC-P5-GATE`) |
| **Blocks** | Phase 5 design-system consumption mapping, Phase 6 screen specs, Phase 12 dashboard scaffold |
| **Related** | P2-05 API Gateway, P2-10 SDK (not used for browser secrets), P2-13 Metrics; redesign note [`../05-frontend/design-system/11-redesign-ash-lime.md`](../05-frontend/design-system/11-redesign-ash-lime.md) |
| **Quality bar** | Stripe Dashboard · Linear · GitHub · Vercel · Supabase (discipline) · zero domain logic in UI |
| **UI redesign** | **2026-09-10 Ash & Lime supersedes prior Ink & Signal references** in this document and downstream frontend docs |

---

## 1. Purpose

This document specifies the **JobOrc Dashboard** architecture: a web application that lets developers **observe and operate** jobs created via **PC-01** `await jobs.enqueue(...)`, without becoming a second control plane.

Binding rules:

1. Dashboard talks **only** to **public versioned APIs** (`/v1/...`) and an **optional thin BFF**.  
2. **No business logic** in the UI beyond presentation, form validation UX, and view-model mapping.  
3. **Realtime** job updates use a chosen transport (**SSE selected**).  
4. **Browser auth** uses **sessions** (not long-lived API keys in JS).  
5. **Design system** consumption from Phase 5: **Ash & Lime** tokens via `@joborc/tokens` + Tailwind + shadcn/ui + `@joborc/ui` — **not** Ink & Signal.  
6. Folder mapping under `apps/dashboard` per Phase 1 / §6 (feature-first + `components/ui`).  
7. **Docs before code** — redesign docs are SoT before Phase 12 reimplementation ([`JOBORC-P5-GATE`](../05-frontend/README.md)).

**UI redesign note (2026-09-10):** Any historical wording that implied Ink & Signal (cool slate + electric teal + Geist/IBM Plex) is **superseded**. Visual consumption follows **ADR-VIS-002 Ash & Lime** ([`JOBORC-P5-00`](../05-frontend/design-system/00-index.md), [`JOBORC-P5-11`](../05-frontend/design-system/11-redesign-ash-lime.md)). Framework, BFF, session, and SSE ADRs below **remain**.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DASH-G1 | Trust loop: enqueue → see job → retry | MVP journey completion |
| DASH-G2 | API-first: UI never bypasses `/v1` | No direct DB; no privileged shadow API without ADR |
| DASH-G3 | Safe browser auth | Session cookies / BFF; API keys not embedded |
| DASH-G4 | Live-enough job detail | SSE updates without websocket ops cost (MVP) |
| DASH-G5 | Design-system ready | Pages compose Ash & Lime via `@joborc/tokens` + `@joborc/ui` (Tailwind/shadcn) |
| DASH-G6 | Replaceable data layer | Swap BFF/query client without rewriting screens |

---

## 3. Scope

### 3.1 In scope

Framework choice, BFF decision, auth model, realtime transport, folder tree, component hierarchy, data flow, API usage, events consumption, security, performance, testing, future expansion, implementation order.

### 3.2 Out of scope

- Pixel screens / IA wireframes (Phase 6)  
- Token hex tables / full Ash & Lime palette (Phase 5 — see [`JOBORC-P5-00`](../05-frontend/design-system/00-index.md))  
- Mobile native apps (non-goal)  
- Collaborative multiplayer editing  

---

## 4. Requirements

### 4.1 Functional

| ID | Requirement | Priority |
|----|-------------|----------|
| DASH-FR-01 | Auth: sign-up/in, session, logout | P0 |
| DASH-FR-02 | Org/project switcher | P0 |
| DASH-FR-03 | Jobs list + filters + detail + attempts | P0 |
| DASH-FR-04 | Manual retry failed jobs | P0 |
| DASH-FR-05 | API key create/revoke UX | P0 |
| DASH-FR-06 | Queues stats (depth/DLQ) | P0 |
| DASH-FR-07 | Workers presence list | P0 |
| DASH-FR-08 | Live updates on job detail / list | P0 |
| DASH-FR-09 | Metrics lite widgets | P1 |
| DASH-FR-10 | Schedules CRUD when product ships | P1 |

### 4.2 Non-functional

| ID | Requirement | Target |
|----|-------------|--------|
| DASH-NFR-01 | No secrets in localStorage for API keys material beyond show-once | P0 |
| DASH-NFR-02 | WCAG 2.2 AA path (Phase 5/6) | Architecture must not block |
| DASH-NFR-03 | SSR/CSR strategy explicit | Selected below |
| DASH-NFR-04 | Bundle hygiene | Feature-based code split |
| DASH-NFR-05 | Tenant context always present on API calls | PC-07 |

---

## 5. Architecture

### 5.1 Decision: Framework (ADR-DASH-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **Next.js (App Router)** | SSR/auth patterns; Vercel-aligned; mature ecosystem; RSC for shells | Complexity; caching footguns | **Select** |
| Remix | Great forms | Smaller hiring pool for team default | Reject default |
| Vite SPA only | Simple | Weaker auth cookie SSR story; SEO/docs site separate anyway | Reject primary |
| Separate marketing + dashboard frameworks | Isolation | Dual DX | Marketing may be separate later; dashboard = Next |

**Selected: Next.js App Router in `apps/dashboard`.**

### 5.2 Decision: BFF (ADR-DASH-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Browser → public `/v1` only** | One API to maintain | CORS + cookie-to-API-key exchange awkward; oversharing tokens | Reject pure |
| **B. Optional BFF in Next Route Handlers** | Cookie session → server calls `/v1` with user context; hide tokens | Extra hop | **Select** |
| **C. Privileged internal admin API** | Convenient | Second control plane; drifts from OpenAPI | **Reject** |

**Selected: Thin BFF (Next.js Route Handlers / Server Actions sparingly) that:**

- Holds **session** (httpOnly cookie).  
- Calls JobOrc **public `/v1`** (same OpenAPI) with **user access token** or **service mint of short-lived user JWT**.  
- Performs **no domain rules** (no retry policy math, no entitlement invention).  
- May aggregate 2–3 reads for page speed (facade only).

```mermaid
flowchart LR
  Browser -->|session cookie| BFF[Next BFF / RSC]
  BFF -->|Bearer user JWT /v1| API[JobOrc Public API]
  Browser -->|SSE EventSource + cookie/BFF proxy| SSE[SSE endpoint]
  SSE --> API
```

### 5.3 Decision: Realtime transport (ADR-DASH-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **WebSocket** | Bi-directional; low latency | Sticky sessions; infra cost; overkill for job ticks | Reject MVP |
| **SSE** | Simple; HTTP/2 friendly; uni-directional fits job events; auto-reconnect | One-way only; proxy buffering caveats | **Select MVP** |
| Polling only | Trivial | Poor UX; load | Fallback only |
| Supabase-like realtime DB | Fast build | Couples UI to DB; violates API-first | Reject |

**Selected: Server-Sent Events** for job list/detail subscriptions.

Patterns:

- `GET /v1/projects/{id}/events?types=job.*` (public API) **or** BFF proxy `GET /api/events` → upstream SSE.  
- Prefer **BFF proxy** so EventSource can use cookies without exposing tokens.  
- Events are **projections** of integration events (`job.enqueued`, `job.completed`, …), not raw DB CDC.  
- Client merges SSE into **TanStack Query** cache.

### 5.4 Decision: Browser auth (ADR-DASH-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| API keys in localStorage | Matches curl | XSS steals keys; violates security standards | **Reject** |
| **Session cookie + BFF** | HttpOnly; CSRF controls; Stripe-like | Need CSRF for cookie POSTs | **Select** |
| SPA silent OAuth + bearer in memory | OK | Refresh complexity | Acceptable variant under same BFF |

**Rules:**

- Dashboard never asks users to paste API keys for normal browsing.  
- API key UI: create → **show once** → user copies to SDK; store hash server-side only.  
- CSRF: SameSite=Lax/Strict + CSRF token on state-changing BFF routes (or origin checks).  
- Session ties to Identity user; RBAC Owner/Member MVP.

### 5.5 Design-system consumption (Phase 5) — Ash & Lime

**Supersedes Ink & Signal visual consumption.** Normative stack:

```text
@joborc/tokens     → CSS vars (--joborc-*) + TS mirrors
Tailwind theme     → theme.extend aliases vars (no second palette)
shadcn/ui          → CSS var bridge; local copies in apps/dashboard/components/ui
@joborc/ui         → JobOrc-skinned primitives + patterns
apps/dashboard     → features compose ui; no raw hex; no one-off buttons/cards
```

| Concern | Home |
|---------|------|
| Semantic tokens, chart hues, radii | `@joborc/tokens` |
| Primitives / patterns / shell chrome | `@joborc/ui` |
| Local shadcn scaffolding | `apps/dashboard/components/ui/` |
| Data fetch, SSE, BFF clients | `features/*`, `shared/lib` — **not** `@joborc/ui` |

Architecture constraint: dashboard **imports `@joborc/ui`** and tokenized Tailwind/shadcn utilities; does not redefine spacing/color. Cards are allowed for **metrics, queue tiles, integrations, settings containers**; **jobs stay tables** ([`JOBORC-P5-C00`](../05-frontend/components/00-index.md), ADR-P5-PAT-001). Phase 6 screens reference component names from the Phase 5 library.

UI label **Retry** maps to OpenAPI `POST .../jobs/{jobId}/replay` (not a second `/retry` verb).

### 5.6 No business logic in UI

Allowed in UI:

- Presentational mapping (DTO → view model).  
- Client validation for UX (must re-validate server-side).  
- Optimistic UI that reconciles with API errors.  

Forbidden:

- Retry backoff computation.  
- Entitlement / plan gating beyond displaying API error `upgrade_hint`.  
- Direct Redis/Postgres.  
- Re-implementing worker claim.  

---

## 6. Folder Structure

Per Phase 1 + Next.js App Router + Ash & Lime stack (also mirrored in [`JOBORC-P1-03` §9.6](../01-engineering/03-folder-structures.md)):

```text
apps/dashboard/
├── package.json
├── next.config.ts
├── tailwind.config.ts                # theme.extend → var(--joborc-*)
├── src/
│   ├── app/                          # App Router
│   │   ├── (marketing)/              # landing (public)
│   │   │   └── page.tsx
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx            # shell: nav, project switcher
│   │   │   ├── page.tsx              # overview / dashboard
│   │   │   ├── jobs/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [jobId]/page.tsx
│   │   │   ├── queues/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [queueName]/page.tsx
│   │   │   ├── workers/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [workerId]/page.tsx
│   │   │   ├── integrations/
│   │   │   ├── schedules/            # when enabled
│   │   │   ├── settings/
│   │   │   │   ├── api-keys/page.tsx
│   │   │   │   └── billing/page.tsx
│   │   │   └── metrics/page.tsx
│   │   ├── api/                      # BFF Route Handlers ONLY
│   │   │   ├── auth/[...]/route.ts
│   │   │   ├── proxy/[...path]/route.ts  # optional generic
│   │   │   └── events/route.ts       # SSE proxy
│   │   └── globals.css               # shadcn vars → --joborc-*
│   ├── components/
│   │   └── ui/                       # local shadcn copies (JobOrc-tokenized)
│   ├── features/
│   │   ├── jobs/
│   │   │   ├── components/
│   │   │   ├── hooks/                # useJobsQuery, useJobEvents (TanStack Query)
│   │   │   ├── view-models/
│   │   │   └── api.ts                # typed client wrappers
│   │   ├── queues/
│   │   ├── workers/
│   │   ├── integrations/
│   │   ├── auth/
│   │   └── settings/
│   ├── shared/
│   │   ├── components/               # app-specific composites
│   │   ├── lib/
│   │   │   ├── api-client.ts         # fetch to BFF or /v1
│   │   │   ├── session.ts
│   │   │   └── sse.ts
│   │   └── styles/
│   └── middleware.ts                 # auth gate
└── tests/

packages/
├── tokens/                           # @joborc/tokens
└── ui/                               # @joborc/ui
```

**Dependency rule:** `features/*` may use `@joborc/tokens`, `@joborc/ui`, `components/ui`, and `shared`; must not import `apps/api` packages or `domain-*`.

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Shell[App Shell Layout]
  Shell --> Nav
  Shell --> ProjectSwitcher
  Shell --> Page

  Page --> FeatureHooks
  FeatureHooks --> BFFClient
  FeatureHooks --> SSEClient
  Page --> UI["@joborc/ui + components/ui shadcn"]
  Page --> FeatureComponents
  Tokens["@joborc/tokens"] --> UI
  Tokens --> TW[Tailwind theme]

  BFFClient --> PublicAPI[/v1 OpenAPI]
  SSEClient --> EventProxy
```

| Layer | Examples |
|-------|----------|
| Pages | `jobs/page.tsx` composition only |
| Feature components | `JobAttemptsTable`, `QueueMetricCards`, `IntegrationCard` |
| Hooks | `useJob(jobId)`, `useRetryJob` (calls `/replay`) |
| View models | Map API → display strings/status tones |
| UI package / shadcn | `Button`, `Card`, `MetricCard`, `DataTable`, `Badge` |
| Tokens | Semantic CSS vars only — no raw `#D9FF3F` in features |

**Collection rule:** Jobs → Table. Metrics / queue summary / integrations → Cards allowed.

---

## 8. Data Flow

### 8.1 Read jobs list

```mermaid
sequenceDiagram
  participant Page
  participant Hook as useJobsQuery
  participant BFF
  participant API as GET /v1/jobs

  Page->>Hook: mount
  Hook->>BFF: GET /api/proxy/jobs?...
  BFF->>API: Bearer user JWT
  API-->>BFF: cursor page
  BFF-->>Hook: JSON
  Hook-->>Page: view model
```

### 8.2 Retry job (UI Retry → API replay)

```mermaid
sequenceDiagram
  participant UI as Retry Button
  participant BFF
  participant API as POST /v1/jobs/{id}/replay

  UI->>BFF: POST (CSRF)
  BFF->>API: replay command
  API-->>BFF: 202 new attempt
  BFF-->>UI: ok
  Note over UI: SSE also pushes job.updated / job.replayed
```

Product copy may say “Retry”; OpenAPI verb is **`replay`**. Do not invent a dashboard-only `/retry` alias.
### 8.3 Realtime

```mermaid
sequenceDiagram
  participant Browser
  participant BFF as /api/events SSE
  participant Bus as Event projector

  Browser->>BFF: EventSource
  Bus-->>BFF: job.completed
  BFF-->>Browser: event: job.completed\ndata: {...}
  Browser->>Browser: invalidate/update query cache
```

---

## 9. Sequence Diagrams

### 9.1 Login

```mermaid
sequenceDiagram
  participant User
  participant Dash
  participant Identity as Identity /v1/auth
  User->>Dash: credentials
  Dash->>Identity: login
  Identity-->>Dash: Set-Cookie session
  Dash-->>User: redirect /jobs
```

### 9.2 Create API key (show once)

```mermaid
sequenceDiagram
  participant User
  participant Dash
  participant API
  User->>Dash: Create key
  Dash->>API: POST /v1/api-keys
  API-->>Dash: { id, token } once
  Dash-->>User: modal copy token
  Note over Dash: never persist plaintext token
```

---

## 10. Mermaid — System context

```mermaid
flowchart TB
  User[Developer Browser]
  Dash[apps/dashboard Next.js]
  Tokens[@joborc/tokens]
  UI[@joborc/ui + shadcn]
  API[apps/api /v1]
  ID[Identity]
  PG[(Postgres)]

  User --> Dash
  Tokens --> UI
  Dash --> UI
  Dash --> API
  API --> ID
  API --> PG
```

---

## 11. Database (Logical Stores)

**Dashboard owns no product database.** Session store may be:

| Store | Purpose |
|-------|---------|
| Identity sessions | Server-side session records / JWT revoke list |
| Optional Redis | Session cache / rate limit for BFF |

Job/queue data always via API → Jobs/Queues contexts.

---

## 12. Interfaces

```ts
// DOCUMENTATION ONLY — dashboard data access
export interface JobsApi {
  list(params: JobListParams): Promise<CursorPage<JobDto>>;
  get(jobId: string): Promise<JobDetailDto>;
  /** UI label: Retry — OpenAPI path: /replay */
  replay(jobId: string): Promise<{ attemptId: string }>;
  cancel?(jobId: string): Promise<void>;
}

export interface DashboardEvent {
  type: "job.updated" | "job.attempt" | "worker.heartbeat" | "queue.stats";
  projectId: string;
  payload: unknown;
  occurredAt: string;
}

export interface EventSubscription {
  subscribe(projectId: string, types: string[], onEvent: (e: DashboardEvent) => void): () => void;
}
```

Generated types from OpenAPI preferred (`contracts-*` or openapi-typescript).

---

## 13. API Design

Dashboard consumes (examples):

| UI need | API |
|---------|-----|
| Jobs list | `GET /v1/jobs` |
| Job detail | `GET /v1/jobs/{id}` |
| Retry (UI label) | `POST /v1/jobs/{id}/replay` |
| Queues | `GET /v1/queues` |
| Queue detail / DLQ | `GET /v1/queues/{name}` · `GET /v1/queues/{name}/dlq` |
| Workers | `GET /v1/workers` |
| Keys | `POST/GET/DELETE /v1/api-keys` |
| Metrics lite | `GET /v1/metrics/summary` |
| SSE | `GET /v1/events` (proxied) |

All Problem+JSON errors surfaced via toast/inline per Phase 6 UX — architecture only requires typed error mapping.

---

## 14. Events

Dashboard is a **consumer** of projected events:

| Event | UI effect |
|-------|-----------|
| `job.*` | Update list/detail |
| `worker.connected/disconnected` | Workers page |
| `queue.message.dead_lettered` | DLQ badge |
| `billing.entitlement.changed` | Soft gate banners |

No publishing from dashboard except user commands via API.

---

## 15. Security

| Control | Detail |
|---------|--------|
| Session | HttpOnly, Secure, SameSite |
| CSRF | Required for cookie mutations |
| CSP | Strict; no inline secrets |
| XSS | React defaults; sanitize markdown if any |
| Tenant | Project id from server session context, not free-form spoofable header alone |
| Admin | No God-mode without audit (Ent) |
| Dependencies | Same scanning as monorepo |

PC-07: switching projects rebinds event subscription and query keys.

---

## 16. Performance

- RSC for shell + initial auth gate; client components for live tables.  
- Cursor pagination; no unbounded lists.  
- SSE multiplex per project tab; backoff on error.  
- Prefetch job detail on hover optional.  
- Edge caching only for public marketing; **no cache** of tenant job data at CDN.

---

## 17. Testing

| Layer | Focus |
|-------|-------|
| Component | UI states with MSW mocked `/v1` |
| Hook | SSE merge into cache |
| E2E | Login → list → detail → Retry/replay (Playwright) |
| A11y | axe on MVP pages |
| Contract | OpenAPI types match mocks |

No domain unit tests in dashboard (logic lives server-side).

---

## 18. Future Expansion

- WebSocket upgrade if collaborative features appear (unlikely).  
- Customer Grafana embeds.  
- Audit log UI (Ent).  
- Workflow builder (Later) still API-driven.  
- Multi-region project picker (P2-15).  

---

## 19. Implementation Order

Recommended Phase 12 build order (Ash & Lime redesign; matches [`JOBORC-P5-GATE`](../05-frontend/README.md)):

1. Next app shell + `@joborc/tokens` / Tailwind / shadcn / next-themes bridge.  
2. **Landing** (marketing group).  
3. **Auth** session BFF (login / signup) + middleware gate.  
4. OpenAPI typed client + TanStack Query baseline.  
5. **Dashboard** overview (MetricCards allowed).  
6. **Queues** list → **Queue Details**.  
7. **Jobs** table → **Job Details** + UI Retry→`/replay` + SSE proxy.  
8. **Workers** → Worker Details.  
9. Metrics lite · Integrations cards · API keys / settings.  
10. Schedules when P2-07 productized; remaining catalog polish (a11y, density, command palette).

Do not implement application code until Phase 12 prompts cite approved redesign docs (**docs before code**).

---

## 20. Review Checklist

- [x] ADR-DASH-001 Next.js App Router selected (confirmed 2026-09-10)  
- [x] ADR-DASH-002 thin BFF; no privileged shadow API  
- [x] ADR-DASH-003 SSE selected over WebSocket for MVP  
- [x] ADR-DASH-004 session auth; no API keys in JS storage  
- [x] Design-system consumption: Ash & Lime via `@joborc/tokens` + Tailwind + shadcn + `@joborc/ui`  
- [x] Ink & Signal visual references superseded (2026-09-10)  
- [x] Folder tree: App Router + features + `components/ui` under `apps/dashboard`  
- [x] No business logic rule explicit  
- [x] UI Retry → `/replay` mapped  
- [x] PC-01 observation loop covered  
- [x] Mermaid diagrams present  
- [x] Logical stores: dashboard owns no job DB  
- [x] Implementation order: Landing → Auth → Dashboard → Queues → …  
- [x] Quality bar: Stripe / Linear / GitHub / Vercel / Supabase  
- [x] Documentation only  

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-DASH-001 | Next.js App Router (**confirmed**) |
| ADR-DASH-002 | Optional thin BFF over public `/v1` |
| ADR-DASH-003 | SSE for realtime job updates |
| ADR-DASH-004 | Session cookies for browser; API keys for SDK only |
| ADR-DASH-005 | Presentation-only UI; policies server-side |
| ADR-VIS-002 | **Ash & Lime** visual system (supersedes Ink & Signal) — owned in Phase 5 |
| ADR-DASH-006 | UI Retry label → `POST .../replay`; cards OK for metrics/queues/integrations; jobs = tables |

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Dashboard observes enqueued jobs |
| PC-03 | Personas drive IA (Phase 6) |
| Phase 0 MVP | List/detail/retry/metrics lite |
| Phase 1 folders | `apps/dashboard`, `packages/tokens`, `packages/ui` |
| Phase 5/6 | Ash & Lime design system before pages; docs before Phase 12 code |
| `JOBORC-P5-GATE` | Frontend gate + expanded page catalog |
| `JOBORC-P5-11` | Redesign pointer ADR |
| Phase 1 API | Versioned REST SoT |
