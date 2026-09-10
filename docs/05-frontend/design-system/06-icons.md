# Icons — Jobinn (Ash & Lime)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-06` |
| **Phase** | 5 — Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Supersedes** | Ink & Signal / teal / Geist icon guidance (2026-09-09 drafts) |
| **Depends on** | Token docs (`01`–`05`), [`../README.md`](../README.md), [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) (`JOBINN-P2-09`), job states schema, WCAG 2.2 AA+ |
| **Consumers** | `@jobinn/ui` Icon wrapper, `apps/dashboard` (Next.js App Router), Phase 6 screen specs |
| **Stack** | Next.js App Router · Tailwind CSS · shadcn/ui · **Lucide React** · Framer Motion · next-themes · CSS variables |
| **Quality bar** | Linear / GitHub / Stripe icon discipline — one stroke family, no emoji chrome |

---

## 1. Purpose

Define Jobinn’s **Ash & Lime** icon set policy: Lucide-only strokes, tokenized sizes, accessibility semantics, and **job-state icon mapping** so every surface in the Next.js dashboard (`JOBINN-P2-09`) and `@jobinn/ui` shares one visual grammar.

Icons are **tokens of meaning**, not decoration spam. They must:

1. Resolve through the `@jobinn/ui` **Icon** wrapper **or** approved Lucide imports — **never** ad-hoc SVG dumps in features.  
2. Use **design tokens** for size, color, and motion — never hardcoded hex; size only via the frozen 16/18/20/24 scale.  
3. Remain legible at table density and at touch targets (≥40px hosts).  
4. Never be the **only** channel for job state — always **icon + text + semantic color**.

**Documentation only** — TypeScript sketches are contracts; no implementations here.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ICON-G1 | Lucide React as sole default set with ADR | Decision frozen |
| ICON-G2 | Stroke **1.75** everywhere; sizes **16 / 18 / 20 / 24** only | Token map + lint |
| ICON-G3 | A11y rules for decorative vs meaningful | Checklist + `aria-*` contracts |
| ICON-G4 | Canonical job-state icons | Enum ↔ icon ↔ semantic color ↔ label |
| ICON-G5 | Prevent icon sprawl | Contribution gate in `@jobinn/ui` |

---

## 3. Scope

### 3.1 In scope

Icon library selection, packaging, size/stroke tokens, color inheritance, job-state and system-status icons, a11y, tree-shaking, contribution process.

### 3.2 Out of scope

- Full brand mark / wordmark (brand kit).  
- Phase 6 page compositions or marketing hero icon collages.  
- Animated Lottie brand scenes.  
- Custom illustration library (deferred).  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| ICON-R01 | **Lucide React ONLY** for product UI icons; custom SVGs only via ADR | P0 |
| ICON-R02 | Stroke width **1.75** via token — never ad-hoc `strokeWidth` in features | P0 |
| ICON-R03 | Sizes **16, 18, 20, 24** only — tokenized; no other px sizes | P0 |
| ICON-R04 | Resolve via `@jobinn/ui` Icon wrapper or **approved** Lucide imports | P0 |
| ICON-R05 | No ad-hoc SVG dumps in `apps/dashboard` features | P0 |
| ICON-R06 | Decorative icons `aria-hidden`; meaningful icons have accessible names | P0 |
| ICON-R07 | Job states: **icon + text + semantic color** (never color-only) | P0 |
| ICON-R08 | Bundle: per-icon imports / tree-shake; no full-set barrel in app routes | P0 |
| ICON-R09 | Touch-adjacent icon buttons meet ≥40px targets (`08-responsive-rules.md`) | P0 |

---

## 5. Decision — Icon set (ADR-P5-ICON-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Lucide React** | Huge set; MIT; stroke-consistent; tree-shake; familiar | Generic if unconstrained | **Select** |
| B. Phosphor | Weight variants | Weight sprawl | Reject default |
| C. Custom Jobinn set | Perfect brand | High cost | Reject MVP; additive brand marks only |
| D. Heroicons | Tailwind-native | Fill/outline bifurcation | Reject |
| E. Remix / Tabler | Fine | Weaker DX vs Lucide for our stack | Reject |

