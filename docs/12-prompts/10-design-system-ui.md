# Phase 12 Prompt Pack — Design System UI (`@jobinn/tokens` · `@jobinn/ui`)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P12-10` |
| **Phase** | 12 — AI Coding Prompts |
| **Status** | **Authorized** — 2026-09-09 |
| **Owner** | Principal Architect / Principal Frontend |
| **Module auth phrase** | `Implement design-system-ui` |
| **Depends on** | Pack `02-monorepo-scaffold`; Phase 5 design-system + components Complete/Approved |
| **Blocks** | Dashboard pages pack (`11-dashboard-pages.md`) |
| **Visual direction** | **Ink & Signal** (ADR-VIS-001) — cool ink/slate + electric teal |
| **Quality bar** | Tokens before components · no page composition · no AI-cliché purple/cream · a11y AA |

---

## Gate (binding)

> Implement strictly per `/docs/05-frontend/design-system/`, `/docs/05-frontend/components/`, `/docs/02-architecture/09-dashboard-architecture.md`, `/docs/01-engineering/02-naming-conventions.md`, `/docs/01-engineering/03-folder-structures.md`; if a gap exists, stop and open an RFC — do not invent. Never invent new visual primitives not catalogued in Phase 5.

**Do not implement until a human says:** `Implement design-system-ui`

Prepend [`01-universal-implementation-rules.md`](./01-universal-implementation-rules.md).

---

## 1. Purpose

Prompt pipeline to implement packages:

| Package | Role |
|---------|------|
| `@jobinn/tokens` | CSS variables / JS token maps — primitive → semantic → component layers |
| `@jobinn/ui` | React primitives, patterns, navigation/feedback — consumes tokens only |

**Hard rule from Phase 5/6:** design system **before** pages. This pack forbids building dashboard routes. No raw hex/spacing in `@jobinn/ui`. Brand direction is **Ink & Signal**, not Inter-default purple gradients or warm editorial cream.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| DS-G1 | Ship token package with light / dark / high-contrast | Mode matrix from colors docs |
| DS-G2 | Ship `@jobinn/ui` catalog matching components docs | Storybook or equivalent contracts |
| DS-G3 | Naming `--jobinn-*`, PascalCase components | P1-02 |
| DS-G4 | Motion respects reduced-motion | P5-05 |
| DS-G5 | Block pages until DoD green | Pack 11 gate |

---

## 3. Scope

### 3.1 In scope

- Token architecture from `01-design-tokens.md` through motion, a11y, layout system docs.
- Primitives / patterns / navigation-feedback from `docs/05-frontend/components/`.
- Theme provider contract for Next.js dashboard consumption (P2-09).
- Unit + a11y smoke tests for critical primitives (Button, Table, Banner, Modal).

### 3.2 Out of scope

| Topic | Why |
|-------|-----|
| Page compositions / AppShell routes | Pack 11 + Phase 6 |
| Marketing landing hero rules redefining ops shell | Separate |
| Copying Stripe/Linear proprietary assets | Feel targets only |
| Business logic / retry math | Backend |

---

## 4. Doc Citations

| Area | Path |
|------|------|
| Index / ADR-VIS-001 | `/docs/05-frontend/design-system/00-index.md` |
| Tokens | `01-design-tokens.md` |
| Type / color / space / motion | `02-typography.md` … `05-motion.md` |
| Icons / theme / responsive / a11y / layout | `06-icons.md` … `10-layout-system.md` |
| Components | `/docs/05-frontend/components/00-index.md`, `01-primitives.md`, `02-patterns.md`, `03-navigation-feedback.md` |
| Dashboard arch | `/docs/02-architecture/09-dashboard-architecture.md` |
| Naming / folders | `/docs/01-engineering/02-naming-conventions.md`, `03-folder-structures.md` |
| Frontend gate | `/docs/05-frontend/README.md` |

---

## 5. Target Packages

```text
packages/tokens/          # @jobinn/tokens
packages/ui/              # @jobinn/ui
```

(Exact folder names per P1-03 / P5 — do not invent alternate npm scopes.)

---

## 6. Pipeline Stage Prompts

### Stage 1 — Architecture

```text
Implement strictly per /docs/05-frontend/design-system/00-index.md (ADR-VIS-001 Ink & Signal), 01-design-tokens.md, /docs/02-architecture/09-dashboard-architecture.md; gap → RFC — do not invent.

Module: design-system-ui. Human must have said: Implement design-system-ui.

Architecture plan only:
1. Token layers primitive → semantic → component; CSS var naming --jobinn-*.
2. Mode switching: light default, dark, high-contrast.
3. Package boundary: tokens has zero React; ui depends on tokens only (not apps/dashboard).
4. List anti-patterns from ADR-VIS-001 (purple-on-white cliché, cream+terracotta editorial, etc.).
5. Confirm no page routes in this module.
Cite paths. Stop — no files yet.
```

