# Responsive Rules — Jobinn (Ash & Lime)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-08` |
| **Phase** | 5 — Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Supersedes** | Ink & Signal / teal / Geist responsive guidance (2026-09-09 drafts) |
| **Depends on** | Spacing/typography tokens, [`07-theme-rules.md`](./07-theme-rules.md), [`10-layout-system.md`](./10-layout-system.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Consumers** | `@jobinn/ui` density props, dashboard shell layout |
| **Stack** | Next.js App Router · Tailwind CSS · shadcn/ui · Lucide · Framer Motion · next-themes · CSS variables |
| **Quality bar** | GitHub dense tables + Linear calm breakpoints — ops dashboard, not consumer mobile-first |

---

## 1. Purpose

Define Jobinn’s **Ash & Lime** breakpoints, shell collapse, density, touch targets, and content reflow so `@jobinn/ui` and the Next.js dashboard adapt without per-page media-query snowflakes.

Jobinn is an **ops dashboard**. Primary surfaces are jobs, queues, workers, metrics — optimized for **Desktop / Laptop / Tablet / Mobile**, with coherent narrow layouts. **Never hide critical ops information** — reflow tables and lists intelligently.

Normative chrome:

| Chrome | Value |
|--------|-------|
| Sidebar expanded | **280px** |
| Top bar | **72px** |
| Container padding | **32px** → **16px** mobile |

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| RSP-G1 | Named device classes: Desktop / Laptop / Tablet / Mobile | Shared breakpoint tokens |
| RSP-G2 | Sidebar 280 → icon rail → drawer | Shell contract |
| RSP-G3 | Topbar 72px; padding 32→16 | Tokenized |
| RSP-G4 | Touch targets ≥40px | Enforced |
| RSP-G5 | Critical ops info never hidden | Reflow playbook |
| RSP-G6 | Density comfortable / compact | Data-heavy views |

---

## 3. Scope

### 3.1 In scope

Breakpoints, containers, density, touch/pointer, shell collapse, table/list reflow, filter toolbars, testing matrix.

### 3.2 Out of scope

- Phase 6 full screen wireframes.  
- Native apps.  
- Print stylesheets (deferred).  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| RSP-R01 | Breakpoints as tokens / media helpers in `@jobinn/ui` | P0 |
| RSP-R02 | Classes: Desktop / Laptop / Tablet / Mobile documented | P0 |
| RSP-R03 | Sidebar **280px** expanded; collapse to icon rail / drawer | P0 |
| RSP-R04 | Topbar height **72px** | P0 |
| RSP-R05 | Container padding **32px** desktop → **16px** mobile | P0 |
| RSP-R06 | Touch targets ≥ **40px** | P0 |
| RSP-R07 | Never hide critical ops info — reflow intelligently | P0 |
| RSP-R08 | Density `comfortable` \| `compact` | P0 |
| RSP-R09 | Jobs: Table / DataList — not card grids when narrowing | P0 |
| RSP-R10 | Focus order sane when shell collapses | P0 |
| RSP-R11 | No hardcoded spacing/color in responsive overrides | P0 |

---

## 5. Decision — Breakpoint scale (ADR-P5-RSP-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Tailwind defaults only | Familiar | Not Jobinn-named | Alias OK |
| **Semantic Jobinn breakpoints + device classes** | Shell behavior clear | Need docs | **Select** |
| Container queries only | Modern | Incomplete for shell MVP | Additive later |

### 5.1 Device classes

| Class | Intent | Typical width | Shell |
|-------|--------|---------------|-------|
| **Desktop** | Wide ops monitors | ≥1440 | Sidebar **280px** expanded default; content max 1280 within 1440 frame |
| **Laptop** | Default dashboard | ≥1024 and &lt;1440 | Sidebar expanded or user rail; full ops layout |
| **Tablet** | Mid | ≥768 and &lt;1024 | Icon **rail** or **drawer**; tables scroll / wrap filters |
| **Mobile** | Narrow | &lt;768 | **Drawer** nav; padding 16; DataList for jobs |

### 5.2 Breakpoint tokens (illustrative px; exact in tokens)

| Token | Intent | Typical |
|-------|--------|---------|
| `--bp-sm` | Mobile upper | ~640px |
| `--bp-md` | Tablet | ~768px |
| `--bp-lg` | Laptop | ~1024px |
| `--bp-xl` | Desktop content | ~1280px |
| `--bp-2xl` | Wide frame | ~1440px |

**Shell anchors:**

| Viewport | Side nav |
|----------|----------|
| &lt; `--bp-lg` (~1024) | **Drawer** (overlay) |
| ≥ `--bp-lg` and user-collapsed / mid | **Icon rail** |
| ≥ `--bp-lg` default / Desktop | **Expanded 280px** |

Features use `@jobinn/ui` media helpers — not raw magic numbers.

---

## 6. Containers & chrome dimensions

| Region | Rule |
|--------|------|
| Sidebar expanded | `--nav-width-expanded: 280px` |
| Sidebar rail | `--nav-width-rail` (icon-only; tokenized) |
| Top bar | `--topbar-height: 72px` |
| Page horizontal padding | `--space-page-x`: **32px** (≥ laptop) → **16px** (mobile) |
| Content max | max **1280** within **1440** frame ([`10-layout-system.md`](./10-layout-system.md)) |
| Jobs tables | Full content width — no marketing column |

---

## 7. Density modes (ADR-P5-RSP-002)

| Alternative | Verdict |
|-------------|---------|
| Single density | Reject |
| **Comfortable + Compact** | **Select** |
| Three densities | Reject MVP |

```ts
export type Density = 'comfortable' | 'compact';
```

| Element | Comfortable | Compact |
|---------|-------------|---------|
| Table row min-height | comfortable token | compact token |
| Cell padding | standard | tighter |
| Icon size | 18 / 20 | 16 / 18 |
| Nav item padding | roomier | tighter |

**Persistence:** `jobinn_density` cookie / localStorage. Default: **comfortable**. Density is **orthogonal** to breakpoint.

---

## 8. Touch targets & pointer modalities

| Token | Role |
|-------|------|
| `--target-min` | **≥40px** minimum interactive size |
| `--target-spacing` | Adjacent separation |

**Rules:**

1. Icon-only controls: ≥40×40 hit area even if glyph is 16–20px.  
2. On `pointer: coarse`, prefer comfortable targets; do not force compact as default.  
3. Dense row actions may collapse into `Ellipsis` menu.  
4. Conflict resolution: **target size wins** over aesthetic density.  
5. Do not rely on hover-only tooltips for critical actions.  

---

## 9. Dashboard shell collapse

### 9.1 States

| State | Description |
|-------|-------------|
| `expanded` | Labels + icons; width **280px** |
| `rail` | Icons only; tooltips on focus/hover + aria-label |
| `drawer` | Off-canvas overlay; scrim |

```mermaid
stateDiagram-v2
  [*] --> Expanded: Desktop / Laptop default
  [*] --> Rail: user collapse or mid laptop
  [*] --> DrawerClosed: Tablet / Mobile
  Expanded --> Rail: user collapse or resize
  Rail --> Expanded: user expand
  DrawerClosed --> DrawerOpen: menu button
  DrawerOpen --> DrawerClosed: close / navigate / esc
  Rail --> DrawerClosed: resize below lg
  Expanded --> DrawerClosed: resize below lg
```

### 9.2 Behavior rules

1. Persist desktop preference `expanded|rail` when viewport ≥ `lg`.  
2. Below `lg`, use drawer — ignore expanded preference.  
3. Focus trap in open drawer; restore focus to menu button on close.  
4. `Esc` closes drawer; route change closes drawer on narrow.  
5. Top bar (**72px**) always shows: nav toggle (narrow), project switcher, command affordance, user menu.  

### 9.3 Content reflow — never hide critical ops info (ADR-P5-RSP-003)

| Breakpoint | Jobs | Filters | Critical fields |
|------------|------|---------|-----------------|
| Desktop / Laptop | Table | Horizontal toolbar | All primary columns |
| Tablet | Table + horizontal scroll; optional column priority | Wrap or Filters sheet | Status, id/name, time, primary action **remain** |
| Mobile | **DataList** stacked rows | Filters drawer | Same critical fields as meta rows — **not omitted** |

| Option | Verdict |
|--------|---------|
| Hide status to save space | **Reject** |
| Card-per-job grid | **Reject** for primary job collections |
| Horizontal scroll table (tablet) | Accept |
| **DataList below mobile** | **Select** |
| Overflow low-priority columns | Accept (e.g. secondary metadata) |

**Column priority:** Keep status, id/name, timestamps, primary action. Defer secondary columns — do not delete meaning.

---

## 10. Overflow, sticky, z-index

- Sticky table header: `--z-sticky`.  
- Top bar `--z-topbar` (72px); drawer `--z-drawer`; modals higher ([`10-layout-system.md`](./10-layout-system.md)).  
- Scroll containers keyboard-reachable with accessible names.  

---

## 11. Typography responsiveness

- Do not scale display type dramatically in-app.  
- Body/code tokenized; compact may use smaller table type tokens.  
- Avoid `vw` fonts in dashboard.  

---

## 12. Motion & responsive

- Shell expand/collapse uses motion tokens / Framer when intentional; disabled under `prefers-reduced-motion`.  
- Density toggle: CSS variable swap — not theatrical layout animation.  

---

## 13. Testing matrix

| Viewport | Class | Density | Shell | Must verify |
|----------|-------|---------|-------|-------------|
| 375 | Mobile | comfortable | drawer | DataList; padding 16; targets ≥40; critical fields visible |
| 768 | Tablet | comfortable | drawer/rail | Filters; table scroll; status visible |
| 1024 | Laptop | compact | rail/expanded | Tables usable; sidebar 280 when expanded |
| 1440 | Desktop | compact | expanded 280 | Content max 1280; topbar 72 |
| Coarse pointer | any | comfortable | any | Targets ≥40 |

---

## 14. Filter & toolbar responsive patterns

| Width | Pattern |
|-------|---------|
| Desktop / Laptop | Horizontal: search + selects + density |
| Tablet | Wrap; overflow → “Filters” button → sheet |
| Mobile | “Filters” → drawer; active filters as labelled badges |

Active filter chips: removable with visible names (“Status: failed”), not color dots.

---

## 15. Pointer queries (ADR-P5-RSP-004)

```css
@media (pointer: fine) { /* denser hover row highlights OK */ }
@media (pointer: coarse) { /* enlarge targets; prefer comfortable */ }
@media (hover: none) { /* no hover-only critical actions */ }
```

Rail tooltips may use hover **and** must expose the same name via `aria-label`.

---

## 16. Safe areas

Respect `env(safe-area-inset-*)` on narrow devices for fixed top bar / drawer. Add via padding tokens — do not hardcode notch px.

---

## 17. Data table overflow playbook

1. Column priority before illegible shrink.  
2. Horizontal scroll region named and keyboard reachable.  
3. Sticky header; sticky first column optional (off by default on mobile).  
4. Never auto-convert to Pinterest card masonry.  
5. Primary action reachable without horizontal scroll when possible.  

---

## 18. Shell persistence

| Key | Values | Scope |
|-----|--------|-------|
| `jobinn_nav` | `expanded` \| `rail` | ≥ lg |
| `jobinn_density` | `comfortable` \| `compact` | Global |
| `jobinn_theme` | light / dark / hc / system | Global |

Defaults: nav expanded on Desktop, density comfortable, theme light.

---

## 19. Performance

- Density via CSS variables on `documentElement`.  
- Closed drawer unmounted or `inert`.  
- Do not mount duplicate table + list simultaneously.  

---

## 20. Implementation order

1. Breakpoint tokens + media helpers.  
2. Chrome tokens: 280 / 72 / padding 32→16.  
3. Density provider.  
4. Shell collapse wiring.  
5. Table ↔ DataList switch.  
6. Filter drawer pattern.  
7. Visual regression matrix + safe-area checks.  

---

## 21. Review Checklist

- [ ] Desktop / Laptop / Tablet / Mobile classes defined  
- [ ] Sidebar 280 → rail / drawer  
- [ ] Topbar 72px; padding 32→16  
- [ ] Touch targets ≥40px  
- [ ] Critical ops info never hidden — reflow rules  
- [ ] Comfortable/compact density ADR  
- [ ] DataList on mobile; no job card grids  
- [ ] Focus management for drawer  
- [ ] Ash & Lime supersedes prior responsive draft  
- [ ] P2-09 + WCAG 2.2 AA+ cited  

---

## 22. Related documents

- [`09-accessibility-rules.md`](./09-accessibility-rules.md)  
- [`10-layout-system.md`](./10-layout-system.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md)  
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md)  

