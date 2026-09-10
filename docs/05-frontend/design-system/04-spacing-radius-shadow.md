# Spacing, Radius & Shadow — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-04` |
| **Phase** | 5 — Frontend Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Depends on** | [`00-index.md`](./00-index.md) **ADR-VIS-002**; [`01-design-tokens.md`](./01-design-tokens.md); [`03-colors.md`](./03-colors.md); Phase 1 naming; Phase 2 dashboard shell |
| **Blocks** | Layout primitives; Phase 6 page grids |
| **Package** | `@jobinn/tokens` → Tailwind / shadcn / `@jobinn/ui` |
| **Supersedes** | Ink & Signal spacing/radius/shadow recipes (prior 4px index names, dual soft ink shadows, 240px nav defaults) |

---

## 1. Purpose

This document freezes Jobinn’s **spatial rhythm**, **corner radius**, **elevation**, and **layout tokens** for **Ash & Lime** dashboards.

Goals: Stripe / Vercel / Linear / GitHub / Notion / Supabase-like density and calm structure — **not** pill-everything controls, **not** multi-layer shadow stacks, **not** broadsheet hairline-column chrome, **not** consumer-style chrome.

**MOST IMPORTANT RULE:** Never hardcode spacing, colors, icons, labels, sizes, routes, typography, or API URLs in components. Spacing, radius, shadow, and layout geometry come **only** from tokens (and Tailwind theme mapped to those tokens).

**Documentation only.** Token names and scales are normative for `@jobinn/tokens` / `@jobinn/ui`.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SP-G1 | Closed spacing allowlist only | Only 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128 |
| SP-G2 | Soft-rect low-radius; anti-pill-default; border-first cards | Controls sm/md 4–8px; cards none/sm; no glass |
| SP-G3 | Exactly three subtle shadow recipes | card / dropdown / modal |
| SP-G4 | Layout tokens for shell + grid | 12-col, 1440/1280, sidebar 280, topbar 72, paddings |
| SP-G5 | Token-only spacing in UI | No magic numbers in components |
| SP-G6 | Align with Ash & Lime enterprise feel | Borders-first; restrained elevation |

---

## 3. Scope

### 3.1 In scope

Spacing allowlist, semantic space roles, radius scale, shadow recipes, border widths, layout grid / shell tokens, z-index collab notes, Tailwind mapping.

### 3.2 Out of scope

- Phase 6 page wireframe dimensions beyond foundation tokens  
- Marketing full-bleed hero geometry (may reuse tokens)  
- Animation distances (see motion)  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| SP-R01 | Spacing values **only**: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128 (px) | P0 |
| SP-R02 | Components accept spacing via tokens / props mapped to tokens only | P0 |
| SP-R03 | Default control radius `sm`/`md` (**4–8px**), soft-rect — not pill | P0 |
| SP-R04 | `radius-pill` (999) reserved for true circular/pill badges when needed — **not** primary buttons | P0 |
| SP-R05 | Shadows only: card, dropdown, modal (recipes below) | P0 |
| SP-R06 | Prefer border + surface steps over shadow when possible | P0 |
| SP-R07 | Touch targets ≥ 40×40px (44px preferred) for primary controls | P0 |
| SP-R08 | Layout tokens: 12-col grid; max width 1440; content 1280; container padding 32 desktop / 16 mobile; sidebar 280; topbar 72 | P0 |
| SP-R09 | Never hardcode spacing/sizes in components | P0 |
| SP-R10 | Table row density tokenized (default / compact future) | P1 |

---

## 5. Architecture

### 5.1 Decision: closed spacing allowlist (ADR-SP-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Open 4px index with many steps | Fine control | Drift; magic numbers creep | Reject for Ash & Lime |
| **Closed allowlist (13 values)** | Lintable; enterprise consistency | Less micro-flexibility | **Select** |
| 8px-only scale | Simple | Too coarse | Incomplete |

**Selected:** Only the values listed in SP-R01. Token names use the pixel value: `--jobinn-space-16` = `16px`.

