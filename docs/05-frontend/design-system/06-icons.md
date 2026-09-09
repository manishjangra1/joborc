# P5-06 — Icon System

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-06` |
| **Phase** | 5 — Design System |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | Token docs (`01`–`05` when present), [`../README.md`](../README.md), [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) (`JOBINN-P2-09`), [`../../03-database/04-queues-jobs-attempts-schema.md`](../../03-database/04-queues-jobs-attempts-schema.md) job states, WCAG 2.2 AA+ |
| **Consumers** | `@jobinn/ui` icon wrappers, `apps/dashboard` (Next.js App Router), Phase 6 screen specs |
| **Quality bar** | Linear / GitHub / Stripe icon discipline — one stroke family, no emoji chrome |

---

## 1. Purpose

Define Jobinn’s **icon set policy**, sizing scale, stroke rules, accessibility semantics (decorative vs meaningful), and **job-state icon mapping** so every surface in the Next.js dashboard (`JOBINN-P2-09`) and `@jobinn/ui` shares one visual grammar.

Icons are **tokens of meaning**, not decoration spam. They must:

1. Resolve only through `@jobinn/ui` (never ad-hoc SVG dumps in features).
2. Use **design tokens** for size, color, and motion — never hardcoded `px`/`#hex` in product code.
3. Remain legible at compact density (data tables) and at touch targets (collapsed mobile shell).
4. Never be the **only** channel for job state (see `09-accessibility-rules.md`).

**Documentation only** — TypeScript interface sketches are contracts for Phase 12; no implementations here.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ICON-G1 | Pick one primary icon set with ADR | Decision frozen; alternatives recorded |
| ICON-G2 | One size + stroke scale for UI density modes | Comfortable + compact map to tokens |
| ICON-G3 | A11y rules for decorative vs meaningful | Checklist + `aria-*` contracts |
| ICON-G4 | Canonical job-state icons | Enum ↔ icon ↔ semantic token mapped |
| ICON-G5 | Prevent icon sprawl | Contribution gate in `@jobinn/ui` |

---

## 3. Scope

### 3.1 In scope

Icon library selection, packaging in `@jobinn/ui`, size/stroke tokens, color inheritance, job-state and system-status icons, a11y, tree-shaking rules, contribution process.

### 3.2 Out of scope

- Full brand mark / wordmark (product brand kit).
- Phase 6 page compositions or marketing hero icon collages.
- Animated Lottie brand scenes.
- Custom illustration library (deferred Growth).

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| ICON-R01 | Single default set for product UI; custom SVGs only via ADR | P0 |
| ICON-R02 | Sizes from tokens (`--icon-size-*`); no magic numbers in features | P0 |
| ICON-R03 | Stroke weight consistent within a density mode | P0 |
| ICON-R04 | Decorative icons `aria-hidden`; meaningful icons have accessible names | P0 |
| ICON-R05 | Job states use semantic color tokens + icon + text/label | P0 |
| ICON-R06 | Icons ship from `@jobinn/ui`; dashboard imports named wrappers | P0 |
| ICON-R07 | Bundle: per-icon imports / tree-shake; no full-set barrel in app routes | P0 |
| ICON-R08 | Touch-adjacent icon buttons meet target rules (`08-responsive-rules.md`) | P0 |

---

## 5. Decision — Icon set (ADR-P5-ICON-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Lucide** | Huge set; MIT; React package mature; stroke-consistent; familiar to Linear/Vercel-adjacent teams; tree-shake friendly | Generic look if unconstrained; some duplicates vs Phosphor | **Select** |
| **B. Phosphor** | Weight variants (thin→fill); polished | Weight sprawl risks inconsistent UI; slightly less “ops dashboard” default in our hiring pool | Reject default |
| **C. Custom Jobinn set** | Perfect brand | High cost; slow MVP; maintenance forever | Reject MVP; allow **additive** custom for brand-only marks |
| **D. Heroicons** | Tailwind-native | Smaller set; fill/outline bifurcation fights one-stroke policy | Reject |
| **E. Remix Icon / Tabler** | Fine | Weaker React DX story vs Lucide for our stack | Reject |

**Selected: Lucide** as the **sole default** for product UI icons in `@jobinn/ui`.

### 5.1 Rationale

