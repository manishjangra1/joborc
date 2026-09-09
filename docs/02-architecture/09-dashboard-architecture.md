# P2-09 — Dashboard Architecture

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P2-09` |
| **Phase** | 2 — High-Level Architecture |
| **Status** | Draft for Principal Architect / Staff Frontend / Staff Backend sign-off |
| **Owner** | Principal Software Architect (+ Principal Frontend collaborator) |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`../01-engineering/03-folder-structures.md`](../01-engineering/03-folder-structures.md), [`../01-engineering/09-api-standards.md`](../01-engineering/09-api-standards.md), [`../01-engineering/10-security-standards.md`](../01-engineering/10-security-standards.md), [`../00-product/10-mvp-scope.md`](../00-product/10-mvp-scope.md), Phase 0 **PC-01, PC-03, PC-07**, [`../05-frontend/README.md`](../05-frontend/README.md) |
| **Blocks** | Phase 5 design-system consumption mapping, Phase 6 screen specs, dashboard app scaffold |
| **Related** | P2-05 API Gateway, P2-10 SDK (not used for browser secrets), P2-13 Metrics |
| **Quality bar** | Stripe Dashboard data discipline · Linear realtime feel · zero domain logic in UI |

---

## 1. Purpose

This document specifies the **Jobinn Dashboard** architecture: a web application that lets developers **observe and operate** jobs created via **PC-01** `await jobs.enqueue(...)`, without becoming a second control plane.

Binding rules:

1. Dashboard talks **only** to **public versioned APIs** (`/v1/...`) and an **optional thin BFF**.  
2. **No business logic** in the UI beyond presentation, form validation UX, and view-model mapping.  
3. **Realtime** job updates use a chosen transport (**SSE selected**).  
4. **Browser auth** uses **sessions** (not long-lived API keys in JS).  
5. **Design system** consumption from Phase 5 (`@jobinn/ui`).  
6. Folder mapping under `apps/dashboard` per Phase 1.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DASH-G1 | Trust loop: enqueue → see job → retry | MVP journey completion |
| DASH-G2 | API-first: UI never bypasses `/v1` | No direct DB; no privileged shadow API without ADR |
| DASH-G3 | Safe browser auth | Session cookies / BFF; API keys not embedded |
| DASH-G4 | Live-enough job detail | SSE updates without websocket ops cost (MVP) |
| DASH-G5 | Design-system ready | Pages compose `@jobinn/ui` tokens/components |
| DASH-G6 | Replaceable data layer | Swap BFF/query client without rewriting screens |

---

## 3. Scope

### 3.1 In scope

Framework choice, BFF decision, auth model, realtime transport, folder tree, component hierarchy, data flow, API usage, events consumption, security, performance, testing, future expansion, implementation order.

### 3.2 Out of scope

- Pixel screens / IA wireframes (Phase 6)  
- Token color specs (Phase 5)  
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
- Calls Jobinn **public `/v1`** (same OpenAPI) with **user access token** or **service mint of short-lived user JWT**.  
- Performs **no domain rules** (no retry policy math, no entitlement invention).  
- May aggregate 2–3 reads for page speed (facade only).

```mermaid
flowchart LR
  Browser -->|session cookie| BFF[Next BFF / RSC]
  BFF -->|Bearer user JWT /v1| API[Jobinn Public API]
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
- Client merges SSE into React Query/SWR cache.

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

### 5.5 Design-system consumption (Phase 5)

```text
packages/ui          → tokens + primitives + patterns
apps/dashboard       → features compose ui; no raw hex; no one-off buttons
```

Architecture constraint: dashboard **imports `@jobinn/ui`**; does not redefine spacing/color. Phase 6 screens reference component names from Phase 5 library.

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

Per Phase 1 + Next App Router:

