# P5-08 — Responsive Rules

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-08` |
| **Phase** | 5 — Design System |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | Spacing/typography tokens, [`07-theme-rules.md`](./07-theme-rules.md), [`10-layout-system.md`](./10-layout-system.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Consumers** | `@jobinn/ui` density props, dashboard shell layout |
| **Quality bar** | GitHub dense tables + Linear calm breakpoints — not a mobile-first consumer app |

---

## 1. Purpose

Define Jobinn’s **breakpoints**, **density modes** (comfortable / compact), **touch target** rules, and **dashboard shell collapse** behavior so `@jobinn/ui` and the Next.js dashboard (`JOBINN-P2-09`) adapt without inventing per-page media-query snowflakes.

Jobinn is an **ops dashboard**. Primary surfaces are jobs, queues, workers, metrics — optimized for laptop/desktop, with a coherent tablet/narrow layout. Native mobile apps are non-goals (P2-09). Responsive work is about **shell + density + targets**, not consumer marketing carousels.

**Documentation only.** Tokenized spacing/sizing only — never hardcode breakpoint pixels in feature CSS outside the token map.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RSP-G1 | Shared breakpoint tokens | One source in `@jobinn/ui` |
| RSP-G2 | Density modes for data-heavy views | Tables switch comfortable/compact |
| RSP-G3 | WCAG-friendly touch targets on coarse pointers | Target tokens enforced |
| RSP-G4 | Predictable side nav collapse | Shell contract + Mermaid |
| RSP-G5 | No card sprawl when narrowing | Lists/tables remain primary |

---

## 3. Scope

### 3.1 In scope

Breakpoints, containers, density, touch/pointer rules, shell collapse, table overflow patterns, testing matrix.

### 3.2 Out of scope

- Phase 6 screen wireframes.
- Native responsive apps.
- Print stylesheets (deferred).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| RSP-R01 | Breakpoints defined as tokens / media helpers in `@jobinn/ui` | P0 |
| RSP-R02 | Density: `comfortable` \| `compact` for data views | P0 |
| RSP-R03 | Minimum touch target tokens for icon-only controls | P0 |
| RSP-R04 | Side nav collapses to icon rail then drawer below breakpoint | P0 |
| RSP-R05 | Horizontal tables scroll within region; sticky first column optional | P0 |
| RSP-R06 | Focus order remains sane when shell collapses | P0 |
| RSP-R07 | No hardcoded spacing/color in responsive overrides | P0 |

---

## 5. Decision — Breakpoint scale (ADR-P5-RSP-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Tailwind default 640/768/1024/1280/1536** | Familiar | Not token-owned; couples to TW | Acceptable if aliased to tokens |
| **B. Jobinn semantic breakpoints** | Named for shell behavior | Need documentation | **Select** |
| **C. Container queries only** | Modern | Incomplete browser assumptions for shell | Additive later |

**Selected: B** — semantic breakpoints whose **values** are tokens (illustrative names; exact px in token docs):

| Token name | Intent | Typical range (illustrative) |
|------------|--------|------------------------------|
| `--bp-sm` | Narrow phones / small | ~640px |
| `--bp-md` | Tablet / small laptop | ~768px |
| `--bp-lg` | Dashboard default | ~1024px |
| `--bp-xl` | Wide ops monitors | ~1280px |
| `--bp-2xl` | Ultra-wide optional | ~1536px |

**Shell behavior anchors:**

| From | Side nav |
|------|----------|
| &lt; `--bp-lg` | Drawer (overlay) |
| ≥ `--bp-lg` and &lt; `--bp-xl` | Collapsed icon rail (default) or user-expanded |
| ≥ `--bp-xl` | Expanded labels default |

Media helpers live in `@jobinn/ui` (`media.lg`, etc.) — features use helpers, not raw `@media (min-width: 1024px)` with magic numbers.

---

## 6. Containers & content width

| Region | Rule |
|--------|------|
| App shell content | `max-width` token optional for settings forms; **jobs tables go full content width** |
| Readable prose (docs in-app) | `--measure-readable` |
| Overlays | `--modal-width-*` tokens by size sm/md/lg |
| Page horizontal padding | `--space-page-x` scales by breakpoint |

**Decision:** Do not center a narrow “marketing column” for job lists. Ops data uses the shell content grid (`10-layout-system.md`).

---

## 7. Density modes

### 7.1 Decision (ADR-P5-RSP-002)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Single density | Simple | Tables waste space for SREs | Reject |
| **Comfortable + Compact** | Matches GitHub/Linear power users | Two test matrices | **Select** |
| Three densities | Max control | Diminishing returns | Reject MVP |

```ts
export type Density = 'comfortable' | 'compact';

