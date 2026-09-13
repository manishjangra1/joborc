# Layout System — JobOrc (Ash & Lime)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-10` |
| **Phase** | 5 — Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Supersedes** | Ink & Signal / teal / Geist layout + prior “ban cards” absolutism (2026-09-09 drafts) |
| **Depends on** | [`07-theme-rules.md`](./07-theme-rules.md), [`08-responsive-rules.md`](./08-responsive-rules.md), [`09-accessibility-rules.md`](./09-accessibility-rules.md), [`04-spacing-radius-shadow.md`](./04-spacing-radius-shadow.md), [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md) |
| **Consumers** | `@joborc/ui` layout primitives; `apps/dashboard` `(app)/layout.tsx` |
| **Stack** | Next.js App Router · Tailwind CSS · shadcn/ui · Lucide · Framer Motion · next-themes · CSS variables |
| **Quality bar** | Stripe shell clarity · Linear nav calm · GitHub density · Vercel restraint — Ash & Lime chrome |

---

## 1. Purpose

Specify the **application shell** and **content layout system** for JobOrc under **Ash & Lime**:

| Chrome | Spec |
|--------|------|
| Dark sidebar | **280px** (ash ≈ `#111`) |
| Light topbar | **72px** |
| Content | max **1280** within **1440** frame |
| Grid | **12-col**, **8px** alignment |
| Page padding | **32px** → **16px** mobile |

Also freezes the **revised card policy**, authenticated **page template**, overlay stacking, and marketing-landing layout notes.

This is Phase 5 **layout primitives/patterns** — **not** full Phase 6 page compositions (those cite this doc).

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| LAY-G1 | One shell contract for all authenticated routes | Shared AppShell |
| LAY-G2 | Ash & Lime split chrome (dark nav / light content) | Region tokens |
| LAY-G3 | 12-col / 8px grid; content 1280 @ 1440 | Tokenized |
| LAY-G4 | Card system standardized — allowed surfaces only | One Card primitive |
| LAY-G5 | Jobs collections = Table (not card grids) | Review gate |
| LAY-G6 | Page template: Breadcrumb → … → Content | Every auth page |
| LAY-G7 | Overlay stacking + a11y landmarks | Matches P5-09 |

---

## 3. Scope

### 3.1 In scope

App shell anatomy, grid, page frame/template, card policy, overlays, z-index, density spacing, marketing layout token note, folder ownership.

### 3.2 Out of scope

- Concrete Jobs/Queues pixel comps (Phase 6 pages).  
- Full marketing page copy/IA (pages docs; tokens/layout rules apply).  
- Drag-and-drop homepage customization.  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| LAY-R01 | Shell: dark sidebar 280 + light topbar 72 + main + overlay portal | P0 |
| LAY-R02 | Content max-width 1280 within 1440; 12-col; 8px alignment | P0 |
| LAY-R03 | Gaps/padding from spacing tokens only (32→16 page-x) | P0 |
| LAY-R04 | Z-index from `--z-*` only | P0 |
| LAY-R05 | Main includes `id="main"` landmark | P0 |
| LAY-R06 | Auth page template order mandatory (see §9) | P0 |
| LAY-R07 | **Card policy** per §8 (allowed types; jobs table forbidden as cards) | P0 |
| LAY-R08 | Workflow canvas = node editor, not card grid | P0 |
| LAY-R09 | Shell collapse per responsive rules | P0 |
| LAY-R10 | Never invent alternate card styles page-by-page | P0 |

---

## 5. App shell anatomy (Ash & Lime)

```mermaid
flowchart TB
  subgraph Shell["AppShell"]
    Top[TopBar 72px light]
    Body[ShellBody]
    Body --> Nav["SideNav 280px dark ash"]
    Body --> Main[Main#main canvas F6F7F4]
    Main --> PageTemplate[Page template slots]
    Main --> Content[Cards / Tables / Panels]
  end
  Portal[OverlayPortal]
  Shell -.-> Portal
  Portal --> Modal
  Portal --> Drawer
  Portal --> ToastRegion
  Portal --> CommandPalette
```

### 5.1 Desktop shell (normative)