**Selected: Lucide React** as the **sole default** for product UI icons.

### 5.1 Rationale

Ash & Lime favors **thin, consistent stroke icons** on monochrome ash surfaces with lime reserved for brand/active chrome — not filled glyph systems. Lucide maps cleanly to a single stroke (**1.75**) and the four size tokens.

### 5.2 Import policy (ADR-P5-ICON-002)

| Path | Allowed? |
|------|----------|
| `import { Icon, JobStateIcon } from '@jobinn/ui'` | **Preferred** |
| Named icons from `@jobinn/ui` allowlist registry | **Preferred** |
| Direct `lucide-react` imports **inside** `packages/ui` icon layer | Yes |
| Direct `lucide-react` in features when on the **approved allowlist** and using tokenized size/stroke helpers | Allowed with review |
| Inline SVG / copied path dumps in features | **Forbidden** |
| Mixing other icon sets | **Forbidden** |

ESLint should prefer `@jobinn/ui` and ban unrestricted Lucide outside approved paths.

### 5.3 Custom exceptions

| Allowed custom | Rule |
|----------------|------|
| Jobinn wordmark / logomark | `packages/ui/assets/brand/` — not Lucide |
| Rare domain glyph missing in Lucide | ADR + design review; stroke **1.75** |
| Third-party brand marks (GitHub OAuth) | Official SVGs; isolated |

**Forbidden:** Mixing Phosphor weights; emoji status; filled Lucide variants as primary status (use Badge + outline icon).

---

## 6. Architecture — packaging in `@jobinn/ui`

```text
packages/ui/
├── src/
│   ├── icons/
│   │   ├── registry.ts          # allowlisted Lucide re-exports
│   │   ├── JobStateIcon.tsx     # status → icon map
│   │   ├── Icon.tsx             # size/stroke/color token wrapper
│   │   └── index.ts             # public named exports
│   └── tokens/
│       └── icon.css             # --jobinn-icon-size-*, --jobinn-icon-stroke
```

### 6.1 Wrapper contract (sketch)

```ts
/** @jobinn/ui — documentation contract only */
export type IconSizeToken = 16 | 18 | 20 | 24;

export interface IconProps {
  name: JobinnIconName;
  size?: IconSizeToken;          // default 16 or 20 by context
  /** Fixed product stroke — always 1.75 via token */
  color?: 'inherit' | 'fg' | 'fg-muted' | 'accent' | 'danger' | 'warning' | 'success' | 'info';
  decorative?: boolean;          // default true when beside visible text
  label?: string;                // required when decorative=false
  className?: string;            // layout only
}
```

**Normative:** `strokeWidth` resolves to `--jobinn-icon-stroke: 1.75`. Features must not pass other stroke values.

### 6.2 Dependency graph

```mermaid
flowchart LR
  Lucide[lucide-react]
  Registry[icons/registry]
  Icon[Icon wrapper]
  JobIcon[JobStateIcon]
  Dash[apps/dashboard]
  Tokens[Design tokens]

  Lucide --> Registry
  Tokens --> Icon
  Registry --> Icon
  Icon --> JobIcon
  Icon --> Dash
  JobIcon --> Dash
```

---

## 7. Size scale (tokenized — frozen)

| Token | CSS variable | px | Typical use |
|-------|--------------|-----|-------------|
| `16` | `--jobinn-icon-size-16` | 16 | Dense table inline, badges, compact chrome |
| `18` | `--jobinn-icon-size-18` | 18 | Default inline with body text |
| `20` | `--jobinn-icon-size-20` | 20 | Buttons, inputs, nav items, topbar |
| `24` | `--jobinn-icon-size-24` | 24 | Empty states, page headers, marketing accents |

**No other sizes** (no 12, 14, 22, 28, 32 for product Lucide icons). Brand marks may use separate brand tokens.

| Context | Size |
|---------|------|
| Table cell / badge | 16 |
| Body inline | 18 |
| Button / SideNav / TopBar | 20 |
| EmptyState / section hero icon | 24 |

---