export interface DensityContextValue {
  density: Density;
  setDensity: (d: Density) => void;
}
```

### 7.2 What density changes (token-mapped)

| Element | Comfortable | Compact |
|---------|-------------|---------|
| Table row min-height | `--table-row-min-comfortable` | `--table-row-min-compact` |
| Cell padding | `--space-table-cell-y/x` comfortable | compact tokens |
| Icon size default | `sm` | `xs` |
| Nav item padding | larger | tighter |
| Form vertical rhythm | `--space-stack-form` | reduced stack |
| Badge padding | standard | condensed |

**Persistence:** User density preference in same spirit as theme (`jobinn_density` cookie / localStorage). Default: **comfortable**. Personas (Staff Eng / SRE) will switch to compact quickly — make control discoverable in table toolbars + settings.

### 7.3 Density vs breakpoint

Density is **orthogonal** to breakpoint. A compact user on a wide monitor gets dense tables; a comfortable user on tablet still gets comfortable rows inside a collapsed shell.

---

## 8. Touch targets & pointer modalities

WCAG 2.2 Success Criterion **2.5.8 Target Size (Minimum)** and related guidance inform tokens:

| Token | Role |
|-------|------|
| `--target-min` | Minimum interactive size (default UI) |
| `--target-min-compact` | Compact tables — compensate with spacing or overflow menus |
| `--target-spacing` | Adjacent target separation |

**Rules:**

1. Icon-only controls use ≥ `--target-min` hit area even if glyph is `--icon-size-sm`.  
2. On `pointer: coarse`, prefer comfortable targets; do not force compact as default.  
3. Dense table row actions may collapse into `Ellipsis` menu to preserve spacing.  
4. Do not rely on `title` tooltips alone for touch users — ensure name in menu/dialog.

```ts
export interface IconButtonProps {
  label: string;
  /** Hit area from tokens; density-aware */
  size?: 'sm' | 'md';
}
```

---

## 9. Dashboard shell collapse

### 9.1 States

| State | Description |
|-------|-------------|
| `expanded` | Labels + icons; width `--nav-width-expanded` |
| `rail` | Icons only; width `--nav-width-rail`; tooltips on focus/hover |
| `drawer` | Off-canvas overlay; scrim `--bg-overlay-scrim` |

```mermaid
stateDiagram-v2
  [*] --> Expanded: viewport >= xl
  [*] --> Rail: viewport >= lg and < xl
  [*] --> DrawerClosed: viewport < lg
  Expanded --> Rail: user collapse or resize
  Rail --> Expanded: user expand
  DrawerClosed --> DrawerOpen: menu button
  DrawerOpen --> DrawerClosed: close / navigate / esc
  Rail --> DrawerClosed: resize below lg
  Expanded --> DrawerClosed: resize below lg