```text
┌────────280────────┬──────────── remaining (frame ≤1440) ────────────┐
│                   │ TopBar 72px (light / white)                      │
│  SideNav          ├──────────────────────────────────────────────────┤
│  dark ≈ #111      │ Main canvas #F6F7F4                               │
│  lime active item │   content column max-width 1280                  │
│                   │   padding 32 (16 mobile)                         │
│                   │   12-col grid, 8px rhythm                        │
└───────────────────┴──────────────────────────────────────────────────┘
```

### 5.2 Top bar (72px)

**Purpose:** Global context — not primary IA.

| Slot | Content |
|------|---------|
| Leading | Nav toggle (narrow), compact mark |
| Center/flex | Project / org switcher |
| Trailing | Command trigger, help, user menu |

**Rules:** Height `--topbar-height: 72px`. Background `--bg-topbar` (light). Border-bottom subtle. **No** multi-row promo banners, stat pill clusters, or billing nags in the top bar (use `Banner` under header).

### 5.3 Side nav (280px)

**Purpose:** Primary IA on dark ash.

| Item type | Presentation |
|-----------|--------------|
| Section label | Muted text on dark |
| Nav link | Icon (20) + label; rail: icon + tooltip/aria-label |
| **Active state** | **Lime `#D9FF3F` block** + **dark text/icon** |
| Nested | Shallow disclosure for MVP |

Widths: `--nav-width-expanded: 280px`; `--nav-width-rail` tokenized. Collapse: [`08-responsive-rules.md`](./08-responsive-rules.md).

### 5.4 Main content

| Part | Role |
|------|------|
| Optional Banner | SSE / environment — under topbar, above page template |
| Page template | See §9 |
| Content | Cards, Tables, Panels per policy |

Canvas: `#F6F7F4`. Elevated surfaces: white. Padding: `--space-page-x` 32→16.

### 5.5 Overlay portal

Single portal for Modal, Drawer, Toast, CommandPalette, LiveAnnouncer. Prevents z-index wars.

---

## 6. Decision — Shell composition (ADR-P5-LAY-001)

| Alternative | Verdict |
|-------------|---------|
| Top nav only | Reject MVP |
| **Side + top (Ash & Lime split)** | **Select** |
| Dual sidebars default | Reject; optional aside ≥ xl later |

---

## 7. Grid system

### 7.1 Frame & content width

| Token / rule | Value |
|--------------|-------|
| App frame comfortable width | **1440** |
| Content max | **1280** centered/start within main |
| Columns | **12** |
| Alignment baseline | **8px** |
| Gutter | `--grid-gutter` from spacing tokens |

```text
Main
└── Page template (full content width ≤1280)
└── ContentGrid (12-col)
    ├── primary (span as needed)
    └── aside (optional --grid-aside-width, ≥ xl)
```

**Jobs list:** full content width **Table** — never a 3-column job card marketing grid.

### 7.2 Settings / form grids

Forms may use 6/12 or 8/12 on wide screens with `--measure-form`. Labels above fields preferred.

### 7.3 Decision — Split detail inspector (ADR-P5-LAY-002)

| Option | Verdict |
|--------|---------|
| Always separate route | Default MVP |
| **Optional aside ≥ xl** | **Allow** via `PageFrame.aside` |
| Modal-only detail | Reject sole |

---

## 8. Card policy (REVISED — Ash & Lime)

### 8.1 Decision (ADR-P5-LAY-003) — Standardized cards where they earn their surface

**Supersedes** the older absolute “ban cards” rule for the app shell.

| Surface | Policy |
|---------|--------|
| **Metric cards** | **Allowed** |
| **Queue summary cards** | **Allowed** |
| **Integration / webhook cards** | **Allowed** (webhook endpoint surfaces under `/app/webhooks`) |
| **Docs CTA cards** | **Allowed** |
| **Form / settings surfaces** | **Allowed** (section cards / panels) |
| **Primary job collections** | **Forbidden as card grids** — use **Table** (or DataList on mobile) |
| **Workflow canvas** | **Node editor** — not a card grid |
| Filters / toolbars | Not cards |

### 8.2 One Card primitive (normative slots)

All allowed cards share **one** style — never invent page-local card skins:

| Property | Token / value |
|----------|----------------|
| Radius | **none or sm** (`--radius-card` → 0 or 4px) — **not** 16px |
| Background | **Opaque white** (light) / elevated token (dark/hc) — **no glass / blur** |
| Border | **1px** `--border-subtle` (border-first) |
| Shadow | Optional soft `--shadow-card` (prefer border alone) |
| Padding | **24px** |
| Slots | **Title** / **Subtitle** / **Action** / **Body** / **Footer** |

```ts
export interface CardSlots {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode; // header trailing
  children?: React.ReactNode; // body
  footer?: React.ReactNode;
}
```

**Rule:** If a screen needs a “special” card, amend this document — do not freestyle shadows, large radii, glass/blur, or lime glow borders in Phase 6.

### 8.3 Prefer tables / editors

| Surface | Preferred |
|---------|-----------|
| Jobs | `Table` / `DataList` |
| Queues detail lists | Table + numeric columns |
| Workers | Table / list |
| Attempts | Nested table |
| Audit log | Table |
| Workflow builder | Node canvas |
| Empty/error | `EmptyState` / `ErrorState` |

### 8.4 Card-OK vs Card-Forbidden examples

**OK:** Dashboard metric strip cards; queue depth summary cards; webhook endpoint cards; “Read docs” CTA card; settings danger-zone panel; API key reveal surface.

**Forbidden:** Job list as card grid; workflow steps as Pinterest cards; nested card-in-card filters; marketing promo cards inside auth’d ops home; glow/lime outline card variants; **glassmorphism / backdrop-blur / translucent panels**; **16px card radius**.

---

## 9. Authenticated page template (mandatory)

Every authenticated page composes in this order:

```text
1. Breadcrumb
2. Title
3. Description
4. Primary Actions
5. Filters
6. Content (Cards / Tables / Panels)
```

```ts
export interface PageFrameProps {
  breadcrumb?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  primaryActions?: React.ReactNode;
  filters?: React.ReactNode;
  children: React.ReactNode; // Content
  aside?: React.ReactNode;
  flush?: boolean; // rare full-bleed editors (workflow canvas)
}
```

Phase 6 pages **compose** `PageFrame` — they do not redefine shell padding or invent a second template.

Optional `Banner` may sit **above** the template (shell-level), not between Title and Actions ad hoc.

---

## 10. Density & spacing rhythm

| Rhythm | Token habit |
|--------|-------------|
| Page padding | 32 desktop / laptop → 16 mobile |
| Header → content | `--space-section` (8px multiples) |
| Card padding | 24 |
| Grid | 8px alignment |
| Table | density comfortable/compact |

`DensityProvider` wraps shell body ([`08-responsive-rules.md`](./08-responsive-rules.md)).

---

## 11. Z-index scale

| Token | Layer |
|-------|-------|
| `--z-base` | Content |
| `--z-sticky` | Sticky headers |
| `--z-topbar` | Top bar (72) |
| `--z-nav` | Side nav / rail |
| `--z-dropdown` | Menus, select |
| `--z-drawer` | Nav / filter drawer |
| `--z-modal` | Dialogs |
| `--z-toast` | Toasts |
| `--z-command` | Command palette |
| `--z-tooltip` | Tooltips |

Features never invent `z-index: 9999`.

---

## 12. Overlays

| Overlay | Layout role |
|---------|-------------|
| Modal/Dialog | Centered; scrim; width tokens |
| Drawer | Edge-anchored; nav or filters |
| Toast | Corner stack; non-blocking |
| Banner | In-flow under top bar |
| Command palette | Centered elevated; Raycast-like speed |

Focus/Esc: [`09-accessibility-rules.md`](./09-accessibility-rules.md). Motion: [`05-motion.md`](./05-motion.md).

---

## 13. Marketing landing (layout note)

Full marketing composition belongs in **pages** docs. Layout/token constraints that apply:

- Hero with **bold display type**, product preview, **technical CTAs** — not consumer fluff.  
- Full-bleed hero visual plane per marketing craft rules when those pages are authored.  
- Reuse Ash & Lime tokens (lime accent, ash neutrals) — do not reintroduce teal/Geist.  
- App shell **never** uses a marketing hero.  

---

## 14. Folder ownership

