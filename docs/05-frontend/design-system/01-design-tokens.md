# Design Tokens — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-01` |
| **Phase** | 5 — Frontend Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Depends on** | [`00-index.md`](./00-index.md) (**ADR-VIS-002 Ash & Lime**); [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md); [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) |
| **Blocks** | Typography/color/space/motion concrete maps; Tailwind/shadcn theme; `@joborc/ui` primitives; Phase 6 pages |
| **Package** | `@joborc/tokens` → Tailwind theme extension + shadcn/ui CSS vars + `@joborc/ui` |
| **Supersedes** | Ink & Signal token scales (`ink-*`, `signal-*`), Geist/IBM Plex token bindings |

---

## 1. Purpose

This document defines JobOrc’s **token architecture**: how visual decisions become named, mode-aware values that Tailwind, shadcn/ui, `@joborc/ui`, and `apps/dashboard` consume **without hardcoded colors, spacing, radii, shadows, typography, icons, labels, sizes, routes, or API URLs**.

**MOST IMPORTANT RULE:** Never hardcode spacing, colors, icons, labels, sizes, routes, typography, or API URLs in components. Use tokens, config, theme, i18n, API clients, reusable components, and typed models only.

Tokens are the single source of truth for **Ash & Lime** ([`ADR-VIS-002`](./00-index.md)). Phase 1 already reserved CSS custom properties `--joborc-*` ([`JOBORC-P1-02` §21](../../01-engineering/02-naming-conventions.md)). Phase 2 requires dashboard to import `@joborc/ui` and forbid raw hex ([`JOBORC-P2-09` §5.5](../../02-architecture/09-dashboard-architecture.md)).

**Stack (normative):** `@joborc/tokens` publishes CSS vars + TS mirrors; Tailwind `theme.extend` and shadcn CSS variables **alias** those vars — never duplicate hex.

**Documentation only** — tables and variable **names** are normative. No React component implementation.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TK-G1 | Three-layer model: primitive → semantic → component | Every UI binding uses semantic or component layer |
| TK-G2 | Mode parity: light, dark, high-contrast | Same semantic names; different primitive refs; dark auto-derived |
| TK-G3 | Mechanical naming for lintability | `--joborc-{category}-{name}[-{modifier}]` |
| TK-G4 | Zero hardcoded visual values in components/pages | Stylelint + review checklist |
| TK-G5 | Dual publish: CSS + TypeScript | SSR/Next and non-CSS tooling work |
| TK-G6 | Persona-safe defaults | Light default for P1–P3 demos; HC for P5/P7 |
| TK-G7 | Single SoT for Tailwind + shadcn | No second palette in `tailwind.config` |

---

## 3. Scope

### 3.1 In scope

- Token layers and ownership  
- CSS variable naming grammar  
- Mode switching contract (`data-theme` / next-themes)  
- Categories: color, typography, space, radius, shadow, motion, z-index, focus, layout  
- `@joborc/tokens` package surface  
- Tailwind theme extension + shadcn/ui variable mapping  
- Lint/contract rules  

### 3.2 Out of scope

- Exact hex tables beyond normative primitives (owned by [`03-colors.md`](./03-colors.md))  
- Font file licensing logistics beyond token names ([`02-typography.md`](./02-typography.md))  
- Component React APIs (Wave B)  
- Page layouts (Phase 6)  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| TK-R01 | Components reference **semantic** or **component** tokens only — never primitives directly (except token package internals) | P0 |
| TK-R02 | All modes expose the **same semantic key set** | P0 |
| TK-R03 | CSS vars use `--joborc-` prefix exclusively in product UI | P0 |
| TK-R04 | Theme applied via `data-theme="light\|dark\|hc"` on root (next-themes compatible) | P0 |
| TK-R05 | `@joborc/tokens` has no dependency on React or Next | P0 |
| TK-R06 | `@joborc/ui` depends on `@joborc/tokens`, not the reverse | P0 |
| TK-R07 | Breaking token renames require ADR + compatibility window | P0 |
| TK-R08 | Job status colors map to domain enum: queued, running, succeeded, failed, retrying, cancelled (P3-04) via semantic Success/Warning/Danger/Info/Muted/Brand | P0 |
| TK-R09 | Never hardcode spacing/colors/icons/labels/sizes/routes/typography/API URLs in components | P0 |
| TK-R10 | Tailwind and shadcn must reference `--joborc-*`; no duplicated hex palettes | P0 |
| TK-R11 | Dark mode values are token remaps — never hardcoded dark hex in components | P0 |

---

## 5. Architecture

