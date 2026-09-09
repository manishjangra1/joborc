# Phase 5 — Design System (Index)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-00` |
| **Phase** | 5 — Frontend Design System |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Quality bar** | Stripe Dashboard · Linear · GitHub · Vercel · Raycast (feel targets — no IP copy) |
| **Depends on** | Phase 0 personas [`../../00-product/03-customer-personas.md`](../../00-product/03-customer-personas.md); Phase 1 naming [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md) + folders [`../../01-engineering/03-folder-structures.md`](../../01-engineering/03-folder-structures.md); Phase 2 dashboard [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) |
| **Blocks** | Phase 5 component library specs (`../components/`); **Phase 6 page specs** (`../pages/`) — **hard gate** |
| **Packages** | `@jobinn/tokens` · `@jobinn/ui` under `packages/` |

---

## 1. Purpose

Phase 5 freezes Jobinn’s **visual and interaction language** before any dashboard screen is specified or implemented.

This phase answers:

1. **What** Jobinn looks and feels like (brand visual direction, tokens, typography, motion)
2. **How** themes (light / dark / high-contrast) map through a single CSS-variable contract
3. **Where** tokens and primitives live (`@jobinn/tokens`, `@jobinn/ui`) relative to `apps/dashboard`
4. **Which** feel targets we emulate in *discipline* (density, clarity, live subtlety) without copying proprietary UI
5. **When** Phase 6 may start (exit criteria) — **never before tokens and motion are frozen**

Without Phase 5, Phase 6 invents one-off hex colors, Inter-default type, purple gradients, and page-local motion. Phase 2 already locked Next.js + SSE + session auth + `@jobinn/ui` consumption ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)); Phase 5 supplies the **contract those packages must implement**.

**Documentation only.** Token tables and CSS variable **names** are normative specs. Pseudocode interfaces are contracts. **No React component implementation code** in this folder. Page layouts belong in Phase 6.

Parent gate: [`../README.md`](../README.md) — *Design system before pages. Never build pages first.*

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| G5-1 | Lock a distinctive Jobinn visual direction (not AI-cliché) | ADR-VIS-001 selected; anti-patterns listed |
| G5-2 | Freeze token architecture primitive → semantic → component | `@jobinn/tokens` API documented; no hardcoded values in UI |
| G5-3 | Ship light-default + first-class dark + high-contrast | Mode matrix green in colors/motion docs |
| G5-4 | Align type, space, radius, shadow, motion with ops dashboards | Specs cite Stripe/Linear/GitHub/Vercel/Raycast *feel*, not assets |
| G5-5 | Serve Phase 0 personas (P1–P8) without persona-specific themes | Density/readability for Indie Hacker → SRE → CTO buyer demos |
| G5-6 | Unblock `@jobinn/ui` primitive specs; **block** Phase 6 until exit green | Checklist complete; pages folder stays empty of specs |
| G5-7 | Preserve Phase 1 naming (`--jobinn-*`, `PascalCase` components) | No synonym drift vs `JOBINN-P1-02` |

---

## 3. Scope

### 3.1 In scope (Phase 5 design-system wave — this catalog)

| Area | Deliverable | Path | Wave |
|------|-------------|------|------|
| Phase index & brand ADR | This document | `00-index.md` | A |
| Design tokens | Layers, CSS vars, mode switching | `01-design-tokens.md` | A |
| Typography | Font pairing, scale, tabular nums | `02-typography.md` | A |
| Colors | Palettes, contrast, job states, anti-purple | `03-colors.md` | A |
| Spacing / radius / shadow | 4/8 scale, restrained elevation | `04-spacing-radius-shadow.md` | A |
| Motion | Presence, hierarchy, feedback; reduced-motion; SSE | `05-motion.md` | A |

### 3.2 Later Phase 5 (component library — not this write)

Icons, a11y deep-dive, responsive density, layout shell primitives, and component specs live under `docs/05-frontend/components/` **after** Wave A tokens freeze. They consume this catalog; they do not redefine colors.

### 3.3 Explicitly out of scope

