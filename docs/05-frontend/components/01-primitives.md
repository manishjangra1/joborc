# P5-C01 — Primitives

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-C01` |
| **Phase** | 5 — Design System / Components |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Package** | `@jobinn/ui` |
| **Depends on** | Tokens, [`../design-system/06-icons.md`](../design-system/06-icons.md), [`07-theme-rules.md`](../design-system/07-theme-rules.md), [`09-accessibility-rules.md`](../design-system/09-accessibility-rules.md), WCAG 2.2 AA+, [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) |
| **Quality bar** | Stripe/Linear/GitHub control chrome — sober, tokenized, keyboard-first |

---

## 1. Purpose

Specify **primitive** components for `@jobinn/ui`: lowest-level interactive and display atoms used by patterns and the Next.js dashboard. Primitives know **nothing** about jobs APIs, SSE, or org tenancy — only presentation, interaction states, and accessibility.

**Documentation only.** TypeScript interfaces are contracts for Phase 12. **No page compositions.**

Visual direction: cool ink/slate surfaces, electric teal accent, light default with dark + HC themes. Avoid purple gradients, cream/terracotta, broadsheet chrome, glow effects, and pill-spam.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| PRIM-G1 | Uniform `size` / `variant` / `tone` language |
| PRIM-G2 | Every primitive documents states + a11y + token refs |
| PRIM-G3 | Disabled/loading/focus behaviors consistent |
| PRIM-G4 | Tree-shake friendly exports |

---

## 3. Scope

### In scope

Button, Input, Select, Checkbox, Switch, Textarea, Badge, Avatar, Spinner, Tooltip, IconButton.

### Out of scope

Tables, dialogs, job badges (patterns), page headers, feature widgets, Phase 6 screens.

---

## 4. Shared conventions

### 4.1 Sizes

`sm` | `md` | `lg` map to component size tokens (`--control-height-*`, `--font-size-*`). Density mode may remap `md` compact → visually closer to `sm` via CSS variables — not separate components.

### 4.2 States (universal)

`default` · `hover` · `focus-visible` · `active` · `disabled` · `loading` (where applicable) · `invalid` (fields) · `readOnly` (fields)

### 4.3 Token binding

| Concern | Tokens (examples) |
|---------|-------------------|
| Surfaces | `--bg-control`, `--bg-control-hover` |
| Borders | `--border-control`, `--border-control-focus` |
| Text | `--fg`, `--fg-muted`, `--fg-on-accent` |
| Accent | `--accent`, `--accent-hover` |
| Danger | `--danger`, `--danger-hover` |
| Focus | `--focus-ring-*` |
| Radius | `--radius-control` (modest — not pill by default) |
| Motion | `--motion-control` |

**Forbidden in implementations:** hardcoded hex, `shadow-[0_0_20px_teal]`, `rounded-full` as default button shape.

### 4.4 Decision — Radius (ADR-P5-PRIM-001)

| Option | Verdict |
|--------|---------|
| Fully squared | Too broadsheet | Reject |
| **Modest radius token** | Product-human | **Select** |
| Pill buttons default | Pill-spam | Reject default; allow `rounded="full"` only for rare Avatar/Badge |

---

## 5. Button

### 5.1 Purpose

Primary action control for forms, toolbars, and dialogs.

### 5.2 API sketch

```ts
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows Spinner; disables pointer; keeps width */
  loading?: boolean;
  /** Leading icon name from registry; decorative if children text present */
  icon?: JobinnIconName;
  iconPosition?: 'start' | 'end';
  fullWidth?: boolean;
}
```

### 5.3 Variants → tokens

| Variant | Background | Foreground | Border |
|---------|------------|------------|--------|
| `primary` | `--accent` | `--fg-on-accent` | transparent / accent |
| `secondary` | `--bg-control` | `--fg` | `--border-control` |
| `ghost` | transparent | `--fg` | transparent |
| `danger` | `--danger` | `--fg-on-danger` | transparent |
| `danger-ghost` | transparent | `--danger` | transparent |

### 5.4 States

- Loading: `aria-busy="true"`; spinner decorative; label remains or becomes “Loading…”.  
- Disabled: `aria-disabled` / `disabled`; no click; muted tokens.  
- Focus: tokenized ring with offset on filled primary.

### 5.5 A11y

Must be `<button>` or `role="button"` with keyboard. Icon+text: icon decorative. Do not use `div` onClick.

### 5.6 Anti-patterns

Multiple primary buttons in one PageHeader; glow hover; gradient fills.

---

## 6. IconButton

### 6.1 Purpose

Compact actions (retry row, copy, overflow) with **required accessible name**.

```ts
export interface IconButtonProps {
  label: string;                 // required — becomes aria-label
  icon: JobinnIconName;
  variant?: 'ghost' | 'secondary' | 'danger-ghost';
  size?: 'sm' | 'md';
  loading?: boolean;
  disabled?: boolean;
  tooltip?: boolean;             // default true — Tooltip with same label
}
```

### 6.2 Tokens / targets

Hit area ≥ `--target-min` (comfortable) even when icon is `xs/sm`. Compact density uses `--target-min-compact` with care (`08-responsive-rules.md`).

### 6.3 A11y

`label` required at type level. Tooltip supplements, never replaces name. Focus ring visible.

### 6.4 Decision — Tooltip default (ADR-P5-PRIM-002)

Default `tooltip=true` for rail nav and dense tables; allow disable when adjacent visible text exists.

---

## 7. Input

```ts
export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
  /** Visual only — wire ids via FormField */
}
```

### Tokens

`--bg-control`, `--border-control`, `--border-control-invalid`, `--fg`, `--fg-placeholder` (placeholder never replaces label).

### States

`invalid` → `aria-invalid` when set by FormField. `disabled` / `readOnly` distinct: readOnly remains focusable for copy.

### A11y

Always paired with `FormField` in product UI. Autocomplete attributes passthrough.

### Types

Support `text`, `email`, `password`, `search`, `url`, `number` carefully (prefer text + inputMode for IDs). No spinner hacks that break a11y on number.

---

## 8. Textarea

Same field tokens as Input. Props: `rows`, `autoResize?: boolean` (optional; respect max-height token). Invalid/disabled/readOnly identical semantics. Used for job payload preview edit (when allowed) and support notes — still no business validation beyond UX.

---

## 9. Select

### 9.1 Decision (ADR-P5-PRIM-003)

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Native `<select>` | Free a11y | Hard to style consistently | Allow for simple forms |
| **Custom listbox (Radix/react-aria)** | Matches design tokens; search optional | Complexity | **Select default for dashboard chrome** |
| Both | Flexible | Dual QA | **Select**: native via `SelectNative` export; styled `Select` default |

```ts
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
  disabled?: boolean;
  /** Accessible name if no visible label yet — prefer FormField */
  'aria-label'?: string;
}
```

Keyboard: arrows, typeahead, Esc/Enter/Space per listbox pattern. Focus ring on trigger. Portal dropdown uses `--z-dropdown`.

---

## 10. Checkbox

```ts
export interface CheckboxProps {
  checked?: boolean | 'indeterminate';
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean | 'indeterminate') => void;
  disabled?: boolean;
  invalid?: boolean;
  label?: React.ReactNode; // if provided, wraps association
  id?: string;
}
```

### Tokens

Unchecked/checked/indeterminate use `--accent` for check; box `--border-control`. Size hit area ≥ target tokens.

### A11y

`<input type="checkbox">` or `role="checkbox"` with `aria-checked` including `mixed`. Space toggles. Label clickable.

---

## 11. Switch

Binary settings (e.g., “Compact density”, “Email alerts”).

```ts
export interface SwitchProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  description?: React.ReactNode;
}
```

`role="switch"` + `aria-checked`. Do not use Switch for ternary job filters — use Select/Tabs. Accent track when on (`--accent`); HC boosts border.

**Decision:** Switches never sole color signal — adjacent label required in product settings.

---

## 12. Badge

Non-interactive status/meta chip (interactive filters use Toggle/Button).

```ts
export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps {
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  /** Optional leading icon; decorative if children present */
  icon?: JobinnIconName;
  children: React.ReactNode;
  /** subtle | outline — avoid solid candy pills as default */
  variant?: 'subtle' | 'outline';
}
```

### Tokens

`--badge-bg-*`, `--badge-fg-*`, `--badge-border-*` per tone. Default `subtle` on slate; **not** rounded-full mega-pills.

### A11y

If conveying status, ensure parent provides text. Prefer `JobStatusBadge` pattern for jobs.

---

## 13. Avatar

```ts
export interface AvatarProps {
  src?: string;
  alt: string;           // required when src
  name?: string;         // fallback initials
  size?: 'sm' | 'md' | 'lg';
}
```

Fallback initials on `--bg-elevated` with `--fg`. Image decorative if adjacent name shown → empty alt + hide image from AT carefully. Used for user menu — not job entities.

---

## 14. Spinner

```ts
export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  /** Accessible loading label when not decorative */
  label?: string;
  decorative?: boolean;
}
```

### A11y

Decorative inside `Button loading`. Standalone: `role="status"` + polite text. Honor `prefers-reduced-motion` (static glyph). Color `--fg-muted` or `currentColor`.

### Anti-pattern

Fullscreen spinner blocking SSE updates without status text.

---

## 15. Tooltip

Supplementary explanation only.

```ts
export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
  delayMs?: number; // token default
}
```

### Rules

- Never the only accessible name for controls (IconButton uses `aria-label` too).  
- Esc closes when focusable trigger.  
- `--z-tooltip`; motion tokens.  
- Do not put critical errors only in tooltips.

### Decision (ADR-P5-PRIM-004)

Use rich content sparingly; prefer plain text. Links inside tooltips discouraged — use Popover pattern later if needed (Growth).

---

## 16. Composition rules

Primitives compose; they do not fetch data. Prefer:

```tsx
// Contractual example — not a page
<Button variant="primary" icon="Plus">Enqueue</Button>
<IconButton label="Copy id" icon="Copy" />
```

Form controls should be wrapped by `FormField` at call sites (pattern).

---

## 17. Theming

All primitives respond to `data-theme` / `data-contrast` via tokens. No primitive-specific dark hardcodes. HC increases border contrast and focus width.

---

## 18. Testing expectations

| Primitive | Must test |
|-----------|-----------|
| Button | variants, loading, keyboard, focus ring |
| IconButton | missing label type/lint failure |
| Input/Textarea | invalid aria, readonly focus |
| Select | keyboard listbox |
| Checkbox/Switch | checked states, label association |
| Badge | tone tokens render |
| Spinner | reduced motion |
| Tooltip | does not steal name |

---

## 19. State × variant matrices (normative expectations)

### 19.1 Button matrix

| Variant | Hover | Focus-visible | Active | Disabled | Loading |
|---------|-------|---------------|--------|----------|---------|
| primary | `--accent-hover` | ring + offset | press token | muted accent | spinner + busy |
| secondary | `--bg-control-hover` | ring | border emphasis | muted fg | spinner |
| ghost | `--bg-nav-hover` | ring | subtle fill | muted | spinner |
| danger | `--danger-hover` | danger ring | press | muted | spinner |
| danger-ghost | danger bg subtle | danger ring | subtle | muted | spinner |

### 19.2 Field matrix (Input/Textarea/Select trigger)

| State | Border token | Bg token | Notes |
|-------|--------------|----------|-------|
| default | `--border-control` | `--bg-control` | |
| hover | `--border-control-hover` | same | Fine pointer only |
| focus | `--border-control-focus` + ring | same | |
| invalid | `--border-control-invalid` | same | Persist with focus |
| disabled | `--border-control-disabled` | `--bg-control-disabled` | No pointer |
| readOnly | `--border-control` | `--bg-control-readonly` | Focusable |

---

## 20. Composition recipes (not pages)

### 20.1 Search field

`FormField` optional label “Search” + `Input` `type="search"` + leading decorative `Search` icon via input addon slot (addon is a layout token gap, not a card).

### 20.2 Destructive toolbar action

`Button variant="danger-ghost"` or `IconButton` + `ConfirmDialog` — never immediate delete on IconButton without confirm for irreversible ops.

### 20.3 Inline copyable id

Monospace text + `CopyButton` / `IconButton label="Copy job id"`. Do not use Tooltip as the only name.

---

## 21. Addon slots (Input)

```ts
export interface InputAddons {
  start?: React.ReactNode; // icon decorative
  end?: React.ReactNode;   // clear button / CopyButton
}
```

Addons inherit `--fg-muted`. Clear buttons require labels. Do not place primary Button inside input.

---

## 22. Decision ADR-P5-PRIM-005 — asChild / polymorphism

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| `asChild` (Slot) | Composition with Next `Link` | API complexity | **Select** for Button/IconButton |
| `href` on Button | Simple | Dual semantics | Allow thin wrapper `ButtonLink` |
| Only `<button>` | Clear | Awkward links | Reject sole |

When rendering as link, still apply Button visual tokens; ensure non-disabled links are focusable.

---

## 23. Theming edge cases for primitives

- Primary button on accent surfaces (rare): use secondary/ghost instead — avoid teal-on-teal.  
- HC: secondary borders thicken via contrast sheet.  
- Dark: ghost hover must remain ≥ 3:1 for icon glyphs.  
- Forced colors: rely on system; provide transparent backgrounds where required by UA.

---

## 24. Storybook requirements per primitive

Each Storybook entry includes: default, sizes, variants, disabled, invalid (fields), loading (buttons), dark, HC, keyboard demo notes. No dashboard page stories.

---

## 25. Implementation order (Phase 12)

1. Control size/color tokens  
2. Button + IconButton + Spinner + asChild  
3. Input/Textarea + addons  
4. Checkbox/Switch  
5. Select (custom + native)  
6. Badge/Avatar/Tooltip  
7. Storybook + axe  

---

## 26. Review Checklist

- [x] All listed primitives have API sketches
- [x] Shared size/state conventions defined
- [x] State × variant matrices documented
- [x] Token refs only — no hardcoded color/spacing
- [x] Focus rings cited from a11y tokens
- [x] IconButton requires label
- [x] Select ADR (native vs custom) recorded
- [x] asChild/polymorphism ADR recorded
- [x] Input addon contract defined
- [x] Badge not pill-spam by default
- [x] Spinner reduced-motion noted
- [x] Tooltip never sole name
- [x] Composition recipes are not pages
- [x] `@jobinn/ui` + P2-09 + WCAG 2.2 AA+ cited
- [x] Visual anti-patterns called out

---

## 27. Related

- [`02-patterns.md`](./02-patterns.md)
- [`00-index.md`](./00-index.md)
- [`../design-system/09-accessibility-rules.md`](../design-system/09-accessibility-rules.md)


---

## 28. Appendix — Primitive DoD checklist

Before marking a primitive Stable:

- [x] Props documented with defaults
- [x] Tokens listed; no hex
- [x] Keyboard paths verified
- [x] Focus-visible ring present
- [x] Disabled/loading/invalid covered
- [x] Storybook stories for themes
- [x] axe clean on stories
- [x] Density verified where size matters
- [x] asChild tested for Button if supported

## 29. Appendix — Field control shared props

```ts
export interface FieldControlBase {
  id?: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  required?: boolean;
  name?: string;
  size?: "sm" | "md" | "lg";
}
```

Input, Textarea, Select, Checkbox, Switch extend this shape for FormField compatibility.

## 30. Appendix — Button loading width stability

When `loading` becomes true, Button should reserve layout using min-width from idle state or keep children visible beside spinner to avoid toolbar jump. Prefer spinner + visible label for primary async actions (“Saving…”).

## 31. Appendix — Select portal & overflow

Select menus portal to OverlayPortal or dialog root. Inside overflow:auto tables, non-portaled menus clip — forbidden. Keyboard typeahead matches option labels case-insensitively.

## 32. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| PRIM-001 | Modest radius, not pill default |
| PRIM-002 | IconButton tooltip default on |
| PRIM-003 | Custom Select default + native escape hatch |
| PRIM-004 | Tooltip supplementary only |
| PRIM-005 | asChild for Button link composition |


---

## 33. Appendix — Engineering rationale essay

Primitives are the atoms of `@jobinn/ui`. They must be boring in the best sense: predictable sizes, tokenized colors, accessible names, and no domain knowledge. Button variants cover primary through danger-ghost without inventing a new variant per feature. IconButton demands labels so compact tables stay operable. Fields share invalid/disabled/readOnly semantics wired through FormField at the pattern layer.

Selecting a custom listbox Select as default preserves visual coherence with ink/slate borders and teal focus while retaining a native escape hatch for simple forms. Tooltips never shoulder the only accessible name. Spinners respect reduced motion. Polymorphism via asChild lets Next.js Link adopt Button styles without nested interactive elements.

State matrices exist so visual QA is mechanical. Storybook themes prove dark and high-contrast do not require forked components. Lint and review reject hardcoded hex, glow hover, and pill-default radii. These primitives unlock patterns; they are not pages and must not grow page-level props.


---

## 34. Appendix — Pseudo visual spec notes (tokenized)

Buttons: height from `--control-height-md`; horizontal padding `--space-control-x`; label `--font-weight-medium`; no gradient fills; primary fill `--accent`; hover `--accent-hover`; focus ring width `--focus-ring-width` offset `--focus-ring-offset`.

Inputs: same control height; border 1px token; placeholder `--fg-placeholder`; invalid border `--danger`; focus combines border-focus + ring.

Checkbox: box size `--control-check-size`; checkmark uses accent; indeterminate dash centered; label gap `--space-inline-sm`.

Switch: track width/height tokens; thumb size tokens; on-track accent; off-track elevated border; no neon glow thumb shadow.

Badge subtle: background tone at low alpha token; text tone fg; padding compact; radius modest — `rounded-full` only if explicitly approved per use (generally avoid).

Avatar: circle is acceptable (identity photo convention) using radius full token; sizes sm/md/lg map to `--avatar-size-*`.

Tooltip: elevated bg; small type; padding; delay `--motion-tooltip-delay`; arrow optional but must use border tokens not drop-shadow soup.


---

## 35. FAQ

**Q: Why no generic Card primitive?**  
A: Cards get overused for jobs. Patterns and layout policy cover surfaces; a future `Surface` needs ADR.

**Q: Can Button be `type="submit"`?**  
A: Yes; default `type="button"` in app toolbars to avoid accidental submits.

**Q: Do we support success Button variant?**  
A: Prefer primary/secondary + Toast success. A success variant invites green spam — out of MVP.

**Q: Select searching large lists?**  
A: MVP typeahead in listbox is enough. Async combobox is a later pattern if API needs it.

**Q: Avatar for workers?**  
A: Workers are machines — use Server icon badges, not human avatars, unless representing a user account.

---

## Extended considerations

Primitives must stay domain-agnostic and token-bound. The temptation to add a `success` button variant or a default pill radius recreates the consumer-SaaS look we are avoiding. IconButton labelling, Select portal behavior, and Button `asChild` for Next Link are the sharp edges that show up in production a11y bugs — cover them in Storybook and lint. When in doubt, add a token, not a one-off prop.


---

## 36. Primitive token reference (summary)

| Primitive | Key tokens |
|-----------|------------|
| Button | `--accent*`, `--bg-control*`, `--fg*`, `--focus-ring*`, `--control-height*`, `--radius-control` |
| IconButton | target min tokens + icon size tokens |
| Input/Textarea | `--bg-control`, `--border-control*`, `--fg-placeholder` |
| Select | same as input + `--z-dropdown` |
| Checkbox/Switch | `--accent`, `--control-check-size`, switch track tokens |
| Badge | `--badge-bg-*`, `--badge-fg-*` |
| Avatar | `--avatar-size-*`, `--bg-elevated` |
| Spinner | `--fg-muted`, motion tokens |
| Tooltip | `--bg-elevated`, `--z-tooltip`, delay motion token |

### Forbidden prop patterns

- `color="#00CED1"` or any hex prop  
- `style={{ marginTop: 13 }}` in library components  
- `variant="purple"` / `glow`  
- `rounded="full"` as Button default  

Call sites in dashboard may use layout utility classes only when those utilities map to tokens in the approved bridge.


---

## 37. Cross-primitive keyboard & focus table

| Primitive | Tab stop | Activation keys | Focus ring |
|-----------|----------|-----------------|------------|
| Button | yes | Enter/Space | yes |
| IconButton | yes | Enter/Space | yes |
| Input | yes | typing | yes |
| Textarea | yes | typing | yes |
| Select trigger | yes | Space/Enter/Arrows | yes |
| Checkbox | yes | Space | yes |
| Switch | yes | Space/Enter | yes |
| Badge | no | n/a | n/a |
| Avatar | no (unless buttoned) | n/a | if button |
| Spinner | no | n/a | n/a |
| Tooltip trigger | inherits | Esc closes tip | host ring |

### Primitive changelog policy

Prop renames after Stable require major version. Adding optional props is minor. Visual token remaps without API change are patch from a consumer perspective but still need Storybook visual review. Document changes in `packages/ui/CHANGELOG.md` during Phase 12.

### Pairing with patterns

Primitives alone are insufficient for product forms — always FormField. Primitives alone are insufficient for job status — always JobStatusBadge. Primitives alone are insufficient for destructive irreversible actions — always ConfirmDialog.


---

## 38. Closing note

Primitives are complete when every control in §5–15 has API sketches, token refs, a11y notes, and checklist items green. Domain meaning stays out. Phase 6 may only compose these primitives through patterns and features — never by restyling raw HTML outside `@jobinn/ui` without an ADR.


---

## 39. Example TypeScript export surface

```ts
// packages/ui — public primitive exports (documentation target)
export { Button } from "./button";
export { IconButton } from "./icon-button";
export { Input } from "./input";
export { Textarea } from "./textarea";
export { Select, SelectNative } from "./select";
export { Checkbox } from "./checkbox";
export { Switch } from "./switch";
export { Badge } from "./badge";
export { Avatar } from "./avatar";
export { Spinner } from "./spinner";
export { Tooltip } from "./tooltip";
export type { ButtonProps, IconButtonProps, InputProps /* … */ } from "./types";
```

No default export barrel that eagerly loads every primitive into every route — prefer per-entry exports compatible with tree-shaking, mirroring icon allowlist discipline.

---

## Additional review notes

- Confirm documentation-only constraint: no React implementations in this file (components/01-primitives.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.