### 5.1 Decision: three-layer tokens (ADR-TK-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Flat token list only | Simple | Mode remaps become copy-paste hell; components couple to raw scales | Reject |
| B. Primitive + semantic only | Clear | Component nuances (Button bg vs Input bg) leak into call sites | Incomplete |
| **C. Primitive → semantic → component** | Industry standard (Style Dictionary-like); mode swap at semantic; components stable | More files | **Select** |
| D. Tailwind theme only, no CSS vars | Fast DX | Weaker cross-runtime; harder HC; couples to Tailwind forever | Reject as sole |

**Selected: C.**

```mermaid
flowchart TB
  subgraph Primitive["Primitive (raw values)"]
    ash[ash / surface / text hex]
    lime[brand lime steps]
    space[space 4…128]
  end
  subgraph Semantic["Semantic (intent)"]
    bg[background / surface]
    fg[text-primary / muted]
    brand[brand / hover / active]
    job[job.* → status families]
  end
  subgraph Component["Component (slots)"]
    btn[button.bg / button.bg-hover]
    badge[badge.job-failed.bg]
  end
  Primitive --> Semantic
  Semantic --> Component
  Component --> UI[@joborc/ui + Tailwind/shadcn]
```

### 5.2 Decision: CSS variables as runtime SoT (ADR-TK-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. TS-only theme objects injected via context | Typed | FOUC risk; SSR harder; non-React consumers weak | Reject sole |
| **B. CSS custom properties + optional TS mirrors** | Mode swap = attribute; SSR-friendly; lintable | Stringly typed without codegen | **Select** |
| C. CSS-in-JS runtime theme | Flexible | Bundle/runtime cost; conflicts with RSC posture | Reject |

**Selected: B.** TypeScript exports mirror names for autocomplete; **computed values at paint time come from CSS vars**.

### 5.3 Decision: package split tokens vs ui + Tailwind/shadcn bridge (ADR-TK-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Everything in `@joborc/ui` | One package | Forces React to import tokens in CLI/docs; heavier | Reject |
| **B. `@joborc/tokens` + Tailwind/shadcn bridge + `@joborc/ui`** | Tokens usable by docs, Storybook, emails later; DX via utilities | Version coordination | **Select** |
| C. Publish tokens only as CSS CDN | Simple | Weak monorepo DX | Reject MVP |
| D. Hardcode Tailwind palette + separate shadcn hex | Familiar | Dual SoT; mode drift | **Reject** |

Aligns with Phase 1 `packages/ui`, Phase 5 index, and normative stack change (Tailwind + shadcn).

### 5.4 Mode model

| Mode | `data-theme` | `color-scheme` | Default? |
|------|--------------|----------------|----------|
| Light | `light` | `light` | **Yes** (OS unset / first visit) |
| Dark | `dark` | `dark` | First-class; auto-derived from semantic remaps |
| High contrast | `hc` | `dark` or `light` paired with HC sheet | First-class; may follow OS `prefers-contrast` later |

**Resolution order (recommended):**

1. Explicit user preference (account or local) via next-themes  
2. Else `prefers-color-scheme` for light/dark only  
3. Else `light`  
4. HC: explicit user/org setting or `prefers-contrast: more` → `hc` (does not invent new semantic keys)

**Dark remap principle:** Sidebar may stay dark (`#111111` family). Content surfaces invert to charcoal with **Brand Accent (lime) preserved**. Components never contain dark hex literals.

---

## 6. Folder Structure

```text
packages/tokens/                    # @joborc/tokens
├── package.json                    # name: "@joborc/tokens"
├── src/
│   ├── primitives/
│   │   ├── color.ts                # ash, brand, success, warn, danger, info
│   │   ├── space.ts
│   │   ├── radius.ts
│   │   ├── shadow.ts
│   │   ├── typography.ts
│   │   ├── layout.ts               # grid, max-width, sidebar, topbar
│   │   ├── motion.ts
│   │   └── z-index.ts
│   ├── semantic/
│   │   ├── color.ts
│   │   ├── typography.ts
│   │   ├── space.ts
│   │   └── motion.ts
│   ├── component/
│   │   ├── button.ts
│   │   ├── input.ts
│   │   ├── badge.ts
│   │   └── table.ts
│   ├── css/
│   │   ├── _primitives.css
│   │   ├── light.css               # :root, [data-theme="light"]
│   │   ├── dark.css
│   │   ├── high-contrast.css
│   │   ├── shadcn-bridge.css       # maps shadcn vars → --joborc-*
│   │   └── index.css
│   ├── apply-theme.ts
│   └── index.ts
└── README.md
```