```text
packages/ui/src/layout/
  AppShell.tsx
  PageFrame.tsx
  Card.tsx              # single card primitive + slots
  OverlayPortal.tsx
  grid.css              # 12-col, 8px helpers

apps/dashboard/src/app/(app)/layout.tsx
  → AppShell + SideNav + TopBar
  → no raw spacing numbers
```

---

## 15. Relationship to P2-09

Shell mounts in `(app)/layout.tsx`; features under `features/*`. Layout has **no** business logic, SSE clients, or retry rules — structure only. LiveAnnouncer host may live in shell.

---

## 16. Anti-patterns

- Job card grids.  
- Workflow-as-card-masonry.  
- Page-local card radii/shadows.  
- **16px / large card radius; glassmorphism / backdrop-blur.**  
- Stats pill strip in top bar.  
- Purple/teal gradient side nav.  
- Glow active states instead of lime block + dark text.  
- Broadsheet multi-column ops chrome.  
- Remounting SideNav on every navigation.  

---

## 17. Testing

| Check | Expectation |
|-------|-------------|
| Landmark audit | One main; labelled nav |
| Dimensions | Sidebar 280; topbar 72; content ≤1280 @ 1440 |
| Card lint | Only allowed card types; jobs routes use Table |
| Z-index | Modal > drawer; toast visible |
| Density | CSS variables swap |
| Narrow | Drawer; DataList; padding 16 |
| Active nav | Lime block + dark text |

---

## 18. Content width by surface

| Surface | Strategy |
|---------|----------|
| Jobs / queues / workers tables | Fluid within content max 1280 |
| Metric / queue / integration cards | 12-col spans; consistent Card primitive |
| Settings forms | Constrained `--measure-form` |
| Job detail | Primary + optional aside ≥ xl |
| Workflow builder | `flush` canvas in main |
| Auth (login) | Centered measure; no ops shell |

---

## 19. Top bar clutter budget

Allowed simultaneously:

1. Nav toggle (conditional)  
2. Mark / product name (compact)  
3. Org/project switcher  
4. Command trigger  
5. User menu  

**Disallowed:** live job counters, billing nags, “what’s new” pills (use Banner).

---

## 20. Overlay stacking scenarios

| Scenario | Winner |
|----------|--------|
| Select inside Dialog | Dropdown in modal stacking context |
| Toast while Dialog | Toast visible |
| Command over Dialog | Command |
| Nav drawer + Modal | Prefer close drawer first |

---

## 21. Scroll ownership

| Region | Scroll |
|--------|--------|
| Main | Vertical owner |
| SideNav | Independent if overflow |
| Table | Own horizontal scroller |
| Dialog body | Internal; page locked / inert |

---

## 22. Implementation order

1. Z-index + shell dimension tokens (280 / 72 / 1280 / 1440).  
2. `AppShell` + split Ash & Lime surfaces.  
3. `PageFrame` template slots.  
4. Single `Card` primitive (none/sm radius / opaque white / 1px / optional soft shadow / 24 / slots).  
5. Overlay portal + Storybook.  
6. Wire Next `(app)/layout.tsx`.  
7. Card-policy review on overview mocks.  

---

## 23. Review Checklist

- [ ] Dark sidebar 280 + light topbar 72 documented  
- [ ] Content max 1280 within 1440; 12-col; 8px  
- [ ] Page template order mandatory  
- [ ] Card policy revised: allowed metric/queue/integration/docs/settings  
- [ ] Jobs = Table; workflow = node editor  
- [ ] Single Card primitive slots — none/sm radius; no glass; no page-local variants  
- [ ] Active nav lime block + dark text  
- [ ] Z-index + overlays  
- [ ] Marketing note vs app shell distinguished  
- [ ] Supersedes Ink & Signal / teal / Geist / old ban-cards absolutism  
- [ ] P2-09 + a11y landmarks aligned  

---

## 24. Related documents

- [`07-theme-rules.md`](./07-theme-rules.md)  
- [`08-responsive-rules.md`](./08-responsive-rules.md)  
- [`09-accessibility-rules.md`](./09-accessibility-rules.md)  
- [`../components/00-index.md`](../components/00-index.md)  
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md)  