| Topic | Owning phase | Why deferred |
|-------|--------------|--------------|
| Page/screen specs, IA wireframes, keyboard maps per route | Phase 6 | Design system before pages |
| Marketing site brand campaign art | Later marketing | Dashboard system may share tokens; campaign art separate |
| React/TSX implementation | Phase 12+ scaffold | Docs authorize; code follows |
| Business logic, retry math, entitlement rules | Backend / BFF | UI presentation only (P2-09) |
| Copying Stripe/Linear/GitHub/Vercel/Raycast pixels, icons, or fonts they uniquely own | Never | Feel targets only |

### 3.4 Relationship to `../README.md`

[`README.md`](../README.md) is the short frontend gate. **This index is authoritative** for Phase 5 reading order, catalog status, visual direction ADR, and Phase 6 block.

---

## 4. Requirements

### 4.1 Functional (documentation)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-P5-01 | Every major design-system doc includes: Purpose, Goals, Scope, Requirements, Architecture, Folder Structure, Component Hierarchy, Data Flow, Mermaid, Database, Interfaces, API Design, Events, Security, Performance, Testing, Future Expansion, Implementation Order, Review Checklist with `- [ ]` | P0 |
| FR-P5-02 | Every major decision includes alternatives, tradeoffs, selected rationale | P0 |
| FR-P5-03 | Cite Phase 0 personas, Phase 1 naming, Phase 2 dashboard (Next.js, SSE, session, `@jobinn/ui`) | P0 |
| FR-P5-04 | Package split `@jobinn/tokens` + `@jobinn/ui` documented | P0 |
| FR-P5-05 | No page composition specs in Phase 5 | P0 |
| FR-P5-06 | No hardcoded color/spacing/type in future component or page specs — tokens only | P0 |
| FR-P5-07 | WCAG 2.2 AA path for light/dark; AAA targets noted for HC where feasible | P0 |

### 4.2 Non-functional (product UX)

| ID | Requirement | Target |
|----|-------------|--------|
| NFR-P5-01 | Light mode default | First paint / OS unset → light |
| NFR-P5-02 | Dark + high-contrast first-class | Parity of semantic tokens |
| NFR-P5-03 | SSE live updates feel subtle | No flashy glow / emoji pulses (see motion) |
| NFR-P5-04 | Metric columns use tabular nums | Status/throughput tables align |
| NFR-P5-05 | Avoid AI-cliché aesthetics | See §5.1 anti-patterns |

### 4.3 Persona alignment (Phase 0)

| Persona | Design-system implication |
|---------|---------------------------|
| P1 Indie Hacker | Fast scan, low chrome, clear empty states later; calm light default |
| P2 Startup Backend Eng | Job list density; status color discipline; mono for IDs |
| P3 Staff Engineer | Standards-grade tokens; predictable hierarchy |
| P4 Platform Engineer | Theme modes for org dark-preference; consistent shell tokens |
| P5 DevOps / SRE | High-contrast option; warn/danger unmistakable; reduced motion |
| P6 CTO / VP Eng | Demo-ready polish without gimmicks |
| P7 Enterprise Architect | A11y + HC documented; no inaccessible color-only status |
| P8 Agency Tech Lead | Multi-project switcher chrome stays quiet; brand stays coherent |

---

## 5. Architecture

### 5.1 Brand visual direction — **ADR-VIS-001: Ink & Signal**

**Selected direction name:** **Ink & Signal**

| Layer | Choice |
|-------|--------|
| Neutrals | Cool **ink / slate** scale (blue-gray undertone, not warm gray, not pure black UI) |
| Accent | Precise **electric teal / cyan** — “signal” for live infra, enqueue success, focus rings |
| Surfaces | Light paper-ink default; dark charcoal-ink; HC near-black / near-white with amplified signal |
| Typography | **Geist Sans** (UI) + **IBM Plex Mono** (code, IDs, metrics) — see `02-typography.md` |
| Elevation | At most **1–2** subtle shadow levels; prefer borders + surface steps |
| Motion | 2–3 intentional roles: presence, hierarchy, feedback — not decoration |
| Default mode | **Light**; dark and high-contrast are first-class, not afterthoughts |