Dashboard:

```text
apps/dashboard/
├── tailwind.config.ts              # theme.extend → var(--joborc-*)
└── src/
    ├── app/layout.tsx              # imports tokens CSS; next-themes
    └── shared/styles/              # app-only layout glue — no new color primitives
```

---

## 7. Component Hierarchy

| Layer | Who authors | Who consumes |
|-------|-------------|--------------|
| Primitive | `@joborc/tokens` only | Semantic maps |
| Semantic | `@joborc/tokens` | Tailwind/shadcn bridge; `@joborc/ui` defaults |
| Component tokens | `@joborc/tokens` (+ ui co-owners) | Specific primitives |
| Feature one-offs | **Forbidden** for color/space/type | — |

```mermaid
flowchart TB
  Prim[Primitive scales]
  Sem[Semantic roles]
  CompTok[Component slots]
  TW[Tailwind utilities]
  SH[shadcn primitives]
  Button[Button]
  Badge[JobStatusBadge]
  Page[Phase 6 page]

  Prim --> Sem --> CompTok
  Sem --> TW
  Sem --> SH
  CompTok --> Button
  Sem --> Badge
  Button --> Page
  Badge --> Page
```

---

## 8. Data Flow

```mermaid
sequenceDiagram
  participant Build as Style Dictionary / hand maps
  participant Pkg as @joborc/tokens
  participant Dash as Next layout + next-themes
  participant DOM as documentElement
  participant UI as @joborc/ui / Tailwind

  Build->>Pkg: emit CSS + TS
  Dash->>Pkg: import light/dark/hc CSS + shadcn bridge
  Dash->>DOM: data-theme=light
  UI->>DOM: var(--joborc-color-surface)
  Note over Dash,DOM: user toggles dark
  Dash->>DOM: data-theme=dark
  UI->>DOM: same var names, new values
```

---

## 9. Mermaid — naming grammar

```mermaid
flowchart LR
  prefix["--joborc"] --> category["color | space | radius | shadow | font | text | layout | motion | z | focus"]
  category --> name["surface | brand | sm | max-width | ..."]
  name --> mod["optional -hover -active -muted"]
```

---

## 10. Database

**N/A** for token values. Optional persistence of `theme_preference` is an identity/settings field outside this package.

---

## 11. Interfaces

```ts
export type ThemeMode = "light" | "dark" | "hc";

export interface ApplyThemeOptions {
  mode: ThemeMode;
  /** root element; default document.documentElement */
  root?: { dataset: DOMStringMap; style: { colorScheme: string } };
}

/** Conceptual — implementation later */
export function applyTheme(opts: ApplyThemeOptions): void;

/**
 * Naming: CSS --joborc-color-surface ↔ TS tokens.color.surface
 * Components MUST use semantic paths, not primitives.brand.base
 */
export interface SemanticTokens {
  color: {
    "background-primary": string;
    "background-secondary": string;
    surface: string;
    "surface-elevated": string;
    "border-default": string;
    "border-strong": string;
    "text-primary": string;
    "text-secondary": string;
    "text-muted": string;
    brand: string;
    "brand-hover": string;
    "brand-active": string;
    "brand-fg": string; // text on brand (typically near-black)
    success: string;
    warning: string;
    danger: string;
    info: string;
    hover: string;
    selected: string;
    focus: string;
    disabled: string;
    sidebar: string;
    "sidebar-text": string;
    "sidebar-hover": string;
    "sidebar-active": string;
    "job-queued": string;
    "job-running": string;
    "job-succeeded": string;
    "job-failed": string;
    "job-retrying": string;
    "job-cancelled": string;
  };
  space: Record<string, string>;
  radius: Record<string, string>;
  shadow: Record<string, string>;
  layout: Record<string, string>;
  motion: Record<string, string>;
  z: Record<string, string>;
}
```

---

## 12. API Design (token APIs)

### 12.1 CSS custom property grammar

| Pattern | Example | Layer |
|---------|---------|-------|
| `--joborc-color-ash-*` / brand steps | `--joborc-color-brand` | Primitive / semantic |
| `--joborc-color-background-primary` | canvas | Semantic |
| `--joborc-color-surface` | card/panel | Semantic |
| `--joborc-color-job-failed` | status | Semantic |
| `--joborc-space-{n}` | `--joborc-space-16` | Primitive (px name = value) |
| `--joborc-radius-{size}` | `--joborc-radius-md` | Primitive |
| `--joborc-shadow-card\|dropdown\|modal` | elevation | Semantic |
| `--joborc-font-sans` | Inter stack | Semantic |
| `--joborc-text-{role}` | display…caption | Semantic |
| `--joborc-layout-max-width` | `1440px` | Layout |
| `--joborc-layout-sidebar-width` | `280px` | Layout |
| `--joborc-button-bg` | component slot | Component |