Jobinn’s feel targets (Stripe Dashboard discipline, Linear clarity, GitHub density, Vercel restraint, Raycast command speed) all favor **thin, consistent stroke icons** over filled glyph systems. Lucide gives:

- One stroke language that matches cool ink/slate + electric teal accents without competing chrome.
- Predictable `size` + `strokeWidth` props mappable to tokens.
- Fast contribution: most ops metaphors already exist (`CirclePlay`, `CircleCheck`, `CircleX`, `RotateCw`, `Ban`, `Inbox`, `Server`, `KeyRound`, `Activity`).

### 5.2 Custom exceptions

| Allowed custom | Rule |
|----------------|------|
| Jobinn wordmark / logomark | Brand assets in `packages/ui/assets/brand/` — not Lucide |
| Rare domain glyph missing in Lucide | ADR + design review; SVG must match stroke tokens |
| Third-party brand marks (GitHub OAuth) | Official brand SVGs; isolated; not recolored illegally |

**Forbidden:** Mixing Phosphor weights “because it looks nicer here.” Mixing emoji. Using Lucide **filled** variants as primary status (use semantic Badge + outline icon).

---

## 6. Architecture — packaging in `@jobinn/ui`

```text
packages/ui/
├── src/
│   ├── icons/
│   │   ├── registry.ts          # allowlisted Lucide re-exports
│   │   ├── JobStateIcon.tsx     # status → icon map
│   │   ├── Icon.tsx             # size/stroke/color token wrapper
│   │   └── index.ts             # public named exports only
│   └── tokens/
│       └── icon.css             # --icon-size-*, --icon-stroke-*
```

**Rule:** Feature code in `apps/dashboard` imports `Icon`, `JobStateIcon`, or named icons from `@jobinn/ui` — **never** `lucide-react` directly. Direct Lucide imports fracture stroke/size policy and bypass a11y defaults.

### 6.1 Wrapper contract (sketch)

```ts
/** @jobinn/ui — documentation contract only */
export type IconSizeToken = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface IconProps {
  /** Allowlisted Lucide name or custom registry key */
  name: JobinnIconName;
  size?: IconSizeToken;          // maps to --icon-size-*
  /** Override; default from density + size token */
  stroke?: 'regular' | 'emphasis'; // --icon-stroke-*
  /** Semantic or fg token; default currentColor */
  color?: 'inherit' | 'fg' | 'fg-muted' | 'accent' | 'danger' | 'warning' | 'success' | 'info';
  /** Decorative (default true when beside visible text) */
  decorative?: boolean;
  /** Required when decorative=false */
  label?: string;
  className?: string;            // layout only; no color utilities that bypass tokens
}
```

### 6.2 Dependency graph

```mermaid
flowchart LR
  Lucide[lucide-react allowlist]
  Registry[icons/registry]
  Icon[Icon wrapper]
  JobIcon[JobStateIcon]
  Dash[apps/dashboard features]
  Tokens[Design tokens]

  Lucide --> Registry
  Tokens --> Icon
  Registry --> Icon
  Icon --> JobIcon
  Icon --> Dash
  JobIcon --> Dash
```

---

## 7. Size scale (tokenized)

| Token | CSS variable (normative name) | Typical use |
|-------|-------------------------------|-------------|
| `xs` | `--icon-size-xs` | Dense table inline, badges |
| `sm` | `--icon-size-sm` | Default inline with body text |
| `md` | `--icon-size-md` | Buttons, inputs leading icons |
| `lg` | `--icon-size-lg` | Empty states, page headers |
| `xl` | `--icon-size-xl` | Rare spotlight (settings empty) |

**Density mapping:**

| Density | Default inline | Table row action | Nav item |
|---------|----------------|------------------|----------|
| Comfortable | `sm` | `sm` | `md` |
| Compact | `xs` | `xs` | `sm` |

Exact pixel values live in token docs — **never** hardcode in components beyond mapping tables in `@jobinn/ui`.

---

## 8. Stroke policy

| Token | Intent |
|-------|--------|
| `--icon-stroke-regular` | Default product UI |
| `--icon-stroke-emphasis` | Rare; focus on primary CTA icon only if contrast needs it |

**Rules:**

1. One stroke token per density mode globally (comfortable → regular; compact may use slightly thinner token if defined — not a second icon set).
2. Do not set Lucide `strokeWidth={1.5}` ad hoc in features.
3. Icons inherit `currentColor` unless `color` semantic prop is set.
4. Hover/active color changes via **parent control tokens** (`--fg`, `--accent`), not icon-local hex.

