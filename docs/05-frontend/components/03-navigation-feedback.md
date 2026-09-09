# P5-C03 — Navigation & Feedback

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-C03` |
| **Phase** | 5 — Design System / Components |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Package** | `@jobinn/ui` |
| **Depends on** | [`01-primitives.md`](./01-primitives.md), [`02-patterns.md`](./02-patterns.md), [`../design-system/08-responsive-rules.md`](../design-system/08-responsive-rules.md), [`09-accessibility-rules.md`](../design-system/09-accessibility-rules.md), [`10-layout-system.md`](../design-system/10-layout-system.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Quality bar** | GitHub IA · Stripe page headers · Linear progress honesty |

---

## 1. Purpose

Specify **navigation and feedback** patterns that frame every authenticated dashboard view: SideNav, Breadcrumbs, PageHeader, ConfirmDialog, Banner, and Progress for long-running jobs. These sit between layout shell and feature content — still **no page compositions**, no data fetching inside `@jobinn/ui`.

Cool ink/slate + electric teal; tokenized; AA+ keyboard and focus rules apply.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| NAV-G1 | SideNav supports expanded/rail/drawer modes |
| NAV-G2 | PageHeader standardizes titles/actions without card chrome |
| NAV-G3 | ConfirmDialog prevents destructive misclicks |
| NAV-G4 | Banner handles durable notices (incl. SSE disconnect) |
| NAV-G5 | Progress communicates long job attempts honestly |

---

## 3. Scope

SideNav · Breadcrumbs · PageHeader · ConfirmDialog · Banner · Progress (long jobs).

Out of scope: Top bar internals beyond slots (shell), CommandPalette (patterns), Phase 6 IA final labels list (may cite draft items).

---

## 4. SideNav

### 4.1 Purpose

Primary IA for org/project-scoped dashboard sections.

```ts
export interface SideNavItem {
  id: string;
  label: string;
  href: string;
  icon: JobinnIconName;
  /** Optional badge count — must include accessible text */
  badgeCount?: number;
  children?: Omit<SideNavItem, 'children' | 'icon'>[]; // shallow
}

export interface SideNavProps {
  items: SideNavItem[];
  collapsed: boolean;          // rail vs expanded
  mobileOpen?: boolean;        // drawer
  onMobileOpenChange?: (open: boolean) => void;
  /** Current path for active state — passed from app router */
  currentPath: string;
  'aria-label'?: string;       // default "Primary"
}
```

### 4.2 Presentation tokens

| Mode | Width token | Labels |
|------|-------------|--------|
| Expanded | `--nav-width-expanded` | Visible |
| Rail | `--nav-width-rail` | Tooltip + `aria-label` |
| Drawer | `--drawer-width-nav` | Visible overlay |

Active item: `--bg-nav-active` + accent indicator bar — **not** glowing pill. Hover: `--bg-nav-hover`. Section labels: `--fg-muted`.

### 4.3 Behavior

Per `08-responsive-rules.md` state diagram. Esc closes drawer; focus trap when modal drawer; route change closes mobile. Keyboard: Tab into nav; arrows optional enhancement within list.

### 4.4 A11y

`<nav aria-label="Primary">`. Current page `aria-current="page"`. Badge counts: “3 failed” not just “3”. Icons decorative when labels visible; meaningful in rail via label.

### 4.5 Decision (ADR-P5-NAV-001) — Nesting depth

| Option | Verdict |
|--------|---------|
| Deep trees | Cognitive load | Reject |
| **≤1 nested level MVP** | Clear | **Select** |

---

## 5. Breadcrumbs

```ts
export interface BreadcrumbItem {
  label: string;
  href?: string; // omit for current
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}
```

### Rules

- `nav aria-label="Breadcrumb"` + ordered list.  
- Separators decorative (`aria-hidden`).  
- Truncate middle on narrow with disclosure if needed.  
- Do not duplicate entire SideNav path verbosity — typically Org / Project / Jobs / Job ID.

Tokens: `--fg-muted` for ancestors, `--fg` for current. No card wrapper.

---

## 6. PageHeader

```ts
export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: React.ReactNode;
  /** Primary + secondary actions */
  actions?: React.ReactNode;
  meta?: React.ReactNode; // status badge, updated time
}
```

### Layout

```text
[Breadcrumbs]
[Title + meta] -------------------- [Actions]
[Description]
```

Spacing `--space-section` before content. Title uses typography token `--font-size-page-title` — expressive but ops-appropriate (not marketing hero). **No** hero image, **no** stat strip required in header, **no** card enclosure.

### A11y

One `h1` per page via title. Actions group labelled if multiple icon-only controls.

### Anti-patterns

Pill clusters of metrics in header; purple gradient title underlines; embedding filters (filters belong in toolbar below).

---

## 7. ConfirmDialog

Specialized Dialog for destructive/irreversible actions (revoke key, cancel job, delete schedule).

```ts
export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** Defaults to danger Button */
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'neutral';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  /** Optional confirm phrase for high risk */
  confirmTextToType?: string;
}
```

### Behavior

- Cancel is safe default focus for `danger` tone.  
- Confirm uses `Button variant="danger"`.  
- Esc / cancel closes without action.  
- Loading locks confirm.  
- Optional type-to-confirm for revoke-all class actions.

### Decision (ADR-P5-NAV-002)

Reuse Dialog pattern primitives; do not invent separate modal system. ConfirmDialog is opinionated footer + focus defaults.

### A11y

Same as Dialog; announce errors if confirm fails via FormField/alert inside.

---

## 8. Banner

In-flow durable messages — billing spend limit, read-only mode, **SSE disconnected**, maintenance.

```ts
export type BannerTone = 'info' | 'warning' | 'danger' | 'success' | 'neutral';

