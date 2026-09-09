# Spacing, Radius & Shadow — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-04` |
| **Phase** | 5 — Frontend Design System |
| **Status** | Draft complete — Wave A |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md); [`01-design-tokens.md`](./01-design-tokens.md); [`03-colors.md`](./03-colors.md); Phase 1 naming; Phase 2 dashboard shell |
| **Blocks** | Layout primitives; Phase 6 page grids |
| **Package** | `@jobinn/tokens` |

---

## 1. Purpose

This document freezes Jobinn’s **spatial rhythm**, **corner radius**, and **elevation** for Ink & Signal dashboards.

Goals: Stripe/Linear/GitHub-like density and calm structure — **not** pill-everything controls, **not** multi-layer shadow stacks, **not** broadsheet hairline-column chrome.

**Documentation only.** Token names and scales are normative for `@jobinn/tokens` / `@jobinn/ui`.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SP-G1 | 4/8-based spacing scale | All space tokens multiples of 4px |
| SP-G2 | Restrained radius | No `rounded-full` as default button/chip |
| SP-G3 | Elevation via 0–2 shadows + surface steps | MVP ≤2 shadow levels |
| SP-G4 | Consistent shell padding | Dashboard chrome predictable |
| SP-G5 | Token-only spacing in UI | No magic numbers in components |

---

## 3. Scope

### 3.1 In scope

Spacing scale, semantic space roles, radius scale, shadow levels, border widths, layout grid baselines, z-index collab notes.

### 3.2 Out of scope

- Phase 6 page wireframe dimensions  
- Marketing full-bleed hero geometry (may reuse tokens)  
- Animation distances (see motion)  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| SP-R01 | Base unit **4px**; preferred steps emphasize **8px** rhythm for section gaps | P0 |
| SP-R02 | Components accept spacing via tokens / props mapped to tokens only | P0 |
| SP-R03 | Default control radius `md` (8px), not pill | P0 |
| SP-R04 | `radius-full` reserved for true circular affordances (avatar, icon-only round button) — not text chips | P0 |
| SP-R05 | Shadow levels: `0`, `1`, `2` only in MVP | P0 |
| SP-R06 | Prefer border + `bg-subtle` separation over shadow when possible | P0 |
| SP-R07 | Touch targets ≥ 40×40px (44px preferred) for primary controls | P0 |
| SP-R08 | Table row density tokenized (default / compact future) | P1 |

---

## 5. Architecture

### 5.1 Decision: 4px base with 8px section rhythm (ADR-SP-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| 8px-only scale | Simple | Too coarse for icons/padding | Incomplete |
| **4px base, document 8px section habit** | Fine control + rhythm | Need lint diligence | **Select** |
| 5/10 odd scale | Matches some type | Breaks CSS grid commonness | Reject |

### 5.2 Decision: soft-rect radius, anti-pill (ADR-SP-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Pill-first (`rounded-full` chips/buttons) | “Friendly” | Cliché; wastes horizontal space in toolbars; Raycast/Linear craft is more rectilinear | **Reject as default** |
| Sharp 0 radius everywhere | Technical | Harsh; fights approachability for P1 | Reject sole |
| **sm/md/lg soft-rect scale** | Crisp infra; friendly enough | — | **Select** |

### 5.3 Decision: borders-first elevation (ADR-SP-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Material-like 5+ shadows | Depth vocabulary | Noisy; AI multi-shadow cliché | **Reject** |
| Flat zero shadow | Clean | Modals/popovers need lift | Incomplete |
| **0–2 shadows + surface steps** | Calm; Stripe-like | Limited drama | **Select** |

---

## 6. Folder Structure

```text
packages/tokens/src/primitives/space.ts
packages/tokens/src/primitives/radius.ts
packages/tokens/src/primitives/shadow.ts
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
  SpaceTok --> Stack[Stack / Inline]
  SpaceTok --> Box[Box padding]
  RadTok --> Surface[Surface / Card- sparingly]
  ShTok --> Overlay[Dropdown Modal Popover]
  Stack --> Shell[App shell]
  Box --> Shell
```