**Why this fits Jobinn:** Jobinn is developer infrastructure (queues, jobs, workers, schedules). Personas hire it for **clarity under operational stress**, not lifestyle branding. Ink neutrals read as precision tooling (GitHub/Vercel-adjacent discipline). Signal teal is a single memorable accent that means “platform pulse” without purple SaaS cliché or warm editorial cream.

#### Alternatives considered

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Ink & Signal (cool slate + electric teal)** | Distinctive; infra-clear; light-first; HC-friendly | Teal overuse risk if not token-gated | **Select** |
| B. Warm cream + terracotta + display serif | “Premium editorial” | AI-cliché #2; wrong for ops dashboards; fails brand test for infra | **Reject** |
| C. Purple-on-white / indigo gradients | Familiar “AI product” | AI-cliché #1; conflicts with anti-purple ADR; poor uniqueness | **Reject** |
| D. Dark-mode-only charcoal + neon glow | “Hacker aesthetic” | Alienates light-default users; glow as primary is forbidden; demos wash out | **Reject as default** (dark is a mode, not the brand) |
| E. Broadsheet / newspaper dense columns + hairline rules | Intellectual | AI-cliché #3; terrible for job tables + live updates | **Reject** |
| F. Pure GitHub Primer clone | Proven a11y | Indistinguishable; IP/feel copy risk | **Reject** — borrow discipline, not palette |
| G. Soft mint + lavender dual accent | Friendly | Dual accents dilute signal; drifts purple | **Reject** |

#### Feel targets (discipline only)

| Target | Borrow | Do not copy |
|--------|--------|-------------|
| Stripe Dashboard | Data density, calm surfaces, trustworthy forms | Exact blues, illustrations, proprietary components |
| Linear | Keyboard-forward hierarchy, quiet motion | Brand mark, issue UI chrome, unique type treatment |
| GitHub | Neutral rigor, status color clarity | Primer tokens wholesale |
| Vercel | Infra clarity, monospace craft | Marketing black void as only mode |
| Raycast | Command density, focus affordances | Extension UI / marketing glow |

#### Hard anti-patterns (review reject)

- Purple-on-white or purple→indigo gradient themes  
- Warm cream ≈ `#F4F1EA` + terracotta + high-contrast serif hero  
- Broadsheet / dense newspaper column layouts as system default  
- Dark-mode-only product  
- Glow / bloom as primary affordance  
- `rounded-full` pill spam on every chip/button  
- Multi-layer stacked shadows  
- Emoji as UI status (use icons + text + color with non-color cues)

### 5.2 Package architecture

```mermaid
flowchart TB
  subgraph Packages["packages/"]
    TOK["@jobinn/tokens"]
    UI["@jobinn/ui"]
  end
  subgraph App["apps/dashboard"]
    FEAT[features/*]
    SHELL[app shell]
  end
  TOK -->|CSS vars + TS const| UI
  UI -->|primitives / patterns| FEAT
  UI --> SHELL
  FEAT -->|BFF + SSE| API["/v1 + /api/events"]
```

| Package | Responsibility |
|---------|----------------|
| `@jobinn/tokens` | Primitive + semantic token definitions; CSS variable sheets per mode; TypeScript exports for non-CSS consumers |
| `@jobinn/ui` | Headless-ish React primitives and patterns consuming **only** semantic/component tokens — **no raw hex** |

Phase 2 constraint: dashboard imports `@jobinn/ui`; does not redefine spacing/color ([`JOBINN-P2-09` §5.5](../../02-architecture/09-dashboard-architecture.md)).

### 5.3 Token → theme → component pipeline

```mermaid
flowchart LR
  P[Primitives] --> S[Semantic]
  S --> C[Component tokens]
  C --> CSS["CSS vars --jobinn-*"]
  CSS --> Mode[data-theme light\|dark\|hc]
  Mode --> Prim[@jobinn/ui primitives]
```

---

## 6. Folder Structure

