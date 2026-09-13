# P5-C03 — Navigation & Feedback

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-C03` |
| **Phase** | 5 — Design System / Components |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Visual system** | **Ash & Lime** — monochrome chrome; **dark SideNav**; lime accents sparingly |
| **Package** | `@joborc/ui` (+ dashboard `components/layout`) |
| **Depends on** | [`01-primitives.md`](./01-primitives.md), [`02-patterns.md`](./02-patterns.md), [`00-index.md`](./00-index.md), design-system 08–10, [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Quality bar** | Clear IA · calm headers · honest progress · durable banners |

---

## 1. Purpose

Specify **navigation and feedback** components that frame every authenticated dashboard view under **Ash & Lime**:

AppShell · SideNav (dark) · TopBar · PageHeader · Banner · Progress · Breadcrumbs

These sit between layout shell and feature content — **no page compositions**, no data fetching inside `@joborc/ui`. ConfirmDialog remains specified in [`02-patterns.md`](./02-patterns.md) and is referenced here for destructive flows.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| NAV-G1 | AppShell defines landmark regions and density hooks |
| NAV-G2 | SideNav supports expanded / rail / drawer with **dark** surface |
| NAV-G3 | TopBar hosts project switcher, search, user menu slots |
| NAV-G4 | PageHeader standardizes titles/actions without metric carnivals |
| NAV-G5 | Banner handles durable notices (incl. SSE disconnect) |
| NAV-G6 | Progress communicates long job attempts honestly |
| NAV-G7 | Breadcrumbs clarify deep routes without duplicating SideNav |

---

## 3. Scope

### In scope

AppShell · SideNav · TopBar · PageHeader · Banner · Progress · Breadcrumbs

### Out of scope

CommandPalette (patterns), Table/Filters (patterns), Phase 6 final route map (draft IA labels allowed), feature-owned live data.

---

## 4. Hierarchy

```mermaid
flowchart TB
  AppShell --> SideNav
  AppShell --> TopBar
  AppShell --> Main
  TopBar --> Banner
  Main --> Breadcrumbs
  Main --> PageHeader
  PageHeader --> Actions
  Main --> Content
  Content --> Progress
  Overlay --> ConfirmDialog
```

### Landmark expectations

| Region | Landmark |
|--------|----------|
| SideNav | `<nav aria-label="Primary">` |
| TopBar | banner / complementary as appropriate |
| Main | `<main id="main">` with skip link target |
| Breadcrumbs | `<nav aria-label="Breadcrumb">` |

---

## 5. AppShell

### 5.1 Purpose

Frame authenticated dashboard: dark SideNav + TopBar + main content + overlay portals.

```ts
export interface AppShellProps {
  sidebar: React.ReactNode; // SideNav
  topbar: React.ReactNode;  // TopBar
  children: React.ReactNode; // main
  /** Rail vs expanded — controlled by app */
  navCollapsed?: boolean;
  banner?: React.ReactNode;
}
```

### 5.2 Behavior

- Skip link to `#main`.  
- Owns CSS grid/flex using layout tokens (`--nav-width-*`, `--topbar-height`).  
- Renders overlay portal root for Dialog / Drawer / CommandPalette.  
- Theme via `next-themes`; does not hardcode ash/lime hex.  
- Does not fetch; features inject slot content.

### 5.3 Tokens

`--bg-app`, `--bg-nav` (dark ash), `--bg-topbar`, `--border-subtle`, shell spacing tokens.

### 5.4 Decision (ADR-P5-NAV-001) — Shell ownership

| Option | Verdict |
|--------|---------|
| Each page invents chrome | Reject |
| **Single AppShell in app layout** | **Select** |

Wire from `app/(app)/layout.tsx` per P2-09. Features must not fork SideNav.

---

## 6. SideNav (dark)

### 6.1 Purpose

Primary IA for org/project-scoped sections. **Dark ash surface** by default (distinct from main content), lime/brand indicator for active — not glowing pills.