### 12.2 Mode sheets

```css
/* Conceptual structure — values owned by companion docs */
:root,
[data-theme="light"] {
  color-scheme: light;
  --joborc-color-background-primary: #F6F7F4;
  --joborc-color-surface: #FFFFFF;
  --joborc-color-text-primary: #111111;
  --joborc-color-brand: #D9FF3F;
  /* … */
}

[data-theme="dark"] {
  color-scheme: dark;
  /* auto-derived remaps — charcoal surfaces, lime preserved */
  --joborc-color-background-primary: #0C0C0C;
  --joborc-color-surface: #161616;
  --joborc-color-text-primary: #F8F8F8;
  --joborc-color-brand: #D9FF3F;
  --joborc-color-sidebar: #111111; /* may stay dark */
  /* … */
}

[data-theme="hc"] {
  /* amplified borders, stronger fg/bg separation; same keys */
}
```

### 12.3 Tailwind CSS theme extension (normative)

```ts
// Conceptual — values MUST be CSS vars, never duplicated hex
export default {
  theme: {
    extend: {
      colors: {
        background: {
          primary: "var(--joborc-color-background-primary)",
          secondary: "var(--joborc-color-background-secondary)",
        },
        surface: {
          DEFAULT: "var(--joborc-color-surface)",
          elevated: "var(--joborc-color-surface-elevated)",
        },
        border: {
          DEFAULT: "var(--joborc-color-border-default)",
          strong: "var(--joborc-color-border-strong)",
        },
        brand: {
          DEFAULT: "var(--joborc-color-brand)",
          hover: "var(--joborc-color-brand-hover)",
          active: "var(--joborc-color-brand-active)",
        },
        // success, warning, danger, info, sidebar*, etc.
      },
      spacing: {
        // ONLY allowlisted steps: 4,8,12,16,20,24,32,40,48,64,80,96,128
        4: "var(--joborc-space-4)",
        8: "var(--joborc-space-8)",
        // …
      },
      borderRadius: {
        sm: "var(--joborc-radius-sm)",
        md: "var(--joborc-radius-md)",
        lg: "var(--joborc-radius-lg)",
        xl: "var(--joborc-radius-xl)",
        pill: "var(--joborc-radius-pill)",
      },
      boxShadow: {
        card: "var(--joborc-shadow-card)",
        dropdown: "var(--joborc-shadow-dropdown)",
        modal: "var(--joborc-shadow-modal)",
      },
      fontFamily: {
        sans: "var(--joborc-font-sans)",
        mono: "var(--joborc-font-mono)",
      },
      maxWidth: {
        canvas: "var(--joborc-layout-max-width)",
        content: "var(--joborc-layout-content-width)",
      },
    },
  },
};
```

### 12.4 shadcn/ui CSS variable bridge (normative)

| shadcn variable | Maps to JobOrc semantic |
|-----------------|-------------------------|
| `--background` | `--joborc-color-background-primary` |
| `--foreground` | `--joborc-color-text-primary` |
| `--card` | `--joborc-color-surface` |
| `--card-foreground` | `--joborc-color-text-primary` |
| `--popover` | `--joborc-color-surface-elevated` |
| `--primary` | `--joborc-color-brand` |
| `--primary-foreground` | `--joborc-color-brand-fg` (near-black on lime) |
| `--secondary` | `--joborc-color-background-secondary` |
| `--muted` | `--joborc-color-surface-elevated` |
| `--muted-foreground` | `--joborc-color-text-muted` |
| `--accent` | `--joborc-color-hover` / selected wash |
| `--destructive` | `--joborc-color-danger` |
| `--border` | `--joborc-color-border-default` |
| `--input` | `--joborc-color-border-strong` |
| `--ring` | `--joborc-color-focus` |
| `--radius` | `--joborc-radius-md` |

shadcn components used in `@joborc/ui` must not redefine these with raw hex.

### 12.5 npm exports (conceptual)

| Export | Purpose |
|--------|---------|
| `@joborc/tokens/css` | Bundled CSS entry |
| `@joborc/tokens/css/light` | Light-only (optional split) |
| `@joborc/tokens/css/shadcn` | Bridge sheet |
| `@joborc/tokens` | TS mirrors + `applyTheme` |

