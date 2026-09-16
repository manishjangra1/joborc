# Colors — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-03` |
| **Phase** | 5 — Frontend Design System |
| **Status** | **Revised — monochrome + orange 2026-09-16** |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Depends on** | [`00-index.md`](./00-index.md); [`01-design-tokens.md`](./01-design-tokens.md); [`../../03-database/04-queues-jobs-attempts-schema.md`](../../03-database/04-queues-jobs-attempts-schema.md); Phase 0 personas; Phase 2 dashboard |
| **Blocks** | Component color slots; Phase 6 screens |
| **Package** | `@joborc/tokens` → Tailwind / shadcn / `@joborc/ui` |
| **Supersedes** | Ink & Signal (`ink-*` slate + `signal-*` teal) color system |

---

## 1. Purpose

This document freezes JobOrc’s shipped color system: monochrome ash foundation, **burnt-orange brand accent `#C65D2E`**, inverse black/white product surfaces, semantic status colors, sidebar shell colors, and **job state** colors aligned to the domain enum (`queued`, `running`, `succeeded`, `failed`, `retrying`, `cancelled`). Earlier Ash & Lime drafts are superseded wherever they conflict.

It also records **ADR-COL-001 Anti-Cliché** (anti-purple, anti-cream, anti-glow, anti-teal-regression) and contrast requirements (WCAG 2.2 AA path; HC amplified).

**MOST IMPORTANT RULE:** Never hardcode spacing, colors, icons, labels, sizes, routes, typography, or API URLs in components. Components bind **only** to semantic tokens (Background Primary/Secondary, Surface, Surface Elevated, Border Default/Strong, Text Primary/Secondary/Muted, Brand, Success, Danger, Warning, Info, Hover, Selected, Focus, Disabled, Sidebar*). Dark mode is auto-derived via `data-theme` / next-themes — **never hardcoded dark hex in components**.

**Documentation only** — hex values and CSS variable **names** are specs for `@joborc/tokens`. No React implementation. No page mockups.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| COL-G1 | Distinctive non-cliché palette | Monochrome + burnt orange locked; purple/lime/glow/teal-default rejected |
| COL-G2 | Light default + dark + hc mappings | Full semantic tables; dark token-derived |
| COL-G3 | Job states unambiguous with non-color cues | Icon + label + color |
| COL-G4 | AA contrast for text/UI components | Documented pairs ≥ 4.5:1 / 3:1 UI, including brand-fg on orange |
| COL-G5 | Orange used as execution signal | Not full-bleed orange washes |
| COL-G6 | Same semantic keys across modes | Token architecture compliance |
| COL-G7 | Sidebar shell coherent | Dark sidebar + orange active |

---

## 3. Scope

### 3.1 In scope

Primitive normative hex, semantic roles, job states, focus rings, chart starter hues, mode mappings, contrast matrix, anti-patterns, Tailwind/shadcn color aliases.

### 3.2 Out of scope

- Illustration/marketing photography grading  
- Per-customer white-label (future)  
- Page-specific hero art  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| COL-R01 | No purple/indigo primary brand accent | P0 |
| COL-R02 | No warm cream `#F4F1EA` system background | P0 |
| COL-R03 | Primary background `#F6F7F4`; surfaces white / elevated off-white | P0 |
| COL-R04 | Text/icon on bg ≥ 4.5:1 (AA); large text ≥ 3:1; UI non-text ≥ 3:1 | P0 |
| COL-R05 | Status never color-only — icon **and** label required | P0 |
| COL-R06 | Job state colors map 1:1 to schema enum via Success/Warning/Danger/Info/Muted + Brand for running/live | P0 |
| COL-R07 | Glow/bloom not used as primary state indicator | P0 |
| COL-R08 | Dark mode is first-class token remap, not inverted CSS hack; no dark hex in components | P0 |
| COL-R09 | Never hardcode colors in components — semantic tokens only | P0 |
| COL-R10 | Do not reintroduce Ink & Signal teal (`signal-*`) as brand accent | P0 |
| COL-R11 | Brand primary buttons use `brand-fg` with contrast verified against burnt orange | P0 |