```ts
export interface SideNavItem {
  id: string;
  label: string;
  href: string;
  icon: JobOrcIconName;
  badgeCount?: number; // must include accessible text at render
  children?: Omit<SideNavItem, 'children' | 'icon'>[];
}

export interface SideNavProps {
  items: SideNavItem[];
  collapsed: boolean;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  currentPath: string;
  'aria-label'?: string; // default "Primary"
  /** Slot: org/project mark */
  header?: React.ReactNode;
  footer?: React.ReactNode;
}
```

### 6.2 Modes

| Mode | Width token | Labels |
|------|-------------|--------|
| Expanded | `--nav-width-expanded` | Visible |
| Rail | `--nav-width-rail` | Tooltip + `aria-label` |
| Drawer | `--drawer-width-nav` | Visible overlay (&lt; `lg`) |

### 6.3 Presentation tokens

| State | Visual |
|-------|--------|
| Surface | `--bg-nav` (dark monochrome) |
| Hover | `--bg-nav-hover` |
| Active | `--bg-nav-active` + brand indicator bar (`--brand`) |
| Section label | `--fg-nav-muted` |
| Icon / label | `--fg-nav` |

Active treatment: restrained lime/brand bar or underline token — **not** neon glow, **not** filled lime pill.

### 6.4 Behavior

Per responsive rules. Esc closes drawer; focus trap when modal drawer; route change closes mobile. Keyboard: Tab into nav; optional arrow list enhancement.

### 6.5 A11y

Current page `aria-current="page"`. Badge counts: “3 failed” not just “3”. Icons decorative when labels visible; meaningful in rail via label.

### 6.6 Decision (ADR-P5-NAV-002) — Nesting depth

| Option | Verdict |
|--------|---------|
| Deep trees | Reject |
| **≤1 nested level MVP** | **Select** |

### 6.7 Decision (ADR-P5-NAV-003) — Dark nav

| Option | Verdict |
|--------|---------|
| Nav matches light content always | Reject for Ash & Lime chrome |
| **Dark SideNav + light/dark main via theme** | **Select** |

---

## 7. TopBar

```ts
export interface TopBarProps {
  /** e.g. project switcher */
  start?: React.ReactNode;
  /** Search / command affordance */
  center?: React.ReactNode;
  /** Theme toggle, help, user Avatar menu */
  end?: React.ReactNode;
  /** Mobile: open SideNav drawer */
  onMenuClick?: () => void;
  showMenuButton?: boolean;
}
```

### Rules

- Height `--topbar-height`; border bottom `--border-subtle`; bg `--bg-topbar`.  
- Do not place primary marketing CTAs in TopBar for authenticated ops chrome.  
- Command open affordance may show `⌘K` hint — actual palette is CommandPalette pattern.  
- User menu: Avatar + Dropdown.  
- No metric pill clusters in TopBar.

### A11y

Icon-only controls require labels. Menu button on mobile: `aria-expanded` tied to drawer state.

---

## 8. Breadcrumbs

Uses Breadcrumb pattern API from [`02-patterns.md`](./02-patterns.md). Shell guidance:

- Typical: Org / Project / Section / Entity id  
- Do not duplicate entire SideNav path  
- Truncate middle on narrow; keep section + current reachable  
- Place above PageHeader inside main  

---

## 9. PageHeader

```ts
export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode; // StatusBadge, updated time
}
```

### Layout

```text
[Breadcrumbs]
[Title + meta] -------------------- [Actions]
[Description]
```

Spacing `--space-section` before content. Title `--font-size-page-title`. **No** hero image, **no** required stat strip, **no** card enclosure around the header itself.

### A11y

One `h1` per page via title. Actions group labelled if multiple icon-only controls.

### Action priority

| Priority | Control | Variant |
|----------|---------|---------|
| 1 | Primary create / enqueue / retry | `Button primary` (black) |
| 2 | Secondary | `Button secondary` |
| 3 | Overflow | `IconButton` / Dropdown |
| Rare highlight | Marketing-only surfaces | `Button accent` — **not** default ops headers |

Max **one** primary per header. Destructive → ghost/secondary + ConfirmDialog — not competing primary red vs create.

### Anti-patterns

Pill clusters of metrics; lime accent spam; embedding Filters (belong in toolbar below); purple underlines.

### Truncation

Long job IDs truncate mid-string with copy affordance. Titles ≤ two lines. Actions collapse to overflow before wrapping under title on narrow widths.