### 6.1 Documentation (this phase)

```text
docs/05-frontend/
├── README.md
├── design-system/          # Phase 5 Wave A — THIS catalog
│   ├── 00-index.md
│   ├── 01-design-tokens.md
│   ├── 02-typography.md
│   ├── 03-colors.md
│   ├── 04-spacing-radius-shadow.md
│   └── 05-motion.md
├── components/             # Phase 5 Wave B — after tokens freeze
└── pages/                  # Phase 6 — BLOCKED until exit criteria
```

### 6.2 Code target (Phase 12 scaffold — normative names)

```text
packages/
├── tokens/                 # @jobinn/tokens
│   ├── package.json
│   ├── src/
│   │   ├── primitives/
│   │   ├── semantic/
│   │   ├── component/
│   │   ├── css/
│   │   │   ├── light.css
│   │   │   ├── dark.css
│   │   │   └── high-contrast.css
│   │   └── index.ts
│   └── README.md
└── ui/                     # @jobinn/ui
    ├── package.json
    ├── src/
    │   ├── styles/         # imports @jobinn/tokens CSS
    │   ├── primitives/
    │   ├── patterns/
    │   └── index.ts
    └── README.md
```

Naming: CSS vars `--jobinn-*` per [`JOBINN-P1-02` §21](../../01-engineering/02-naming-conventions.md). Components `PascalCase` (e.g. `JobStatusBadge`).

---

## 7. Component Hierarchy

Design-system **spec** hierarchy (implementation later):

```mermaid
flowchart TB
  Tokens[@jobinn/tokens]
  Tokens --> Foundations[Color Type Space Radius Shadow Motion]
  Foundations --> Primitives[Button Input Badge Table Skeleton FocusRing]
  Primitives --> Patterns[StatusBadge DataToolbar EmptyState Toast LiveRegion]
  Patterns --> Features[apps/dashboard features]
  Features --> Pages[Phase 6 pages — blocked]
```

Wave A defines Foundations only. Wave B defines Primitives/Patterns. Phase 6 composes Features/Pages.

---

## 8. Data Flow

Tokens do not carry product data. **Theme preference** and **live UI feedback** do:

```mermaid
sequenceDiagram
  participant User
  participant Dash as apps/dashboard
  participant Tokens as @jobinn/tokens CSS
  participant UI as @jobinn/ui
  participant SSE as BFF /api/events

  User->>Dash: prefer dark (settings or OS)
  Dash->>Dash: set data-theme=dark
  Tokens-->>UI: semantic vars remapped
  SSE-->>Dash: job.completed
  Dash->>UI: subtle feedback motion (respect reduced-motion)
  UI-->>User: row tone update + live region
```

Session auth and SSE transport remain as Phase 2; design system only specifies **how** updates should look/feel.

---

## 9. Mermaid — Phase gate

```mermaid
flowchart LR
  P0[Phase 0 Personas] --> P5
  P1[Phase 1 Naming/Folders] --> P5
  P2[Phase 2 Dashboard Arch] --> P5
  P5[Phase 5 Design System]
  P5 -->|exit green| Comp[components/ Wave B]
  Comp --> P6[Phase 6 Pages]
  P5 -.->|HARD BLOCK if incomplete| P6
```

---

## 10. Database

**N/A.** Design tokens are not persisted in Postgres/Redis. Optional future: user `theme_preference` on identity profile (control plane) — schema owned by Phase 3/4 auth/orgs, not design system.

---

## 11. Interfaces

Pseudocode contracts (not implementation):

```ts
/** @jobinn/tokens — public surface (conceptual) */
export type ThemeMode = "light" | "dark" | "hc";

export interface TokenPackage {
  /** Apply mode to documentElement dataset */
  applyTheme(mode: ThemeMode): void;
  /** CSS class or file map per mode */
  cssEntryPoints: Record<ThemeMode, string>;
}

/** Semantic color roles — components bind to these names only */
export type SemanticColorRole =
  | "bg"
  | "bg-subtle"
  | "bg-muted"
  | "fg"
  | "fg-muted"
  | "fg-subtle"
  | "border"
  | "border-strong"
  | "accent"
  | "accent-fg"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "job-queued"
  | "job-running"
  | "job-succeeded"
  | "job-failed"
  | "job-retrying"
  | "job-cancelled";
```