**Cards:** Default **no cards** for content grouping in product UI unless the container is interactive or structurally required (aligns with frontend design rules). Prefer section headings + spacing + borders.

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
  s0[shadow-0 + border] --> s1[shadow-1 dropdown]
  s1 --> s2[shadow-2 modal]
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

```ts
export type SpaceToken =
  | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64;

export type RadiusToken = "none" | "sm" | "md" | "lg" | "xl" | "full";

export type ShadowToken = "0" | "1" | "2";

export interface StackProps {
  gap: SpaceToken; // maps to --jobinn-space-*
  direction?: "row" | "column";
}

export interface SurfaceProps {
  padding?: SpaceToken;
  radius?: RadiusToken;
  shadow?: ShadowToken;
  /** prefer bordered wells over elevated cards */
  bordered?: boolean;
}
```

---

## 12. API Design (space / radius / shadow tokens)

### 12.1 Spacing scale (4px base)

| Token | Rem | Px | Usage examples |
|-------|-----|----|----------------|
| `--jobinn-space-0` | 0 | 0 | Reset |
| `--jobinn-space-1` | 0.25 | 4 | Icon gaps, tight |
| `--jobinn-space-2` | 0.5 | 8 | Chip padding-y, inline gaps |
| `--jobinn-space-3` | 0.75 | 12 | Compact control pad |
| `--jobinn-space-4` | 1 | 16 | Default control pad / form gaps |
| `--jobinn-space-5` | 1.25 | 20 | Comfortable control |
| `--jobinn-space-6` | 1.5 | 24 | Card/section inner |
| `--jobinn-space-8` | 2 | 32 | Section stack |
| `--jobinn-space-10` | 2.5 | 40 | Large section |
| `--jobinn-space-12` | 3 | 48 | Pane padding |
| `--jobinn-space-16` | 4 | 64 | Page gutter desktop |
| `--jobinn-space-20` | 5 | 80 | Rare hero marketing |
| `--jobinn-space-24` | 6 | 96 | Rare |
| `--jobinn-space-32` | 8 | 128 | Rare |
| `--jobinn-space-40` | 10 | 160 | Rare |
| `--jobinn-space-48` | 12 | 192 | Rare |
| `--jobinn-space-64` | 16 | 256 | Rare |

**Semantic aliases:**

| Alias | Maps | Purpose |
|-------|------|---------|
| `--jobinn-space-page-x` | 6 / 8 responsive | Page horizontal pad |
| `--jobinn-space-page-y` | 6 | Page top/bottom |
| `--jobinn-space-section` | 8 | Between sections |
| `--jobinn-space-stack` | 4 | Default vertical stack |
| `--jobinn-space-inline` | 2 | Default inline gap |
| `--jobinn-space-toolbar` | 2 | Toolbar control gaps |
| `--jobinn-size-control-h` | 36px default / 32 compact | Control height |
| `--jobinn-size-control-h-lg` | 40px | Primary CTA |
| `--jobinn-size-row-h` | 44px | Table row default |
| `--jobinn-size-row-h-compact` | 36px | Future density |

### 12.2 Radius scale

| Token | Value | Usage |
|-------|-------|-------|
| `--jobinn-radius-none` | 0 | Code blocks optional; HC maybe |
| `--jobinn-radius-sm` | 4px | Inputs dense, badges |
| `--jobinn-radius-md` | 8px | **Default buttons, inputs, menus** |
| `--jobinn-radius-lg` | 12px | Panels, dialogs |
| `--jobinn-radius-xl` | 16px | Rare large shells |
| `--jobinn-radius-full` | 9999px | **Only** avatars / true circular icon buttons |

**Anti-pattern:** text badge with `radius-full` creating pill spam across job filters.

### 12.3 Border widths