---

## 10. Banner

In-flow durable messages — billing limit, read-only mode, **SSE disconnected**, maintenance, staging notice.

```ts
export type BannerTone = 'info' | 'warning' | 'danger' | 'success' | 'neutral';

export interface BannerProps {
  tone?: BannerTone;
  title: string;
  description?: string;
  icon?: JobOrcIconName;
  action?: React.ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
}
```

### Placement

Under TopBar (preferred) or under PageHeader — **not** floating stickers over tables. Full content width. Tokens `--banner-bg-*`, border accent strip (semantic — brand only when informational brand moment, not every banner).

### vs Toast

| Banner | Toast |
|--------|-------|
| Durable / environmental | Transient / user action |
| Remains until resolved | Auto-dismiss |
| SSE disconnect | Retry queued |

### Stacking hierarchy

1. Security / session  
2. SSE disconnect / degraded live updates  
3. Billing spend limit  
4. Informational product notices  

If stack &gt; 2, collapse lower into “N notices” disclosure.

### A11y

`role="status"` or `role="alert"` for danger / disconnect. Dismiss labelled. Assertive for disconnect per a11y matrix.

---

## 11. Progress (long jobs)

Jobs may run minutes–hours. Progress must be **honest**.

```ts
export interface ProgressProps {
  /** 0–100; omit for indeterminate */
  value?: number;
  label: string; // visible status text required
  detail?: string; // e.g. "Attempt 2/5"
  tone?: 'brand' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
}
```

### Tokens

Track `--bg-control`; fill `--brand` or semantic. HC stronger border. Reduced motion: no shimmer — static bar + text.

### A11y

`role="progressbar"` with min/max/now when determinate; `aria-valuetext` from `label`. Always keep visible label.

### Decision (ADR-P5-NAV-004)

| Option | Verdict |
|--------|---------|
| Fake percent from elapsed time | **Reject** |
| Indeterminate + attempt text | **Select** when unknown |
| Determinate from worker-reported progress | Use when API provides |

Do not animate lime glow. Pair with StatusBadge on detail headers. Progress does not compute backoff — features supply view-model values.

### Pairing

```text
[StatusBadge] [Progress label/detail] [attempt meta]
```

On `succeeded`: show 100% briefly then hide — never leave indeterminate spinning after success.

---

## 12. Information architecture draft (labels only)

SideNav MVP item ids (Phase 6 finalizes routes):

| id | label | icon |
|----|-------|------|
| overview | Overview | LayoutDashboard |
| jobs | Jobs | ListTodo |
| queues | Queues | Layers |
| workers | Workers | Server |
| metrics | Metrics | Activity |
| schedules | Schedules | CalendarClock |
| api-keys | API keys | KeyRound |
| settings | Settings | Settings |
| billing | Billing | CreditCard |
| audit | Audit log | ScrollText |

Future items: hide until shipped (prefer) or `aria-disabled` + Tooltip “Coming soon”.

### Active matching

Longest-prefix match among items; do not mark Overview active for every route. App may pass resolved `active` flags.

```ts
export interface SideNavItemResolved extends SideNavItem {
  active: boolean;
}
```

---

## 13. Composition with folders

Target dashboard layout wiring:

```text
app/(app)/layout.tsx
  └── AppShell
        ├── SideNav          (components/layout or @joborc/ui)
        ├── TopBar
        ├── Banner slot
        └── children (pages)
              ├── Breadcrumbs
              ├── PageHeader
              └── feature content
```

ToastRegion + LiveAnnouncer + overlay portal live once at shell level.

---

## 14. Copy guidelines

| Surface | Guidance | Example |
|---------|----------|---------|
| Banner title | ≤ 80 chars | “Live updates disconnected. Reconnecting…” |
| Confirm (via pattern) | Verb + object | “Revoke API key?” |
| Progress label | ≤ 80 chars | “Attempt 2 of 5 · Running” |
| Page description | ≤ 160 chars | Direct, calm, no emoji |

Tone: ops-serious — Stripe/GitHub calm, Ash & Lime brand without marketing noise in chrome.

---

## 15. Scenarios (pattern-level, not pages)

### Cancel running job