**Anti-patterns:** Drop shadows on icons, neon glow on teal accent icons, pill-shaped icon wells for every nav item, purple gradients behind glyphs.

---

## 9. Color and semantic coupling

Icons expressing state **must** use semantic tokens:

| Meaning | Color token family | Notes |
|---------|-------------------|-------|
| Neutral / chrome | `--fg`, `--fg-muted` | Default |
| Accent / interactive | `--accent` (electric teal) | Links, focus-adjacent |
| Success | `--success` | `succeeded` |
| Warning | `--warning` | `retrying`, degraded |
| Danger | `--danger` | `failed`, destructive |
| Info | `--info` | Informational banners |

**Never** encode job state with color alone — pair with icon **and** text (`JobStatusBadge`). High-contrast theme remaps these tokens; icons automatically follow.

---

## 10. Accessibility

### 10.1 Decorative vs meaningful

| Case | `decorative` | Accessible name |
|------|--------------|-----------------|
| Icon beside visible text (“Retry”) | `true` → `aria-hidden` | Name from text |
| Icon-only `IconButton` | `false` | `label` required (“Retry job”) |
| Status in badge with visible label | `true` | Badge text conveys state |
| Status icon alone in compact column | `false` **or** provide `sr-only` text / `title` via cell `aria-label` | Prefer visible label |
| Spinner | Prefer `role="status"` on container + live text | See Spinner primitive |

### 10.2 Focus

Icons themselves are not focusable. Interactive hosts (`IconButton`, `Button`, links) own focus rings from `--focus-ring-*` tokens (`09-accessibility-rules.md`).

### 10.3 Motion

If an icon spins (loading), respect `prefers-reduced-motion` via motion tokens — swap to static “loading” glyph or pause animation.

---

## 11. Job-state icons (canonical)

Aligned to schema states: `queued`, `running`, `succeeded`, `failed`, `retrying`, `cancelled` (+ DLQ as failed park UX).

| Job state | Lucide (allowlist name) | Semantic color | Visible label (required) |
|-----------|-------------------------|----------------|--------------------------|
| `queued` | `CircleDashed` | `--fg-muted` / `--info` | Queued |
| `running` | `LoaderCircle` (anim) or `CirclePlay` | `--accent` / `--info` | Running |
| `succeeded` | `CircleCheck` | `--success` | Succeeded |
| `failed` | `CircleX` | `--danger` | Failed |
| `retrying` | `RotateCw` | `--warning` | Retrying |
| `cancelled` | `Ban` | `--fg-muted` | Cancelled |
| DLQ / dead-lettered (UX facet of failed) | `Inbox` or `Archive` | `--danger` | Dead letter |

```ts
export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export interface JobStateIconProps {
  status: JobStatus;
  /** When true, include DLQ glyph overlay/facet */
  deadLetter?: boolean;
  size?: IconSizeToken;
  decorative?: boolean;
}
```

**Decision ADR-P5-ICON-002 — Animation for `running`:**

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Continuous spin | Clear “in flight” | Noise in large tables; motion sensitivity | Allow **only** in detail header / single-row focus; tables use static `CirclePlay` |
| Static play glyph | Calm tables | Slightly less “live” | **Select for lists/tables** |
| Pulse opacity | Softer | Easy to miss; color-only risk | Reject as sole signal |

---

## 12. System / nav icon vocabulary (non-exhaustive)

| Domain | Examples (Lucide names) |
|--------|-------------------------|
| Nav | `LayoutDashboard`, `ListTodo`, `Layers`, `Server`, `Activity`, `CalendarClock`, `Settings`, `KeyRound`, `CreditCard`, `ScrollText` |
| Actions | `Search`, `Filter`, `Copy`, `Trash2`, `Pencil`, `Plus`, `Ellipsis`, `ChevronRight`, `ExternalLink` |
| Feedback | `Info`, `AlertTriangle`, `Check`, `X`, `WifiOff` |
| Command palette | `Command`, `CornerDownLeft`, `ArrowUp`, `ArrowDown` |

All must pass through the allowlist registry. Adding a new Lucide icon = PR to `@jobinn/ui` registry + visual review.

---

## 13. Contribution rules