### 12.6 Forbidden call sites

```text
❌ style={{ color: "#D9FF3F" }}
❌ className="bg-[#111111]"
❌ const FAILED = "#EF4444" in feature components
❌ tailwind.config colors: { brand: "#D9FF3F" }  // duplicate SoT
❌ hardcoded /api/... or route paths in JSX
✅ color: var(--joborc-color-brand)
✅ className using tokenized utility mapped to vars
✅ routes from config; copy from i18n
```

---

## 13. Events

**N/A.** Tokens do not emit domain events. Theme change may emit a **UI analytics** event later (`ui.theme_changed`) — product analytics, not design-system bus.

---

## 14. Security

| Concern | Mitigation |
|---------|------------|
| User-controlled CSS | Allowlist `ThemeMode` only; never assign arbitrary strings to `data-theme` without validation |
| Supply chain | Pin `@joborc/tokens` inside monorepo; no remote theme JSON in MVP |
| Contrast attacks | HC mode maintained; status icons + text required |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Critical CSS | Inline or early-import semantic sheet for active mode |
| Avoid thrash | Theme toggle remaps vars — do not remount app tree |
| Tree shaking | TS consumers import named paths |
| RSC | CSS import in root layout; next-themes attribute on `html` |

---

## 16. Testing

| Test | Assertion |
|------|-----------|
| Snapshot keys | light/dark/hc semantic key sets equal |
| Contrast CI | Pair checks for text on surface, brand-fg on brand, job badges |
| Lint | Ban hex/rgb in `packages/ui` and `apps/dashboard` (allowlist tokens package) |
| applyTheme | Sets `data-theme` and `color-scheme` |
| Bridge | Tailwind/shadcn resolve to `var(--joborc-*)` |
| Visual | Mode gallery |

---

## 17. Future Expansion

- Style Dictionary / Tokens Studio pipeline  
- Density tokens (`--joborc-density-row-h`)  
- Per-org accent override (enterprise) via semantic remap only  
- Chart scales as `color.data.*`  
- Container query tokens  

---

## 18. Implementation Order

1. Scaffold `@joborc/tokens` package skeleton.  
2. Author primitive color/space/radius/shadow/type/layout/motion scales (Ash & Lime).  
3. Wire semantic maps for light (default).  
4. Add dark + hc semantic remaps (parity; lime preserved).  
5. Add component slots for Button/Input/Badge/Table.  
6. Wire Tailwind `theme.extend` + shadcn bridge.  
7. Connect `applyTheme` / next-themes + dashboard root.  
8. Enable lint rules.  
9. Only then build `@joborc/ui` primitives.

---

## 19. Category inventory (normative names)

### 19.1 Color primitives (see `03-colors.md` for values)

| Token / role | Normative light value | Notes |
|--------------|----------------------|-------|
| Primary Background | `#F6F7F4` | App canvas |
| Surface | `#FFFFFF` | Panels |
| Elevated Surface | `#FAFAF8` | Nested elevation |
| Primary Text | `#111111` | |
| Secondary Text | `#5F6368` | |
| Muted Text | `#9AA0A6` | |
| Border | `#E5E7EB` | |
| Border Strong | `#D1D5DB` | |
| Brand Accent | `#D9FF3F` | Lime |
| Brand Hover | `#C6F238` | |
| Brand Active | `#B4E42C` | |
| Success / Warning / Danger / Info | see colors doc | |
| Sidebar* | `#111111` / `#F8F8F8` / `#1E1E1E` / Brand | |

Semantic tokens only in components: Background Primary/Secondary, Surface, Surface Elevated, Border Default/Strong, Text Primary/Secondary/Muted, Brand, Success, Danger, Warning, Info, Hover, Selected, Focus, Disabled, Sidebar*.

### 19.2 Space / radius / shadow / layout / motion / z

| Token | Example names |
|-------|----------------|
| Space | **Only** `--joborc-space-4\|8\|12\|16\|20\|24\|32\|40\|48\|64\|80\|96\|128` (px value = name) |
| Radius | `--joborc-radius-sm\|md\|lg\|xl\|pill` (8 / 12 / 16 / 24 / 999) |
| Shadow | `--joborc-shadow-card\|dropdown\|modal` |
| Layout | `--joborc-layout-grid-columns` (12), `--joborc-layout-max-width` (1440), `--joborc-layout-content-width` (1280), `--joborc-layout-container-padding` (32/16), `--joborc-layout-sidebar-width` (280), `--joborc-layout-topbar-height` (72) |
| Motion | `--joborc-motion-duration-*`; `--joborc-motion-ease-*` |
| Z-index | `--joborc-z-base\|sticky\|dropdown\|overlay\|modal\|toast\|spotlight` |
| Focus | `--joborc-focus-ring-color`, `--joborc-focus-ring-width`, `--joborc-focus-ring-offset` |

