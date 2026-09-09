# Phase 12 Prompt Pack — Dashboard Shell + MVP Pages

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-11` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Principal Frontend |
| **Module auth phrase** | `Implement dashboard-pages` |
| **Depends on** | `Implement design-system-ui` DoD green; auth session APIs; queue/worker/metrics read APIs as needed |
| **App** | `apps/dashboard` — Next.js App Router |
| **Quality bar** | Compose `@jobinn/ui` only · tables not job card grids · PC-01 observe loop · session cookies not API keys in JS |

---

## Gate (binding)

> Implement strictly per `/docs/05-frontend/pages/` (Phase 6), `/docs/05-frontend/design-system/10-layout-system.md`, `/docs/02-architecture/09-dashboard-architecture.md`, `/docs/04-backend/*/api.md` for cited reads/actions, and Phase 1 frontend-relevant standards; if a gap exists, stop and open an RFC — do not invent. Never invent new `@jobinn/ui` atoms — open RFC lite or extend Phase 5 first.

**Do not implement until a human says:** `Implement dashboard-pages`

Prepend universal rules. Confirm design-system pack DoD before Architecture stage.

---

## 1. Purpose

Implement the **dashboard shell** and **MVP observation pages** that close the PC-01 trust loop:

```text
await jobs.enqueue(...)  →  see job in dashboard  →  diagnose attempts  →  retry/replay
```

### MVP pages in this pack (human-authorized set)

| Page | Spec | Route |
|------|------|-------|
| Dashboard (Overview) | `/docs/05-frontend/pages/01-dashboard.md` | `/` |
| Queues | `02-queues.md` | `/queues` |
| Jobs | `03-jobs.md` | `/jobs` |
| Job details | `04-job-details.md` | `/jobs/[jobId]` |
| Workers | `05-workers.md` | `/workers` |
| API keys | `15-api-keys.md` | `/settings/api-keys` |
| Settings hub | `13-settings.md` | `/settings` |

**Note:** Phase 6 Wave A formally prioritized observation screens; API Keys + Settings are **P0 product** surfaces catalogued as Wave B in P6-00 but **included here** because TTFV requires key creation and settings shell. Implement them per their page specs — do not invent IA.

**Visual:** Ink & Signal; collections use `Table` / `DataList` — **not** card grids for jobs.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DASH-G1 | AppShell + nav per layout system | P5-10 + P6-00 IA |
| DASH-G2 | Wave A observation loop complete | Overview→Jobs→Detail→Retry |
| DASH-G3 | API keys show-once create | `15-api-keys.md` |
| DASH-G4 | Settings hub hosts keys (billing link may soft-gate) | `13-settings.md` |
| DASH-G5 | Session auth only in browser | P2-09 ADR-DASH-004 |
| DASH-G6 | SSE live updates subtle | Job details + P5 motion |

---

## 3. Scope

### 3.1 In scope

- `apps/dashboard` App Router `(app)` authenticated group.
- Thin BFF/SSE proxy **only** as specified in P2-09 — no privileged god-mode APIs.
- Loading / empty / error / live states per each page doc.
- Keyboard maps and a11y expectations from page specs + P5-09.

### 3.2 Out of scope

| Topic | Pack / phase |
|-------|----------------|
| New design tokens/components | Pack 10 / Phase 5 RFC |
| Workflow builder, schedules UI, audit, billing charge UI | Later; soft-gate links OK |
| Marketing landing | Separate |
| Enqueue playground as primary DX | SDK is PC-01; Overview may link docs |

---

## 4. Doc Citations

| Concern | Path |
|---------|------|
| Pages index / IA | `/docs/05-frontend/pages/00-index.md` |
| Each MVP page | `01-dashboard.md` … `05-workers.md`, `13-settings.md`, `15-api-keys.md` |
| Layout / a11y | `/docs/05-frontend/design-system/10-layout-system.md`, `09-accessibility-rules.md` |
| Components | `/docs/05-frontend/components/` |
| Dashboard architecture | `/docs/02-architecture/09-dashboard-architecture.md` |
| APIs | `/docs/04-backend/queue-service/api.md`, `worker-runtime/api.md`, `api-keys/api.md`, `metrics/api.md`, `auth/` as needed |
| MVP / PC-01 | `/docs/00-product/10-mvp-scope.md`, `00-index.md` |

---

## 5. Pipeline Stage Prompts

### Stage 1 — Architecture

```text
Implement strictly per /docs/05-frontend/pages/00-index.md, /docs/02-architecture/09-dashboard-architecture.md, /docs/05-frontend/design-system/10-layout-system.md; gap → RFC — do not invent.

Module: dashboard-pages. Authorized: Implement dashboard-pages.

Plan only:
1. Route map for Overview, Queues, Jobs, Job Details, Workers, Settings, API Keys.
2. Session cookie auth flow; forbid API keys in localStorage/JS bundles.
3. Data access: public /v1 via server components/BFF as P2-09 — list which page uses which API.
4. SSE for job details live — cite page + P2-09; motion subtle.
5. Confirm tables/lists for collections; no job card grid.
6. Empty states support TTFV (first key → first visible job).
Cite paths. Stop.
```

### Stage 2 — Folder Structure

```text
Implement strictly per P6-00 Folder Structure + P1-03 apps/dashboard; gap → RFC — do not invent.

Create App Router tree and feature folders ONLY (empty page shells OK):
- (app)/ layout with AppShell slots
- pages routes for the seven MVP screens
- lib/api or BFF routes only if documented
Depend on @jobinn/ui and @jobinn/tokens. No new packages for one-off components.
```

### Stage 3 — Interfaces

```text
Implement strictly per each page’s Interfaces / view-model sections; gap → RFC — do not invent.

Define TypeScript view-models:
- OverviewDashboardVM, QueueListVM, JobTableVM, JobDetailVM, WorkerPresenceVM, ApiKeyListVM, SettingsHubVM
Map fields 1:1 from page specs. Do not add admin-only fields not in OpenAPI.
```

### Stage 4 — Entities

```text
Implement strictly per page specs; gap → RFC — do not invent.

Client-side domain is limited to view-model normalization / status enums matching API — no retry policy engine in the browser.
Job status colors via semantic tokens only.
```

### Stage 5 — Repositories

```text
Implement strictly per P2-09 + P4 api.md; gap → RFC — do not invent.

Implement data access adapters (fetchers) for documented endpoints:
- queues, jobs list/detail, cancel/replay actions, workers presence, api keys CRUD, session user/org context
Cursor pagination as API specifies. Problem+JSON error mapping to Banner/Toast patterns from @jobinn/ui.
No invented shadow REST.
```

### Stage 6 — Services

```text
Implement strictly per page Data Flow + Events (SSE) sections; gap → RFC — do not invent.

Implement:
- Query/mutation hooks or server actions as chosen in P2-09 (do not invent a second state library if docs pick one)
- SSE client for job detail live attempts
- Optimistic UI only where page spec allows; server remains authority for job state
```

### Stage 7 — Controllers

```text
Implement strictly per Component Hierarchy in each of 01–05, 13, 15 page docs; gap → RFC — do not invent.

Implement pages + drawers/modals composing ONLY @jobinn/ui:
- Overview, Queues (+ create/edit Drawer), Jobs table, Job details (+ attempts timeline), Workers
- Settings hub shell
- API keys list + create show-once Modal
Wire AppShell nav ids per P6-00. Keyboard shortcuts from specs.
Zero business logic in presentational components beyond formatting.
```

### Stage 8 — Tests

```text
Implement strictly per each page Testing section + /docs/09-testing/05-e2e-testing.md + 13-sdk-cli-dashboard-test-matrix.md; gap → RFC — do not invent.

- Component tests for critical empty/error states
- Playwright e2e: login → overview → jobs → job detail → replay/cancel (as authorized)
- API keys create reveals secret once
- Tenancy: cannot navigate to other org resources (404/empty per API)
No flaky wall sleeps; use stable selectors from specs.
```

### Stage 9 — Implementation

```text
Implement strictly per all cited Phase 6 pages; gap → RFC — do not invent.

Finish wiring, loading skeletons, responsive narrow layouts per page docs.
Feature-flag deferred nav items (metrics, schedules, workflows) — hide or Banner CTA per P6-00; do not build those pages here.
Ensure PC-01 mental model: enqueue happens via SDK/CLI; dashboard observes and operates.
```

### Stage 10 — Review

```text
Review each page against its Review Checklist + P6-00 exit criteria applicable to this set.
Confirm no new atoms; no card grids; session auth; Ink & Signal continuity.
List must-fix.
```

### Stage 11 — Refactor

```text
Apply must-fix. Extract only documented feature composites. Re-run e2e. No billing charge UI unless 13-settings explicitly requires a stub link.
```

---

## 6. Acceptance / Definition of Done

- [x] AppShell navigates to all seven routes
- [x] Overview empty state guides toward API key + docs (TTFV)
- [x] Jobs table + job detail attempts + SSE live path works against staging/local API
- [x] Cancel/replay actions call documented APIs only
- [x] Workers presence page renders documented columns
- [x] API key create show-once; secret not re-fetchable
- [x] Settings hub hosts keys entry
- [x] No API keys in localStorage
- [x] No job card grids; tokens-only styling
- [x] Playwright critical-path green
- [x] No new `@jobinn/ui` primitives invented

---

## 7. Review Checklist (pack)

- [x] Gate + `Implement dashboard-pages` hold
- [x] Seven pages listed with Phase 6 citations
- [x] PC-01 observe loop explicit
- [x] Design-system dependency called out
- [x] Pipeline complete
- [x] DoD `- [ ]`
- [x] Docs-only

---

## 8. Explicit Hold

**Do not implement until a human says:** `Implement dashboard-pages`

---


---

## 10. Architecture Snapshot

```mermaid
flowchart LR
  Shell[AppShell] --> Overview[/]
  Shell --> Queues[/queues]
  Shell --> Jobs[/jobs]
  Jobs --> Detail[/jobs/[jobId]]
  Shell --> Workers[/workers]
  Shell --> Settings[/settings]
  Settings --> Keys[/settings/api-keys]
  APIs[/v1 APIs + SSE proxy/] --> Shell
```

**Trust-loop first:** Overview, Jobs, Job Detail, Queues, Workers anchor MVP. API Keys + Settings support TTFV and control-plane needs. Metrics, Billing, Schedules, Workflows remain deferred unless separately authorized.

---

## 11. Anti-Patterns

| Anti-pattern | Reject |
|--------------|--------|
| Job card mosaics | P6 requires tables/lists |
| Storing API keys in localStorage | P2-09 forbids |
| Inventing admin-only BFF APIs | Wrong boundary |
| Building new atoms in app code | Extend pack 10 first |
| Making enqueue playground the homepage | SDK is primary DX |
| Flashy realtime glow spam | Motion must stay subtle |

---

## 12. Page-by-Page Exit Notes

| Page | Must prove |
|------|------------|
| Overview | Empty state guides first key / first job |
| Queues | Table or list + create/edit Drawer |
| Jobs | Filter, cursor pagination, bulk/row actions as spec allows |
| Job Detail | Attempts timeline + live SSE + cancel/replay |
| Workers | Presence/heartbeats columns |
| Settings | Quiet shell for config surfaces |
| API Keys | Show-once secret modal; revoke path |

---

## 13. Session Opener

```text
GATE: Implement strictly per /docs/05-frontend/pages/** , /docs/05-frontend/design-system/10-layout-system.md , /docs/02-architecture/09-dashboard-architecture.md , and cited /docs/04-backend/*/api.md ; gap → RFC — do not invent.