1. Prefer an existing allowlisted icon before proposing a new Lucide import.
2. New icons need: use case, size contexts, a11y note, screenshot in Storybook (Phase 12).
3. Do not fork paths or recolor third-party logos with teal fills.
4. Job-state map changes require schema citation + a11y review (color-not-only).
5. No page-level one-off SVG in `apps/dashboard/features/**`.

---

## 14. Testing (documentation expectations)

| Layer | Expectation |
|-------|-------------|
| Unit | `JobStateIcon` maps every `JobStatus` |
| A11y | Icon-only buttons fail lint without `label` |
| Bundle | Route import cost regression budget (no full Lucide) |
| Visual | Comfortable vs compact size snapshots |

---

## 15. Future expansion

- Duotone brand icons for marketing site (separate package).
- Customer-uploadable workflow node icons (sandbox + size caps).
- Icon search inside Command Palette (Raycast feel) using registry metadata.

---

## 16. Icon registry governance (deep)

### 16.1 Allowlist shape

```ts
/** Documentation contract */
export type JobinnIconName =
  | 'CircleDashed' | 'CirclePlay' | 'CircleCheck' | 'CircleX'
  | 'RotateCw' | 'Ban' | 'Inbox' | 'Archive' | 'LoaderCircle'
  | 'LayoutDashboard' | 'ListTodo' | 'Layers' | 'Server'
  | 'Activity' | 'CalendarClock' | 'Settings' | 'KeyRound'
  | 'CreditCard' | 'ScrollText' | 'Search' | 'Filter' | 'Copy'
  | 'Trash2' | 'Pencil' | 'Plus' | 'Ellipsis' | 'ChevronRight'
  | 'ChevronDown' | 'ExternalLink' | 'Info' | 'AlertTriangle'
  | 'Check' | 'X' | 'WifiOff' | 'Command' | 'CornerDownLeft'
  | 'ArrowUp' | 'ArrowDown' | 'Menu' | 'PanelLeft' | 'User'
  | 'Building2' | 'Bell' | 'FileJson' | 'Terminal'
  | (string & {}); // only via ADR — prefer union growth PRs

export interface IconRegistryEntry {
  name: JobinnIconName;
  lucideExport: string;
  category: 'nav' | 'action' | 'status' | 'feedback' | 'brand';
  defaultDecorative: boolean;
  notes?: string;
}
```

### 16.2 Lint & CI expectations

| Gate | Rule |
|------|------|
| ESLint | `no-restricted-imports`: ban `lucide-react` outside `packages/ui/src/icons` |
| Bundle | Fail if a route imports > N distinct icons without code-split justification |
| Storybook | Every registry icon renders at `xs`–`lg` on light/dark/HC |
| Visual | Job-state row snapshot for all six statuses + DLQ |

### 16.3 Naming collisions

Lucide sometimes offers near-duplicates (`Check` vs `CircleCheck`). Jobinn policy: **prefer circled variants for status**, plain marks for inline confirmations inside buttons. Document the chosen alias in the registry `notes` field so Phase 6 authors do not freestyle.

### 16.4 RTL and mirroring

Directional icons (`ChevronRight`, `Arrow*`) must flip under `dir="rtl"` via logical CSS or Lucide’s mirror guidance. Status icons and brand marks **do not** mirror. Nav collapse chevrons follow writing mode.

---

## 17. Job-state UX matrix (expanded)

| Status | Table column | Detail header | Toast? | Live announce (detail) |
|--------|--------------|---------------|--------|------------------------|
| queued | Badge short + icon | Full badge | No | Optional once on land |
| running | Static play + text | Indeterminate progress + badge | No | “Job status running” |
| succeeded | Check + text | Success badge | Only if user-initiated | “Job succeeded” |
| failed | X + text | Danger badge + error code | User retry paths | “Job failed” |
| retrying | Rotate + text | Warning badge + next run hint | No | “Job retrying” |
| cancelled | Ban + muted | Muted badge | User cancel confirm | “Job cancelled” |
| DLQ facet | Inbox + Failed | Failed + Dead letter label | No | Include “dead letter” |

**Never** replace the text column with an icon-only cell in the primary jobs table. Compact density may use `labelStyle="short"` on `JobStatusBadge` but glyphs alone are insufficient under WCAG 1.4.1.

### 17.1 Attempt-level icons