---

## 12. API Design

| Kind | Spec |
|------|------|
| HTTP product API | **N/A** to design system |
| Token “API” | CSS custom properties `--jobinn-*` + TS const exports from `@jobinn/tokens` |
| Theme switch | `data-theme="light|dark|hc"` on root; optional `color-scheme` |

Full token naming: [`01-design-tokens.md`](./01-design-tokens.md).

---

## 13. Events

**N/A** for token emission. Dashboard consumes integration events via SSE (`job.*`) per Phase 2/4; motion/color reaction rules live in [`05-motion.md`](./05-motion.md) and job colors in [`03-colors.md`](./03-colors.md).

---

## 14. Security

| Topic | Rule |
|-------|------|
| Theme preference | Non-sensitive; may store in cookie/local preference; never in API keys |
| CSS injection | Do not interpolate user strings into style tags; themes are allowlisted modes |
| Contrast | HC mode supports accessibility obligations; status never color-only |
| Session | Unchanged — httpOnly session + BFF (P2-09); design system does not touch auth |

---

## 15. Performance

| Topic | Rule |
|-------|------|
| Token CSS | Prefer one active mode sheet; avoid shipping unused primitive dumps in critical CSS |
| Fonts | Subset Geist + IBM Plex Mono; `font-display: swap`; preconnect as needed |
| Motion | Prefer transform/opacity; honor `prefers-reduced-motion` |
| Bundle | `@jobinn/ui` tree-shakeable; dashboard feature-split per P2-09 |

---

## 16. Testing

| Layer | What to test (later implementation) |
|-------|-------------------------------------|
| Token unit | Semantic maps exist for light/dark/hc; no missing roles |
| Contrast | Automated contrast checks on semantic pairs |
| Visual regression | Primitive gallery Storybook/Ladle against modes |
| A11y | Focus ring visible; reduced-motion disables non-essential motion |
| Contract | ESLint/stylelint forbid raw hex in `apps/dashboard` and `packages/ui` |

---

## 17. Future Expansion

- Icon system catalog (Wave B)  
- Density modes (`comfortable` / `compact`) for SRE power users  
- Optional brand accent override for white-label (enterprise later) — must not break contrast  
- Marketing site token subset  
- Chart color sequential/diverging scales for metrics phase  

---

## 18. Implementation Order

1. Approve **ADR-VIS-001 Ink & Signal** (this doc).  
2. Freeze tokens (`01`), typography (`02`), colors (`03`).  
3. Freeze space/radius/shadow (`04`) and motion (`05`).  
4. Green Wave A exit checklist.  
5. Author `components/` primitives consuming tokens only.  
6. **Only then** Phase 6 page specs.  
7. Scaffold `packages/tokens` + `packages/ui` in code phase.

---

## 19. Catalog & reading order

| Order | Doc | Role |
|-------|-----|------|
| 1 | [`00-index.md`](./00-index.md) | Phase gate + visual ADR |
| 2 | [`01-design-tokens.md`](./01-design-tokens.md) | Token architecture |
| 3 | [`02-typography.md`](./02-typography.md) | Type system |
| 4 | [`03-colors.md`](./03-colors.md) | Color + contrast + job states |
| 5 | [`04-spacing-radius-shadow.md`](./04-spacing-radius-shadow.md) | Layout rhythm + elevation |
| 6 | [`05-motion.md`](./05-motion.md) | Motion + SSE subtlety |

**Exit criteria (blocks Phase 6):**