### 5.2 Decision: soft-rect radius, anti-pill-default (ADR-SP-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Pill-first (`rounded-full` chips/buttons) | “Friendly” | Consumer-social; wastes toolbar space | **Reject as default** |
| Sharp 0 radius everywhere | Technical | Harsh; fights approachability for P1 | Allow for **cards/surfaces** (`none`); reject sole for all controls |
| **none + sm/md soft-rect controls + rare pill** | Border-first infra; low-radius | — | **Select** |

Primary buttons = soft-rect (`radius-sm` or `radius-md`, 4–8px). Cards/surfaces = `none` or `sm`. Pill only for true circular/pill badges when needed. **No glassmorphism / backdrop-blur / translucent panels.**

### 5.3 Decision: three subtle shadows (ADR-SP-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Material-like 5+ shadows | Depth vocabulary | Noisy; AI multi-shadow cliché | **Reject** |
| Flat zero shadow | Clean | Modals/popovers need lift | Incomplete |
| **Card / Dropdown / Modal only** | Calm; Stripe-like | Limited drama | **Select** |

### 5.4 Decision: layout tokens in foundation (ADR-SP-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Defer all shell geometry to Phase 6 | Faster Wave A | Page authors invent 280 vs 240 vs 260 | Reject |
| **Freeze shell + grid tokens now** | Unblocks Wave B layout; consistent demos | Must not become page wireframes | **Select** |

---

## 6. Folder Structure

```text
packages/tokens/src/primitives/space.ts
packages/tokens/src/primitives/radius.ts
packages/tokens/src/primitives/shadow.ts
packages/tokens/src/primitives/layout.ts
packages/tokens/src/semantic/space.ts      # stack, inline, section, page
packages/tokens/src/css/*.css
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  SpaceTok[space tokens]
  RadTok[radius tokens]
  ShTok[shadow tokens]
  LayTok[layout tokens]
  SpaceTok --> Stack[Stack / Inline]
  SpaceTok --> Box[Box padding]
  LayTok --> Shell[App shell]
  RadTok --> Surface[Surface — sparingly]
  ShTok --> Overlay[Dropdown Modal Popover]
  Stack --> Shell
  Box --> Shell
```

**Cards:** Default **no cards** for content grouping in product UI unless the container is interactive or structurally required. Prefer section headings + spacing + borders. When a card surface is required, use `--jobinn-shadow-card` at most.

---

## 8. Data Flow

Spacing does not flow from APIs. **Density preference** (future) may flow from user settings → `data-density` → space semantic remap (row heights), analogous to theme.

```mermaid
flowchart LR
  Pref[user density pref] --> Attr[data-density]
  Attr --> Sem[semantic space row tokens]
  Sem --> Table[DataTable]
```

---

## 9. Mermaid — elevation ladder

```mermaid
flowchart TB
  s0[border + surface steps] --> s1[shadow-card]
  s1 --> s2[shadow-dropdown]
  s2 --> s3[shadow-modal]
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

```ts
/** Allowlisted spacing steps only (px) */
export type SpaceToken =
  | 4 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64 | 80 | 96 | 128;

export type RadiusToken = "none" | "sm" | "md" | "lg" | "xl" | "pill";

export type ShadowToken = "card" | "dropdown" | "modal";

export interface LayoutTokens {
  gridColumns: 12;
  maxWidth: 1440;
  contentWidth: 1280;
  containerPaddingDesktop: 32;
  containerPaddingMobile: 16;
  sidebarWidth: 280;
  topbarHeight: 72;
}

export interface StackProps {
  gap: SpaceToken; // maps to --jobinn-space-*
  direction?: "row" | "column";
}