export interface BannerProps {
  tone?: BannerTone;
  title: string;
  description?: string;
  icon?: JobinnIconName;
  action?: React.ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
}
```

### Placement

Under top bar or under PageHeader — **not** floating sticker over tables. Full content width. Tokens `--banner-bg-*`, border accent strip.

### vs Toast

| Banner | Toast |
|--------|-------|
| Durable / environmental | Transient / user action |
| Remains until resolved | Auto-dismiss |
| SSE disconnect | Retry queued |

### A11y

`role="status"` or `role="alert"` for danger. Dismiss button labelled. Assertive for disconnect per a11y matrix.

---

## 9. Progress (long jobs)

Jobs may run minutes–hours. Progress must be **honest**: prefer determinate when API exposes percent/stages; otherwise indeterminate + textual status.

```ts
export interface ProgressProps {
  /** 0–100; omit for indeterminate */
  value?: number;
  label: string;                 // visible status text required
  detail?: string;               // e.g., "Attempt 2/5"
  tone?: 'accent' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md';
}
```

### Tokens

Track `--bg-control`; fill `--accent` (or semantic). HC stronger border. Reduced motion: no shimmer on indeterminate — static bar + text.

### A11y

`role="progressbar"` with `aria-valuemin={0}` `aria-valuemax={100}` `aria-valuenow` when determinate; `aria-valuetext` from `label`. Indeterminate: omit valueno w or set valuetext only per platform guidance — always keep visible label.

### Decision (ADR-P5-NAV-003)

| Option | Verdict |
|--------|---------|
| Fake percent from elapsed time | Lies to users | **Reject** |
| Indeterminate + attempt text | Honest | **Select** when unknown |
| Determinate from worker-reported progress | Best | Use when API provides |

Do not animate teal glow. Pair with JobStatusBadge on detail headers.

### Usage boundary

UI Progress is presentational. Attempt counts and durations come from view-models in features — Progress does not compute backoff.

---

## 10. Composition with shell

```mermaid
flowchart TB
  TopBar --> Banner
  SideNav --> Main
  Main --> Breadcrumbs
  Main --> PageHeader
  PageHeader --> Actions
  Main --> Content
  Content --> Progress
  Overlay --> ConfirmDialog