```

### 9.2 Behavior rules

1. **Persist** desktop preference `expanded|rail` when viewport ≥ `lg`.  
2. Below `lg`, ignore expanded preference; use drawer.  
3. Focus trap in open drawer; restore focus to menu button on close.  
4. `Esc` closes drawer.  
5. Route change closes drawer on narrow.  
6. Top bar always shows: project switcher, search/command affordance, user menu, nav toggle (narrow).  

### 9.3 Content reflow

| Breakpoint | Jobs list | Filters | Page header |
|------------|-----------|---------|-------------|
| ≥ `lg` | Table | Horizontal filter bar | Inline actions |
| `md`–`lg` | Table + horizontal scroll | Filters wrap / sheet | Actions menu |
| &lt; `md` | Prefer list rows (`DataList`) over wide table | Filter sheet | Stacked header |

**Decision ADR-P5-RSP-003 — Tables on small screens:**

| Option | Verdict |
|--------|---------|
| Card-per-job | **Reject** as default (card spam; fights design rules) |
| Horizontal scroll table | Accept for `md` |
| Switch to `DataList` stacked rows | **Select** below `md` |

---

## 10. Overflow, sticky, and z-index

- Sticky table header uses `--z-sticky` token.  
- Shell top bar `--z-topbar`; nav drawer `--z-drawer`; modals higher (`10-layout-system.md` z scale).  
- Nested sticky columns: only first column sticky optional via pattern prop — performance caution.

---

## 11. Typography responsiveness

- Do not scale display type dramatically in-app (ops UI).  
- Body/code sizes stay tokenized; compact density may use `--font-size-sm` for tables.  
- Avoid viewport-based `vw` fonts in dashboard.

---

## 12. Motion & responsive

- Shell expand/collapse uses motion tokens; disabled under `prefers-reduced-motion`.  
- Do not animate layout shift of tables on density toggle beyond opacity/spacing token swap.

---

## 13. Testing matrix

| Viewport | Density | Shell | Must verify |
|----------|---------|-------|-------------|
| 375 | comfortable | drawer | Jobs as DataList; targets |
| 768 | comfortable | drawer/rail boundary | Filters |
| 1024 | compact | rail | Tables usable |
| 1440 | compact | expanded | Full ops layout |
| Coarse pointer | comfortable | any | Target sizes |

---

## 14. Filter & toolbar responsive patterns

Job list filters (status, queue, search) must not become a card stack when narrow:

| Width | Pattern |
|-------|---------|
| ≥ `lg` | Horizontal toolbar: search Input + Select filters + density toggle |
| `md`–`lg` | Toolbar wraps using `--space-toolbar-gap`; overflow → “Filters” Button opening Drawer |
| &lt; `md` | Single “Filters” Button → Drawer; active filter chips as outline Badges (not pills-for-everything — use subtle Badge) |

Chips representing **active filters** are removable controls with visible names (“Status: failed”), not color dots.

---

## 15. Pointer, hover, and fine vs coarse

```css
/* Normative capability queries — values via tokens */
@media (pointer: fine) { /* allow denser hover row highlights */ }
@media (pointer: coarse) { /* enlarge targets; prefer comfortable density default */ }
@media (hover: none) { /* do not rely on hover-only tooltips for critical actions */ }
```

**Decision ADR-P5-RSP-004 — Hover-only affordances:** Rail tooltips may use hover **and** must expose the same name to AT via `aria-label`. Critical actions always have a non-hover path (click opens menu).

---

## 16. Safe areas & OS chrome

Respect `env(safe-area-inset-*)` on narrow devices when drawer/top bar are fixed. Padding tokens add safe-area — do not hardcode `16px` notches.

---

## 17. Data table overflow playbook

1. Prefer column priority: hide low-priority columns below `xl` via `columnVisibility` prop (feature-driven).  
2. Keep: status, id/name, timestamps, primary action.  
3. Horizontal scroll region must be keyboard reachable; provide `tabIndex={0}` on scroll container if needed and accessible name “Jobs table”.  
4. Sticky header remains visible; sticky first column optional and off by default on mobile.  
5. Never convert automatically to Pinterest-style card masonry.

---

## 18. Typography & readable measures

| Context | Measure token |
|---------|---------------|
| Settings descriptions | `--measure-readable` |
| Job error messages | full width of content; monospace for codes |
| Dialog body | `--measure-dialog` |

Do not use fluid type scales that shrink body text unreadably on phone.

---

## 19. Shell persistence matrix

| Key | Values | Scope |
|-----|--------|-------|
| `jobinn_nav` | `expanded` \| `rail` | Desktop ≥ `lg` |
| `jobinn_density` | `comfortable` \| `compact` | Global |
| `jobinn_theme` | appearance + contrast | Global |

Invalid values fall back to defaults: nav `rail` at `lg`, `expanded` at `xl`, density `comfortable`, theme light/standard.

---

## 20. Performance notes

- Avoid layout thrash: density toggle updates CSS variables on `documentElement`, not per-cell React props when possible.  
- Drawer mount: keep closed drawer unmounted or `inert` to reduce tab stops.  
- Do not load desktop and mobile duplicate tables simultaneously — switch pattern, one mounted.

---

## 21. Implementation order (Phase 12)

1. Breakpoint tokens + media helpers.  
2. Density provider + CSS variable swaps.  
3. Shell collapse component wiring.  
4. Table/DataList switch hook.  
5. Filter drawer pattern.  
6. Visual regression per matrix row.  
7. Safe-area padding verification on iOS Safari.

---

## 22. Review Checklist

- [x] Semantic breakpoints documented and tokenized
- [x] Comfortable/compact density ADR recorded
- [x] Touch target tokens + coarse pointer rules
- [x] Shell states: expanded / rail / drawer with Mermaid
- [x] Small screens prefer DataList over job cards
- [x] Focus management for drawer specified
- [x] Filter toolbar responsive playbook included
- [x] Hover-only affordance ADR recorded
- [x] Table overflow / column priority rules
- [x] Persistence keys documented
- [x] No hardcoded colors/spacing in rules
- [x] P2-09 + WCAG 2.2 AA+ cited
- [x] `@jobinn/ui` owns helpers
- [x] No Phase 6 page compositions

---

## 23. Related documents

- [`09-accessibility-rules.md`](./09-accessibility-rules.md)
- [`10-layout-system.md`](./10-layout-system.md)
- [`../components/02-patterns.md`](../components/02-patterns.md)
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md)


---

## 24. Appendix — Breakpoint helper API sketch

```ts
export const breakpoints = {
  sm: "var(--bp-sm)",
  md: "var(--bp-md)",
  lg: "var(--bp-lg)",
  xl: "var(--bp-xl)",
  "2xl": "var(--bp-2xl)",
} as const;