export interface SurfaceProps {
  padding?: SpaceToken;
  radius?: RadiusToken;
  shadow?: ShadowToken | "none";
  /** prefer bordered wells over elevated cards */
  bordered?: boolean;
}
```

---

## 12. API Design (space / radius / shadow / layout tokens)

### 12.1 Spacing scale (allowlist only)

| Token | Px | Usage examples |
|-------|-----|----------------|
| `--jobinn-space-4` | 4 | Icon gaps, tight |
| `--jobinn-space-8` | 8 | Chip padding-y, inline gaps |
| `--jobinn-space-12` | 12 | Compact control pad |
| `--jobinn-space-16` | 16 | Default control pad / mobile container pad / form gaps |
| `--jobinn-space-20` | 20 | Comfortable control |
| `--jobinn-space-24` | 24 | Card/section inner |
| `--jobinn-space-32` | 32 | Section stack / desktop container pad |
| `--jobinn-space-40` | 40 | Large section |
| `--jobinn-space-48` | 48 | Pane padding |
| `--jobinn-space-64` | 64 | Page section breaks |
| `--jobinn-space-80` | 80 | Rare large marketing/dashboard hero spacing |
| `--jobinn-space-96` | 96 | Rare |
| `--jobinn-space-128` | 128 | Rare |

**Forbidden:** any other px (e.g. 6, 10, 14, 18, 28, 36).

**Semantic aliases:**

| Alias | Maps | Purpose |
|-------|------|---------|
| `--jobinn-space-page-x` | container padding (32 desktop / 16 mobile) | Page horizontal pad |
| `--jobinn-space-page-y` | 24 or 32 | Page top/bottom |
| `--jobinn-space-section` | 32 | Between sections |
| `--jobinn-space-stack` | 16 | Default vertical stack |
| `--jobinn-space-inline` | 8 | Default inline gap |
| `--jobinn-space-toolbar` | 8 | Toolbar control gaps |
| `--jobinn-size-control-h` | 40px preferred | Control height |
| `--jobinn-size-control-h-lg` | 44px | Primary CTA |
| `--jobinn-size-row-h` | 48px | Table row default |
| `--jobinn-size-row-h-compact` | 40px | Future density |

### 12.2 Radius scale

| Token | Value | Usage |
|-------|-------|-------|
| `--jobinn-radius-none` | **0** | Default cards / bordered surfaces (border-first) |
| `--jobinn-radius-sm` | **4px** | Cards (optional), badges, dense chips |
| `--jobinn-radius-md` | **8px** | **Default buttons, inputs, menus** (with `sm`) |
| `--jobinn-radius-lg` | **8px** | Panels aligned to control softness (no 16px shells) |
| `--jobinn-radius-xl` | **12px** | Rare large dialogs only |
| `--jobinn-radius-pill` | **999** | **Only** true circular/pill badges when needed — not primary buttons |

**Default control radius:** `sm` or `md` (**4–8px**). **Cards / surfaces:** `none` or `sm` (**0–4px**). **Forbidden:** 16px card radius; glassmorphism; `backdrop-blur`; translucent panels.

**Anti-pattern:** text filter chips with pill radius spam; primary CTA with `rounded-full`; frosted/glass chrome.
### 12.3 Border widths

| Token | Value | Usage |
|-------|-------|-------|
| `--jobinn-border-width-hairline` | 1px | Default |
| `--jobinn-border-width-strong` | 2px | HC / focus-adjacent |
| `--jobinn-border-width-accent` | 2px | Active tab indicator |

### 12.4 Shadow elevation (exactly three recipes)

| Token | Normative value | Usage |
|-------|-----------------|-------|
| `--jobinn-shadow-card` | `0 1px 2px rgba(0,0,0,.05)` | Optional card lift |
| `--jobinn-shadow-dropdown` | `0 8px 24px rgba(0,0,0,.08)` | Dropdown, popover |
| `--jobinn-shadow-modal` | `0 20px 60px rgba(0,0,0,.12)` | Modal |

Dark mode: keep the same token **names**; may slightly increase opacity in the dark sheet for edge separation — **no colored glow shadows**, no lime bloom.

Hairline border may accompany elevation recipes; that is part of the recipe, not a fourth shadow level.

### 12.5 Layout tokens (normative)

| Token | Value | Purpose |
|-------|-------|---------|
| `--jobinn-layout-grid-columns` | `12` | Settings / form grids |
| `--jobinn-layout-max-width` | `1440px` | App canvas max |
| `--jobinn-layout-content-width` | `1280px` | Primary content column max |
| `--jobinn-layout-container-padding-desktop` | `32px` | Desktop container pad |
| `--jobinn-layout-container-padding-mobile` | `16px` | Mobile container pad |
| `--jobinn-layout-sidebar-width` | `280px` | Expanded sidebar |
| `--jobinn-layout-topbar-height` | `72px` | Top bar |

| Region | Rule |
|--------|------|
| Grid | 12-column for settings forms; job tables full bleed of content pane |
| Content | Prefer fluid within content-width + container padding; avoid newspaper multi-column content |
| Breakpoints (informational) | sm 640, md 768, lg 1024, xl 1280 — full responsive ADR in components wave |
| Nav collapse | May collapse below `lg` — exact IA in Phase 6 / layout wave |

These are **foundation tokens**, not Phase 6 layouts.

### 12.6 Z-index (coordination)

| Token | Value | Layer |
|-------|-------|-------|
| `--jobinn-z-base` | 0 | |
| `--jobinn-z-sticky` | 100 | Table headers, subnav |
| `--jobinn-z-dropdown` | 200 | Menus |
| `--jobinn-z-overlay` | 300 | Backdrop |
| `--jobinn-z-modal` | 400 | Dialogs |
| `--jobinn-z-toast` | 500 | Toasts |
| `--jobinn-z-spotlight` | 600 | Command palette later |

### 12.7 Tailwind mapping (conceptual)

```ts
spacing: {
  4: "var(--jobinn-space-4)",
  8: "var(--jobinn-space-8)",
  12: "var(--jobinn-space-12)",
  16: "var(--jobinn-space-16)",
  20: "var(--jobinn-space-20)",
  24: "var(--jobinn-space-24)",
  32: "var(--jobinn-space-32)",
  40: "var(--jobinn-space-40)",
  48: "var(--jobinn-space-48)",
  64: "var(--jobinn-space-64)",
  80: "var(--jobinn-space-80)",
  96: "var(--jobinn-space-96)",
  128: "var(--jobinn-space-128)",
},
borderRadius: {
  none: "var(--jobinn-radius-none)",
  sm: "var(--jobinn-radius-sm)",
  md: "var(--jobinn-radius-md)",
  lg: "var(--jobinn-radius-lg)",
  xl: "var(--jobinn-radius-xl)",
  pill: "var(--jobinn-radius-pill)",
},
boxShadow: {
  card: "var(--jobinn-shadow-card)",
  dropdown: "var(--jobinn-shadow-dropdown)",
  modal: "var(--jobinn-shadow-modal)",
},
maxWidth: {
  canvas: "var(--jobinn-layout-max-width)",
  content: "var(--jobinn-layout-content-width)",
},
width: {
  sidebar: "var(--jobinn-layout-sidebar-width)",
},
height: {
  topbar: "var(--jobinn-layout-topbar-height)",
},
```

shadcn `--radius` aliases `--jobinn-radius-md` (**8px**).

---

## 13. Events

**N/A.**

---

## 14. Security

No direct security impact. Ensure modals/overlays trap focus (component a11y wave). Shadows must not obscure focus rings — focus ring width/offset tokens win.

---

## 15. Performance

- Avoid large `filter: drop-shadow` on scrolling job lists.  
- Sticky headers: prefer `border-bottom` + surface over perpetual shadow paint.  
- Virtualized tables should not recompute shadow per row.  
- Modal shadow blur is acceptable; do not exceed normative recipe.

---

## 16. Testing

| Test | Check |
|------|-------|
| Snapshots | Spacing allowlist values only |
| Visual | Button/input radius sm/md (4–8px) not pill; cards none/sm |
| Lint | Ban arbitrary `p-[13px]`, `shadow-2xl`, off-allowlist spacing |
| A11y | Target sizes on Button/IconButton |
| Layout | Sidebar 280 / topbar 72 / max-width 1440 via tokens |

---

## 17. Future Expansion

- Density modes remapping `--jobinn-size-row-h`  
- RTL spacing mirrors (logical properties `padding-inline`)  
- Container query padding tokens  
- Collapsed sidebar width token  

---

## 18. Implementation Order

1. Space primitive CSS (allowlist only).  
2. Radius + border width.  
3. Shadow card/dropdown/modal light/dark.  
4. Layout tokens (grid, widths, paddings, sidebar, topbar).  
5. Semantic page/section aliases.  
6. Tailwind theme extend + shadcn radius bridge.  
7. Shell consumes tokens in `@jobinn/ui` Layout primitives.  
8. Lint magic numbers / off-scale spacing.

---

## 19. Usage patterns

| Pattern | Guidance |
|---------|----------|
| Toolbar | `space-inline` / `space-8` between controls |
| Form fields | `space-16` vertical between fields; label `space-4` above input |
| Job list | Row height token; cell `space-12`/`space-16` horizontal pad |
| Empty state | `space-32` stack; not a heavy elevated card |
| Modal | `radius-xl` (12) max + `shadow-modal` + strong border — no glass |
| Shell | sidebar 280 + topbar 72 + container padding tokens |
| Cards | `radius-none` or `radius-sm` — never 16px |

---

## 20. Anti-patterns

- Pill chips for every filter; pill primary buttons  
- Nested cards with shadows inside shadows  
- Off-allowlist paddings (7px, 13px, 18px…)  
- Broadsheet multi-column job detail  
- Using shadow to fake brand glow in lime  
- Hardcoding `width: 280px` in feature CSS instead of layout token  
- Reintroducing Ink & Signal dual soft-ink shadow stacks  
- **16px / large card radius**  
- **Glassmorphism, `backdrop-blur`, translucent / frosted panels**  

---

## 21. Review Checklist

- [ ] Spacing allowlist table complete (only listed values)  
- [ ] Radius scale: **none / 4 / 8 / 8 / 12 / 999**; controls sm/md 4–8px; cards none/sm; anti-pill-default; **no glass**  
- [ ] Shadows: card / dropdown / modal recipes exact  
- [ ] Layout tokens: 12-col, 1440, 1280, 32/16, sidebar 280, topbar 72  
- [ ] Borders-first elevation ADR  
- [ ] Semantic space aliases listed  
- [ ] Z-index ladder present  
- [ ] Tailwind mapping documented  
- [ ] MOST IMPORTANT RULE stated  
- [ ] Interfaces pseudocode  
- [ ] Database N/A; Events N/A  
- [ ] Security / performance / testing / future / order  
- [ ] Ink & Signal recipes superseded  
- [ ] Checklist `- [ ]`  

---

## 22. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Space/radius/shadow frozen for Ink & Signal |
| 0.2 | 2026-09-10 | **Redesign:** closed spacing allowlist; radius 8–24; three shadows; layout tokens |
| 0.3 | 2026-09-10 | **Low-radius lock:** none/4/8/8/12/999; cards none/sm; controls 4–8px; ban glassmorphism |

---

## 23. Control geometry matrix

| Control | Height token | Pad X | Radius | Shadow |
|---------|--------------|-------|--------|--------|
| Button sm | 32–36 (tokenized) | space-12 | sm | none |
| Button md | size-control-h (40) | space-16 | sm/md | none |
| Button lg | size-control-h-lg (44) | space-20 | md | none |
| IconButton | ≥40×40 hit | space-8 | sm (pill only if circular icon) | none |
| Input | size-control-h | space-12 | sm/md | none |
| Select trigger | size-control-h | space-12 | sm/md | none |
| Checkbox/radio | 16–20 box; 40 hit | — | sm | none |
| Badge | hug | 4 / 8 | **sm** (pill only when truly needed) | none |
| Dropdown panel | hug | space-4 | md | **dropdown** |
| Modal | — | space-24 | xl (12) max | **modal** |
| Toast | hug | space-16 | md | dropdown or card |
| Optional card | — | space-16–24 | **none or sm** | **card** (border-first preferred) |

---

## 24. App shell spacing (foundation only)

| Region | Token guidance |
|--------|----------------|
| Top bar height | `72px` (`--jobinn-layout-topbar-height`) |
| Side nav width expanded | `280px` (`--jobinn-layout-sidebar-width`) |
| Content max | `--jobinn-layout-content-width` (1280) within `--jobinn-layout-max-width` (1440) |
| Container pad | 32 desktop / 16 mobile |
| Nav item pad | space-12 / space-16 |
| Content pane pad | page-x / page-y |
| Split detail | gap space-24 between list and detail |

These names freeze geometry for Wave B layout system; **not** a Phase 6 page wireframe.

---

## 25. Decision: logical properties (ADR-SP-005)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Physical only (`margin-left`) | Familiar | RTL pain | Reject long-term |
| **CSS logical (`padding-inline`, `margin-block`)** | i18n-ready | Slight learning | **Select** for `@jobinn/ui` |

Tokens remain as sizes; components apply logically.

---

## 26. Grid & breakpoints (foundation)

| Name | Min width | Usage |
|------|-----------|-------|
| xs | 0 | Phone |
| sm | 640px | Large phone |
| md | 768px | Tablet |
| lg | 1024px | Laptop shell |
| xl | 1280px | Content width comfort |
| 2xl | 1440px+ | Max canvas |

12-column grid operates inside content width. Nav may collapse below `lg`. Exact IA in Phase 6 / layout wave.

---

## 27. Density (future semantic remap)

| Token | Comfortable | Compact |
|-------|-------------|---------|
| row-h | 48 | 40 |
| control-h | 40 | 32–36 |
| section | space-32 | space-24 |

MVP ships comfortable defaults; compact via `data-density="compact"` later without new pages inventing px.

---

## 28. Shadow usage decision tree

```mermaid
flowchart TD
  A[Need separation?] --> B{Is it a floating layer?}
  B -->|no| C[Use surface step + border]
  B -->|yes| D{Dropdown or popover?}
  D -->|yes| E[shadow-dropdown]
  D -->|no| F{Modal / important dialog?}
  F -->|yes| G[shadow-modal]
  F -->|no| H{Interactive card surface required?}
  H -->|yes| I[shadow-card]
  H -->|no| C