## 8. Stroke policy

| Token | Value | Intent |
|-------|-------|--------|
| `--jobinn-icon-stroke` | **1.75** | Sole product UI stroke |

**Rules:**

1. One stroke for all densities — compact changes **size**, not stroke.  
2. Do not set Lucide `strokeWidth={1.5}` / `2` ad hoc.  
3. Icons inherit `currentColor` unless semantic `color` prop is set.  
4. Hover/active color via parent control tokens — not icon-local hex.  
5. Lime `#D9FF3F` appears on icons only through semantic `--accent` / on-accent contexts (e.g. dark sidebar active), never as random fills.

**Anti-patterns:** Drop shadows on icons, neon glow filters, pill-shaped icon wells for every nav item, purple gradients behind glyphs.

---

## 9. Color and semantic coupling

| Meaning | Color token family | Notes |
|---------|-------------------|-------|
| Neutral / chrome | `--fg`, `--fg-muted` | Default on ash surfaces |
| Accent / interactive | `--accent` (lime family) | Sparingly; interactive hosts |
| Success | `--success` | `succeeded` |
| Warning | `--warning` | `retrying`, degraded |
| Danger | `--danger` | `failed`, destructive |
| Info | `--info` | Informational banners |

**Never** encode job state with color alone — pair with icon **and** visible text (`JobStatusBadge`). HC theme remaps tokens; icons follow `currentColor`.

---

## 10. Accessibility

### 10.1 Decorative vs meaningful

| Case | `decorative` | Accessible name |
|------|--------------|-----------------|
| Icon beside visible text (“Retry”) | `true` → `aria-hidden` | Name from text |
| Icon-only `IconButton` | `false` | `label` required |
| Status in badge with visible label | `true` | Badge text conveys state |
| Status icon alone in compact column | Prefer visible abbreviated text | Never color-only |
| Spinner | `role="status"` on container + live text | See Spinner |

### 10.2 Focus

Icons are not focusable. Interactive hosts own focus rings from theme/a11y tokens.

### 10.3 Motion

Spinning icons respect `prefers-reduced-motion` ([`05-motion.md`](./05-motion.md)) — static glyph when reduced.

---

## 11. Job-state icons (canonical)

Aligned to: `queued`, `running`, `succeeded`, `failed`, `retrying`, `cancelled` (+ DLQ as failed park UX).

| Job state | Lucide name | Semantic color | Visible label |
|-----------|-------------|----------------|---------------|
| `queued` | `CircleDashed` | muted / info | Queued |
| `running` | `LoaderCircle` (detail) or `CirclePlay` (lists) | accent / info | Running |
| `succeeded` | `CircleCheck` | success | Succeeded |
| `failed` | `CircleX` | danger | Failed |
| `retrying` | `RotateCw` | warning | Retrying |
| `cancelled` | `Ban` | muted | Cancelled |
| DLQ facet | `Inbox` or `Archive` | danger | Dead letter |

```ts
export type JobStatus =
  | 'queued' | 'running' | 'succeeded'
  | 'failed' | 'retrying' | 'cancelled';

export interface JobStateIconProps {
  status: JobStatus;
  deadLetter?: boolean;
  size?: IconSizeToken; // 16 | 18 | 20 | 24
  decorative?: boolean;
}
```

### 11.1 Decision — Animation for `running` (ADR-P5-ICON-003)

| Option | Verdict |
|--------|---------|
| Continuous spin in large tables | Reject as default (noise) |
| **Static `CirclePlay` in lists/tables** | **Select** |
| Spin only in detail header / single-row focus | Allow when motion permitted |
| Opacity pulse as sole signal | Reject |

---

## 12. System / nav icon vocabulary (non-exhaustive)

| Domain | Examples |
|--------|----------|
| Nav | `LayoutDashboard`, `ListTodo`, `Layers`, `Server`, `Activity`, `CalendarClock`, `Settings`, `KeyRound`, `CreditCard`, `ScrollText` |
| Actions | `Search`, `Filter`, `Copy`, `Trash2`, `Pencil`, `Plus`, `Ellipsis`, `ChevronRight`, `ExternalLink` |
| Feedback | `Info`, `AlertTriangle`, `Check`, `X`, `WifiOff` |
| Command | `Command`, `CornerDownLeft`, `ArrowUp`, `ArrowDown` |