Attempts reuse the same status vocabulary at smaller size (`xs` compact / `sm` comfortable). Attempt failure reason remains text; icon is decorative beside the reason code.

### 17.2 Queue & worker metaphors

| Concept | Icon | Notes |
|---------|------|-------|
| Queue depth | `Layers` | Pair with numeric text |
| DLQ | `Inbox` | Not a separate job status enum |
| Worker online | `Server` + success tone | Presence text required |
| Worker stale | `Server` + warning | “Last seen” text |
| Schedule | `CalendarClock` | |
| Metrics | `Activity` | Avoid sparkline-as-icon-only |

---

## 18. Performance & packaging details

1. **Named exports only** from `@jobinn/ui/icons` — no `import * as Icons`.  
2. Registry maps name → lazy or static component; MVP may static-import the allowlist (~40 icons) which is acceptable vs full Lucide.  
3. Do not ship Lucide’s entire set in the dashboard client bundle.  
4. SSR: icons must render on server without `window`; animation class applied after mount only when motion allowed.  
5. SVG `currentColor` inheritance avoids extra CSS variables per instance; semantic `color` prop sets class mapped to token.

### 18.1 Decision ADR-P5-ICON-003 — Inline SVG vs icon font

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Icon font | Cacheable | Ligature a11y footguns; styling fights | Reject |
| **SVG components** | A11y, tree-shake, tokens | Slightly larger module graph | **Select** |
| SVG sprite sheet | HTTP cache | Harder per-icon code split; color tricks | Reject MVP |

---

## 19. Security & trust UI

Icons must not be used to spoof system dialogs. External link actions always include `ExternalLink` **and** visible “Opens in new tab” affordance for untrusted destinations. Copy/secret reveals use `KeyRound` / `Copy` with ConfirmDialog — not playful icons that trivialize revoke.

Malicious payload strings never become icon names; `JobinnIconName` is a closed union validated at the UI boundary.

---

## 20. Relationship to personas

Staff engineers and SREs live in compact tables — icons must remain legible at `xs`. Indie hackers and startup eng on first-run tours need larger empty-state icons (`lg`) with clear labels. Do not invent persona-specific icon sets; density + size tokens suffice.

---

## 21. Implementation order (Phase 12)

1. Token CSS for icon size/stroke.
2. `Icon` wrapper + lint rule: ban direct `lucide-react` in dashboard.
3. Allowlist registry (nav + actions + job states).
4. `JobStateIcon` + Storybook.
5. RTL mirror tests for directional icons.
6. Migrate any draft feature icons.
7. Bundle budget CI for icon graph.

---

## 22. Review Checklist

- [x] Lucide selected with ADR alternatives recorded
- [x] Direct `lucide-react` imports forbidden in `apps/dashboard` (documented)
- [x] Size and stroke maps reference tokens only
- [x] Decorative vs meaningful rules explicit
- [x] Job states cover queued/running/succeeded/failed/retrying/cancelled + DLQ facet
- [x] Color-not-only paired with labels
- [x] `@jobinn/ui` packaging path defined
- [x] Tree-shaking / allowlist contribution gate defined
- [x] Reduced-motion noted for spinners
- [x] No Phase 6 page compositions included
- [x] P2-09 / WCAG 2.2 AA+ cited
- [x] Cool ink/slate + teal direction respected (no purple/glow/pill-spam)

---

- [x] RTL mirroring rules for directional icons
- [x] Registry governance + lint ban documented
- [x] Attempt-level and queue/worker metaphors mapped
- [x] SVG-vs-font ADR recorded
- [x] Persona density notes (xs tables vs lg empty states)

---

## 23. Related documents

- [`07-theme-rules.md`](./07-theme-rules.md) — semantic color tokens icons consume
- [`08-responsive-rules.md`](./08-responsive-rules.md) — density + touch
- [`09-accessibility-rules.md`](./09-accessibility-rules.md) — focus, live regions
- [`../components/01-primitives.md`](../components/01-primitives.md) — `IconButton`, `Spinner`, `Badge`
- [`../components/02-patterns.md`](../components/02-patterns.md) — `JobStatusBadge`


---

## 24. Appendix — Icon QA script (manual)