```

---

## 29. Anti-card policy (product UI)

Interactive containers (clickable job row, settings form groups) may use bordered surfaces. Decorative card grids of metrics with shadows are discouraged for MVP overview — prefer simple metric text + spacing. Phase 6 must not introduce card spam to fill space.

---

## 30. Form layout spacing (foundation)

| Element | Spacing |
|---------|---------|
| Label → input | space-4 |
| Input → helper | space-4 |
| Field → field | space-16 |
| Field group → group | space-24 |
| Actions row top margin | space-24 |
| Inline field gaps | space-12 |

### 30.1 Filter toolbar spacing

Jobs filters (Phase 6) should use `space-toolbar` / `space-8` between controls; wrap with `space-12` vertical gap. Avoid pill clusters with large gaps that look like marketing chip clouds.

### 30.2 Empty state spacing

Stack: icon (optional) → title → body → CTA with `space-12` / `space-16` / `space-24`. Max width ~28rem for text block. No elevated multi-shadow card required. All copy via i18n.

### 30.3 Modal spacing

| Part | Pad |
|------|-----|
| Header | space-20 / space-24 |
| Body | space-24 |
| Footer actions | space-16 gap; top border optional |

Radius xl (12) max; shadow-modal; border strong on dark; opaque surface — no glass.

### 30.4 Safe areas

Respect mobile safe-area insets with `max(env(safe-area-inset-*), var(--jobinn-layout-container-padding-mobile))` when shell goes mobile — details in responsive wave.

### 30.5 Spacing lint ideas

- Ban `p-[13px]` and any value outside allowlist.  
- Allow only token-mapped utilities.  
- Flag `rounded-full` / `rounded-pill` on components with text children >1 char unless Badge variant=`pill` is explicit and justified.  
- Flag hardcoded `280px` / `72px` / `1440px` outside tokens package.

### 30.6 Worked comparison — pill vs soft-rect

Pill badges consume horizontal space and feel consumer-social. Soft-rect `radius-sm` badges scan faster in dense job tables (GitHub label-like discipline without copying colors). Primary buttons stay soft-rect (`radius-sm` / `radius-md`, 4–8px).

### 30.7 Elevation recipes (CSS conceptual)

```css
.elev-card {
  border: var(--jobinn-border-width-hairline) solid var(--jobinn-color-border-default);
  box-shadow: var(--jobinn-shadow-card);
  border-radius: var(--jobinn-radius-none); /* or radius-sm — never 16px */
  background: var(--jobinn-color-surface); /* opaque — no glass / blur */
}
.elev-dropdown {
  border: var(--jobinn-border-width-hairline) solid var(--jobinn-color-border-default);
  box-shadow: var(--jobinn-shadow-dropdown);
  border-radius: var(--jobinn-radius-md);
  background: var(--jobinn-color-surface-elevated);
}
.elev-modal {
  border: var(--jobinn-border-width-hairline) solid var(--jobinn-color-border-strong);
  box-shadow: var(--jobinn-shadow-modal);
  border-radius: var(--jobinn-radius-xl);
  background: var(--jobinn-color-surface);
}
```

No fourth elevation class in MVP. **No** `backdrop-filter` / translucent overlays as product chrome.

---

## 31. Implementation acceptance tests (space)

| ID | Acceptance |
|----|------------|
| SP-AT-01 | Default button radius computes to 4–8px (sm/md) |
| SP-AT-02 | Primary buttons are not radius-pill |
| SP-AT-03 | Only card/dropdown/modal shadow tokens shipped |
| SP-AT-04 | Page gutters use layout container padding tokens (32/16) |
| SP-AT-05 | Primary controls ≥40px hit target |
| SP-AT-06 | Table row height uses token |
| SP-AT-07 | Sidebar width token = 280px; topbar = 72px |
| SP-AT-08 | Max width / content width tokens = 1440 / 1280 |
| SP-AT-09 | No off-allowlist spacing in ui/dashboard |
| SP-AT-10 | Cards use radius none/sm; no 16px card radius; no backdrop-blur glass |

### 31.1 Density philosophy

Jobinn favors **information density with breath**, not maximal whitespace marketing layouts and not broadsheet cram. The closed spacing allowlist + soft-rect radius + three subtle shadows deliver enterprise infra scanability for enqueue→observe loops under Ash & Lime.

### 31.2 Shadow and dark mode paint cost

On dark dashboards, prefer border rings with the shadow recipe to preserve edge separation without large soft blurs beyond the normative modal recipe. Colored/lime glow shadows are forbidden.

---

## Appendix — Cross-references & glossary

| Term | Meaning |
|------|---------|
| Ash & Lime | Locked visual direction (ADR-VIS-002) |
| Ink & Signal | **Superseded** direction (ADR-VIS-001) |
| Primitive | Raw scale token (`space-16`, `radius-md`) |
| Semantic | Intent token (`space-section`, `shadow-modal`) |
| Component token | Slot for a primitive widget |
| `@jobinn/tokens` | Token package |
| `@jobinn/ui` | UI package consuming tokens only |

**Citations:** Phase 0 personas `JOBINN-P0-03`; Phase 1 naming `JOBINN-P1-02`; Phase 2 dashboard `JOBINN-P2-09`; job states `JOBINN-P3-04`.

**Phase 6 block:** Do not author `docs/05-frontend/pages/*` until Wave A exit criteria are green.

---

## Appendix — Spacing cookbook (non-page)

### Cookbook A — Settings form section

- Section title: text-title/h3, margin-bottom space-8  
- Description: text-small muted, margin-bottom space-24  
- Fields stack: space-16  
- Destructive zone separated by space-32 + danger border  

### Cookbook B — Jobs list header

- Title left, actions right; inline gap space-12  
- Filters row below with space-8; wrap gap space-12  
- Table below with space-16  

### Cookbook C — Job detail attempts

- Subheading space-16 above table  
- Nested well: surface-elevated, radius-md, padding space-16, shadow none, border hairline  

### Cookbook D — Auth surface (login)

- Centered column max-w ~24–28rem  
- Padding space-32  
- Radius none or sm, shadow-card optional, border — **no glass**  
- Soft-rect CTAs (sm/md) — not pill  

These cookbooks constrain Phase 6 authors without drawing full wireframes. All labels via i18n; all sizes via tokens.