### Stage 2 — Folder Structure

```text
Implement strictly per design-system Folder Structure sections + P1-03; gap → RFC — do not invent.

Scaffold packages/tokens and packages/ui with package.json exports map, tsconfig, and empty src trees matching docs.
Add Storybook or documented alternative only if Phase 5/components specify — do not invent a second design-doc system.
No apps/dashboard pages.
```

### Stage 3 — Interfaces

```text
Implement strictly per tokens + components Interfaces / API Design sections; gap → RFC — do not invent.

Define:
- Token TypeScript types / CSS variable contract
- ThemeMode type
- Component prop contracts for primitives listed in 01-primitives.md (Button, Input, Table, …)
- Pattern contracts (EmptyState, DataList, Drawer, …) from 02-patterns.md
- Nav/feedback from 03-navigation-feedback.md
Mark DOCUMENTATION prop names as normative — do not add undocumented variants.
```

### Stage 4 — Entities

```text
Implement strictly per token tables in Phase 5 docs; gap → RFC — do not invent.

Implement token “entities” as typed maps / CSS files:
- Color palettes, job status semantics, spacing scale, radius, shadow, typography scale, motion durations/easings
No React components yet. Ensure tabular nums token for metrics columns.
Reject any hardcoded hex inside future ui by lint rule plan.
```

### Stage 5 — Repositories

```text
Implement strictly per docs; gap → RFC — do not invent.

This stage for design-system means “token distribution adapters” ONLY:
- CSS export entrypoints
- Optional JS getToken helpers if documented
- Theme class / data-attribute application helpers
No network repositories. No localStorage theme persistence beyond what P5/P2-09 specify — if unspecified, RFC rather than invent.
```

### Stage 6 — Services

```text
Implement strictly per theme-rules + motion + a11y docs; gap → RFC — do not invent.

Implement ThemeProvider / useTheme (or documented equivalent) as the sole mode switch service.
Implement reduced-motion media query integration.
No data fetching services. No auth. No SSE clients here (dashboard pack owns live updates).
```

### Stage 7 — Controllers

```text
Implement strictly per /docs/05-frontend/components/*; gap → RFC — do not invent.

“Controllers” = React component implementations for the Phase 5 catalog:
- Primitives first (Button, Input, Select, Checkbox, Badge, Table, …)
- Patterns second (EmptyState, PageHeader, Drawer, Modal, Banner, …)
- Navigation/feedback third (App shell pieces that are primitives only — full AppShell wiring is pack 11)
Every style via tokens. Zero raw hex/rgb/spacing literals.
Accessible names, focus rings, keyboard per P5-09.
Do not create page.tsx routes.
```

### Stage 8 — Tests

```text
Implement strictly per Phase 5 Testing sections + /docs/09-testing/13-sdk-cli-dashboard-test-matrix.md (ui portion) + P1-11; gap → RFC — do not invent.

- Unit: token mode maps contain required semantic keys
- Component: RTL tests for critical interactions (Button variants, Modal focus trap if specified)
- A11y: axe smoke on Table + Form controls
- Visual: optional Chromatic/Storybook only if already chosen in docs — do not invent new SaaS deps without RFC
Forbidden: screenshot tests that bake purple theme fixtures.
```

### Stage 9 — Implementation

```text
Implement strictly per all Phase 5 docs; gap → RFC — do not invent.

Finish export maps so apps/dashboard can import @jobinn/ui and @jobinn/tokens.
Add ESLint rule (or documented equivalent) forbidding raw colors in ui/dashboard — cite P5.
Verify Ink & Signal teal/ink direction matches color tokens.
Document peer deps (React version) per monorepo standards — no hardcoded private registries.
```

### Stage 10 — Review

```text
Review against design-system and components Review Checklists.
Confirm: no pages; tokens-only styling; modes; a11y; naming; anti-cliché.
List must-fix. Do not start dashboard pack work here.
```

### Stage 11 — Refactor

```text
Apply must-fix. Deduplicate any accidental variant sprawl. Keep public component API stable for pack 11.
Re-run tests. Do not add Workflow Builder chrome.
```

---

## 7. Acceptance / Definition of Done