PageHeader Cancel (`danger` ghost) → ConfirmDialog → loading → Toast or SSE status → Progress stops → StatusBadge `cancelled`. Focus returns to trigger.

### SSE disconnect

Banner tone danger/warning under TopBar, assertive once, stacks above billing notices. Progress on detail remains in content flow — do not overlay on Banner.

### Staging notice

Non-dismissible Banner warning: “Staging project — data may be reset.”

---

## 16. Testing

| Component | Checks |
|-----------|--------|
| AppShell | skip link, landmarks, portal root |
| SideNav | aria-current, drawer trap, rail tooltips, dark tokens, nest ≤1 |
| TopBar | menu button expanded, labelled icons |
| Breadcrumbs | link vs current, separator hidden |
| PageHeader | single h1, action priority, truncation |
| Banner | alert vs status; stack hierarchy; SSE assertive |
| Progress | valuetext; reduced motion; no fake % |

### A11y acceptance

- [ ] `aria-current` moves on route change  
- [ ] Drawer focus trap + restore  
- [ ] Rail tooltips match aria-labels  
- [ ] Breadcrumb current is not a link  
- [ ] PageHeader has one h1  
- [ ] Banner assertive for disconnect  
- [ ] Progress valuetext matches visible label  

---

## 17. Implementation order (Phase 12)

1. AppShell + portal root + skip link  
2. SideNav dark modes + IA items  
3. TopBar slots  
4. Breadcrumbs + PageHeader  
5. Banner + stacking  
6. Progress  
7. Storybook shell harness (fake IA/rows — not a Phase 6 page)  

---

## 18. Export surface (documentation target)

```ts
export { AppShell } from './app-shell';
export { SideNav } from './side-nav';
export { TopBar } from './top-bar';
export { PageHeader } from './page-header';
export { Banner } from './banner';
export { Progress } from './progress';
export { Breadcrumb as Breadcrumbs } from './breadcrumb'; // or re-export pattern
```

---

## 19. Decision log

| ADR | Selection |
|-----|-----------|
| NAV-001 | Single AppShell in app layout |
| NAV-002 | ≤1 SideNav nest level |
| NAV-003 | Dark SideNav chrome |
| NAV-004 | Honest progress; no fake % |

---

## 20. Token reference

| Component | Key tokens |
|-----------|------------|
| AppShell | app bg, nav width, topbar height |
| SideNav | `--bg-nav*`, `--fg-nav*`, brand active indicator, widths |
| TopBar | `--bg-topbar`, `--topbar-height`, border |
| Breadcrumbs | muted / current fg, inline gap |
| PageHeader | page title size, section space, action gap |
| Banner | `--banner-bg-*`, border tone |
| Progress | track / fill (brand or semantic), sizes |

---

## 21. FAQ

**Q: Can SideNav show live failed-job counts?**  
A: Yes as `badgeCount` with accessible text; throttle updates to avoid AT noise.

**Q: Accent Button in PageHeader?**  
A: Not for routine ops. Primary (black) only; accent reserved for rare marketing moments.

**Q: Progress after success?**  
A: Hide or brief 100% then remove.

**Q: Multiple ConfirmDialogs?**  
A: Never stack — serialize.

**Q: Banner dismiss persistence?**  
A: Feature-defined; security banners may be non-dismissible.

---

## 22. Review Checklist

- [ ] AppShell landmarks + portal + skip link documented  
- [ ] SideNav dark modes + tokens + a11y + nest ADR  
- [ ] TopBar slots + anti-metric-cluster rules  
- [ ] Breadcrumbs semantics / truncation  
- [ ] PageHeader anti-card / action priority / one primary  
- [ ] Banner vs Toast + stacking + SSE  
- [ ] Progress honesty ADR + StatusBadge pairing  
- [ ] IA draft labels listed  
- [ ] Tokens only; Ash & Lime respected  
- [ ] No Phase 6 page compositions  
- [ ] `@joborc/ui` + P2-09 + WCAG 2.2 AA+ cited  

---

## 23. Related

- [`00-index.md`](./00-index.md)
- [`01-primitives.md`](./01-primitives.md)
- [`02-patterns.md`](./02-patterns.md)
- [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md)
- [`../README.md`](../README.md)