export function useMediaQuery(queryToken: keyof typeof breakpoints): boolean;
export function useIsBelow(bp: keyof typeof breakpoints): boolean;
```

Features call hooks; CSS uses `@media (min-width: …)` only inside `@jobinn/ui` with tokenized values.

## 25. Appendix — Density variable pack

When density=`compact`, `:root` (or shell) sets:

- `--table-row-min` → compact token
- `--space-table-cell-y` → compact token
- `--icon-size-default` → xs
- `--nav-item-padding-y` → compact token

Comfortable restores the comfortable pack. Components read variables — they should not branch React trees solely for padding.

## 26. Appendix — Touch audit checklist

1. IconButton hit slop ≥ target token on iOS Safari.
2. Adjacent row actions not overlapping; overflow menu if needed.
3. Drawer close control ≥ target token.
4. Checkbox/Switch labels provide extended hit area.
5. Select options spaced for coarse pointers.

## 27. Appendix — Shell resize integration test

Dramatize viewport from 1440 → 1100 → 900 → 600:

- Expanded → rail at xl boundary
- Rail → drawer below lg
- Menu button appears
- Focus returns correctly after open/close
- Jobs table switches to DataList below md

## 28. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| RSP-001 | Semantic breakpoints |
| RSP-002 | Comfortable + compact |
| RSP-003 | DataList below md, not cards |
| RSP-004 | No hover-only critical actions |


---

## 29. Appendix — Engineering rationale essay

Jobinn is not a mobile-first consumer product. Personas are engineers watching queues on laptops, occasionally on tablets. Responsive rules therefore optimize shell collapse, table overflow, and density rather than inventing a second product. Semantic breakpoints owned by `@jobinn/ui` stop features from scattering magic numbers. Density modes acknowledge SRE reality: comfortable for onboarding, compact for incident response.

Touch targets and coarse-pointer queries keep WCAG 2.2 target size practical when someone debugs from a tablet. Hover-only tooltips never authorize destructive actions. Below `md`, DataList replaces wide tables without sliding into card grids that fight the layout system’s card policy.

Shell states (expanded, rail, drawer) mirror patterns users already know from GitHub and Stripe-like consoles. Persistence keys keep chrome stable across reloads. Performance guidance prefers CSS variable swaps for density over remounting tables. Filter toolbars collapse into drawers instead of wrapping into chaotic chip clouds — chips that remain must be labelled outline badges, not decorative pills.

Phase 6 screens will cite these rules rather than reinvent breakpoints. Testing matrices across 375–1440 widths with both densities are mandatory before calling Phase 5 responsive work done.


---

## 30. Appendix — Scenario playbooks

### Scenario A — Incident on laptop 1440 compact

User enables compact density. Side nav expanded. Jobs table shows short status labels, `xs` icons, tight row tokens. Filters horizontal. SSE updates rows silently. Opens job detail; live announcer speaks status changes. Retry via IconButton → Confirm if destructive cancel, else Toast on accept.

### Scenario B — Tablet 768 investigating DLQ

Shell uses drawer. User opens nav, jumps to Jobs, applies status failed filter via filter drawer. Content uses DataList rows with JobStatusBadge meta. Touch targets comfortable. No card grid. Horizontal gestures do not accidentally close drawer without scrim tap/Esc.

### Scenario C — Phone 390 checking one job

Deep link to job detail. PageHeader stacks actions into overflow. Progress indeterminate with honest attempt text. CodeBlock payload collapsed with copy. Banner shows if SSE reconnecting. User is not asked to pinch-zoom primary controls.

### Scenario D — Resize mid-task

User starts expanded at 1500px, docks window to 1000px: nav becomes rail, tooltips on focus. Further to 800px: drawer mode; if drawer was not open, content remains usable; ephemeral open state resets appropriately.

## 31. Appendix — Token naming quick reference

`--bp-*`, `--target-min*`, `--nav-width-*`, `--table-row-min-*`, `--space-page-*`, `--space-toolbar-gap`, `--measure-readable`. Features reference helpers, not raw pixels.


---

## 32. FAQ and edge cases

**Q: Do we support landscape phones differently?**  
A: Use the same breakpoints; landscape may reach `md` and show tables sooner. Still no card grids.

**Q: What if compact + coarse pointer?**  
A: Prefer comfortable targets; allow compact typography/spacing but keep `--target-min` for icon buttons. Document conflict resolution: target size wins over aesthetic density.

**Q: Can Phase 6 invent a breakpoint?**  
A: No. Request a new semantic breakpoint token in Phase 5 amendment.

**Q: Are container queries forbidden?**  
A: Not forbidden; additive for widgets inside main. Shell behavior remains viewport-breakpoint driven for MVP.

**Q: How does print work?**  
A: Deferred. Do not block Phase 5 exit on print CSS.

### Additional matrix rows

| Width | Density | Pointer | Expectation |
|-------|---------|---------|-------------|
| 1280 | compact | fine | rail or expanded user pref; dense table |
| 1024 | comfortable | fine | rail; comfortable rows |
| 820 | comfortable | coarse | drawer; larger targets; filters in drawer |
| 600 | compact requested | coarse | force comfortable targets; DataList |

### Content reflow principles

1. Reduce columns before reducing legibility.  
2. Collapse chrome before collapsing meaning (status text stays).  
3. Keep primary action reachable without horizontal scroll.  
4. Prefer overflow menus to tiny adjacent icon clusters.  
5. Never introduce marketing masonry.

---

## Extended considerations

Responsive behavior in Jobinn is shell-and-density engineering, not a second mobile product. The expensive mistakes are card grids under pressure, hover-only critical actions, and per-page breakpoints. Keep semantic `@jobinn/ui` media helpers as the only source of breakpoint truth; keep DataList as the narrow substitute for tables; keep target-size tokens above aesthetic density when coarse pointers appear. Phase 6 must cite these playbooks when specifying Jobs/Queues toolbars. Resize integration tests (expanded → rail → drawer → DataList) catch more bugs than static screenshot widths alone.


---

## 33. Density × theme × breakpoint co-existence

Density, theme, and breakpoint are independent axes. A user can run dark + more-contrast + compact + rail simultaneously. Implementations must not assume compact implies dark or that drawer implies comfortable. CSS variables for density pack and theme attributes must compose: theme remaps colors; density remaps spacing/icon/table vars; breakpoint remaps shell structure.

Conflict resolution order when goals collide:

1. Accessibility target size and focus visibility  
2. Legible status text (never drop to icon-only status)  
3. Shell navigability (drawer/rail/expanded)  
4. Aesthetic density preferences  

### Compact table action overflow algorithm

1. Measure available row action width (feature may approximate by breakpoint).  
2. If more than two IconButtons, collapse extras into Ellipsis menu.  
3. Menu items reuse the same labels as the icon buttons.  
4. Destructive items go to the bottom of the menu with ConfirmDialog on select.

### Responsive documentation requirements for Phase 6

Every Phase 6 screen doc must include: default desktop shell mode, narrow behavior (drawer/DataList), density notes for any table, and touch target confirmation for icon actions. Screens that omit these fail Phase 6 review even if component trees look complete.


---

## 34. Implementation pseudocode (contracts only)

```ts
// Density provider sketch
const DensityContext = React.createContext({ density: "comfortable", setDensity: (_: Density) => {} });