### 4.1 Inverse surface roles

The landing page and other high-emphasis product objects may use `surface-inverse`, `surface-inverse-elevated`, `surface-inverse-fg`, and `surface-inverse-muted`. Light mode maps these to black surfaces with off-white content; dark mode maps them to off-white surfaces with black content.

Execution consoles use the separate `execution-surface` family. Those surfaces remain near-black in every theme so live job UI has a stable infrastructure context; `execution`, `execution-muted`, and `execution-fg` carry the JobOrc orange interaction language without coupling console surfaces to theme inversion.

---

## 5. Architecture

### 5.1 Decision: Ash neutrals + burnt-orange accent (ADR-COL-000)

Documented in [`00-index.md`](./00-index.md). Color specifics below.

**Supersedes:** Ink neutrals + Signal teal (ADR-VIS-001 / prior COL tables).

### 5.2 Decision: Anti-cliché & anti-regression (ADR-COL-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Purple/indigo SaaS accent | Familiar “AI” cue | Cliché #1; low JobOrc distinctiveness | **Reject** |
| Terracotta on cream | Warm “premium” | Cliché #2; editorial not ops | **Reject** |
| Neon multi-hue dark glow | Flashy demos | Glow primary forbidden; a11y poor | **Reject** |
| Electric teal (Ink & Signal) | Previously locked | Superseded; teal SaaS overlap | **Supersede** |
| **Burnt orange on ash monochrome** | Infra clarity; memorable; light-first; enterprise console feel | Must prevent accent spam; verify text-on-orange contrast | **Select** |

**Accent discipline:** Orange is for primary buttons, focus/selected moments, sidebar active, and **running/live** job signal—not for every badge, chart series, and surface fill.

### 5.3 Decision: Separate `info` from `brand` (ADR-COL-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Brand doubles as info | Fewer tokens | Info banners steal brand color | Reject |
| **Independent info (`#3B82F6`)** | Clear hierarchy | Extra token | **Select** |

Info is calm blue; brand remains burnt orange.

### 5.4 Decision: Job colors derived from semantic status family (ADR-COL-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Arbitrary unique hues per state | Maximum differentiation | Rainbow UI; chart collisions | Reject |
| **Map to Success / Warning / Danger / Info / Muted + Brand for running** | Coherent with monochrome + orange | Need care for queued vs cancelled | **Select** |

---

## 6. Folder Structure

```text
packages/tokens/src/primitives/color.ts
packages/tokens/src/semantic/color.ts
packages/tokens/src/css/light.css
packages/tokens/src/css/dark.css
packages/tokens/src/css/high-contrast.css
packages/tokens/src/css/shadcn-bridge.css
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Ash[ash / surface / text primitives]
  Orange[brand orange steps]
  Status[success warn danger info]
  Ash --> Sem[semantic bg/fg/border/sidebar]
  Orange --> SemBrand[semantic brand]
  Status --> SemStatus[semantic status + job.*]
  Sem --> Badge[Badge]
  SemBrand --> Button[Button primary]
  SemStatus --> JobBadge[JobStatusBadge]
  JobBadge --> Table[Jobs table]
```

---

## 8. Data Flow

```mermaid
sequenceDiagram
  participant API as Job DTO status
  participant VM as View model
  participant Tok as --joborc-color-job-*
  participant UI as JobStatusBadge

  API-->>VM: status=failed
  VM->>UI: tone=job-failed + i18n label + icon
  UI->>Tok: background/border/fg vars
```

Colors never invent status — API/domain enum is source of truth. Labels from i18n; icons from icon system — never hardcoded strings/emoji.

---

## 9. Mermaid — mode remap

```mermaid
flowchart LR
  P[Primitives ash/brand/status] --> L[light semantic]
  P --> D[dark semantic — charcoal + orange]
  P --> H[hc semantic]
  L --> UI[same component bindings]
  D --> UI
  H --> UI
```

---

## 10. Database

**N/A** (job status enum lives in Postgres; colors are UI mapping only).

---

## 11. Interfaces