All pass through the allowlist. New Lucide icon = PR to registry + visual review.

---

## 13. Contribution rules

1. Prefer an existing allowlisted icon.  
2. New icons need: use case, size contexts (from 16/18/20/24), a11y note, Storybook.  
3. Do not recolor third-party logos with lime fills illegally.  
4. Job-state map changes require schema citation + a11y review.  
5. No page-level one-off SVG in features.  

---

## 14. Testing

| Layer | Expectation |
|-------|-------------|
| Unit | `JobStateIcon` maps every `JobStatus` |
| A11y | Icon-only buttons fail lint without `label` |
| Bundle | No full Lucide in route bundles |
| Visual | Sizes 16–24 on light / dark / hc; greyscale distinguishability |

---

## 15. Future expansion

- Duotone brand icons for marketing (separate package).  
- Customer-uploadable workflow node icons (sandbox + size caps).  
- Icon search in Command Palette using registry metadata.  

---

## 16. Icon registry governance

### 16.1 Allowlist shape

```ts
export type IconSizeToken = 16 | 18 | 20 | 24;

export type JobinnIconName =
  | 'CircleDashed' | 'CirclePlay' | 'CircleCheck' | 'CircleX'
  | 'RotateCw' | 'Ban' | 'Inbox' | 'Archive' | 'LoaderCircle'
  | 'LayoutDashboard' | 'ListTodo' | 'Layers' | 'Server'
  | 'Activity' | 'CalendarClock' | 'Settings' | 'KeyRound'
  | 'Search' | 'Filter' | 'Copy' | 'Trash2' | 'Pencil' | 'Plus'
  | 'Ellipsis' | 'ChevronRight' | 'ChevronDown' | 'ExternalLink'
  | 'Info' | 'AlertTriangle' | 'Check' | 'X' | 'WifiOff'
  | 'Command' | 'Menu' | 'PanelLeft' | 'User' | 'Bell'
  | 'FileJson' | 'Terminal';

export interface IconRegistryEntry {
  name: JobinnIconName;
  lucideExport: string;
  category: 'nav' | 'action' | 'status' | 'feedback' | 'brand';
  defaultDecorative: boolean;
  notes?: string;
}
```

### 16.2 Lint & CI

| Gate | Rule |
|------|------|
| ESLint | Restrict raw SVG dumps; prefer `@jobinn/ui` Icon |
| Stroke | Fail if Lucide `strokeWidth` ≠ 1.75 outside token wrapper |
| Size | Fail if size not in `{16,18,20,24}` |
| Storybook | Every registry icon at all four sizes × light/dark/hc |
| Visual | Job-state row for all six statuses + DLQ |

### 16.3 Naming collisions

Prefer circled variants for **status** (`CircleCheck`); plain marks for inline button confirmations (`Check`). Document aliases in registry `notes`.

### 16.4 RTL

Directional icons (`ChevronRight`, `Arrow*`) flip under `dir="rtl"`. Status icons and brand marks **do not** mirror.

---

## 17. Job-state UX matrix

| Status | Table column | Detail header | Live announce (detail) |
|--------|--------------|---------------|------------------------|
| queued | Badge + icon + text | Full badge | Optional on land |
| running | Static play + text | Progress + badge | “Job status running” |
| succeeded | Check + text | Success badge | “Job succeeded” |
| failed | X + text | Danger + error code | “Job failed” |
| retrying | Rotate + text | Warning + next run | “Job retrying” |
| cancelled | Ban + muted | Muted badge | “Job cancelled” |
| DLQ | Inbox + Failed | Failed + Dead letter | Include “dead letter” |

**Never** replace the text column with an icon-only cell in the primary jobs table.

### 17.1 Queue & worker metaphors

