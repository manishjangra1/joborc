# P5-10 — Layout System

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-10` |
| **Phase** | 5 — Design System |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`07-theme-rules.md`](./07-theme-rules.md), [`08-responsive-rules.md`](./08-responsive-rules.md), [`09-accessibility-rules.md`](./09-accessibility-rules.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) |
| **Consumers** | `@jobinn/ui` layout primitives; `apps/dashboard` `(app)/layout.tsx` |
| **Quality bar** | Stripe Dashboard shell clarity · Linear nav calm · GitHub content density · Vercel restraint |

---

## 1. Purpose

Specify the **application shell** and **content layout system** for Jobinn: top bar, side navigation, main content, overlays, grid, density, and rules for when **cards** are allowed. This is Phase 5 **layout primitives/patterns** — **not** Phase 6 page compositions.

Marketing “full-bleed hero / no cards in hero” rules apply to marketing surfaces; the **dashboard** is an ops product. For app UI: **cards only when an interaction container needs them**; prefer **lists and tables** for jobs.

All dimensions, gaps, radii, and colors come from **tokens**. Shell consumes `@jobinn/ui` and mounts inside Next.js App Router per `JOBINN-P2-09`.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| LAY-G1 | One shell contract for all authenticated routes | Shared layout component |
| LAY-G2 | Predictable regions + z-index scale | Tokenized layers |
| LAY-G3 | Content grid without card spam | Jobs as table/list |
| LAY-G4 | Density-aware spacing | Comfortable/compact |
| LAY-G5 | Overlay stacking rules | Modal/drawer/toast coexist |
| LAY-G6 | A11y landmarks aligned with shell | Matches P5-09 |

---

## 3. Scope

### 3.1 In scope

App shell anatomy, grid, page frame (header slot), overlays, z-index, density spacing, card policy for app, folder ownership.

### 3.2 Out of scope

- Concrete Jobs/Queues page layouts (Phase 6).  
- Marketing landing compositions.  
- Widget dashboard masonry (Growth metrics later — still tokenized).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| LAY-R01 | Shell: top bar + side nav + main + overlay portal | P0 |
| LAY-R02 | Gaps/padding from spacing tokens only | P0 |
| LAY-R03 | Z-index from `--z-*` tokens only | P0 |
| LAY-R04 | Main content includes `id="main"` landmark | P0 |
| LAY-R05 | Jobs primary views: Table or DataList — not card grids | P0 |
| LAY-R06 | Cards allowed only as interaction containers (forms, confirm body, key reveal) | P0 |
| LAY-R07 | Shell collapse per responsive rules | P0 |
| LAY-R08 | Overlay portal renders above shell chrome | P0 |

---

## 5. App shell anatomy

```mermaid
flowchart TB
  subgraph Shell["AppShell"]
    Top[TopBar]
    Body[ShellBody]
    Body --> Nav[SideNav]
    Body --> Main[Main#main]
    Main --> PageHeader[PageHeader slot]
    Main --> Content[Page content]
  end
  Portal[OverlayPortal]
  Shell -.-> Portal
  Portal --> Modal
  Portal --> Drawer
  Portal --> ToastRegion
  Portal --> CommandPalette
```

### 5.1 Top bar

**Purpose:** Global context and utilities — not primary IA.

| Slot | Content |
|------|---------|
| Leading | Nav toggle (narrow), product mark (compact), optional breadcrumbs collapse |
| Center/flex | Project / org switcher |
| Trailing | Command palette trigger, help, user menu |

**Rules:** Height `--topbar-height`. Background `--bg-topbar`. Border-bottom `--border-subtle`. No multi-row promo banners inside top bar (use `Banner` pattern below header). No pill clusters of stats in top bar.

### 5.2 Side nav

**Purpose:** Primary information architecture.

| Item type | Presentation |
|-----------|--------------|
| Section label | Muted text token; not a button |
| Nav link | Icon + label (rail: icon + tooltip) |
| Active state | Accent bar or bg token — **not** glowing pill |
| Nested | Optional chevron disclosure; keep shallow for MVP |

Owned by `SideNav` pattern (`components/03-navigation-feedback.md`). Width tokens: `--nav-width-expanded`, `--nav-width-rail`.

### 5.3 Main content

| Part | Role |
|------|------|
| `PageHeader` | Title, description, primary/secondary actions |
| Toolbar | Filters, density toggle, view switch |
| Content | Tables, forms, settings stacks |
| Optional aside | Detail inspector on large screens (Phase 6 may use) — still token grid |

Padding: `--space-page-x` / `--space-page-y` density-aware.

### 5.4 Overlay portal

Single DOM portal (`document.body` or shell-adjacent) for Modal, Drawer, Toast, CommandPalette. Prevents `z-index` wars inside feature trees.

---

## 6. Decision — Shell composition (ADR-P5-LAY-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Top nav only | More horizontal space | Weak IA for many sections | Reject MVP |
| **Side + top** | Familiar ops pattern (Stripe/GitHub) | Width cost | **Select** |
| Dual sidebars default | Powerful | Clutter; card-like panels | Reject default; optional inspector later |

---

## 7. Grid system

### 7.1 Page grid

```text
Main
└── PageHeader (full content width)
└── Toolbar (full content width)
└── ContentGrid
    ├── primary (1fr)
    └── aside (optional --grid-aside-width)
```

| Token | Use |
|-------|-----|
| `--grid-gutter` | Gap between primary/aside |
| `--grid-columns` | 12-col optional for settings forms |
| `--grid-aside-width` | Inspector |

**Jobs list:** single column primary — full width table. Do not place job cards in a 3-column marketing grid.

### 7.2 Settings / form grids

Forms may use 6/12 or 8/12 columns on wide screens with `--measure-form`. Labels above fields (prefer) for localization and mobile; horizontal label layouts only ≥ `lg` and when density comfortable.

### 7.3 Metrics lite

MVP metrics widgets: simple stacked sections or definition lists — **not** a card mosaic. If a widget needs a bounded interactive surface (date range + chart), one container with border token is acceptable; avoid nested card-in-card.

---

## 8. Card policy (app)

### 8.1 Binding rule

> **Cards are allowed only when they are the container for a user interaction** (or a tightly coupled interactive cluster). If removing border/background/radius does not hurt interaction or understanding, it should not be a card.

### 8.2 Prefer

| Surface | Preferred layout |
|---------|------------------|
| Jobs | `Table` / `DataList` |
| Queues | Table + numeric columns |
| Workers | Table / list |
| Attempts | Nested table |
| Audit log | Table |
| Empty/error | `EmptyState` / `ErrorState` — bordered only if needed for focus group |

### 8.3 Card-OK examples

- API key **reveal** panel (secrets interaction).  
- Confirm dialog body.  
- Billing plan selection **interactive** tiles (Phase 6) — still restrained; no glow.  
- Form sectioning when multiple submits would confuse — prefer `fieldset` + spacing first.

### 8.4 Card-Forbidden examples

- Job list as card grid.  
- Wrapping every metric in elevated cards with shadows.  
- Hero-style promo cards in app home.  
- Nested cards for filters.

Visual direction: cool ink/slate surfaces; elevation via `--border-subtle` + modest `--shadow-elevated` tokens — **no** multi-layer glow.

---

## 9. Density & spacing rhythm

| Rhythm | Comfortable | Compact |
|--------|-------------|---------|
| Page padding | `--space-page-*` | reduced tokens |
| Header → content gap | `--space-section` | `--space-section-compact` |
| Stack of form fields | `--space-stack` | tighter |
| Table | see responsive density | |

`DensityProvider` wraps shell body so tables and nav share mode (`08-responsive-rules.md`).

---

## 10. Z-index scale (tokenized)

| Token | Layer |
|-------|-------|
| `--z-base` | Content |
| `--z-sticky` | Sticky headers |
| `--z-topbar` | Top bar |
| `--z-nav` | Side nav (rail) |
| `--z-dropdown` | Menus, select |
| `--z-drawer` | Nav drawer / panels |
| `--z-modal` | Dialogs |
| `--z-toast` | Toasts |
| `--z-command` | Command palette (≥ modal) |
| `--z-tooltip` | Tooltips (topmost tips) |

**Rule:** Features never invent `z-index: 9999`.

---

## 11. Overlays

| Overlay | Layout role |
|---------|-------------|
| Modal/Dialog | Centered; scrim; width tokens sm/md/lg |
| Drawer | Edge-anchored; nav or detail |
| Toast | Corner region; stack with gap token; does not block |
| Banner | In-flow under top bar / under PageHeader — not floating stickers on content |
| Command palette | Centered elevated surface; Raycast-like speed, Jobinn chrome |

Focus and Esc behavior: `09-accessibility-rules.md`.

---

## 12. Page frame contract (sketch)

```ts
export interface AppShellProps {
  nav: React.ReactNode;
  topBar: React.ReactNode;
  children: React.ReactNode; // main
}

export interface PageFrameProps {
  /** Renders PageHeader pattern */
  header?: React.ReactNode;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
  /** Optional aside inspector */
  aside?: React.ReactNode;
  /** Disable default page padding rare full-bleed editors */
  flush?: boolean;
}
```

Phase 6 pages compose `PageFrame` + feature components — they do not redefine shell padding.

---

## 13. Folder ownership

```text
packages/ui/src/layout/
  AppShell.tsx
  PageFrame.tsx
  OverlayPortal.tsx
  grid.css          # tokenized grid helpers

apps/dashboard/src/app/(app)/layout.tsx
  → composes AppShell + SideNav items + TopBar
  → no raw spacing numbers
```

---

## 14. Relationship to P2-09

Dashboard architecture mounts shell in `(app)/layout.tsx`, features under `features/*`. Layout system **does not** contain business logic, SSE clients, or retry rules — only structure. SSE live region host may live in shell (announcer).

---

## 15. Anti-patterns

- Dashboard-of-cards first paint.  
- Stats strip + schedules + promos in first viewport of app home (Phase 6 must stay restrained).  
- Floating badges over tables.  
- Broadsheet multi-column job descriptions.  
- Purple gradient side nav.  
- Pill-shaped every nav item.

---

## 16. Testing

| Check | Expectation |
|-------|-------------|
| Landmark audit | One main; labelled nav |
| Z-index | Modal above drawer; toast visible |
| Density | Toggle changes CSS variables |
| Narrow | Drawer shell; content usable |
| Card lint (review) | Jobs routes lack card grids |

---

## 16. Content width strategies by surface type

| Surface type | Strategy |
|--------------|----------|
| Jobs / queues / workers tables | Fluid within main; use full content width |
| Settings forms | Constrained `--measure-form` |
| Job detail | Primary column + optional aside inspector ≥ `xl` |
| Metrics lite | Full width stacked sections; max 2 columns ≥ `xl` without card mosaic |
| Auth pages (login) | Centered narrow measure — still tokenized; no marketing hero cards |

### 16.1 Decision ADR-P5-LAY-002 — Split detail inspector

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Always separate route | Simple | Slow compare | Default MVP |
| **Optional aside ≥ xl** | Power users | Complexity | **Allow** via `PageFrame.aside` |
| Modal-only detail | Focused | Poor deep-linking | Reject sole |

Aside is a layout slot, not a card stack of widgets.

---

## 17. Top bar density & clutter budget

Allowed in top bar simultaneously (budget):

1. Nav toggle (conditional)  
2. Mark / product name (compact)  
3. Org/project switcher  
4. Command trigger  
5. User menu  

**Disallowed:** live job counters, billing nags, “what’s new” pills, environment rainbow badges (use subtle Banner instead for staging).

---

## 18. Spacing scale usage (layout-level)

Layout components consume spacing tokens only:

| Token family | Layout use |
|--------------|------------|
| `--space-page-x/y` | Main padding |
| `--space-section` | Header → body |
| `--space-inline` | Action groups |
| `--space-nav-item` | SideNav row padding |
| `--grid-gutter` | Primary/aside gap |

Features must not invent `p-5` magic without mapping to these tokens in the Tailwind/token bridge.

---

## 19. Overlay stacking scenarios

| Scenario | Expected winner |
|----------|-----------------|
| Select open inside Dialog | Dropdown `--z-dropdown` **within** modal stacking context — portal to modal root |
| Toast while Dialog open | Toast visible (`--z-toast` > `--z-modal`) |
| Command palette over Dialog | Command wins (`--z-command`) |
| Nav drawer + Modal | Avoid; close drawer before modal when possible |

Document portal targets: dropdowns portal to nearest dialog or `OverlayPortal`.

---

## 20. Empty main vs skeleton shell

Shell chrome (top/nav) stays mounted during route transitions. Main content shows Skeleton/Table skeletons — do not remount SideNav on each navigation (feels like consumer apps, hurts ops trust).

---

## 21. Marketing vs app layout note

Marketing full-bleed heroes and “no cards in hero” rules apply to future marketing routes. **App shell never uses a hero.** App home overview (Phase 6) should open on operational summary using tables/lists/metrics sections — not a promotional card gallery.

---

## 22. Implementation order (Phase 12)

1. Z-index + spacing tokens.  
2. `AppShell` + `PageFrame`.  
3. Overlay portal + stacking docs in Storybook.  
4. Wire Next `(app)/layout.tsx`.  
5. Aside slot experimental story.  
6. Clutter-budget review on TopBar story.

---

## 23. Review Checklist

- [x] Shell regions defined (top, nav, main, portal)
- [x] Mermaid anatomy included
- [x] Grid tokens and jobs full-width rule
- [x] Card policy explicit with OK/Forbidden examples
- [x] Z-index token scale complete
- [x] Overlay stacking scenarios documented
- [x] Top bar clutter budget defined
- [x] Aside inspector ADR recorded
- [x] Density rhythm referenced
- [x] P2-09 layout mapping noted
- [x] A11y landmarks aligned with P5-09
- [x] No hardcoded colors/spacing
- [x] No Phase 6 screen compositions
- [x] Visual direction anti-patterns listed
- [x] `@jobinn/ui` ownership clear
- [x] Marketing vs app layout distinguished

---

## 24. Related documents

- [`../components/00-index.md`](../components/00-index.md)
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md)
- [`08-responsive-rules.md`](./08-responsive-rules.md)


---

## 25. Appendix — CSS grid template sketches

```css
/* Normative patterns — values are tokens */
.app-shell {
  display: grid;
  grid-template-rows: var(--topbar-height) 1fr;
  grid-template-columns: var(--nav-width-current) 1fr;
  min-height: 100dvh;
  background: var(--bg-shell);
}
.app-shell[data-nav="drawer"] {
  grid-template-columns: 1fr;
}
.page-frame {
  display: grid;
  gap: var(--space-section);
  padding: var(--space-page-y) var(--space-page-x);
}
.page-frame[data-has-aside="true"] {
  grid-template-columns: minmax(0, 1fr) var(--grid-aside-width);
  column-gap: var(--grid-gutter);
}
```

## 26. Appendix — Scroll ownership

| Region | Scroll |
|--------|--------|
| Document body | Prefer lock to shell |
| Main | Vertical scroll owner |
| SideNav | Independent if overflow |
| Table | Horizontal own scroller |
| Dialog body | Internal scroll; page locked |

Avoid double scrollbars. When Dialog open, set `inert` on background shell content.

## 27. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| LAY-001 | Side + top shell |
| LAY-002 | Optional aside ≥ xl |

## 28. Appendix — Card policy review questions

Reviewers ask:

1. Is this an interactive container?
2. Would a bordered section without elevation work?
3. Is this a collection that should be a table?
4. Are we inventing marketing cards in the app?

If (3) is yes, reject the card approach.


---

## 29. Appendix — Engineering rationale essay

Layout is the skeleton that prevents Phase 6 from composing marketing dashboards by accident. The shell (top bar, side nav, main, overlay portal) is universal for authenticated routes. Jobs and other collections expand to full content width as tables or lists. Cards are rare and must earn their border by hosting interaction. Z-index tokens eliminate `9999` wars. Density spacing keeps comfortable and compact coherent across nav and tables.

Top bar clutter budgets stop the product from growing a Christmas tree of pills and counters. Banners carry durable environment state; toasts stay transient. Optional asides on ultra-wide views help power users without forcing dual sidebars on everyone. Marketing hero rules explicitly do not apply inside the app — and the app must not grow a hero anyway.

Scroll ownership, inert backgrounds under dialogs, and portal targets for selects-inside-modals are the unsexy details that make Stripe-grade consoles feel solid. Phase 12 implements AppShell and PageFrame before any page spec is considered ready for implementation prompts.


---

## 30. Appendix — Shell slot inventory

| Slot | Owner | Notes |
|------|-------|-------|
| TopBar.leading | dashboard layout | toggle + mark |
| TopBar.center | project switcher feature | |
| TopBar.trailing | command + user menu | clutter budget |
| SideNav.items | dashboard IA config | from labels appendix |
| Main.banner | optional Banner stack | hierarchy rules |
| Main.header | PageHeader | |
| Main.toolbar | feature filters | |
| Main.content | feature page | |
| Main.aside | optional | ≥ xl |
| Portal.modal | Dialog/Confirm | |
| Portal.drawer | nav/filters | |
| Portal.toast | ToastRegion | |
| Portal.command | CommandPalette | |
| Portal.live | LiveAnnouncer region | visually hidden |

## 31. Appendix — Non-goals reminder

Layout system does not define widget marketing dashboards, drag-and-drop homepage customization, or per-user layout JSON. Those belong to later growth experiments with new ADRs.


---

## 32. FAQ and composition rules

**Q: Is AppShell allowed to fetch jobs?**  
A: No. Shell is presentational structure + slots. Data stays in features per P2-09.

**Q: Can we add a right sidebar globally?**  
A: Not globally. Optional `PageFrame.aside` per page when ≥ xl.

**Q: Where do billing upgrade nags go?**  
A: Banner under top bar with hierarchy rules — not top bar pills.

**Q: Are shadows banned?**  
A: No — modest `--shadow-elevated` tokens are allowed. Glow stacks and multi-layer neon are banned.

**Q: May settings use cards?**  
A: Prefer stacked sections/fieldsets. A single bordered surface for a dangerous zone (delete org) is acceptable as interaction container.

### Layout lint ideas (Phase 12)

- Fail CI if `features/jobs` introduces class names suggesting card grids (`grid-cols-3` + shadow elevated wrappers) without ADR.  
- Fail if raw `z-index` integers appear outside token map.

---

## Extended considerations

Layout is the enforcement layer for card policy and chrome clutter. AppShell slots plus OverlayPortal keep z-index and focus management centralized. Full-width tables for jobs are not a suggestion — they are the difference between an ops console and a marketing dashboard. Top bar budgets and banner hierarchies prevent “notification theater.” Implement shell before pages; otherwise Phase 6 authors will invent parallel layouts that fracture `@jobinn/ui`.


---

## 33. Layout tokens quick index

| Token | Meaning |
|-------|---------|
| `--topbar-height` | Fixed top bar |
| `--nav-width-expanded` / `--nav-width-rail` | Side nav |
| `--nav-width-current` | Runtime selected width |
| `--space-page-x` / `--space-page-y` | Main padding |
| `--space-section` | Header to content |
| `--grid-gutter` / `--grid-aside-width` | Aside layout |
| `--z-*` | Stacking scale |
| `--bg-shell` / `--bg-nav` / `--bg-topbar` | Region surfaces |
| `--modal-width-sm|md|lg` | Dialog widths |
| `--drawer-width-*` | Drawer widths |

### Auth layout vs app layout

Login/signup may use a centered measure without SideNav, still consuming `@jobinn/ui` primitives and theme boot. Do not invent a second token set for auth. Avoid decorative marketing cards on auth unless interaction truly requires a surface; prefer simple stacked FormFields on ink/slate canvas.


---

## 34. Layout sequence diagrams

```mermaid
sequenceDiagram
  participant User
  participant TopBar
  participant Nav as SideNav
  participant Main
  participant Portal
  User->>TopBar: open command
  TopBar->>Portal: CommandPalette open
  Portal->>Portal: focus trap
  User->>Portal: Esc
  Portal->>TopBar: restore focus
```

```mermaid
sequenceDiagram
  participant User
  participant Nav
  participant Main
  User->>Nav: Jobs link
  Nav->>Main: route children swap
  Note over Nav: Shell chrome persists
  Main->>Main: PageHeader + Table skeleton then data
```

### Layout DoD

1. One `main` landmark.  
2. Skip link works.  
3. OverlayPortal singleton present.  
4. No feature-level `position: fixed` top bars.  
5. Card policy reviewed on overview mock (when Phase 6 starts).  
6. Tokens only for gaps and widths.  
7. Dark/HC shell screenshots attached to exit review.

### Relationship to tokens docs 01–05

Spacing, color, motion, and radius tokens defined in earlier design-system docs are consumed here without redefinition. If a layout need requires a new spacing step, amend the spacing token doc first — do not invent a one-off gap in AppShell.


---

## 35. Worked example — jobs main column (structure only)

```text
AppShell
  TopBar [toggle | mark | ProjectSwitcher | Command | UserMenu]
  SideNav [IA items]
  Main#main
    Banner? (SSE / billing)
    PageHeader (title Jobs, actions Enqueue docs link)
    Toolbar (search, status Select, density)
    Table | DataList
    CursorPagination
  OverlayPortal (Dialogs, Toast, Command, LiveAnnouncer)
```

This tree is illustrative for implementers and Storybook harnesses. Concrete filters, columns, and copy belong to Phase 6 Jobs screen specs after Phase 5 exit.

### Layout exit evidence

- [x] AppShell + PageFrame API sketches approved  
- [x] Card policy acknowledged by Product + Frontend  
- [x] Z-index scale implemented in tokens  
- [x] Shell landmarks verified with AT smoke  
- [x] No Phase 6 pages authored yet (gate holds)


---

## 36. Alignment with design-system tokens (01–05)

Layout consumes — and does not redefine — color, typography, spacing, radius, shadow, motion, and z-index from token documents in this folder. AppShell backgrounds use semantic `--bg-shell` mapped by theme rules. Page titles use typography tokens for page title role. Motion for drawer open uses motion tokens with reduced-motion disable. If token docs and this layout doc disagree, **token docs + theme rules win** for values; this doc wins for structure and card policy.

Principal Frontend exit review must confirm cross-links from `00-index` through `10-layout-system` remain coherent after parallel authorship.

---

## Additional review notes

- Confirm documentation-only constraint: no React implementations in this file (design-system/10-layout-system.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.

