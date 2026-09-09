# Phase 5–6 — Frontend (Design System + UI/UX)

| Field | Value |
|-------|-------|
| **Phase 5 Status** | **Complete / Approved** |
| **Phase 6 Status** | **Complete / Approved** — checklists green (2026-09-09) |
| **Authorized (P6)** | 2026-09-09 |
| **Volume (P6)** | 17 docs · ~79k words (~158 pages) |
| **Depends on** | Phase 5 design-system + components (Ink & Signal) |
| **Rule** | Pages compose `@jobinn/ui` only — no new primitives |

## Structure

```text
05-frontend/
├── design-system/   Phase 5 ✅
├── components/      Phase 5 ✅
└── pages/           Phase 6 ✅
```

## Phase 6 Screen Catalog

| Doc | Route | Status |
|-----|-------|--------|
| [`pages/00-index.md`](./pages/00-index.md) | — | **Approved** |
| [`01-dashboard.md`](./pages/01-dashboard.md) | `/` | **Approved** |
| [`02-queues.md`](./pages/02-queues.md) | `/queues` | **Approved** |
| [`03-jobs.md`](./pages/03-jobs.md) | `/jobs` | **Approved** |
| [`04-job-details.md`](./pages/04-job-details.md) | `/jobs/[jobId]` | **Approved** |
| [`05-workers.md`](./pages/05-workers.md) | `/workers` | **Approved** |
| [`06-metrics.md`](./pages/06-metrics.md) | `/metrics` | **Approved** |
| [`07-logs.md`](./pages/07-logs.md) | `/logs` | **Approved** |
| [`08-schedules.md`](./pages/08-schedules.md) | `/schedules` | **Approved** |
| [`09-workflows.md`](./pages/09-workflows.md) | `/workflows` | **Approved** (MVP coming-soon) |
| [`10-alerts.md`](./pages/10-alerts.md) | `/alerts` | **Approved** |
| [`11-workflow-builder.md`](./pages/11-workflow-builder.md) | `/workflows/builder` | **Approved** (deferred) |
| [`12-organizations.md`](./pages/12-organizations.md) | `/organizations` | **Approved** |
| [`13-settings.md`](./pages/13-settings.md) | `/settings` | **Approved** |
| [`14-billing.md`](./pages/14-billing.md) | `/billing` | **Approved** |
| [`15-api-keys.md`](./pages/15-api-keys.md) | `/settings/api-keys` | **Approved** |
| [`16-audit.md`](./pages/16-audit.md) | `/audit` | **Approved** (soft-gate) |

## Locked UX decisions

| Decision | Choice |
|----------|--------|
| Visual system | Ink & Signal — Phase 5 tokens only |
| Job collections | **Table / DataList** — not card grids |
| Live updates | SSE on job detail (P2-09) |
| Auth in browser | Session cookies — **no API keys in JS** |
| UI Retry | Maps to `POST .../replay` |
| Workflows | Coming-soon MVP; builder fully specified for later |

## Phase 6 Exit Criteria

- [x] Every catalogued screen has full state coverage (loading/error/empty/keyboard/mobile)
- [x] No hardcoded colors/spacing — Phase 5 tokens only
- [x] Component trees cite `@jobinn/ui` only
- [x] All review checklists green (345 items)

**Phase 6 Complete / Approved.** Say **Authorize Phase 7** for SDK documentation.

## Phase 5 (reference)

See [`design-system/`](./design-system/) and [`components/`](./components/) — **Complete / Approved**.
