# Phase 5–6 — Frontend (Design System + UI/UX)

| Field | Value |
|-------|-------|
| **Status** | **Not started** — gated on Phase 0 personas + Phase 1 frontend standards |
| **Depends on** | [`../00-product/03-customer-personas.md`](../00-product/03-customer-personas.md), [`../01-engineering/`](../01-engineering/) |
| **Rule** | **Design system before pages. Never build pages first.** |

## Structure

```text
05-frontend/
├── design-system/   Phase 5
├── components/      Phase 5 library specs
└── pages/           Phase 6 screen specs
```

## Phase 5 — Design System (planned)

| Document | Topics |
|----------|--------|
| Tokens | Color, typography, spacing, radius, shadow, motion, z-index |
| Themes | Light / dark / high-contrast |
| Icons | Set, sizes, accessibility |
| Component Library | Primitives → patterns (no page composition yet) |
| Responsive Rules | Breakpoints, density |
| Accessibility | WCAG 2.2 AA+, keyboard, focus, live regions |
| Layout System | Shell, nav, content grids |

Feel targets: Stripe Dashboard, Linear, GitHub, Vercel, Raycast — without copying IP.

## Phase 6 — Screens (planned)

Each screen doc: Purpose · Layout · Component Tree · States · Loading · Errors · Empty · Keyboard Shortcuts · Mobile Layout · Review Checklist

Screens: Dashboard, Queues, Jobs, Job Details, Workers, Metrics, Logs, Schedules, Workflows, Alerts, Organizations, Settings, Billing, API Keys, Audit, Workflow Builder.

## Exit Criteria

- [ ] Tokens frozen before any page doc
- [ ] No hardcoded colors/spacing in page specs
- [ ] Every MVP screen has full state coverage