---

## 25. Appendix — CSS sketches (normative patterns)

```css
.app-shell {
  display: grid;
  grid-template-rows: var(--topbar-height); /* 72px */
  grid-template-columns: var(--nav-width-current) 1fr; /* 280px | rail */
  min-height: 100dvh;
  background: var(--joborc-color-bg-shell);
}
.app-shell[data-nav="drawer"] {
  grid-template-columns: 1fr;
}
.page-frame {
  display: grid;
  gap: var(--space-section);
  padding: var(--space-page-y) var(--space-page-x); /* x: 32 → 16 */
  max-width: 1280px;
}
.joborc-card {
  border-radius: var(--joborc-radius-none); /* or radius-sm — never 16px */
  background: var(--joborc-color-bg-elevated); /* opaque — no backdrop-blur */
  border: 1px solid var(--joborc-color-border-subtle);
  box-shadow: var(--joborc-shadow-card);
  padding: 24px;
}
```

---

## 26. Appendix — Shell slot inventory

| Slot | Owner |
|------|-------|
| TopBar.* | dashboard layout |
| SideNav.items | IA config |
| Main.banner | optional |
| Main.breadcrumb → content | PageFrame |
| Main.aside | optional ≥ xl |
| Portal.* | overlays + LiveAnnouncer |

---

## 27. Appendix — Decision log

| ADR | Selection |
|-----|-----------|
| LAY-001 | Side + top Ash & Lime split shell |
| LAY-002 | Optional aside ≥ xl |
| LAY-003 | Standardized cards for metrics/queues/integrations/docs/settings; jobs table; workflow canvas |

---

## 28. Appendix — Card policy review questions

1. Is this an allowed card type (metric / queue summary / integration / docs CTA / settings)?  
2. Is this a job collection? → **Table**.  
3. Is this workflow? → **Node editor**.  
4. Does it use the single Card primitive (none/sm / opaque / 1px border / optional soft shadow / 24 / slots)?  
5. Would removing the card hurt interaction? If no and it’s not an allowed type → reject.  
6. Does it use glass / blur / 16px radius? → **reject**.  

---

## 29. Appendix — Worked example (structure only)

```text
AppShell
  TopBar [toggle | mark | ProjectSwitcher | Command | UserMenu]  // 72px light
  SideNav [IA — active = lime block + dark text]                 // 280px dark
  Main#main  // #F6F7F4, content ≤1280
    Banner? (SSE / env)
    Breadcrumb
    Title + Description + Primary Actions
    Filters
    Content → Metric Cards and/or Jobs Table
  OverlayPortal
```

Concrete columns/copy: Phase 6.

---

## 30. FAQ

**Q: May settings use cards?**  
A: Yes — form/settings surfaces via the standard Card/panel primitive.

**Q: May jobs use cards on mobile?**  
A: No. Use DataList. Still not a card grid.

**Q: Are shadows banned?**  
A: Soft `--shadow-card` is optional for allowed cards; prefer border-first. Glow stacks and glass/blur banned.

**Q: May cards use 16px radius?**  
A: No. Cards use `none` or `sm` (0–4px). Controls use `sm`/`md` (4–8px).

**Q: Can AppShell fetch jobs?**  
A: No. Structure + slots only.

---

## 31. Layout tokens quick index

| Token | Meaning |
|-------|---------|
| `--topbar-height` | 72px |
| `--nav-width-expanded` | 280px |
| `--nav-width-rail` | Icon rail |
| `--space-page-x` | 32 → 16 |
| Content max | 1280 within 1440 |
| `--radius-card` | **none or sm** (0–4px) — not 16px |
| Card padding | 24px |
| `--shadow-card` | Soft elevation |
| `--z-*` | Stacking |
| `--bg-sidebar` / `--bg` / `--bg-elevated` / `--bg-topbar` | Ash & Lime regions |

---

## 32. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Ink & Signal; strict anti-card default |
| 1.0 | 2026-09-10 | **Ash & Lime** — 280/72/1280@1440; revised card policy; page template; supersedes teal/Geist |
| 1.1 | 2026-09-10 | Low-radius cards (none/sm); ban glassmorphism; webhook surfaces replace integration catalog language |