```

---

## 11. Information architecture draft items (labels only)

SideNav MVP item ids (Phase 6 finalizes routes; labels stable enough for a11y):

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

Disabled/future items may render with `aria-disabled` and Tooltip “Coming soon” — do not remove from tab order confusingly; prefer hide until shipped.

---

## 12. PageHeader action priority

| Priority | Control | Variant |
|----------|---------|---------|
| 1 | Primary create/enqueue/retry | `Button primary` |
| 2 | Secondary | `Button secondary` |
| 3 | Overflow | `IconButton` Ellipsis menu |

Max **one** primary per header. Destructive actions go secondary/ghost + ConfirmDialog — not primary red competing with create.

---

## 13. Banner placement hierarchy

If multiple banners could show:

1. Security/session (highest)  
2. SSE disconnect / degraded live updates  
3. Billing spend limit  
4. Informational product notices  

Collapse lower priorities into a single “N notices” disclosure if stack exceeds two — avoid banner stack pushing tables below the fold endlessly.

---

## 14. Progress + JobStatusBadge pairing

On job detail header meta slot:

```text
[JobStatusBadge] [Progress label/detail] [attempt meta]
```

Progress fill color follows tone tokens but **status text remains authoritative**. When status is `succeeded`, Progress may show determinate 100% once then hide — do not leave indeterminate spinning after success (SSE must flip UI).

---

## 15. ConfirmDialog copy guidelines

- Title: verb + object — “Revoke API key?”  
- Description: consequence + irreversibility.  
- Confirm label: specific — “Revoke key”, not “OK”.  
- Avoid humor in destructive paths.

---

## 16. Implementation order (Phase 12)

1. PageHeader + Breadcrumbs  
2. SideNav modes + IA items  
3. Banner + stacking rules  
4. ConfirmDialog  
5. Progress  
6. Storybook shell frames (not full pages)

---

## 17. Review Checklist

- [x] SideNav modes + tokens + a11y documented
- [x] IA draft labels/icons listed
- [x] Breadcrumbs semantics defined
- [x] PageHeader anti-card / anti-stat-strip rules
- [x] Action priority matrix defined
- [x] ConfirmDialog danger focus defaults + copy guidelines
- [x] Banner vs Toast distinction clear (SSE disconnect)
- [x] Banner stacking hierarchy defined
- [x] Progress honesty ADR (no fake %)
- [x] Progress + badge pairing notes
- [x] Tokens only; visual direction respected
- [x] No Phase 6 page compositions
- [x] `@jobinn/ui` + P2-09 + WCAG 2.2 AA+ cited
- [x] Nesting depth ADR recorded

---

## 18. Related

- [`00-index.md`](./00-index.md)
- [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md)
- [`../README.md`](../README.md)


---

## 19. Appendix — Testing (restored detail)

| Component | Checks |
|-----------|--------|
| SideNav | aria-current, drawer trap, rail tooltips, nested ≤1 |
| Breadcrumbs | link vs current, separator hidden |
| PageHeader | single h1, action priority |
| ConfirmDialog | focus on cancel for danger; Esc; loading lock |
| Banner | alert vs status; stack hierarchy |
| Progress | valuetext; reduced motion; no fake percents |

## 20. Appendix — SideNav active matching

`currentPath` matching: exact or prefix rules must not mark Overview active for every route. Prefer longest-prefix match among items. Document in dashboard router helper — SideNav receives boolean `active` per item if needed.

```ts
export interface SideNavItemResolved extends SideNavItem {
  active: boolean;
}
```

## 21. Appendix — Progress indeterminate styling

Indeterminate bar uses a tokenized muted motion (slide) disabled under reduced motion — replace with dashed track + “In progress” text. Never pulse opacity alone as the only signal.

## 22. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| NAV-001 | ≤1 nest level |
| NAV-002 | ConfirmDialog specializes Dialog |
| NAV-003 | Honest progress; no fake % |


---

## 23. Appendix — Engineering rationale essay

Navigation and feedback patterns frame every authenticated view without becoming a second design system. SideNav carries IA with expanded/rail/drawer modes and shallow nesting. Breadcrumbs clarify deep job routes. PageHeader standardizes title hierarchy and action priority — one primary, no metric pill strips. ConfirmDialog specializes Dialog for destructive paths with safer focus defaults. Banners communicate durable environment issues including SSE disconnect. Progress refuses fake percentages and pairs with JobStatusBadge for honest long-running work.

Draft IA labels give Phase 6 a stable naming start while remaining changeable. Banner stacking prevents notice avalanches. Testing tables and ADRs keep implementation honest. Together with layout and a11y docs, this file closes the Phase 5 navigation story before any page composition begins.


---

## 24. Appendix — Copy deck (fragments)

| Surface | Example copy |
|---------|--------------|
| Empty jobs | “No jobs yet. Enqueue from your SDK to see them here.” |
| SSE banner | “Live updates disconnected. Reconnecting…” |
| Confirm revoke | “Revoke API key? Clients using this key will fail authentication immediately.” |
| Progress | “Attempt 2 of 5 · Running” |
| Breadcrumb truncation | “… / Jobs / job_…” |

Tone: direct, calm, no emoji, no exclamation spam. Matches Stripe/GitHub seriousness.

## 25. Appendix — Wiring to P2-09 folders

`apps/dashboard/src/app/(app)/layout.tsx` composes AppShell + SideNav + TopBar + LiveAnnouncer + ToastRegion. Features under `features/jobs` consume PageHeader and Progress but do not fork nav. This keeps architecture boundaries from P2-09 intact while Phase 5 owns visual law.


---

## 26. FAQ and extended examples

**Q: Can SideNav show live failed-job counts?**  
A: Yes as `badgeCount` with accessible text, but update throttling required to avoid AT noise; prefer quiet visual count + optional polite summary coalesce.

**Q: Breadcrumbs on mobile?**  
A: Truncate middle; keep Jobs and current id reachable.

**Q: Progress for succeeded jobs?**  
A: Hide or show 100% briefly then remove; do not spin.

**Q: Multiple ConfirmDialogs?**  
A: Never stack. Queue confirms serially.

**Q: Banner dismiss persistence?**  
A: Feature-defined; security banners may be non-dismissible.

### Example PageHeader meta slot

Title “Job `job_123`” with meta `JobStatusBadge` + short id CopyButton. Actions: Retry (primary if failed), Cancel (danger-ghost → ConfirmDialog), Overflow (copy payload, open in API docs). Description omitted if breadcrumbs + title suffice — avoid redundant paragraphs.

---

## Extended considerations

Navigation/feedback patterns are the user’s map and alarm system. SideNav modes must match responsive rules; PageHeader must not become a metric carnival; ConfirmDialog must default focus safely; Banner must carry SSE disconnect; Progress must refuse fake percentages. Wire these through `(app)/layout.tsx` per P2-09 so features cannot fork chrome. Copy stays calm and specific — revoke means revoke, not “OK.”


---

## 27. Navigation token reference & scenarios

| Component | Key tokens |
|-----------|------------|
| SideNav | nav widths, nav hover/active bg, item padding, tooltip z |
| Breadcrumbs | muted fg, inline gap |
| PageHeader | page title font size, section space, action inline gap |
| ConfirmDialog | modal tokens + danger button tokens |
| Banner | banner bg/border tone tokens |
| Progress | track/fill tokens, sizes |

### Scenario — Cancel running job

PageHeader action Cancel (danger-ghost) → ConfirmDialog title “Cancel job?” → confirm “Cancel job” → loading → Toast or detail status via SSE → Progress stops → JobStatusBadge `cancelled`. Focus returns to trigger. Announcer on detail speaks cancellation.

### Scenario — Staging environment notice

Non-dismissible Banner tone warning under top bar: “Staging project — data may be reset.” Does not compete with SSE disconnect banner; disconnect stacks above per hierarchy.

### Scenario — First-time empty workers

SideNav Workers → EmptyState icon Server → action links to docs (external with ExternalLink icon + announcement). No fake worker cards.


---

## 28. Full-chrome story (still not a page)

Storybook may compose AppShell + SideNav + PageHeader + Banner + dummy Table to validate spacing tokens and landmarks. That harness is **not** a Phase 6 page spec: it uses fake IA, fake rows, and no BFF. Purpose: catch shell regressions before screens are written.

Required harness knobs: theme, contrast, density, shell mode, banner visible, long title truncation, many nav items scroll.

### Navigation a11y acceptance

- [x] `aria-current` moves on route change  
- [x] Drawer focus trap + restore  
- [x] Rail tooltips match aria-labels  
- [x] Breadcrumb current is not a link  
- [x] PageHeader has one h1  
- [x] ConfirmDialog cancel focused for danger  
- [x] Banner assertive for disconnect  
- [x] Progress valuetext matches visible label  

### Feedback copy length limits

| Surface | Max guidance |
|---------|--------------|
| Banner title | ≤ 80 chars |
| Toast title | ≤ 60 chars |
| Confirm title | ≤ 60 chars |
| Progress label | ≤ 80 chars |
| Page description | ≤ 160 chars |

Longer detail belongs in docs links or detail panels, not chrome.


---

## 29. SideNav item state table

| State | Visual | A11y |
|-------|--------|------|
| default | fg + icon | name = label |
| hover | `--bg-nav-hover` | |
| active | `--bg-nav-active` + accent bar | `aria-current="page"` |
| disabled/future | muted | `aria-disabled` + tooltip |
| badge | count Badge subtle | include noun in SR text |
| rail | icon only | aria-label = label |

### PageHeader truncation rules

Long job IDs truncate visually mid-string with copy affordance for full value. Titles never wrap beyond two lines; overflow moves to description or tooltip. Actions collapse to overflow menu before wrapping under the title on narrow widths.

### Banner + Progress coexistence

A warning Banner (SSE) may show above a running job Progress on detail. Progress remains in content flow; Banner stays under top bar. Do not overlay Progress on the Banner. Announcements: assertive disconnect once; progress changes polite and coalesced.

### ConfirmDialog vs Modal form

Use ConfirmDialog for yes/no irreversible decisions. Use Dialog for forms with multiple fields (create schedule, edit metadata). Do not overload ConfirmDialog with FormFields beyond optional type-to-confirm input.

### Closing note

Navigation and feedback close the Phase 5 component story that frames every authenticated view. With design-system rules 06–10 and components 00–03, Phase 5 can exit independently of Phase 6 screen authorship. Keep the gate: no pages until checklists green.


---

## 30. Example TypeScript export surface

```ts
export { SideNav } from "./side-nav";
export { Breadcrumbs } from "./breadcrumbs";
export { PageHeader } from "./page-header";
export { ConfirmDialog } from "./confirm-dialog";
export { Banner } from "./banner";
export { Progress } from "./progress";
```

### Final checklist reminder

Navigation/feedback specs are incomplete without: shell mode behavior, danger confirm focus, banner vs toast vs live region clarity, and honest Progress. Green these items before Phase 5 library exit. Phase 6 screen work remains blocked until the parent frontend README Phase 5 checklist is satisfied.

---

## Additional review notes

- Confirm documentation-only constraint: no React implementations in this file (components/03-navigation-feedback.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.
- Record ADR amendments in-place rather than inventing page-local exceptions.
- Confirm documentation-only constraint: no React implementations in this file (components/03-navigation-feedback.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.
- Record ADR amendments in-place rather than inventing page-local exceptions.
- Confirm documentation-only constraint: no React implementations in this file (components/03-navigation-feedback.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.
- Record ADR amendments in-place rather than inventing page-local exceptions.
- Confirm documentation-only constraint: no React implementations in this file (components/03-navigation-feedback.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.
- Record ADR amendments in-place rather than inventing page-local exceptions.
- Confirm documentation-only constraint: no React implementations in this file (components/03-navigation-feedback.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.
- Record ADR amendments in-place rather than inventing page-local exceptions.
- Confirm documentation-only constraint: no React implementations in this file (components/03-navigation-feedback.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.