I authorize: Implement dashboard-pages
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/11-dashboard-pages.md

Use @jobinn/ui only. Tables not job card grids. Session auth only.

Start Stage 1 — Architecture only.
```

---

## 14. Acceptance Scenarios

1. Fresh org lands on Overview empty state and reaches API Keys CTA.
2. After enqueue, Jobs list shows row; clicking opens detail.
3. Job detail receives SSE update and status changes without noisy motion.
4. Replay/cancel actions call documented routes only.
5. API key secret appears once; refresh does not reveal again.
6. Narrow/mobile layout preserves navigation + primary tables.
7. Org B route ids do not expose Org A resources.

---


---

## 15. Review Questions For Human Approvers

Before saying `Implement dashboard-pages`, confirm:
1. Is the design-system pack done enough that no page needs raw styling patches?
2. Are auth session flows stable, including empty/expired session redirects?
3. Are queue/jobs/worker/api-key endpoints already implemented or stubbed enough for end-to-end wiring?
4. Is API Keys included now for TTFV, not deferred again?
5. Are deferred pages intentionally hidden/soft-gated, with copy approved in the page docs?

---

## 16. Recommended PR Breakdown

| PR | Scope |
|----|-------|
| PR-1 | AppShell + shared route layout |
| PR-2 | Overview + Queues |
| PR-3 | Jobs + Job Detail + SSE |
| PR-4 | Workers |
| PR-5 | Settings + API Keys |
| PR-6 | Playwright critical path + polish |

---

## 17. RFC Triggers

Open an RFC if:
- a page requires a UI primitive missing from pack 10,
- page docs conflict with API response shapes,
- auth/session behavior differs from P2-09,
- mobile layout needs a navigation pattern absent from layout-system docs,
- a product request adds dashboard-side enqueue as a primary homepage action.


## 9. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B dashboard MVP pages |
