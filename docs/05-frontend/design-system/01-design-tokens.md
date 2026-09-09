# Design Tokens — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-01` |
| **Phase** | 5 — Frontend Design System |
| **Status** | Draft complete — Wave A |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md) (ADR-VIS-001 Ink & Signal); [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md); [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) |
| **Blocks** | Typography/color/space/motion concrete maps; `@jobinn/ui` primitives; Phase 6 pages |
| **Package** | `@jobinn/tokens` |

---

## 1. Purpose

This document defines Jobinn’s **token architecture**: how visual decisions become named, mode-aware values that `@jobinn/ui` and `apps/dashboard` consume **without hardcoded colors, spacing, radii, shadows, or motion durations**.

Tokens are the single source of truth for Ink & Signal ([`ADR-VIS-001`](./00-index.md)). Phase 1 already reserved CSS custom properties `--jobinn-*` ([`JOBINN-P1-02` §21](../../01-engineering/02-naming-conventions.md)). Phase 2 requires dashboard to import `@jobinn/ui` and forbid raw hex ([`JOBINN-P2-09` §5.5](../../02-architecture/09-dashboard-architecture.md)).

**Documentation only** — tables and variable **names** are normative. No React component implementation.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TK-G1 | Three-layer model: primitive → semantic → component | Every UI binding uses semantic or component layer |
| TK-G2 | Mode parity: light, dark, high-contrast | Same semantic names; different primitive refs |
| TK-G3 | Mechanical naming for lintability | `--jobinn-{category}-{name}[-{modifier}]` |
| TK-G4 | Zero hardcoded visual values in components/pages | Stylelint + review checklist |
| TK-G5 | Dual publish: CSS + TypeScript | SSR/Next and non-CSS tooling work |
| TK-G6 | Persona-safe defaults | Light default for P1–P3 demos; HC for P5/P7 |

---

## 3. Scope

### 3.1 In scope

- Token layers and ownership  
- CSS variable naming grammar  
- Mode switching contract (`data-theme`)  
- Categories: color, typography, space, radius, shadow, motion, z-index, focus  
- `@jobinn/tokens` package surface  
- Lint/contract rules  

### 3.2 Out of scope

- Exact hex tables (owned by [`03-colors.md`](./03-colors.md))  
- Font file licensing logistics beyond token names ([`02-typography.md`](./02-typography.md))  
- Component React APIs (Wave B)  
- Page layouts (Phase 6)  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| TK-R01 | Components reference **semantic** or **component** tokens only — never primitives directly (except token package internals) | P0 |
| TK-R02 | All modes expose the **same semantic key set** | P0 |
| TK-R03 | CSS vars use `--jobinn-` prefix exclusively in product UI | P0 |
| TK-R04 | Theme applied via `data-theme="light\|dark\|hc"` on root | P0 |
| TK-R05 | `@jobinn/tokens` has no dependency on React or Next | P0 |
| TK-R06 | `@jobinn/ui` depends on `@jobinn/tokens`, not the reverse | P0 |
| TK-R07 | Breaking token renames require ADR + compatibility window | P0 |
| TK-R08 | Job status colors map to domain enum: queued, running, succeeded, failed, retrying, cancelled (P3-04) | P0 |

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
  subgraph Primitive["Primitive (raw scales)"]
    ink[ink.0…ink.1200]
    signal[signal.50…signal.700]
    space[space.0…space.64]
  end
  subgraph Semantic["Semantic (intent)"]
    bg[color.bg]
    fg[color.fg]
    accent[color.accent]
    job[color.job.*]
  end
  subgraph Component["Component (slots)"]
    btn[button.bg / button.bg-hover]
    badge[badge.job-failed.bg]
  end
  Primitive --> Semantic
  Semantic --> Component
  Component --> UI[@jobinn/ui]