| Token | Value | Usage |
|-------|-------|-------|
| `--jobinn-border-width-hairline` | 1px | Default |
| `--jobinn-border-width-strong` | 2px | HC / focus-adjacent |
| `--jobinn-border-width-accent` | 2px | Active tab indicator (left or bottom bar) |

### 12.4 Shadow elevation (MVP max 2)

| Token | Light value (normative) | Usage |
|-------|-------------------------|-------|
| `--jobinn-shadow-0` | `none` | Default surfaces |
| `--jobinn-shadow-1` | `0 1px 2px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)` | Dropdown, popover |
| `--jobinn-shadow-2` | `0 4px 12px rgba(15, 23, 42, 0.10), 0 2px 4px rgba(15, 23, 42, 0.04)` | Modal |

Dark mode: use lower-opacity black / higher ink wash; **no colored glow shadows**.

| Dark token | Normative |
|------------|-----------|
| shadow-1 | `0 1px 2px rgba(0,0,0,0.40), 0 0 0 1px rgba(148,163,184,0.08)` |
| shadow-2 | `0 8px 24px rgba(0,0,0,0.55), 0 0 0 1px rgba(148,163,184,0.10)` |

Hairline ring (`0 0 0 1px`) may accompany shadow to preserve edge on dark — counts as part of elevation recipe, not a third “level.”

### 12.5 Layout baselines (shell — not page specs)

| Region | Rule |
|--------|------|
| App nav width | Tokenize later as `--jobinn-size-nav-w` (240px default / 64px collapsed) |
| Content max | Prefer fluid with `page-x` gutters; avoid newspaper multi-column content |
| Grid | 12-col optional for settings forms; job tables full bleed of content pane |
| Breakpoints (informational) | sm 640, md 768, lg 1024, xl 1280 — full responsive ADR in components wave |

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
| `--jobinn-z-spotlight` | 600 | Command palette (Raycast-like feel later) |

---

## 13. Events

**N/A.**

---

## 14. Security

No direct security impact. Ensure modals/overlays trap focus (component a11y wave). Shadows must not obscure focus rings — focus ring width/offset tokens win.

---

## 15. Performance

- Avoid large `filter: drop-shadow` on scrolling job lists.  
- Sticky headers: prefer `border-bottom` + `bg` over perpetual shadow paint.  
- Virtualized tables should not recompute shadow per row.

---

## 16. Testing

| Test | Check |
|------|-------|
| Snapshots | Spacing scale values |
| Visual | Button/input radius md not full |
| Lint | Ban arbitrary `shadow-2xl` / triple stacked box-shadow utilities |
| A11y | Target sizes on Button/IconButton |

---

## 17. Future Expansion

- Density modes remapping `--jobinn-size-row-h`  
- RTL spacing mirrors (logical properties `padding-inline`)  
- Container query padding tokens  

---

## 18. Implementation Order

1. Space primitive CSS.  
2. Radius + border width.  
3. Shadow 0–2 light/dark.  
4. Semantic page/section aliases.  
5. Shell consumes tokens in `@jobinn/ui` Layout primitives.  
6. Lint magic numbers.

---

## 19. Usage patterns

| Pattern | Guidance |
|---------|----------|
| Toolbar | `space-inline` / `space-2` between controls |
| Form fields | `space-4` vertical between fields; label `space-1` above input |
| Job list | Row height token; cell `space-3`/`space-4` horizontal pad |
| Empty state | `space-8` stack; not a heavy elevated card |
| Modal | `radius-lg` + `shadow-2` + strong border |

---

## 20. Anti-patterns

- Pill chips for every filter  
- Nested cards with shadows inside shadows  
- 13px / 7px one-off paddings  
- Broadsheet multi-column job detail  
- Using shadow to fake brand glow in signal teal  

---

## 21. Review Checklist

- [x] 4/8 spacing scale table complete  
- [x] Radius scale avoids pill-default  
- [x] Shadows limited to 0–2 with recipes  
- [x] Borders-first elevation ADR  
- [x] Semantic space aliases listed  
- [x] Z-index ladder present  
- [x] Interfaces pseudocode  
- [x] Database N/A; Events N/A  
- [x] Security / performance / testing / future / order  
- [x] Checklist `- [ ]`  