1. Open Storybook Icon gallery on light, dark, and contrast=more.
2. Verify every job status glyph at `xs` and `sm` remains distinguishable without color (greyscale filter test).
3. Tab to an IconButton-only control: screen reader must speak the `label`, not “button image”.
4. Confirm decorative icons beside Button children are skipped by AT (`aria-hidden`).
5. Toggle `prefers-reduced-motion`: running spinner becomes static.
6. Resize to compact density: table icons drop to `xs` via tokens, not hardcoded classes.
7. Attempt to import `lucide-react` in a fake dashboard file: ESLint must fail.
8. RTL lab: chevrons flip; `CircleCheck` does not.
9. Bundle analyzer: dashboard route does not include unused Lucide icons outside allowlist.
10. Diff registry PR: new icon includes category, a11y default, and screenshot.

## 25. Appendix — Mapping errors to icons (support UX)

Support and error surfaces reuse feedback icons — they are not a second status system:

| Situation | Icon | Tone |
|-----------|------|------|
| Network offline | `WifiOff` | warning/danger |
| Validation | `AlertTriangle` | warning |
| Informational tip | `Info` | info |
| Success toast | `Check` | success |
| Close | `X` | neutral |

Job failures still use `CircleX` / failed badge — do not swap to `AlertTriangle` solely because an error string exists; reserve triangle for environmental/validation banners.

## 26. Appendix — Empty state icon sizing

EmptyState uses `lg` icons with generous section spacing tokens. Do not animate empty icons. Pair with a single primary Button max. Examples: “No jobs yet” + `ListTodo`; “No workers connected” + `Server`; “DLQ empty” + `Inbox`.

## 27. Appendix — Future custom Jobinn marks

If brand introduces a monomark distinct from Lucide:

1. Store SVG under `packages/ui/assets/brand/`.
2. Expose as `BrandMark` component — not via Lucide name union.
3. Keep stroke language compatible with ink/slate wordmark; accent teal only on approved lockups.
4. Never replace job-state Lucide icons with brand mark.

## 28. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| ICON-001 | Lucide default set |
| ICON-002 | Static play in tables; spin only on detail |
| ICON-003 | SVG components, not icon fonts |

These ADRs are frozen for Phase 5 exit unless a Principal Frontend amendment revises this document.


---

## 29. Appendix — Engineering rationale essay

Jobinn’s icon system exists to compress operational meaning into glanceable marks without becoming a sticker pack. Queue platforms fail UX when every state is a differently colored pill and when every nav item is a filled cartoon. Lucide’s stroke language sits in the same family as the products we admire for density and calm: it is familiar to engineers, MIT-licensed, and tree-shakeable. Choosing Phosphor would have optimized for weight playfulness; choosing a custom set would have delayed Phase 5 exit for little user value.

The allowlist is a deliberate bottleneck. Dashboard features that import Lucide directly create inconsistent stroke widths, ad-hoc sizes, and inaccessible icon-only buttons. By forcing `@jobinn/ui` wrappers, we gain a single place to attach density remaps, theme color tokens, and decorative defaults. The cost is a pull request to grow the registry — an acceptable tax compared with visual drift across Jobs, Queues, and Settings.

Job-state icons are contractually paired with schema enums from Phase 3. If the backend adds a state, Phase 5 must amend `JobStateIcon` before Phase 6 screens invent a one-off. Animation policy keeps list views calm: dozens of spinning loaders in a compact table create motion sickness and CPU cost; a static play glyph plus text is enough, while detail headers may use constrained motion when `prefers-reduced-motion` allows.

Accessibility is non-negotiable. Decorative icons hide from assistive tech; meaningful icons require names; color never carries status alone. High-contrast themes remapping teal and danger automatically recolor `currentColor` icons. RTL mirroring applies only to directional chevrons so status metaphors remain stable worldwide.

Performance stays honest: an allowlist of roughly forty icons is cheaper than shipping the entire Lucide package. CI should fail unrestricted imports. Storybook remains the visual source of truth for size ramps `xs` through `xl` across light, dark, and more-contrast. Phase 12 implements wrappers first, then migrates any experimental feature icons, then locks lint.

Finally, icons must respect Jobinn’s visual direction. No purple glyphs, no glow filters, no emoji status. Electric teal appears via semantic accent tokens on interactive hosts, not as a random icon fill. Ink/slate neutrals dominate chrome. This restraint is what makes the product feel closer to Stripe and GitHub than to a consumer SaaS template.