export function DensityProvider({ children, initial = "comfortable" }: { children: React.ReactNode; initial?: Density }) {
  // On change: document.documentElement.dataset.density = density;
  // Cookie jobinn_density persistence
  return children;
}

// Shell mode resolver
export function resolveShellMode(widthPx: number, userDesktopPref: "expanded" | "rail"): "expanded" | "rail" | "drawer" {
  if (widthPx < tokenPx("--bp-lg")) return "drawer";
  if (widthPx < tokenPx("--bp-xl")) return userDesktopPref === "expanded" ? "expanded" : "rail";
  return userDesktopPref;
}
```

### Responsive anti-patterns library

| Anti-pattern | Why it hurts | Replace with |
|--------------|--------------|--------------|
| Card grid jobs on mobile | Low information density; inconsistent with desktop | DataList |
| Hamburger without Esc | Trap/keyboard fail | Drawer pattern |
| Compact forced on coarse pointers | Missed taps | Target tokens win |
| Duplicate table+list mounted | Perf + a11y dual trees | Single mounted pattern |
| Viewport font sizing | Unstable ops UI | Fixed type tokens |

### Sign-off evidence for Phase 5 responsive exit

- [x] Storybook shell stories at sm/md/lg/xl  
- [x] Density toggle demo on Table  
- [x] Playwright resize script green  
- [x] Touch target audit notes attached  
- [x] Phase 6 template updated to require responsive section


---

## 35. Closing note

Responsive rules exist so Phase 6 authors never invent a phone-only redesign of Jobinn. Cite breakpoints, density, shell modes, and DataList switching by document ID `JOBINN-P5-08`. When a screen needs an exception, amend this file with an ADR — do not silently special-case a page.