```

### 5.2 Decision: CSS variables as runtime SoT (ADR-TK-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. TS-only theme objects injected via context | Typed | FOUC risk; SSR harder; non-React consumers weak | Reject sole |
| **B. CSS custom properties + optional TS mirrors** | Mode swap = attribute; SSR-friendly; lintable | Stringly typed without codegen | **Select** |
| C. CSS-in-JS runtime theme | Flexible | Bundle/runtime cost; conflicts with RSC posture | Reject |

**Selected: B.** TypeScript exports mirror names for autocomplete; **computed values at paint time come from CSS vars**.

### 5.3 Decision: package split tokens vs ui (ADR-TK-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| A. Everything in `@jobinn/ui` | One package | Forces React to import tokens in CLI/docs; heavier | Reject |
| **B. `@jobinn/tokens` + `@jobinn/ui`** | Tokens usable by docs site, emails later, Storybook | Two version bumps | **Select** |
| C. Publish tokens only as CSS CDN | Simple | Weak monorepo DX | Reject MVP |

Aligns with Phase 1 `packages/ui` and Phase 5 index package target.

### 5.4 Mode model

| Mode | `data-theme` | `color-scheme` | Default? |
|------|--------------|----------------|----------|
| Light | `light` | `light` | **Yes** (OS unset / first visit) |
| Dark | `dark` | `dark` | First-class |
| High contrast | `hc` | `dark` or `light` paired with HC sheet | First-class; may follow OS `prefers-contrast` later |

**Resolution order (recommended):**

1. Explicit user preference (account or local)  
2. Else `prefers-color-scheme` for light/dark only  
3. Else `light`  
4. HC: explicit user/org setting or `prefers-contrast: more` → `hc` (does not invent new semantic keys)

---

## 6. Folder Structure

```text
packages/tokens/                    # @jobinn/tokens
├── package.json                    # name: "@jobinn/tokens"
├── src/
│   ├── primitives/
│   │   ├── color.ts                # ink, signal, success, warn, danger, info scales
│   │   ├── space.ts
│   │   ├── radius.ts
│   │   ├── shadow.ts
│   │   ├── typography.ts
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
│   │   └── index.css               # imports
│   ├── apply-theme.ts              # conceptual helper
│   └── index.ts
└── README.md
```

Dashboard:

```text
apps/dashboard/src/app/layout.tsx   # imports @jobinn/tokens CSS; sets data-theme
apps/dashboard/src/shared/styles/   # app-only layout glue — no new color primitives
```

---

## 7. Component Hierarchy

| Layer | Who authors | Who consumes |
|-------|-------------|--------------|
| Primitive | `@jobinn/tokens` only | Semantic maps |
| Semantic | `@jobinn/tokens` | `@jobinn/ui` defaults; rarely features |
| Component tokens | `@jobinn/tokens` (+ ui co-owners) | Specific primitives |
| Feature one-offs | **Forbidden** for color/space | — |

```mermaid
flowchart TB
  Prim[Primitive scales]
  Sem[Semantic roles]
  CompTok[Component slots]
  Button[Button]
  Badge[JobStatusBadge]
  Page[Phase 6 page]

  Prim --> Sem --> CompTok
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
  participant Pkg as @jobinn/tokens
  participant Dash as Next layout
  participant DOM as documentElement
  participant UI as @jobinn/ui

  Build->>Pkg: emit CSS + TS
  Dash->>Pkg: import light/dark/hc CSS
  Dash->>DOM: data-theme=light
  UI->>DOM: var(--jobinn-color-bg)
  Note over Dash,DOM: user toggles dark
  Dash->>DOM: data-theme=dark
  UI->>DOM: same var names, new values
```

---

## 9. Mermaid — naming grammar

```mermaid
flowchart LR
  prefix["--jobinn"] --> category["color | space | radius | shadow | font | text | motion | z | focus"]
  category --> name["bg | sm | duration-fast | ..."]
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
 * Naming: CSS --jobinn-color-bg ↔ TS tokens.color.bg (mirror)
 * Components MUST use semantic paths, not primitives.ink.500
 */