```ts
export type JobStatusColor =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "retrying"
  | "cancelled";

export interface ColorContrastPair {
  foreground: string; // token name
  background: string;
  minRatio: number;
  wcag: "AA" | "AAA";
}

export interface SemanticColorApi {
  /** Resolve CSS var name for role */
  varName(role: string): `--joborc-color-${string}`;
}

/** Components bind ONLY to these semantic roles */
export type ComponentColorRole =
  | "background-primary"
  | "background-secondary"
  | "surface"
  | "surface-elevated"
  | "border-default"
  | "border-strong"
  | "text-primary"
  | "text-secondary"
  | "text-muted"
  | "brand"
  | "success"
  | "danger"
  | "warning"
  | "info"
  | "hover"
  | "selected"
  | "focus"
  | "disabled"
  | "sidebar"
  | "sidebar-text"
  | "sidebar-hover"
  | "sidebar-active";
```

---

## 12. API Design (color tokens)

### 12.1 Normative primitives — monochrome + orange (light)

| Primitive role | Hex | Typical use |
|----------------|-----|-------------|
| Primary Background | `#F6F7F4` | App canvas |
| Surface | `#FFFFFF` | Panels, cards (when needed) |
| Elevated Surface | `#FAFAF8` | Nested / elevated regions |
| Primary Text | `#111111` | Body / titles |
| Secondary Text | `#5F6368` | Supporting copy |
| Muted Text | `#9AA0A6` | Placeholders, meta |
| Border | `#E5E7EB` | Default hairline |
| Border Strong | `#D1D5DB` | Inputs, emphasis borders |
| Brand Accent | `#C65D2E` | Primary CTA, live signal |
| Brand Hover | `#B04D22` | Hover |
| Brand Active | `#8E3C18` | Active / pressed |
| Success | `#22C55E` | Positive |
| Warning | `#F59E0B` | Caution |
| Danger | `#EF4444` | Negative / failed |
| Info | `#3B82F6` | Informational (non-brand) |
| Sidebar | `#111111` | Shell background |
| Sidebar Text | `#F8F8F8` | Nav labels |
| Sidebar Hover | `#1E1E1E` | Nav hover |
| Sidebar Active | Brand Accent `#C65D2E` | Active nav item |

CSS: map to `--joborc-color-*` primitives/semantics per [`01-design-tokens.md`](./01-design-tokens.md).

**Do not** introduce `purple-*` or `signal-*` (teal) primitives in `@joborc/tokens`.

### 12.2 Brand foreground (text on orange)

| Token | Intent | Normative MVP |
|-------|--------|---------------|
| `--joborc-color-brand-fg` | Text/icons on Brand Accent / Hover / Active | `#FFFFFF` |

Primary buttons are **orange fill + white text**, matching the canonical semantic theme.

### 12.3 Status muted tints (badge backgrounds)

Derive soft badge backgrounds from status families (implementation may generate tint steps). Normative mid tones for strokes/icons:

| Family | Mid | Typical muted bg (light) |
|--------|-----|--------------------------|
| success | `#22C55E` | soft green tint |
| warning | `#F59E0B` | soft amber tint |
| danger | `#EF4444` | soft red tint |
| info | `#3B82F6` | soft blue tint |
| brand | `#C65D2E` | soft orange tint for selected/live wash |
| muted | ash borders / `#9AA0A6` | neutral chip |

### 12.4 Semantic — Light (`data-theme="light"`)