```text
apps/dashboard/
├── package.json
├── next.config.ts
├── src/
│   ├── app/                          # App Router
│   │   ├── (marketing)/              # optional minimal
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx            # shell: nav, project switcher
│   │   │   ├── page.tsx              # overview
│   │   │   ├── jobs/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [jobId]/page.tsx
│   │   │   ├── queues/
│   │   │   ├── workers/
│   │   │   ├── schedules/            # when enabled
│   │   │   ├── settings/
│   │   │   │   ├── api-keys/page.tsx
│   │   │   │   └── billing/page.tsx
│   │   │   └── metrics/page.tsx
│   │   └── api/                      # BFF Route Handlers ONLY
│   │       ├── auth/[...]/route.ts
│   │       ├── proxy/[...path]/route.ts  # optional generic
│   │       └── events/route.ts       # SSE proxy
│   ├── features/
│   │   ├── jobs/
│   │   │   ├── components/
│   │   │   ├── hooks/                # useJobsQuery, useJobEvents
│   │   │   ├── view-models/
│   │   │   └── api.ts                # typed client wrappers
│   │   ├── queues/
│   │   ├── workers/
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
```

**Dependency rule:** `features/*` may use `@jobinn/ui` + `shared`; must not import `apps/api` packages or `domain-*`.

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
  Page --> UI[@jobinn/ui primitives]
  Page --> FeatureComponents

  BFFClient --> PublicAPI[/v1 OpenAPI]
  SSEClient --> EventProxy
```

| Layer | Examples |
|-------|----------|
| Pages | `jobs/page.tsx` composition only |
| Feature components | `JobAttemptsTable` |
| Hooks | `useJob(jobId)`, `useRetryJob` |
| View models | Map API → display strings/status tones |
| UI package | `Button`, `DataTable`, `Badge` |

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

### 8.2 Retry job

```mermaid
sequenceDiagram
  participant UI as Retry Button
  participant BFF
  participant API as POST /v1/jobs/{id}/retry

  UI->>BFF: POST (CSRF)
  BFF->>API: retry command
  API-->>BFF: 202 new attempt
  BFF-->>UI: ok
  Note over UI: SSE also pushes job.updated
```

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
  UI[@jobinn/ui]
  API[apps/api /v1]
  ID[Identity]
  PG[(Postgres)]

  User --> Dash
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
  retry(jobId: string): Promise<{ attemptId: string }>;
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
| Retry | `POST /v1/jobs/{id}/retry` |
| Queues | `GET /v1/queues` |
| DLQ | `GET /v1/queues/{name}/dlq` |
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
| E2E | Login → list → detail → retry (Playwright) |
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

1. Next app shell + auth session BFF.  
2. OpenAPI typed client.  
3. Jobs list/detail + retry.  
4. API keys settings.  
5. Queues + workers.  
6. SSE proxy + live detail.  
7. Metrics lite.  
8. Schedules when P2-07 productized.  
9. Replace placeholders with `@jobinn/ui` as Phase 5 lands.  

---

## 20. Review Checklist

- [x] ADR-DASH-001 Next.js selected  
- [x] ADR-DASH-002 thin BFF; no privileged shadow API  
- [x] ADR-DASH-003 SSE selected over WebSocket for MVP  
- [x] ADR-DASH-004 session auth; no API keys in JS storage  
- [x] Design-system consumption path via `@jobinn/ui`  
- [x] Folder tree under `apps/dashboard` specified  
- [x] No business logic rule explicit  
- [x] PC-01 observation loop covered  
- [x] Mermaid diagrams present  
- [x] Logical stores: dashboard owns no job DB  
- [x] Implementation order respects Phase 5 before polish  
- [x] Documentation only  

---

## 21. Decisions Summary

| ADR | Decision |
|-----|----------|
| ADR-DASH-001 | Next.js App Router |
| ADR-DASH-002 | Optional thin BFF over public `/v1` |
| ADR-DASH-003 | SSE for realtime job updates |
| ADR-DASH-004 | Session cookies for browser; API keys for SDK only |
| ADR-DASH-005 | Presentation-only UI; policies server-side |

---

## 22. Traceability

| Source | Citation |
|--------|----------|
| PC-01 | Dashboard observes enqueued jobs |
| PC-03 | Personas drive IA (Phase 6) |
| Phase 0 MVP | List/detail/retry/metrics lite |
| Phase 1 folders | `apps/dashboard`, `packages/ui` |
| Phase 5/6 | Design system before pages |
| Phase 1 API | Versioned REST SoT |