- [x] ADR-VIS-001 Ink & Signal approved  
- [x] Primitive → semantic → component token model frozen  
- [x] Light / dark / hc semantic parity documented  
- [x] Typography pairing + scale frozen (not Inter/Roboto/Arial/system-only hero)  
- [x] Anti-purple / anti-cliché checklist published  
- [x] Spacing 4/8, radius restrained, shadows ≤2 levels  
- [x] Motion roles + reduced-motion + SSE rules frozen  
- [x] `@jobinn/tokens` + `@jobinn/ui` package boundaries clear  
- [x] No page specs authored under `pages/` yet  
- [x] All Wave A review checklists green or explicitly waived with ADR  

---

## 20. Review Checklist

- [x] Purpose states design-system-before-pages and documentation-only constraint  
- [x] Goals cite personas, naming, dashboard architecture  
- [x] Scope excludes Phase 6 pages and React implementation  
- [x] ADR-VIS-001 includes alternatives and tradeoffs  
- [x] Anti-cliché patterns explicitly rejected  
- [x] Package split `@jobinn/tokens` / `@jobinn/ui` documented  
- [x] Mermaid diagrams present  
- [x] Database N/A; Events N/A (or deferred correctly)  
- [x] Interfaces / token API named  
- [x] Security, performance, testing, future, implementation order present  
- [x] Exit criteria block Phase 6  
- [x] Checklist items use `- [ ]`  

---


---

## 22. Wave A ↔ Wave B ↔ Phase 6 contract

Phase 5 is intentionally split so **tokens never wait on components**, and **components never wait on pages**.

| Wave | Owns | May reference | Must not |
|------|------|---------------|----------|
| A (00–05) | Visual direction, tokens, type, color, space, motion | Personas, naming, P2-09 | Page layouts, route IA, React impl |
| B (06+ components/) | Icons, themes rules, a11y, layout shell, primitives | Wave A tokens only | Invent new hex; page specs |
| Phase 6 | Screens | `@jobinn/ui` names + tokens | Hardcoded visual values |

**Hard gate language for reviewers:** If a Phase 6 PR or doc introduces `bg-[#…]`, `text-purple-600`, `rounded-full` filter chips as default, Inter as primary, or glow pulses on SSE, reject and cite ADR-VIS-001 + TK-R01 + MO-R03.

### 22.1 Reading order for implementers

1. Skim Phase 0 persona matrix (who is stressed in the UI).  
2. Read P2-09 dashboard architecture (Next, BFF, SSE, session).  
3. Read this index ADR-VIS-001.  
4. Read tokens → typography → colors → space → motion.  
5. Scaffold `@jobinn/tokens` before any `@jobinn/ui` primitive.  
6. Only after Wave B primitives: Phase 6 pages.

### 22.2 Package versioning policy (docs-level)

| Change type | Version bump guidance | Example |
|-------------|----------------------|---------|
| Add semantic token (non-breaking) | minor | `--jobinn-color-bg-sunken` |
| Rename / remove semantic token | major + compat alias window | `--jobinn-color-fg` → split |
| Primitive step micro-tune (same name) | patch | ink-500 hex ±Δ for contrast CI |
| New mode | minor if keys identical | `hc-light` later |

Aliases preferred over hard breaks for one minor train.

### 22.3 Alignment with product vocabulary

Dashboard chrome labels must use Phase 0 / Phase 1 glossary: **Job**, **Queue**, **Worker**, **Schedule**, **Workflow**, **Organization**, **Project**, **API key**, verb **enqueue**. Design-system docs use the same nouns in examples (`JobStatusBadge`, not `TaskPill`).

### 22.4 Quality bar — what “Stripe / Linear / GitHub / Vercel / Raycast feel” means operationally

| Feel target | Operational translation in Jobinn |
|-------------|-----------------------------------|
| Stripe Dashboard | Forms trustworthy; empty states calm; billing later uses same tokens |
| Linear | Keyboard-first hierarchy; quiet motion; dense lists without clutter |
| GitHub | Neutral rigor; status clarity; borders over shadows |
| Vercel | Infra clarity; mono craft for IDs; light-first optional dark |
| Raycast | Focus affordances; command density later via spotlight z-layer |

None of these authorize copying proprietary assets, illustrations, or trademarked marks.

### 22.5 Explicit non-goals for Phase 5 Wave A