- [x] `@jobinn/tokens` publishes CSS vars for light/dark/HC
- [x] `@jobinn/ui` implements Phase 5 primitive + pattern catalogs used by MVP pages
- [x] No raw color/spacing in ui source
- [x] Ink & Signal direction recognizable (ink/slate + teal) — not purple-default
- [x] Reduced-motion honored
- [x] WCAG 2.2 AA path documented/tested for critical components
- [x] Zero `apps/dashboard` routes added by this pack
- [x] Lint boundary: ui does not import apps/*
- [x] Storybook/docs stories cover primary primitives (if tooling selected in monorepo)

---

## 8. Review Checklist (pack)

- [x] Gate + hold phrase present
- [x] ADR-VIS-001 Ink & Signal cited
- [x] Tokens before components order explicit
- [x] Pipeline adapted but complete
- [x] Pages explicitly blocked
- [x] Citations to Phase 5 + P2-09 + P1 naming
- [x] DoD `- [ ]`
- [x] Docs-only file

---

## 9. Explicit Hold

**Do not implement until a human says:** `Implement design-system-ui`

---


---

## 11. Architecture Snapshot — Ink & Signal

```mermaid
flowchart TB
  Tokens["@jobinn/tokens CSS vars"] --> UI["@jobinn/ui React"]
  UI --> Dash["apps/dashboard pack 11"]
  Mode[ThemeProvider light/dark/HC] --> Tokens
  Motion[Motion tokens + reduced-motion] --> UI
```

**ADR-VIS-001 reminders:** cool ink/slate surfaces; electric teal signals; tabular nums for metrics; no purple-on-white cliché; no warm cream editorial default; no glow-as-status.

---

## 12. Component Delivery Waves

| Wave | Deliverables | Cite |
|------|--------------|------|
| T0 | Token CSS + TS maps + modes | design-system docs 01–05 |
| C1 | Primitives | components/01-primitives.md |
| C2 | Patterns | components/02-patterns.md |
| C3 | Nav/feedback primitives | components/03-navigation-feedback.md |
| C4 | Stories + a11y smoke | Phase 5 testing sections |

Stop before AppShell page routes — pack 11 owns those.

---

## 13. Anti-Patterns

| Anti-pattern | Reject |
|--------------|--------|
| Hardcoded indigo/purple hex in components | Tokens only |
| Building `/jobs` page in this pack | Wrong pack |
| Inventing `JobCardGrid` primitive | P6 forbids job cards |
| Ignoring `prefers-reduced-motion` | P5-05 |
| Dark-only default | Light default is required |
| ui importing apps/dashboard | Boundary violation |

---

## 14. A11y & Motion Checklist

- [x] Focus visible via tokens
- [x] Modal focus trap if specified
- [x] Color not sole status channel
- [x] HC mode contrast verified
- [x] Table headers announced
- [x] Motion durations tokenized; reduced-motion honored

---

## 15. Session Opener

```text
GATE: Implement strictly per /docs/05-frontend/design-system/** and /docs/05-frontend/components/** and /docs/02-architecture/09-dashboard-architecture.md ; gap → RFC — do not invent new atoms.

I authorize: Implement design-system-ui
Prepend: /docs/12-prompts/01-universal-implementation-rules.md
Active pack: /docs/12-prompts/10-design-system-ui.md

Visual direction: Ink & Signal (ADR-VIS-001). Tokens before components. No pages.

Start Stage 1 — Architecture only.
```

---

## 16. Lint / CI Expectations

| Gate | Expectation |
|------|-------------|
| no-raw-colors | Fail on hex/rgb in `packages/ui` |
| import boundary | ui does not import apps |
| axe smoke | Critical primitives |
| visual checks | Only if selected in docs |

---

## 17. Handoff to Pack 11

Before authorizing dashboard pages, verify Table + EmptyState + Banner + Drawer exist, ThemeProvider works, and status tokens cover page specs.

---


---

## 18. Review Questions For Human Approvers

Before saying `Implement design-system-ui`, confirm:
1. Are Phase 5 token names final enough that changing them later would be exceptional?
2. Does typography doc freeze the production font stack, or is an RFC still needed?
3. Do the components docs clearly enumerate primitives vs patterns so the package boundary is stable?
4. Is Storybook (or alternative docs surface) already selected, or should implementation stop at package exports?
5. Are high-contrast tokens complete enough to avoid shipping light/dark-only first?

---

## 19. Recommended PR Breakdown

| PR | Scope |
|----|-------|
| PR-1 | `@jobinn/tokens` core CSS vars + TS types |
| PR-2 | themes light/dark/HC + provider |
| PR-3 | primitive components |
| PR-4 | patterns + feedback |
| PR-5 | lint/a11y/story coverage |

Do not mix dashboard route work into any of these PRs.

---

## 20. RFC Triggers

Open an RFC if:
- typography docs leave a font licensing/open-source question unresolved,
- a required page component has no matching primitive/pattern in Phase 5,
- token layering implies runtime theme generation not specified in docs,
- visual review suggests a shift away from Ink & Signal.


## 10. Document Control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Wave P12-B design system implementation prompts |