### 19.3 Typography tokens

| Token | Purpose |
|-------|---------|
| `--joborc-font-sans` | Inter, system-ui, sans-serif |
| `--joborc-font-mono` | JetBrains Mono stack |
| `--joborc-font-weight-regular\|medium\|semibold\|bold` | 400/500/600/700 |
| `--joborc-text-display\|h1\|h2\|h3\|title\|body\|small\|caption` | Roles |
| `--joborc-font-variant-numeric` | `tabular-nums` for metrics |

---

## 20. Decisions appendix — aliasing & bridges

### 20.1 Should semantic colors alias primitives via `var()`?

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Hard-code hex in each mode sheet | Explicit | Drift between modes | Reject |
| **Alias `var(--joborc-color-*)`** | Single primitive edit updates modes | Indirection | **Select** |

### 20.2 Tailwind / shadcn integration

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Duplicate Tailwind palette with hex | Familiar | Two SoTs | **Reject** |
| **Map Tailwind + shadcn to CSS vars** | DX + single SoT | Config glue | **Select** |
| No utility framework | Pure CSS modules | Slower UI build | Reject (stack is normative) |

---

## 21. Persona & product citations

- **Personas:** token modes serve P1–P8 without persona-specific themes ([`JOBORC-P0-03`](../../00-product/03-customer-personas.md)).  
- **Naming:** `--joborc-*`, glossary Job/Queue/Worker ([`JOBORC-P1-02`](../../01-engineering/02-naming-conventions.md)).  
- **Dashboard:** Next.js App Router, SSE, session cookie, `@joborc/ui` ([`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md)).  
- **Job states:** align semantic `job-*` with schema enum ([`JOBORC-P3-04`](../../03-database/04-queues-jobs-attempts-schema.md)).

---

## 22. Review Checklist

- [ ] Three-layer architecture documented with ADR alternatives  
- [ ] CSS naming grammar `--joborc-*` frozen  
- [ ] Light / dark / hc same semantic keys; dark not hardcoded in components  
- [ ] Package split `@joborc/tokens` vs Tailwind/shadcn vs `@joborc/ui` decided  
- [ ] MOST IMPORTANT RULE (no hardcoding) stated  
- [ ] Component token examples listed  
- [ ] Folder structure for packages/tokens present  
- [ ] Interfaces + token API present  
- [ ] Tailwind + shadcn bridge tables present  
- [ ] Layout tokens documented  
- [ ] Database N/A; Events N/A  
- [ ] Security / performance / testing / future / order present  
- [ ] Job status semantic names match domain enum  
- [ ] Ink & Signal / Geist / teal superseded  
- [ ] Checklist uses `- [ ]`  

---

## 23. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial token architecture for Ink & Signal |
| 0.2 | 2026-09-10 | **Redesign:** Ash & Lime; Tailwind + shadcn bridge; supersedes ink/signal |

---

## 24. Full semantic key freeze (normative checklist)

Implementations must expose **at least** these semantic CSS variables in every mode. Missing keys are release blockers for `@joborc/ui` alpha.

### 24.1 Color semantic keys

```
--joborc-color-background-primary
--joborc-color-background-secondary
--joborc-color-surface
--joborc-color-surface-elevated
--joborc-color-border-default
--joborc-color-border-strong
--joborc-color-text-primary
--joborc-color-text-secondary
--joborc-color-text-muted
--joborc-color-brand
--joborc-color-brand-hover
--joborc-color-brand-active
--joborc-color-brand-fg
--joborc-color-success
--joborc-color-success-fg
--joborc-color-success-muted
--joborc-color-warning
--joborc-color-warning-fg
--joborc-color-warning-muted
--joborc-color-danger
--joborc-color-danger-fg
--joborc-color-danger-muted
--joborc-color-info
--joborc-color-info-fg
--joborc-color-info-muted
--joborc-color-hover
--joborc-color-selected
--joborc-color-focus
--joborc-color-disabled
--joborc-color-sidebar
--joborc-color-sidebar-text
--joborc-color-sidebar-hover
--joborc-color-sidebar-active
--joborc-color-job-queued
--joborc-color-job-queued-fg
--joborc-color-job-running
--joborc-color-job-running-fg
--joborc-color-job-succeeded
--joborc-color-job-succeeded-fg
--joborc-color-job-failed
--joborc-color-job-failed-fg
--joborc-color-job-retrying
--joborc-color-job-retrying-fg
--joborc-color-job-cancelled
--joborc-color-job-cancelled-fg
```

### 24.2 Typography semantic keys

```
--joborc-font-sans
--joborc-font-mono
--joborc-font-weight-regular
--joborc-font-weight-medium
--joborc-font-weight-semibold
--joborc-font-weight-bold
--joborc-font-variant-numeric-metric
--joborc-text-display-size / -line
--joborc-text-h1-size / -line
--joborc-text-h2-size / -line
--joborc-text-h3-size / -line
--joborc-text-title-size / -line
--joborc-text-body-size / -line
--joborc-text-small-size / -line
--joborc-text-caption-size / -line
--joborc-text-code-size / -line
--joborc-text-metric-size / -line
```

### 24.3 Space / radius / shadow / layout / motion / z / focus keys

```
--joborc-space-4|8|12|16|20|24|32|40|48|64|80|96|128
--joborc-space-page-x
--joborc-space-page-y
--joborc-space-section
--joborc-space-stack
--joborc-space-inline
--joborc-space-toolbar
--joborc-size-control-h
--joborc-size-control-h-lg
--joborc-size-row-h
--joborc-size-row-h-compact
--joborc-radius-sm|md|lg|xl|pill
--joborc-border-width-hairline|strong|accent
--joborc-shadow-card|dropdown|modal
--joborc-layout-grid-columns
--joborc-layout-max-width
--joborc-layout-content-width
--joborc-layout-container-padding-desktop
--joborc-layout-container-padding-mobile
--joborc-layout-sidebar-width
--joborc-layout-topbar-height
--joborc-motion-duration-instant|fast|normal|slow|skeleton
--joborc-motion-ease-standard|emphasized|exit|linear
--joborc-z-base|sticky|dropdown|overlay|modal|toast|spotlight
--joborc-focus-ring-color
--joborc-focus-ring-width
--joborc-focus-ring-offset
```

---

## 25. Component token slots (MVP set)

### 25.1 Button

| Slot | Light intent |
|------|----------------|
| `--joborc-button-primary-bg` | brand |
| `--joborc-button-primary-bg-hover` | brand-hover |
| `--joborc-button-primary-bg-active` | brand-active |
| `--joborc-button-primary-fg` | brand-fg (near-black) |
| `--joborc-button-secondary-bg` | surface |
| `--joborc-button-secondary-border` | border-strong |
| `--joborc-button-secondary-fg` | text-primary |
| `--joborc-button-danger-bg` | danger |
| `--joborc-button-danger-fg` | verified light text |
| `--joborc-button-ghost-fg` | text-secondary |
| `--joborc-button-radius` | radius-md (**soft-rect**, not pill) |
| `--joborc-button-height` | size-control-h |

### 25.2 Input

| Slot | Intent |
|------|--------|
| `--joborc-input-bg` | surface |
| `--joborc-input-border` | border-strong |
| `--joborc-input-border-focus` | focus |
| `--joborc-input-fg` | text-primary |
| `--joborc-input-placeholder` | text-muted |
| `--joborc-input-radius` | radius-md |
| `--joborc-input-height` | size-control-h |

### 25.3 Badge / JobStatusBadge

| Slot | Intent |
|------|--------|
| `--joborc-badge-padding-x` | space-8 |
| `--joborc-badge-padding-y` | space-4 |
| `--joborc-badge-radius` | radius-sm (**not** pill-default) |
| `--joborc-badge-font` | text-caption + medium |

Job colors come from semantic `job-*` keys, not per-badge hex.

### 25.4 Table

| Slot | Intent |
|------|--------|
| `--joborc-table-row-h` | size-row-h |
| `--joborc-table-header-fg` | text-secondary |
| `--joborc-table-border` | border-default |
| `--joborc-table-row-hover-bg` | hover |
| `--joborc-table-row-live-bg` | selected / brand muted |

---

## 26. Lint & CI contract (normative intent)

| Rule ID | Rule | Applies to |
|---------|------|------------|
| DS-LINT-01 | Disallow `#` hex in style/TSX except `packages/tokens` | ui, dashboard |
| DS-LINT-02 | Disallow `rgb(`/`hsl(` outside tokens | ui, dashboard |
| DS-LINT-03 | Disallow `purple`, `violet`, `fuchsia` Tailwind classes | ui, dashboard |
| DS-LINT-04 | Disallow `shadow-xl` / `shadow-2xl` / non-token shadows | ui, dashboard |
| DS-LINT-05 | Prefer `var(--joborc-` in CSS modules | ui |
| DS-LINT-06 | Disallow spacing utilities outside allowlist | ui, dashboard |
| DS-LINT-07 | Disallow hardcoded API URLs / route strings in components (use config) | dashboard |
| DS-TEST-01 | Semantic key parity light/dark/hc | tokens package |
| DS-TEST-02 | Contrast pairs AA (incl. brand-fg on brand) | tokens package |

---

## 27. Migration & dual-write guidance

When a semantic token is renamed:

1. Add new name; keep old as `var()` alias for one minor version.  
2. Codemod `@joborc/ui` / Tailwind usages.  
3. Remove alias after dashboard + docs updated.  
4. Record in tokens CHANGELOG.

**Ink & Signal migration:** remove `ink-*` / `signal-*` primitives; replace semantic bindings with Ash & Lime keys; update any Geist/IBM Plex font tokens to Inter/JetBrains Mono.

Never dual-write conflicting hex for the same semantic name across modes inconsistently — modes may differ in **primitive reference**, not in **key existence**.

---

## 28. SSR / Next.js consumption notes (P2-09)

- Import token CSS from `apps/dashboard` root layout (Server Component friendly).  
- Use next-themes; set `data-theme` on `<html>` from server-readable preference cookie when possible to avoid flash.  
- Client theme toggle updates cookie + dataset; no full reload required.  
- SSE client components consume CSS vars as-is; do not pass hex through React context.

---

## 29. Anti-patterns catalog (tokens)

| Anti-pattern | Why rejected |
|--------------|--------------|
| Feature-level `const colors = {…}` | Breaks mode parity |
| Inline Tailwind palette extend with raw hex copy of tokens | Second SoT |
| Using primitive brand hex in a page | Couples to scale; use semantic |
| Theming via inverted filters | Breaks images/contrast |
| Per-persona color themes | Product is one brand |
| Hardcoding dark hex in components | Violates TK-R11 |
| Reintroducing `signal-*` teal or Geist defaults | Superseded by Ash & Lime |

---

## 30. End-to-end token authoring workflow

1. Designer / FE lead proposes semantic need (“sunken well background”).  
2. Check if existing surface / elevated / secondary suffices — prefer reuse.  
3. If new: add primitive if needed, then semantic map in all modes, then component slot if Button/Input-specific.  
4. Update this doc key freeze lists + Tailwind/shadcn bridge if needed.  
5. Contrast CI.  
6. `@joborc/ui` consumption.  
7. Only then Phase 6 may reference the token name.

### 30.1 Token sprawl budget

MVP target ≤ **120** semantic(+component) CSS variables excluding primitive scale steps. If exceeding, consolidate.

### 30.2 Documentation ↔ code parity

Every semantic key in §24 must appear in `light.css`, `dark.css`, `high-contrast.css`. Codegen or test snapshot preferred over manual hope.

### 30.3 FAQ

**Q: Can Tailwind `p-4` be used?**  
A: Only if configured to the allowlisted scale (`--joborc-space-16` for 16px, etc.) — naming may map Tailwind step names carefully; do not invent off-scale values.

**Q: Can charts use non-token colors?**  
A: Only via `color.data.*` tokens added later; never one-off; no rainbow defaults.

**Q: Can emails use tokens?**  
A: Optionally import subset; email clients may need inlined computed values at send time — still authored from tokens package.

---

## 31. Governance: who may edit tokens

| Actor | May change primitives? | May change semantic? | May change component slots? |
|-------|------------------------|----------------------|-----------------------------|
| Principal FE / UI Lead | Yes with ADR if direction shifts | Yes | Yes |
| Staff FE | Patch contrast micro-tunes | Add with review | Add with review |
| Feature engineers | No | No | No — request only |
| Phase 6 authors | No | No | Consume only |

### 31.1 Review questions for every token PR

1. Does a semantic key already cover this intent?  
2. Are light/dark/hc all updated?  
3. Is contrast CI green (esp. lime + brand-fg)?  
4. Did we avoid purple/cream/glow/teal regression?  
5. Is `@joborc/ui` still free of hex?  
6. Do Tailwind/shadcn still alias vars?  
7. Was the key freeze list in this doc updated?

### 31.2 Ash & Lime reminder

Tokens exist to industrialize ADR-VIS-002. Any token proposal that reintroduces indigo gradients, warm editorial cream, Ink & Signal teal, or Geist as defaults is rejected regardless of “marketing asked.”