export interface SemanticTokens {
  color: {
    bg: string;
    "bg-subtle": string;
    "bg-muted": string;
    "bg-emphasis": string;
    fg: string;
    "fg-muted": string;
    "fg-subtle": string;
    "fg-inverse": string;
    border: string;
    "border-strong": string;
    accent: string;
    "accent-hover": string;
    "accent-fg": string;
    "accent-muted": string;
    success: string;
    "success-fg": string;
    warning: string;
    "warning-fg": string;
    danger: string;
    "danger-fg": string;
    info: string;
    "info-fg": string;
    focus: string;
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
  motion: Record<string, string>;
  z: Record<string, string>;
}
```

---

## 12. API Design (token APIs)

### 12.1 CSS custom property grammar

| Pattern | Example | Layer |
|---------|---------|-------|
| `--jobinn-color-ink-{step}` | `--jobinn-color-ink-700` | Primitive |
| `--jobinn-color-signal-{step}` | `--jobinn-color-signal-500` | Primitive |
| `--jobinn-color-bg` | `--jobinn-color-bg` | Semantic |
| `--jobinn-color-job-failed` | `--jobinn-color-job-failed` | Semantic |
| `--jobinn-space-{n}` | `--jobinn-space-4` | Primitive/semantic alias |
| `--jobinn-radius-{size}` | `--jobinn-radius-md` | Primitive |
| `--jobinn-shadow-{level}` | `--jobinn-shadow-1` | Semantic elevation |
| `--jobinn-font-sans` | `--jobinn-font-sans` | Semantic |
| `--jobinn-text-{role}` | `--jobinn-text-body` | Semantic type size/line |
| `--jobinn-motion-duration-fast` | `120ms` | Semantic |
| `--jobinn-motion-ease-standard` | cubic-bezier(…) | Semantic |
| `--jobinn-z-{layer}` | `--jobinn-z-modal` | Semantic |
| `--jobinn-button-bg` | maps to accent or neutral | Component |
| `--jobinn-button-bg-hover` | | Component |

### 12.2 Mode sheets

```css
/* Conceptual structure — values owned by companion docs */
:root,
[data-theme="light"] {
  color-scheme: light;
  --jobinn-color-bg: var(--jobinn-color-ink-0);
  --jobinn-color-fg: var(--jobinn-color-ink-1100);
  --jobinn-color-accent: var(--jobinn-color-signal-600);
  /* … */
}

[data-theme="dark"] {
  color-scheme: dark;
  --jobinn-color-bg: var(--jobinn-color-ink-1200);
  --jobinn-color-fg: var(--jobinn-color-ink-100);
  --jobinn-color-accent: var(--jobinn-color-signal-400);
  /* … */
}

[data-theme="hc"] {
  /* amplified borders, stronger fg/bg separation; same keys */
}
```

### 12.3 npm exports (conceptual)

| Export | Purpose |
|--------|---------|
| `@jobinn/tokens/css` | Bundled CSS entry |
| `@jobinn/tokens/css/light` | Light-only (optional split) |
| `@jobinn/tokens` | TS mirrors + `applyTheme` |

### 12.4 Forbidden call sites

```text
❌ style={{ color: "#0D9488" }}
❌ className="bg-[#0F172A]"
❌ const FAILED = "#DC2626" in feature components
✅ color: var(--jobinn-color-job-failed)
✅ className using tokenized utility mapped to vars
```

---

## 13. Events

**N/A.** Tokens do not emit domain events. Theme change may emit a **UI analytics** event later (`ui.theme_changed`) — product analytics, not design-system bus.

---

## 14. Security

| Concern | Mitigation |
|---------|------------|
| User-controlled CSS | Allowlist `ThemeMode` only; never assign arbitrary strings to `data-theme` without validation |
| Supply chain | Pin `@jobinn/tokens` inside monorepo; no remote theme JSON in MVP |
| Contrast attacks | HC mode maintained; status icons + text required |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Critical CSS | Inline or early-import semantic sheet for active mode |
| Avoid thrash | Theme toggle remaps vars — do not remount app tree |
| Tree shaking | TS consumers import named paths |
| RSC | CSS import in root layout; no client theme provider required for MVP if attribute set on html |

---

## 16. Testing

| Test | Assertion |
|------|-----------|
| Snapshot keys | light/dark/hc semantic key sets equal |
| Contrast CI | Pair checks for `fg` on `bg`, `accent-fg` on `accent`, job badges |
| Lint | Ban hex/rgb in `packages/ui` and `apps/dashboard` (allowlist stories if needed) |
| applyTheme | Sets `data-theme` and `color-scheme` |
| Visual | Mode gallery |

---

## 17. Future Expansion

- Style Dictionary / Tokens Studio pipeline  
- Density tokens (`--jobinn-density-row-h`)  
- Per-org accent override (enterprise) via semantic remap only  
- Chart scales as `color.data.*`  
- Container query tokens  

---

## 18. Implementation Order

1. Scaffold `@jobinn/tokens` package skeleton.  
2. Author primitive color/space/radius/shadow/type/motion scales.  
3. Wire semantic maps for light (default).  
4. Add dark + hc semantic remaps (parity).  
5. Add component slots for Button/Input/Badge/Table.  
6. Connect `applyTheme` + dashboard root.  
7. Enable lint rules.  
8. Only then build `@jobinn/ui` primitives.

---

## 19. Category inventory (normative names)

### 19.1 Color primitives (see `03-colors.md` for values)

| Scale | Steps | Role |
|-------|-------|------|
| `ink` | 0,50,100,…,1200 | Cool slate neutrals |
| `signal` | 50…700 | Electric teal/cyan accent |
| `success` | 100…700 | Positive |
| `warning` | 100…700 | Caution |
| `danger` | 100…700 | Negative / failed |
| `info` | 100…700 | Informational (non-accent) |

### 19.2 Space / radius / shadow / motion / z

Owned in detail by companion docs; token **names** freeze here:

| Token | Example names |
|-------|----------------|
| Space | `--jobinn-space-0` … `--jobinn-space-64` (4px base) |
| Radius | `--jobinn-radius-none\|sm\|md\|lg\|xl` — **no** `full` as default control radius |
| Shadow | `--jobinn-shadow-0` (none), `--jobinn-shadow-1`, `--jobinn-shadow-2` (MVP max) |
| Motion | `--jobinn-motion-duration-instant\|fast\|normal\|slow`; `--jobinn-motion-ease-standard\|emphasized\|exit` |
| Z-index | `--jobinn-z-base\|sticky\|dropdown\|overlay\|modal\|toast\|spotlight` |
| Focus | `--jobinn-focus-ring-color`, `--jobinn-focus-ring-width`, `--jobinn-focus-ring-offset` |

### 19.3 Typography tokens

| Token | Purpose |
|-------|---------|
| `--jobinn-font-sans` | Geist Sans stack |
| `--jobinn-font-mono` | IBM Plex Mono stack |
| `--jobinn-font-weight-regular\|medium\|semibold\|bold` | Weights |
| `--jobinn-text-display\|title\|body\|body-sm\|caption\|code` | Roles |
| `--jobinn-font-variant-numeric` | `tabular-nums` for metrics |

---

## 20. Decisions appendix — aliasing strategy

### 20.1 Should semantic colors alias primitives via `var()`?

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Hard-code hex in each mode sheet | Explicit | Drift between modes | Reject |
| **Alias `var(--jobinn-color-ink-*)`** | Single primitive edit updates modes | Indirection | **Select** |

### 20.2 Tailwind integration

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Duplicate Tailwind palette | Familiar | Two SoTs | Reject |
| **Map Tailwind theme to CSS vars** | DX + single SoT | Config glue | **Select** if Tailwind used |
| No utility framework | Pure CSS modules | Slower UI build | Optional |

---

## 21. Persona & product citations

- **Personas:** token modes serve P1–P8 without persona-specific themes ([`JOBINN-P0-03`](../../00-product/03-customer-personas.md)).  
- **Naming:** `--jobinn-*`, glossary Job/Queue/Worker ([`JOBINN-P1-02`](../../01-engineering/02-naming-conventions.md)).  
- **Dashboard:** Next.js App Router, SSE, session cookie, `@jobinn/ui` ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)).  
- **Job states:** align semantic `job-*` with schema enum ([`JOBINN-P3-04`](../../03-database/04-queues-jobs-attempts-schema.md)).

---

## 22. Review Checklist

- [x] Three-layer architecture documented with ADR alternatives  
- [x] CSS naming grammar `--jobinn-*` frozen  
- [x] Light / dark / hc same semantic keys  
- [x] Package split `@jobinn/tokens` vs `@jobinn/ui` decided  
- [x] No hardcoded values rule stated  
- [x] Component token examples listed  
- [x] Folder structure for packages/tokens present  
- [x] Interfaces + token API present  
- [x] Database N/A; Events N/A  
- [x] Security / performance / testing / future / order present  
- [x] Job status semantic names match domain enum  
- [x] Checklist uses `- [ ]`  

---


---

## 24. Full semantic key freeze (normative checklist)

Implementations must expose **at least** these semantic CSS variables in every mode. Missing keys are release blockers for `@jobinn/ui` alpha.

### 24.1 Color semantic keys

```
--jobinn-color-bg
--jobinn-color-bg-subtle
--jobinn-color-bg-muted
--jobinn-color-bg-emphasis
--jobinn-color-fg
--jobinn-color-fg-muted
--jobinn-color-fg-subtle
--jobinn-color-fg-inverse
--jobinn-color-border
--jobinn-color-border-strong
--jobinn-color-accent
--jobinn-color-accent-hover
--jobinn-color-accent-fg
--jobinn-color-accent-muted
--jobinn-color-success
--jobinn-color-success-fg
--jobinn-color-success-muted
--jobinn-color-warning
--jobinn-color-warning-fg
--jobinn-color-warning-muted
--jobinn-color-danger
--jobinn-color-danger-fg
--jobinn-color-danger-muted
--jobinn-color-info
--jobinn-color-info-fg
--jobinn-color-info-muted
--jobinn-color-focus
--jobinn-color-job-queued
--jobinn-color-job-queued-fg
--jobinn-color-job-running
--jobinn-color-job-running-fg
--jobinn-color-job-succeeded
--jobinn-color-job-succeeded-fg
--jobinn-color-job-failed
--jobinn-color-job-failed-fg
--jobinn-color-job-retrying
--jobinn-color-job-retrying-fg
--jobinn-color-job-cancelled
--jobinn-color-job-cancelled-fg
```

### 24.2 Typography semantic keys

```
--jobinn-font-sans
--jobinn-font-mono
--jobinn-font-weight-regular
--jobinn-font-weight-medium
--jobinn-font-weight-semibold
--jobinn-font-weight-bold
--jobinn-font-variant-numeric-metric
--jobinn-text-display-size
--jobinn-text-display-line
--jobinn-text-title-size
--jobinn-text-title-line
--jobinn-text-subtitle-size
--jobinn-text-subtitle-line
--jobinn-text-body-size
--jobinn-text-body-line
--jobinn-text-body-sm-size
--jobinn-text-body-sm-line
--jobinn-text-caption-size
--jobinn-text-caption-line
--jobinn-text-overline-size
--jobinn-text-overline-line
--jobinn-text-code-size
--jobinn-text-code-line
--jobinn-text-code-sm-size
--jobinn-text-code-sm-line
--jobinn-text-metric-size
--jobinn-text-metric-line
--jobinn-text-metric-lg-size
--jobinn-text-metric-lg-line
```

### 24.3 Space / radius / shadow / motion / z / focus keys

```
--jobinn-space-0 … --jobinn-space-64 (defined steps only)
--jobinn-space-page-x
--jobinn-space-page-y
--jobinn-space-section
--jobinn-space-stack
--jobinn-space-inline
--jobinn-space-toolbar
--jobinn-size-control-h
--jobinn-size-control-h-lg
--jobinn-size-row-h
--jobinn-size-row-h-compact
--jobinn-radius-none|sm|md|lg|xl|full
--jobinn-border-width-hairline|strong|accent
--jobinn-shadow-0|1|2
--jobinn-motion-duration-instant|fast|normal|slow|skeleton
--jobinn-motion-ease-standard|emphasized|exit|linear
--jobinn-z-base|sticky|dropdown|overlay|modal|toast|spotlight
--jobinn-focus-ring-color
--jobinn-focus-ring-width
--jobinn-focus-ring-offset
```

---

## 25. Component token slots (MVP set)

Component tokens exist so primitives do not hardcode “accent vs neutral” decisions at call sites.

### 25.1 Button

| Slot | Light intent |
|------|----------------|
| `--jobinn-button-primary-bg` | accent |
| `--jobinn-button-primary-bg-hover` | accent-hover |
| `--jobinn-button-primary-fg` | accent-fg |
| `--jobinn-button-secondary-bg` | bg |
| `--jobinn-button-secondary-border` | border-strong |
| `--jobinn-button-secondary-fg` | fg |
| `--jobinn-button-danger-bg` | danger |
| `--jobinn-button-danger-fg` | `#fff` / verified |
| `--jobinn-button-ghost-fg` | fg-muted |
| `--jobinn-button-radius` | radius-md |
| `--jobinn-button-height` | size-control-h |

### 25.2 Input

| Slot | Intent |
|------|--------|
| `--jobinn-input-bg` | bg |
| `--jobinn-input-border` | border-strong |
| `--jobinn-input-border-focus` | focus |
| `--jobinn-input-fg` | fg |
| `--jobinn-input-placeholder` | fg-subtle |
| `--jobinn-input-radius` | radius-md |
| `--jobinn-input-height` | size-control-h |

### 25.3 Badge / JobStatusBadge

| Slot | Intent |
|------|--------|
| `--jobinn-badge-padding-x` | space-2 |
| `--jobinn-badge-padding-y` | space-1 |
| `--jobinn-badge-radius` | radius-sm (**not** full) |
| `--jobinn-badge-font` | text-caption + medium |

Job colors come from semantic `job-*` keys, not per-badge hex.

### 25.4 Table

| Slot | Intent |
|------|--------|
| `--jobinn-table-row-h` | size-row-h |
| `--jobinn-table-header-fg` | fg-muted |
| `--jobinn-table-border` | border |
| `--jobinn-table-row-hover-bg` | bg-muted |
| `--jobinn-table-row-live-bg` | accent-muted |

---

## 26. Lint & CI contract (normative intent)

| Rule ID | Rule | Applies to |
|---------|------|------------|
| DS-LINT-01 | Disallow `#` hex in style/TSX except `packages/tokens` | ui, dashboard |
| DS-LINT-02 | Disallow `rgb(`/`hsl(` outside tokens | ui, dashboard |
| DS-LINT-03 | Disallow `purple`, `violet`, `fuchsia` Tailwind classes | ui, dashboard |
| DS-LINT-04 | Disallow `shadow-xl` / `shadow-2xl` utilities | ui, dashboard |
| DS-LINT-05 | Prefer `var(--jobinn-` in CSS modules | ui |
| DS-TEST-01 | Semantic key parity light/dark/hc | tokens package |
| DS-TEST-02 | Contrast pairs AA | tokens package |

---

## 27. Migration & dual-write guidance

When a semantic token is renamed:

1. Add new name; keep old as `var()` alias for one minor version.  
2. Codemod `@jobinn/ui` usages.  
3. Remove alias after dashboard + docs updated.  
4. Record in tokens CHANGELOG.

Never dual-write conflicting hex for the same semantic name across modes inconsistently — modes may differ in **primitive reference**, not in **key existence**.

---

## 28. SSR / Next.js consumption notes (P2-09)

- Import token CSS from `apps/dashboard` root layout (Server Component friendly).  
- Set `data-theme` on `<html>` from server-readable preference cookie when possible to avoid flash.  
- Client theme toggle updates cookie + dataset; no full reload required.  
- SSE client components consume CSS vars as-is; do not pass hex through React context.

---

## 29. Anti-patterns catalog (tokens)

| Anti-pattern | Why rejected |
|--------------|--------------|
| Feature-level `const colors = {…}` | Breaks mode parity |
| Inline Tailwind palette extend with raw hex copy of tokens | Second SoT |
| Using primitive `ink-500` in a page | Couples to scale; use semantic |
| Theming via inverted filters | Breaks images/contrast |
| Per-persona color themes | Product is one brand |



---

## 30. End-to-end token authoring workflow

1. Designer / FE lead proposes semantic need (“sunken well background”).  
2. Check if existing `bg-subtle` / `bg-muted` suffices — prefer reuse.  
3. If new: add primitive if needed, then semantic map in all modes, then component slot if Button/Input-specific.  
4. Update this doc key freeze lists.  
5. Contrast CI.  
6. `@jobinn/ui` consumption.  
7. Only then Phase 6 may reference the token name.

### 30.1 Example — adding `--jobinn-color-bg-sunken`

| Mode | Mapping |
|------|---------|
| light | ink-50 or ink-100 (choose via contrast with nested cards) |
| dark | ink-1100 |
| hc | near-black with strong border |

Do not add `bg-sunken-2`, `bg-sunken-alt` without ADR — prevent token sprawl.

### 30.2 Token sprawl budget

MVP target ≤ **120** semantic(+component) CSS variables excluding primitive scale steps. If exceeding, consolidate.

### 30.3 Documentation ↔ code parity

Every semantic key in §24 must appear in `light.css`, `dark.css`, `high-contrast.css`. Codegen or test snapshot preferred over manual hope.

### 30.4 Storybook / Ladle (implementation phase)

Token gallery pages:

- Color swatches by mode  
- Type specimen  
- Space ruler  
- Radius/shadow samples  
- Motion playground with reduced-motion toggle  

Not required to author Phase 6 pages.

### 30.5 Relationship to MASTER / engineering law

Phase 1 forbids hardcoded colors in components. This document is the mechanical fulfillment: named vars + lint. PRs that “temporarily” hardcode for speed fail review.

### 30.6 FAQ

**Q: Can Tailwind `p-4` be used?**  
A: Yes if `p-4` is configured to `var(--jobinn-space-4)` / 16px matching the scale — not if it drifts.

**Q: Can charts use non-token colors?**  
A: Only via `color.data.*` tokens added later; never one-off.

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
3. Is contrast CI green?  
4. Did we avoid purple/cream/glow?  
5. Is `@jobinn/ui` still free of hex?  
6. Was the key freeze list in this doc updated?

### 31.2 Ink & Signal reminder

Tokens exist to industrialize ADR-VIS-001. Any token proposal that reintroduces indigo gradients or warm editorial cream as defaults is rejected regardless of “marketing asked.”


## 23. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Initial token architecture for Ink & Signal |