---


---

## 23. Control geometry matrix

| Control | Height token | Pad X | Radius | Shadow |
|---------|--------------|-------|--------|--------|
| Button sm | 32px (compact h) | space-3 | md | 0 |
| Button md | size-control-h (36) | space-4 | md | 0 |
| Button lg | size-control-h-lg (40) | space-5 | md | 0 |
| IconButton | ≥40×40 hit | space-2 | md (full only if circular icon) | 0 |
| Input | size-control-h | space-3 | md | 0 |
| Select trigger | size-control-h | space-3 | md | 0 |
| Checkbox/radio | 16–20 box; 40 hit | — | sm | 0 |
| Badge | hug | 1 / 2 | **sm** | 0 |
| Dropdown panel | hug | space-1 | md | **1** |
| Modal | — | space-6 | lg | **2** |
| Toast | hug | space-4 | md | 1 |

---

## 24. App shell spacing (foundation only)

| Region | Token guidance |
|--------|----------------|
| Top bar height | 56px (`--jobinn-size-topbar-h`) |
| Side nav width expanded | 240px (`--jobinn-size-nav-w`) |
| Side nav collapsed | 64px (`--jobinn-size-nav-w-collapsed`) |
| Nav item pad | space-3 / space-4 |
| Content pane pad | page-x / page-y |
| Split detail | gap space-6 between list and detail |

These names freeze geometry for Wave B layout system; **not** a Phase 6 page wireframe.

---

## 25. Decision: logical properties (ADR-SP-004)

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
| xl | 1280px | Comfortable dashboard |
| 2xl | 1536px | Wide ops monitors |

Nav may collapse below `lg`. Exact IA in Phase 6 / layout wave.

---

## 27. Density (future semantic remap)

| Token | Comfortable | Compact |
|-------|-------------|---------|
| row-h | 44 | 36 |
| control-h | 36 | 32 |
| section | space-8 | space-6 |

MVP ships comfortable defaults; compact via `data-density="compact"` later without new pages inventing px.

---

## 28. Shadow usage decision tree

```mermaid
flowchart TD
  A[Need separation?] --> B{Is it a floating layer?}
  B -->|no| C[Use bg step + border]
  B -->|yes| D{Dropdown or popover?}
  D -->|yes| E[shadow-1]
  D -->|no| F{Modal / important dialog?}
  F -->|yes| G[shadow-2]
  F -->|no| C
```

---

## 29. Anti-card policy (product UI)

Interactive containers (clickable job row, settings form groups) may use bordered surfaces. Decorative card grids of metrics with shadows are discouraged for MVP overview — prefer simple metric text + spacing (Stripe-like restraint). Phase 6 must not introduce card spam to fill space.



---

## 30. Form layout spacing (foundation)

| Element | Spacing |
|---------|---------|
| Label → input | space-1 |
| Input → helper | space-1 |
| Field → field | space-4 |
| Field group → group | space-6 |
| Actions row top margin | space-6 |
| Inline field gaps | space-3 |

### 30.1 Filter toolbar spacing

Jobs filters (Phase 6) should use `space-toolbar` / `space-2` between controls; wrap with `space-3` vertical gap. Avoid pill clusters with large gaps that look like marketing chip clouds.

### 30.2 Empty state spacing

Stack: icon (optional) → title → body → CTA with `space-3` / `space-4` / `space-6`. Max width ~28rem for text block. No elevated multi-shadow card required.

### 30.3 Modal spacing

| Part | Pad |
|------|-----|
| Header | space-5 / space-6 |
| Body | space-6 |
| Footer actions | space-4 gap; top border optional |

Radius lg; shadow-2; border strong on dark.

### 30.4 Safe areas

Respect mobile safe-area insets with `max(env(safe-area-inset-*), var(--jobinn-space-page-x))` when shell goes mobile — details in responsive wave.

### 30.5 Spacing lint ideas

