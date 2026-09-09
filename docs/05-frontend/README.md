# Phase 5–6 — Frontend (Design System + UI/UX)

| Field | Value |
|-------|-------|
| **Phase 5 Status** | **Complete / Approved** — checklists green (2026-09-09) |
| **Phase 6 Status** | **Blocked** — awaiting Authorize Phase 6 |
| **Authorized (P5)** | 2026-09-09 |
| **Volume (P5)** | 16 docs · ~51k words (~100–105 pages) |
| **Depends on** | [`../00-product/03-customer-personas.md`](../00-product/03-customer-personas.md), [`../01-engineering/`](../01-engineering/), [`../02-architecture/09-dashboard-architecture.md`](../02-architecture/09-dashboard-architecture.md) |
| **Rule** | **Design system before pages. Never build pages first.** |

## Structure

```text
05-frontend/
├── design-system/   Phase 5 ✅
├── components/      Phase 5 ✅
└── pages/           Phase 6 (not started)
```

## Visual direction (locked): Ink & Signal

| Axis | Decision |
|------|----------|
| Neutrals | Cool ink / slate |
| Accent | Electric teal / cyan (not purple) |
| Default theme | **Light**; dark + high-contrast first-class |
| Type | **Geist Sans** + **IBM Plex Mono** (tabular nums) |
| Radius / shadow | Soft-rect; ≤2 elevation levels; no pill spam / glow |
| Icons | Lucide via `@jobinn/ui` allowlist |
| Packages | `@jobinn/tokens` + `@jobinn/ui` |

Rejected: purple/indigo gradients, cream+terracotta+serif, broadsheet, dark-only, glow-primary, emoji UI.

## Phase 5 Catalog

### Design system

| Doc | Topic | Status |
|-----|-------|--------|
| [`design-system/00-index.md`](./design-system/00-index.md) | Index + brand ADR | **Approved** |
| [`01-design-tokens.md`](./design-system/01-design-tokens.md) | Primitive → semantic → component | **Approved** |
| [`02-typography.md`](./design-system/02-typography.md) | Type scale & fonts | **Approved** |
| [`03-colors.md`](./design-system/03-colors.md) | Palettes + job states + contrast | **Approved** |
| [`04-spacing-radius-shadow.md`](./design-system/04-spacing-radius-shadow.md) | Space / radius / elevation | **Approved** |
| [`05-motion.md`](./design-system/05-motion.md) | Presence / hierarchy / feedback | **Approved** |
| [`06-icons.md`](./design-system/06-icons.md) | Lucide policy + a11y | **Approved** |
| [`07-theme-rules.md`](./design-system/07-theme-rules.md) | Light / dark / HC | **Approved** |
| [`08-responsive-rules.md`](./design-system/08-responsive-rules.md) | Breakpoints + density | **Approved** |
| [`09-accessibility-rules.md`](./design-system/09-accessibility-rules.md) | WCAG 2.2 AA+ | **Approved** |
| [`10-layout-system.md`](./design-system/10-layout-system.md) | App shell + grids | **Approved** |

### Components (no pages)

| Doc | Topic | Status |
|-----|-------|--------|
| [`components/00-index.md`](./components/00-index.md) | Library taxonomy | **Approved** |
| [`01-primitives.md`](./components/01-primitives.md) | Button, Input, … | **Approved** |
| [`02-patterns.md`](./components/02-patterns.md) | Table, EmptyState, JobStatusBadge, … | **Approved** |
| [`03-navigation-feedback.md`](./components/03-navigation-feedback.md) | SideNav, PageHeader, … | **Approved** |

## Phase 5 Exit Criteria

- [x] Tokens frozen before any page doc
- [x] No hardcoded colors/spacing allowed in component or future page specs
- [x] Component library specified without page composition
- [x] A11y + theme + responsive + layout rules complete
- [x] All Phase 5 review checklists green

**Phase 5 Complete / Approved.** Say **Authorize Phase 6** for screen specs.

## Phase 6 (blocked)

Screens: Dashboard, Queues, Jobs, Job Details, Workers, Metrics, Logs, Schedules, Workflows, Alerts, Organizations, Settings, Billing, API Keys, Audit, Workflow Builder.

Each page: Purpose · Layout · Component Tree · States · Loading · Errors · Empty · Keyboard · Mobile · Review Checklist — **must cite Phase 5 tokens/components only**.