| Semantic token | Maps to | Notes |
|----------------|---------|-------|
| `--joborc-color-background-primary` | `#F6F7F4` | App canvas |
| `--joborc-color-background-secondary` | `#FAFAF8` or elevated | Secondary wells |
| `--joborc-color-surface` | `#FFFFFF` | Panels |
| `--joborc-color-surface-elevated` | `#FAFAF8` | Nested elevation |
| `--joborc-color-border-default` | `#D8D8D3` | |
| `--joborc-color-border-strong` | `#767672` | |
| `--joborc-color-text-primary` | `#111111` | |
| `--joborc-color-text-secondary` | `#5F6368` | |
| `--joborc-color-text-muted` | `#9AA0A6` | |
| `--joborc-color-brand` | `#C65D2E` | |
| `--joborc-color-brand-hover` | `#B04D22` | |
| `--joborc-color-brand-active` | `#8E3C18` | |
| `--joborc-color-brand-fg` | `#FFFFFF` | On brand |
| `--joborc-color-execution` | `#C65D2E` | Active work and moving markers |
| `--joborc-color-execution-muted` | soft orange | Running/retrying tint |
| `--joborc-color-execution-surface` | `#111111` | Stable terminal/product surface |
| `--joborc-color-execution-surface-elevated` | `#1C1C1C` | Nested execution surface |
| `--joborc-color-success` | `#22C55E` | |
| `--joborc-color-warning` | `#F59E0B` | |
| `--joborc-color-danger` | `#EF4444` | |
| `--joborc-color-info` | `#3B82F6` | |
| `--joborc-color-hover` | subtle ash wash | Row/nav hover in content |
| `--joborc-color-selected` | soft brand tint | Selection |
| `--joborc-color-focus` | brand or high-contrast ring using brand | Focus ring |
| `--joborc-color-disabled` | muted text + muted bg | Explicit disabled recipe |
| `--joborc-color-sidebar` | `#111111` | |
| `--joborc-color-sidebar-text` | `#F8F8F8` | |
| `--joborc-color-sidebar-hover` | `#1E1E1E` | |
| `--joborc-color-sidebar-active` | Brand Accent | Active item bg or indicator |

### 12.5 Semantic — Dark (`data-theme="dark"`) — independently art-directed

Components **never** hardcode these hex values; they consume the same semantic keys.

| Semantic token | Dark remap (normative MVP) | Notes |
|----------------|----------------------------|-------|
| background-primary | `#0A0A0A` | Charcoal canvas |
| background-secondary | `#0E0E0E` | Alternate chapter |
| surface | `#111111` | Content panels |
| surface-elevated | `#1E1E1E` | Nested product surface |
| border-default | `#2C2C2C` | |
| border-strong | `#444444` | |
| text-primary | `#FAFAF8` | |
| text-secondary | `#D1D5DB` | |
| text-muted | `#9AA0A6` | |
| brand / hover / active | `#C65D2E` / `#D87E50` / `#B04D22` | Orange remapped for dark mode |
| brand-fg | `#FFFFFF` | White text on orange |
| success / warning / danger / info | slightly lifted mid-tones if needed for AA | Avoid neon glow |
| sidebar | `#111111` | **May stay dark** |
| sidebar-text | `#F8F8F8` | |
| sidebar-hover | `#1E1E1E` | |
| sidebar-active | Brand Accent | Unchanged intent |
| focus | brand | Visible on charcoal |

Exact dark hex may micro-tune in contrast CI without renaming keys.

### 12.6 Semantic — High contrast (`data-theme="hc"`)

| Rule | Application |
|------|-------------|
| bg / fg | Near-max separation; stronger borders |
| borders | ≥ 2px effective; `border-strong` near max contrast |
| brand | Orange that still contrasts; brand-fg verified |
| disabled | Opacity alone insufficient — explicit muted + icon |
| focus | 3px ring; offset preserved |

**Selected MVP HC:** dark-leaning high contrast (P5 SRE primary ask) with AA+ pairs; follow-up ADR if `hc-light` required.

### 12.7 Job state colors

Aligned to [`JOBORC-P3-04`](../../03-database/04-queues-jobs-attempts-schema.md).

**Mapping rule:** domain statuses → semantic **Success / Warning / Danger / Info / Muted + Brand for running/live** — never color-only (icon + label required).

| Status | Semantic family | Non-color cue |
|--------|-----------------|---------------|
| queued | Muted / Info-neutral (ash chip) | clock / queue icon + label |
| running | **Brand** (orange family, muted tint for badges) | spinner/stroke (motion doc; reduced-motion → static) + label |
| succeeded | Success | check icon + label |
| failed | Danger | alert / x icon + label |
| retrying | Warning | retry arrows icon + label |
| cancelled | Muted | ban / dash icon + label |