---

## 23. Appendix — Helper API sketch

```ts
export function useIsBelow(bp: 'sm' | 'md' | 'lg' | 'xl' | '2xl'): boolean;

export function resolveShellMode(
  widthPx: number,
  userDesktopPref: 'expanded' | 'rail'
): 'expanded' | 'rail' | 'drawer' {
  if (widthPx < tokenPx('--bp-lg')) return 'drawer';
  return userDesktopPref;
}
```

---

## 24. Appendix — Scenario playbooks

**Desktop 1440 compact:** Sidebar 280; topbar 72; padding 32; dense table; all critical columns.  

**Tablet 768:** Drawer; filter sheet; table scroll or prioritized columns; status always visible.  

**Mobile 390:** Drawer; padding 16; DataList with status+id+time+action; targets ≥40.  

**Resize mid-task:** Expanded → rail → drawer; focus returns correctly; no loss of status text.

---

## 25. Decision log

| ADR | Selection |
|-----|-----------|
| RSP-001 | Semantic breakpoints + device classes |
| RSP-002 | Comfortable + compact |
| RSP-003 | Reflow / DataList; never hide critical ops; no job cards |
| RSP-004 | No hover-only critical actions |

---

## 26. Anti-patterns

| Anti-pattern | Replace with |
|--------------|--------------|
| Card grid jobs on mobile | DataList |
| Hide status column | Abbreviate label |
| Compact forced on coarse pointers | Target ≥40 wins |
| Duplicate table+list mounted | Single pattern |
| Per-page magic breakpoints | Token helpers |

---

## 27. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Ink & Signal responsive draft |
| 1.0 | 2026-09-10 | **Ash & Lime** — 280/72/32→16; device classes; critical-info reflow |