| Concept | Icon | Notes |
|---------|------|-------|
| Queue depth | `Layers` | Pair with numeric text |
| DLQ | `Inbox` | Not a separate job status enum |
| Worker | `Server` | Presence text required |
| Schedule | `CalendarClock` | |
| Metrics | `Activity` | Not sparkline-as-icon-only |

---

## 18. Performance & packaging

1. Named exports only — no `import * as Icons`.  
2. MVP may static-import the allowlist (~40 icons).  
3. Do not ship entire Lucide in the dashboard client bundle.  
4. SSR-safe; animation class after mount when motion allowed.  
5. SVG `currentColor` inheritance.  

### 18.1 Decision — Inline SVG vs icon font (ADR-P5-ICON-004)

| Option | Verdict |
|--------|---------|
| Icon font | Reject |
| **SVG components** | **Select** |
| SVG sprite sheet | Reject MVP |

---

## 19. Security & trust UI

External links: `ExternalLink` **and** visible “Opens in new tab” when untrusted. Copy/secret flows use `KeyRound` / `Copy` with ConfirmDialog. Malicious strings never become icon names — closed union at UI boundary.

---

## 20. Persona notes

Staff/SRE: legible at **16** in compact tables. First-run empty states: **24** with clear labels. No persona-specific icon sets.

---

## 21. Implementation order

1. Token CSS: sizes 16/18/20/24 + stroke 1.75.  
2. `Icon` wrapper + lint rules.  
3. Allowlist registry.  
4. `JobStateIcon` + Storybook.  
5. RTL mirror tests.  
6. Migrate draft feature icons.  
7. Bundle budget CI.  

---

## 22. Review Checklist

- [ ] Lucide React ONLY selected with ADR  
- [ ] Stroke **1.75** frozen  
- [ ] Sizes **16 / 18 / 20 / 24** only  
- [ ] `@jobinn/ui` Icon wrapper or approved Lucide imports  
- [ ] No ad-hoc SVG dumps  
- [ ] Decorative vs meaningful rules  
- [ ] Job states: icon + text + semantic color  
- [ ] Static play in tables; spin only on detail  
- [ ] Tree-shaking / allowlist gate  
- [ ] Reduced-motion for spinners  
- [ ] Ash & Lime supersedes Ink & Signal / teal / Geist  
- [ ] P2-09 / WCAG 2.2 AA+ cited  

---

## 23. Related documents

- [`05-motion.md`](./05-motion.md)  
- [`07-theme-rules.md`](./07-theme-rules.md)  
- [`08-responsive-rules.md`](./08-responsive-rules.md)  
- [`09-accessibility-rules.md`](./09-accessibility-rules.md)  
- [`../components/01-primitives.md`](../components/01-primitives.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md)  

---

## 24. Appendix — Icon QA script

1. Storybook gallery on light, dark, hc — sizes 16–24.  
2. Greyscale filter: every job status still distinguishable.  
3. Tab to IconButton: SR speaks `label`.  
4. Decorative icons `aria-hidden`.  
5. Reduced-motion: spinner static.  
6. Attempt SVG dump in feature: review/lint fails.  
7. RTL: chevrons flip; `CircleCheck` does not.  
8. Bundle analyzer: no unused Lucide outside allowlist.  

---

## 25. Appendix — Support / empty / brand

| Situation | Icon | Tone |
|-----------|------|------|
| Network offline | `WifiOff` | warning/danger |
| Validation | `AlertTriangle` | warning |
| Info tip | `Info` | info |
| Success toast | `Check` | success |
| Close | `X` | neutral |

EmptyState: size **24**, no animation on empty icons. Brand monomark: `BrandMark` under assets — not Lucide union; never replace job-state icons.

---

## 26. Decision log

| ADR | Selection |
|-----|-----------|
| ICON-001 | Lucide React default set |
| ICON-002 | Icon wrapper or approved Lucide imports; no SVG dumps |
| ICON-003 | Static play in tables; spin only on detail |
| ICON-004 | SVG components, not icon fonts |

---

## 27. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Ink & Signal Lucide draft |
| 1.0 | 2026-09-10 | **Ash & Lime** — stroke 1.75; sizes 16/18/20/24; supersedes teal/Geist |