Tokens:

```text
--joborc-color-job-queued / -fg
--joborc-color-job-running / -fg
--joborc-color-job-succeeded / -fg
--joborc-color-job-failed / -fg
--joborc-color-job-retrying / -fg
--joborc-color-job-cancelled / -fg
```

`running` may use brand family but **must not** rely on glow. Badge tints stay soft; primary CTAs use solid brand.

### 12.8 Contrast matrix (targets)

| Pair | Min ratio | Notes |
|------|-----------|-------|
| text-primary on background-primary | 7:1 aim / 4.5:1 must | Body text |
| text-secondary on background-primary | 4.5:1 must | |
| brand-fg on brand | 4.5:1 must | Primary button |
| brand-fg on brand-hover / brand-active | 4.5:1 must | |
| job-*-fg on job-* tint | 4.5:1 must | Badges |
| sidebar-text on sidebar | 4.5:1 must | |
| text on sidebar-active (if orange fill) | brand-fg rules | Active nav |
| border on bg | 3:1 for UI separation where required | Inputs |
| focus ring vs adjacent | 3:1 | |

Implementation CI should compute actual ratios from shipped hex; if a pair fails, adjust primitive step — **do not** invent purple workaround.

### 12.9 Chart starter (metrics lite)

| Series | Token family |
|--------|--------------|
| 1 primary | brand (use carefully; prefer for “live” series only) |
| 2 | info |
| 3 | success |
| 4 | warning |
| 5 | muted / secondary text |

Max 5 series without custom; **avoid rainbow**. No purple series in default set. No teal regression series.

### 12.10 Tailwind / shadcn

See [`01-design-tokens.md`](./01-design-tokens.md) §12.3–12.4. Colors in Tailwind/shadcn **must** reference `--joborc-color-*` variables.

---

## 13. Events