- Designing the Jobs list columns or filters (Phase 6)  
- Choosing React Query vs SWR (already architecture; not design system)  
- Building Storybook (implementation phase)  
- Finalizing icon SVG path set (Wave B / `06-icons` if present)  
- Marketing landing page full-bleed hero composition (may share tokens later)

### 22.6 Risk register (design-system)

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Teal overuse dilutes Signal | M | M | Accent usage rules in colors doc; lint accent bg count |
| Geist feels “too Vercel” | M | L | Ink palette + Jobinn accent + Plex Mono differentiate |
| Dark mode contrast regressions | H | H | Contrast CI; HC mode |
| Phase 6 starts early | M | H | Exit criteria + README block |
| Parallel docs drift (06–10) | M | M | Index catalog is SoT for Wave A; reconcile names in review |

### 22.7 Sign-off matrix

| Role | Signs |
|------|-------|
| Principal Frontend / UI/UX Lead | Visual direction + all Wave A docs |
| Staff Frontend | Token implementability in Next + CSS |
| Staff Designer (if present) | Brand coherence |
| Accessibility champion | Contrast + reduced motion |
| Principal Architect | Package boundaries vs P1/P2 |

---

## 23. Worked example — token binding (pseudocode only)

A future `JobStatusBadge` **must** bind like this conceptually:

```ts
// PSEUDOCODE — not implementation
type JobStatus = "queued" | "running" | "succeeded" | "failed" | "retrying" | "cancelled";

interface JobStatusBadgeProps {
  status: JobStatus;
  label: string; // always provide visible text
}

// style resolution
// bg: var(--jobinn-color-job-${status})
// fg: var(--jobinn-color-job-${status}-fg)
// icon: statusIcon[status]  // Wave B
// radius: var(--jobinn-radius-sm)
// pad: var(--jobinn-space-1) var(--jobinn-space-2)
// font: var(--jobinn-text-caption) + medium weight
```

Forbidden equivalent: `className="bg-red-100 text-red-700 rounded-full px-3"`.

### 23.1 Theme toggle sequence (dashboard)

1. User opens Settings → Appearance (Phase 6 screen later).  
2. Chooses Light / Dark / High contrast.  
3. Dashboard calls `applyTheme(mode)` from `@jobinn/tokens`.  
4. `document.documentElement.dataset.theme = mode`.  
5. Optional persist to identity settings via BFF (session auth) — not localStorage secrets.  
6. All semantic CSS vars remap; components do not remount.

### 23.2 SSE + motion + color triad

Live updates are a **cross-doc contract**:

| Concern | Doc |
|---------|-----|
| Transport | P2-09 SSE |
| Color remap for status | `03-colors.md` |
| One-shot highlight | `05-motion.md` |
| Token names | `01-design-tokens.md` |

---

## 24. Catalog status table (authoritative)

| ID | Path | Wave | Status |
|----|------|------|--------|
| P5-00 | `00-index.md` | A | Authorized 2026-09-09 |
| P5-01 | `01-design-tokens.md` | A | Draft complete |
| P5-02 | `02-typography.md` | A | Draft complete |
| P5-03 | `03-colors.md` | A | Draft complete |
| P5-04 | `04-spacing-radius-shadow.md` | A | Draft complete |
| P5-05 | `05-motion.md` | A | Draft complete |
| P5-06 | `06-icons.md` | B-adjacent | Parallel draft — must not contradict Wave A |
| P5-07 | `07-theme-rules.md` | B-adjacent | Parallel draft — must align with token modes |
| P5-08 | `08-responsive-rules.md` | B-adjacent | Parallel draft |
| P5-09 | `09-accessibility-rules.md` | B-adjacent | Parallel draft — cites color/motion AA rules |
| P5-10 | `10-layout-system.md` | B-adjacent | Parallel draft — shell geometry from space tokens |

If a later doc conflicts with ADR-VIS-001 Ink & Signal, **Wave A wins** until an explicit ADR supersedes this index.


## 21. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Phase 5 authorized; Ink & Signal locked for Wave A |