- Ban `p-[13px]` arbitrary values in dashboard.  
- Allow `p-0`… matching scale.  
- Flag `rounded-full` on components with text children >1 char.

### 30.6 Worked comparison — pill vs soft-rect

Pill badges consume horizontal space and feel consumer-social. Soft-rect `radius-sm` badges scan faster in dense job tables (GitHub label-like discipline without copying colors).

### 30.7 Elevation recipes copy-paste (CSS conceptual)

```css
.elev-1 {
  border: var(--jobinn-border-width-hairline) solid var(--jobinn-color-border);
  box-shadow: var(--jobinn-shadow-1);
  border-radius: var(--jobinn-radius-md);
  background: var(--jobinn-color-bg);
}
.elev-2 {
  border: var(--jobinn-border-width-hairline) solid var(--jobinn-color-border-strong);
  box-shadow: var(--jobinn-shadow-2);
  border-radius: var(--jobinn-radius-lg);
  background: var(--jobinn-color-bg);
}
```

No third class `elev-3` in MVP.



---

## 31. Implementation acceptance tests (space)

| ID | Acceptance |
|----|------------|
| SP-AT-01 | Default button radius computes to 8px (md) |
| SP-AT-02 | Text badges not radius-full |
| SP-AT-03 | No shadow level >2 utilities shipped |
| SP-AT-04 | Page gutters use semantic page-x/y |
| SP-AT-05 | Primary controls ≥40px hit target |
| SP-AT-06 | Table row height uses token |

### 31.1 Density philosophy

Jobinn favors **information density with breath**, not maximal whitespace marketing layouts and not broadsheet cram. 8px section rhythm + 4px micro adjustments deliver Stripe-like scanability for enqueue→observe loops.

### 31.2 Shadow and dark mode paint cost

On dark dashboards, prefer border rings in the shadow recipe to fake edge separation without large soft blurs. Blur radii above 24px are discouraged for scrollable surfaces.



---

## Appendix — Cross-references & glossary (shared)

| Term | Meaning |
|------|---------|
| Ink & Signal | Locked visual direction (ADR-VIS-001) |
| Primitive | Raw scale token (ink-500, space-4) |
| Semantic | Intent token (color-bg, text-body) |
| Component token | Slot for a primitive widget (button-primary-bg) |
| Presence / Hierarchy / Feedback | Motion roles |
| SSE highlight | One-shot live update affordance |
| HC | High-contrast theme mode `data-theme=hc` |
| `@jobinn/tokens` | Token package |
| `@jobinn/ui` | UI package consuming tokens only |

**Citations:** Phase 0 personas `JOBINN-P0-03`; Phase 1 naming `JOBINN-P1-02` (`--jobinn-*`); Phase 1 folders `JOBINN-P1-03`; Phase 2 dashboard `JOBINN-P2-09` (Next.js, SSE, session, `@jobinn/ui`); job states `JOBINN-P3-04`.

**Phase 6 block:** Do not author `docs/05-frontend/pages/*` until Wave A exit criteria are green.



---

## Appendix — Spacing cookbook (non-page)

### Cookbook A — Settings form section

- Section title: text-title, margin-bottom space-2  
- Description: text-body-sm muted, margin-bottom space-6  
- Fields stack: space-4  
- Destructive zone separated by space-8 + danger border  

### Cookbook B — Jobs list header

- Title left, actions right; inline gap space-3  
- Filters row below with space-2; wrap gap space-3  
- Table below with space-4  

### Cookbook C — Job detail attempts

- Subheading space-4 above table  
- Nested well: bg-subtle, radius-md, padding space-4, shadow-0, border hairline  

### Cookbook D — Auth card (login)

- Centered column max-w ~24–28rem  
- Padding space-8  
- Radius lg, shadow-1 optional, border  
- Still soft-rect — not pill CTAs  

These cookbooks constrain Phase 6 authors without drawing full wireframes.


## 22. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Space/radius/shadow frozen for Ink & Signal |