**N/A** for color package. SSE `job.*` events drive which job token applies ([`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md)).

---

## 14. Security

| Topic | Rule |
|-------|------|
| User theme | Allowlisted modes only |
| Contrast | HC supports accessibility compliance narratives for P7 |
| No color-only security state | e.g. “revoked key” needs text + icon |

---

## 15. Performance

Prefer CSS variables over JS color recalculation. Avoid large backdrop blurs / glow filters. SVG status icons stroke `currentColor` from tokens.

---

## 16. Testing

| Test | Detail |
|------|--------|
| Contrast automation | axe / custom ratio script on token pairs including brand-fg |
| Mode gallery | Visual regression light/dark/hc |
| Job badge matrix | All six statuses × three modes × icon+label |
| Lint | Ban purple/indigo hex; ban raw brand hex in UI packages; ban dark hex in components |
| Color-blind check | Spot-check deuteranopia on failed vs succeeded |
| Regression | No `signal-*` teal primitives |

---

## 17. Future Expansion

- `hc-light` sheet  
- Data viz extended palettes  
- Org accent override via semantic remap  
- Forced-colors / Windows High Contrast media queries bridge  

---

## 18. Implementation Order

1. Author primitive CSS for ash/brand/status/sidebar.  
2. Wire light semantic.  
3. Wire dark semantic (charcoal + orange preserved); verify brand-fg contrast.
4. Wire hc.  
5. Job state tokens + badge component slots.  
6. Tailwind + shadcn color bridge.  
7. Contrast CI.  
8. Lint anti-purple / anti-hardcode / anti-teal-regression.

---

## 19. Feel targets without copying IP

| Target | Borrow | Avoid |
|--------|--------|-------|
| Stripe | Calm neutrals, restrained accent | Exact Stripe blue |
| Vercel | Infra crispness | Black-only identity; Geist-as-requirement |
| Linear | Quiet surfaces | Brand violet if any |
| GitHub | Status clarity | Primer purple accents as ours |
| Notion | Hierarchy calm | Consumer pastels |
| Supabase | Console density | Exact green brand identity |

---

## 20. Persona mapping

| Persona | Color implication |
|---------|-------------------|
| P1–P3 | Light default; clear failed red; running orange signal |
| P5 SRE | HC mode; strong danger; no color-only |
| P6 CTO | Polished light demo; orange CTA on ash |
| P7 | Documented contrast + HC |

---

## 21. Review Checklist

- [ ] Full monochrome + orange primitive table
- [ ] Light/dark/hc semantic mappings; dark not hardcoded in components  
- [ ] Job state tokens map via Success/Warning/Danger/Info/Muted/Brand  
- [ ] ADR-COL-001 anti-cliché with alternatives; Ink & Signal superseded  
- [ ] Contrast targets documented (including brand-fg on orange)
- [ ] Non-color cues required (icon + label)  
- [ ] No cream/terracotta/purple/glow/teal-default  
- [ ] MOST IMPORTANT RULE stated  
- [ ] Interfaces + token API names  
- [ ] Sidebar tokens documented  
- [ ] Database N/A; Events N/A  
- [ ] Security / performance / testing / future / order  
- [ ] Checklist `- [ ]`  

---

## 22. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Ink & Signal color system frozen |
| 0.2 | 2026-09-10 | **Redesign:** Ash & Lime palette; job states → semantic families; supersedes teal |

---

## 23. Expanded status scales (optional steps)

Implementations may expand muted/fg steps for badges. Mid tones remain normative:

| Scale | Normative mid | Example muted (light) | Example fg on muted |
|-------|---------------|----------------------|---------------------|
| success | `#22C55E` | `#DCFCE7` | `#166534` |
| warning | `#F59E0B` | `#FEF3C7` | `#92400E` |
| danger | `#EF4444` | `#FEE2E2` | `#991B1B` |
| info | `#3B82F6` | `#DBEAFE` | `#1E40AF` |

CSS names: `--joborc-color-success-muted`, `--joborc-color-success-fg`, etc.

---

## 24. Contrast worked examples (targets)

| Pair | Approx intent | Must |
|------|---------------|------|
| `#111111` on `#F6F7F4` | Body | ≥7:1 aim |
| `#5F6368` on `#F6F7F4` | Secondary | ≥4.5:1 |
| `#111111` on `#C65D2E` | Button label | ≥4.5:1 |
| success-fg on success-muted | Badge text | ≥4.5:1 |
| danger-fg on danger-muted | Badge text | ≥4.5:1 |
| `#F8F8F8` on `#111111` | Sidebar text | ≥4.5:1 |
| `#F8F8F8` on `#0C0C0C` | Dark body | ≥7:1 aim |

If CI measures fail, adjust **primitive step**, not semantic key names.

---

## 25. Surface elevation vs color

Prefer:

1. `background-primary` → `surface` → `surface-elevated` steps for nested regions  
2. `border-default` / `border-strong` hairlines  
3. Only then card / dropdown / modal shadows ([`04-spacing-radius-shadow.md`](./04-spacing-radius-shadow.md))

Do not simulate elevation with heavy orange washes.

---

## 26. Disabled / skeleton / selection

| State | Color rule |
|-------|------------|
| Disabled fg | text-muted; opacity alone insufficient on HC |
| Disabled bg | background-secondary / disabled token |
| Skeleton | muted strips; no shimmer rainbow |
| Text selection | selected / soft brand tint; fg remains readable |
| Selection in tables | selected row; keep borders |

---

## 27. Links

| Mode | Default link | Hover |
|------|--------------|-------|
| Light | text-primary + underline on hover, or brand for key actions | brand-hover / underline |
| Dark | light text + underline; brand for key actions | brand |
| HC | underline always on |

Never use purple for links. Prefer not to paint every link solid orange.

---

## 28. ADR-COL-004: DLQ / dead-letter visual

| Alternative | Decision |
|-------------|----------|
| Separate neon orange DLQ color | Reject — rainbow |
| **Use failed/danger family + “DLQ” label/badge text (i18n)** | **Select** |

Token: reuse `job-failed` with additional text label; optional `info` for meta, not a new hue.

---

## 29. Marketing vs product

Product dashboard **must not** adopt marketing campaign seasonal palettes. Marketing uses the monochrome + orange subset; alternate campaign palettes require a separate ADR and must not leak into semantic defaults.

---

## 30. Color QA script (conceptual)

```text
for mode in light dark hc:
  for pair in CONTRAST_PAIRS:
    assert ratio(fg, bg) >= pair.min
for status in JOB_STATUSES:
  assert token exists job-{status} and job-{status}-fg
  assert icon + label present in badge contract
assert no primitive purple-* or signal-* in package
assert components contain zero hardcoded hex
```

---

## 31. Job state × mode matrix (explicit)

| Status | Family | Light treatment | Dark treatment | HC |
|--------|--------|-----------------|----------------|----|
| queued | Muted | ash chip + muted fg | charcoal chip + muted | strong border + label |
| running | Brand | soft orange tint + dark/brand fg | soft orange on charcoal | brand + spinner/static |
| succeeded | Success | success muted + fg | success on dark | success + check |
| failed | Danger | danger muted + fg | danger on dark | danger + alert |
| retrying | Brand execution | soft orange tint + brand fg | soft orange on charcoal | brand + retry |
| cancelled | Muted | muted chip | muted on dark | muted + ban |

### 31.1 Running vs brand CTA

Running may share brand family with primary buttons but **badges use muted tints**; primary buttons use solid brand + brand-fg. This prevents every running job looking like a CTA.

### 31.2 Focus ring vs brand button

Focus ring uses `--joborc-color-focus`. On primary button, ring offset against brand must remain visible — use offset `2px` and ring outside.

### 31.3 Forbidden palettes (explicit examples to reject in review)

| Hex / pattern | Why |
|---------------|-----|
| `#7C3AED`, `#8B5CF6`, `#6366F1` | Purple/indigo cliché |
| `#F4F1EA` system bg | Cream cliché |
| `#C2410C` terracotta brand | Cliché pairing |
| `#0D9488` / signal teal as brand | Ink & Signal regression |
| Glow + blur as state | Glow primary |
| Hardcoded brand hex in a feature file | Violates token rule |

### 31.4 Color + personas scenarios

- **P1** first enqueue success: succeeded green badge + calm toast; no confetti.  
- **P5** incident: failed danger + assertive live region; HC optional.  
- **P6** demo: light mode, orange CTA “Create API key” (i18n), ash neutrals.

---

## 32. Implementation acceptance tests (color)

| ID | Acceptance |
|----|------------|
| COL-AT-01 | No purple or `signal-*` primitive keys in `@joborc/tokens` |
| COL-AT-02 | Light default on first visit without preference |
| COL-AT-03 | Dark semantic keys ⊇ light keys |
| COL-AT-04 | HC semantic keys ⊇ light keys |
| COL-AT-05 | All six job statuses render distinct non-color cues (icon + label) |
| COL-AT-06 | Primary button brand-fg on brand ≥4.5:1 |
| COL-AT-07 | Link color ≠ purple |
| COL-AT-08 | No hardcoded hex in `packages/ui` / `apps/dashboard` features |
| COL-AT-09 | Dark mode via `data-theme` only |

### 32.1 Narrative — why orange on ash

Queues and workers are about **signals in time**: enqueued, claimed, succeeded, failed. Burnt orange on monochrome ash reads as controlled execution without teal cliché or purple AI-template noise. It remains distinguishable from success green and danger red.

---

## Appendix — Cross-references & glossary

| Term | Meaning |
|------|---------|
| Monochrome + Orange | Locked visual direction |
| Ink & Signal | **Superseded** direction (ADR-VIS-001) |
| Primitive | Raw value token |
| Semantic | Intent token (color-surface, color-brand) |
| Component token | Slot for a primitive widget |
| HC | High-contrast theme mode `data-theme=hc` |
| `@joborc/tokens` | Token package |
| `@joborc/ui` | UI package consuming tokens only |

**Citations:** Phase 0 personas `JOBORC-P0-03`; Phase 1 naming `JOBORC-P1-02`; Phase 2 dashboard `JOBORC-P2-09`; job states `JOBORC-P3-04`.

**Phase 6 block:** Do not author `docs/05-frontend/pages/*` until Wave A exit criteria are green.
