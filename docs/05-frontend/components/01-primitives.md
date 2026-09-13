# P5-C01 — Primitives

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-C01` |
| **Phase** | 5 — Design System / Components |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Visual system** | **Ash & Lime** — monochrome + neon-lime `#D9FF3F` (via tokens only) |
| **Package** | `@joborc/ui` (wrappers / re-exports on **shadcn/ui** + `@joborc/tokens`) |
| **Depends on** | Tokens, [`../design-system/06-icons.md`](../design-system/06-icons.md), [`07-theme-rules.md`](../design-system/07-theme-rules.md), [`09-accessibility-rules.md`](../design-system/09-accessibility-rules.md), WCAG 2.2 AA+, [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`00-index.md`](./00-index.md) |
| **Quality bar** | Accessible controls · tokenized Ash & Lime · keyboard-first |

---

## 1. Purpose

Specify **primitive** components: lowest-level interactive and display atoms used by patterns and the Next.js dashboard.

Primitives know **nothing** about jobs APIs, SSE, TanStack Query caches, or org tenancy — only presentation, interaction states, and accessibility.

Foundation: **shadcn/ui** (Radix) for behavior; **`@joborc/tokens`** for look; **`@joborc/ui`** (or dashboard `components/ui` configured to the same tokens) for the public JobOrc API.

**Documentation only.** TypeScript interfaces are contracts. **No page compositions.**

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| PRIM-G1 | Uniform `size` / `variant` / `tone` language |
| PRIM-G2 | Every primitive documents states + a11y + token refs |
| PRIM-G3 | Disabled / loading / focus behaviors consistent |
| PRIM-G4 | Button map matches Ash & Lime (primary black, accent lime sparingly) |
| PRIM-G5 | No duplicate page-local controls |
| PRIM-G6 | Tree-shake-friendly exports |

---

## 3. Scope

### In scope

Button · IconButton · Input · Textarea · Select · Checkbox · Switch · Badge · Avatar · Spinner · Tooltip · Dropdown · Popover · Label · Separator

### Out of scope

Card, Table, Dialog, Charts, StatusBadge, AppShell, feature widgets, Phase 6 screens.

---

## 4. Shared conventions

### 4.1 Sizes

`sm` | `md` | `lg` map to `--control-height-*`, `--font-size-*`. Density mode may remap via CSS variables — not separate components.

### 4.2 States (universal)

`default` · `hover` · `focus-visible` · `active` · `disabled` · `loading` (where applicable) · `invalid` (fields) · `readOnly` (fields)

### 4.3 Token binding

| Concern | Tokens (examples) |
|---------|-------------------|
| Surfaces | `--bg`, `--bg-elevated`, `--bg-control`, `--bg-control-hover` |
| Borders | `--border`, `--border-control`, `--border-control-focus` |
| Text | `--fg`, `--fg-muted`, `--fg-on-primary`, `--fg-on-accent` |
| Primary button | `--bg-primary` (black/ink), `--fg-on-primary` (white) |
| Brand / accent | `--brand` / `--accent` ← lime `#D9FF3F` in token sheet |
| Danger | `--danger`, `--danger-hover`, `--fg-on-danger` |
| Focus | `--focus-ring-*` |
| Radius | `--radius-control` (modest); cards use `--radius-card` (16px) at pattern layer |
| Motion | `--motion-control` |

**Forbidden:** hardcoded hex (including `#D9FF3F`), `shadow-[…]` glow recipes, inventing `variant="lime"` outside documented Accent.

### 4.4 Decision — Radius (ADR-P5-PRIM-001)

| Option | Verdict |
|--------|---------|
| Fully squared | Reject |
| **Modest control radius + 16px card radius** | **Select** |
| Pill buttons default | Reject; `rounded="full"` only for Avatar (identity) |

### 4.5 Decision — shadcn skinning (ADR-P5-PRIM-002)

| Option | Verdict |
|--------|---------|
| Ship default shadcn zinc/slate theme | Reject |
| **Map shadcn CSS vars → `@joborc/tokens` Ash & Lime** | **Select** |
| Fork every primitive without Radix | Reject |

---

## 5. Button

### 5.1 Purpose

Primary action control for forms, toolbars, dialogs, and marketing CTAs (accent only).

### 5.2 API sketch

```ts
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'accent'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows Spinner; disables pointer; keeps width stable */
  loading?: boolean;
  icon?: JobOrcIconName;
  iconPosition?: 'start' | 'end';
  fullWidth?: boolean;
  asChild?: boolean; // Slot — Next.js Link composition
}
```

### 5.3 Variants → tokens

| Variant | Background | Foreground | Border | Notes |
|---------|------------|------------|--------|-------|
| `primary` | `--bg-primary` (black) | `--fg-on-primary` (white) | transparent | Default main action |
| `secondary` | `--bg-elevated` / white | `--fg` | `--border-control` | |
| `ghost` | transparent | `--fg` | transparent | Toolbar / tertiary |
| `accent` | `--brand` / `--accent` (lime) | `--fg-on-accent` | transparent | **Sparingly** — marketing CTA, key highlight |
| `danger` | `--danger` | `--fg-on-danger` | transparent | Destructive |

### 5.4 States

- **Loading:** `aria-busy="true"`; spinner decorative; preserve min-width; prefer visible label (“Saving…”).
- **Disabled:** `disabled` / muted tokens; no pointer events.
- **Focus:** tokenized ring with offset on filled variants.

### 5.5 A11y

Must be `<button>` or `asChild` link with button visuals. Icon+text: icon decorative. Never `div` onClick.

### 5.6 Anti-patterns

Multiple primary buttons in one PageHeader; lime accent spam; glow hover; gradient fills; page-local `<button className="…">` duplicates.

### 5.7 Decision — Accent scarcity (ADR-P5-PRIM-003)

Accent Button is **not** a second primary. Reviewers reject accent for routine CRUD. Prefer primary (black) for ops actions.

---

## 6. IconButton

### 6.1 Purpose

Compact actions (retry row, copy, overflow) with **required accessible name**.

```ts
export interface IconButtonProps {
  label: string; // required — aria-label
  icon: JobOrcIconName;
  variant?: 'ghost' | 'secondary' | 'danger';
  size?: 'sm' | 'md';
  loading?: boolean;
  disabled?: boolean;
  tooltip?: boolean; // default true
  asChild?: boolean;
}
```

### 6.2 Tokens / targets

Hit area ≥ `--target-min` even when icon is small. Compact density uses `--target-min-compact` carefully.

### 6.3 A11y

`label` required at type level. Tooltip supplements, never replaces name.

### 6.4 Decision — Tooltip default (ADR-P5-PRIM-004)

Default `tooltip=true` for rail nav and dense tables; allow disable when adjacent visible text exists.

---

## 7. Input

```ts
export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
  startAddon?: React.ReactNode;
  endAddon?: React.ReactNode;
}
```

### Tokens

`--bg-control`, `--border-control`, `--border-control-invalid`, `--fg`, `--fg-placeholder`.

### States

`invalid` → `aria-invalid` (wired by FormField). `disabled` vs `readOnly`: readOnly remains focusable for copy.

### A11y

Always pair with `Label` / `FormField` in product UI. Autocomplete passthrough.

### Types

`text`, `email`, `password`, `search`, `url`, `number` (prefer text + `inputMode` for IDs when possible).

### Addons

Start/end slots inherit `--fg-muted`. Clear / copy controls require labels. Do not nest primary Button inside input.

---

## 8. Textarea

Same field tokens as Input. Props: `rows`, `autoResize?: boolean` (respect max-height token). Invalid / disabled / readOnly identical to Input.

---

## 9. Select

### 9.1 Decision (ADR-P5-PRIM-005)

| Option | Verdict |
|--------|---------|
| Native `<select>` only | Allow as `SelectNative` escape hatch |
| **shadcn / Radix Select skinned to tokens** | **Select default** |
| Unstyled custom without a11y lib | Reject |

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
  'aria-label'?: string;
}
```

Keyboard: arrows, typeahead, Esc / Enter / Space. Portal uses `--z-dropdown`. Menus must portal — clipping inside tables is forbidden.

---

## 10. Checkbox

```ts
export interface CheckboxProps {
  checked?: boolean | 'indeterminate';
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean | 'indeterminate') => void;
  disabled?: boolean;
  invalid?: boolean;
  label?: React.ReactNode;
  id?: string;
}
```

Checked / indeterminate use brand or primary ink per token sheet (not rainbow). Hit area ≥ target tokens. `aria-checked` includes `mixed`. Space toggles. Label clickable.

---

## 11. Switch

```ts
export interface SwitchProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  description?: React.ReactNode;
}
```

`role="switch"` + `aria-checked`. Do not use Switch for multi-state filters — use Select / Tabs. On-track may use brand token; **never** sole color signal — adjacent label required.

---

## 12. Badge

Non-interactive meta chip (interactive filters use Button / Toggle patterns).

```ts
export type BadgeTone =
  | 'neutral'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface BadgeProps {
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  icon?: JobOrcIconName;
  children: React.ReactNode;
  variant?: 'subtle' | 'outline';
}
```

Default `subtle` on ash surfaces. Prefer domain badges (`StatusBadge`, `PriorityBadge`, `QueueBadge`) for job/queue semantics. Not rounded-full mega-pills by default.

---

## 13. Avatar

```ts
export interface AvatarProps {
  src?: string;
  alt: string; // required when src
  name?: string; // fallback initials
  size?: 'sm' | 'md' | 'lg';
}
```

Fallback initials on `--bg-elevated` with `--fg`. Circle radius acceptable for identity. Used for user menu — not worker machines (use Server icon badges).

---

## 14. Spinner

```ts
export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  decorative?: boolean;
}
```

Decorative inside `Button loading`. Standalone: `role="status"` + polite text. Honor `prefers-reduced-motion`. Color `--fg-muted` or `currentColor`.

---

## 15. Tooltip

```ts
export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
  delayMs?: number;
}
```

Supplementary only. Never the only accessible name. Esc closes when appropriate. `--z-tooltip`. No critical errors only in tooltips. Prefer plain text; rich content → Popover.

---

## 16. Dropdown

Menu for overflow actions, row menus, account menus — builds on shadcn DropdownMenu.

```ts
export interface DropdownItem {
  id: string;
  label: string;
  icon?: JobOrcIconName;
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: () => void;
  href?: string;
  separatorBefore?: boolean;
}

export interface DropdownProps {
  trigger: React.ReactElement;
  items: DropdownItem[];
  align?: 'start' | 'end';
  /** Accessible name for the menu */
  'aria-label'?: string;
}
```

### Behavior

- Trigger focusable; menu portals; `--z-dropdown`.
- Keyboard: arrows, typeahead, Enter/Space, Esc.
- Destructive items use danger text tokens — irreversible actions still route through ConfirmDialog.

### A11y

`role="menu"` / `menuitem`. Icon-only trigger must have accessible name (IconButton).

---

## 17. Popover

Non-modal anchored content for pickers, lightweight inspectors, filter chips detail.

```ts
export interface PopoverProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: React.ReactElement;
  children: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  /** Prefer title for labelledby when content is complex */
  title?: string;
}
```

### Decision (ADR-P5-PRIM-006)

| Option | Verdict |
|--------|---------|
| Tooltip for interactive content | Reject |
| **Popover for interactive / rich content** | **Select** |
| Always Dialog | Overkill for small pickers | Reject sole |

Focus: when interactive, trap or cycle per Radix Popover guidance; Esc closes. Surface: `--bg-elevated`, `--radius-card` optional for larger popovers, subtle border/shadow tokens.

---

## 18. Label

```ts
export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  /** Visually hide but keep for AT */
  srOnly?: boolean;
}
```

Maps to shadcn Label. Product fields should use `FormField` (pattern) which composes Label + control + description + error. Standalone Label for custom layouts still requires correct `htmlFor`.

---

## 19. Separator

```ts
export interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical';
  decorative?: boolean; // default true
}
```

Uses `--border-subtle`. Decorative separators are `aria-hidden`; semantic separators expose `role="separator"`.

---

## 20. Composition rules

```tsx
// Contractual examples — not pages
<Button variant="primary" icon="Plus">Enqueue</Button>
<Button variant="accent">Start free</Button> {/* marketing only */}
<IconButton label="Copy id" icon="Copy" />
<Label htmlFor="email">Email</Label>
<Separator />
```

Form controls in product UI: wrap with `FormField`. Overlays for menus: Dropdown / Popover — not ad-hoc absolute divs.

---

## 21. State × variant matrices

### 21.1 Button

| Variant | Hover | Focus-visible | Disabled | Loading |
|---------|-------|---------------|----------|---------|
| primary | `--bg-primary-hover` | ring + offset | muted | spinner + busy |
| secondary | `--bg-control-hover` | ring | muted | spinner |
| ghost | `--bg-nav-hover` / subtle fill | ring | muted | spinner |
| accent | `--brand-hover` | ring | muted | spinner |
| danger | `--danger-hover` | danger ring | muted | spinner |

### 21.2 Fields (Input / Textarea / Select trigger)

| State | Border | Bg |
|-------|--------|-----|
| default | `--border-control` | `--bg-control` |
| hover | `--border-control-hover` | same |
| focus | `--border-control-focus` + ring | same |
| invalid | `--border-control-invalid` | same |
| disabled | `--border-control-disabled` | `--bg-control-disabled` |
| readOnly | `--border-control` | `--bg-control-readonly` |

---

## 22. Cross-primitive keyboard & focus

| Primitive | Tab stop | Activation | Focus ring |
|-----------|----------|------------|------------|
| Button / IconButton | yes | Enter / Space | yes |
| Input / Textarea | yes | typing | yes |
| Select trigger | yes | Space / Enter / Arrows | yes |
| Checkbox / Switch | yes | Space (Enter OK on Switch) | yes |
| Dropdown trigger | yes | Enter / Space / Arrows in menu | yes |
| Popover trigger | yes | Enter / Space; Esc closes | yes |
| Tooltip trigger | inherits | Esc closes tip | host |
| Badge / Separator | no | n/a | n/a |
| Avatar | no (unless buttoned) | n/a | if button |
| Spinner | no | n/a | n/a |
| Label | n/a | click focuses control | n/a |

---

## 23. Theming

All primitives respond to `next-themes` / `data-theme` / `data-contrast` via `@joborc/tokens`. No primitive-specific dark hardcodes. HC increases border contrast and focus width. Forced colors: rely on system; transparent backgrounds where required by UA.

Accent (lime) on dark ash: ensure `--fg-on-accent` meets contrast — token sheet owns the pair.

---

## 24. Testing expectations

| Primitive | Must test |
|-----------|-----------|
| Button | all variants, loading width, keyboard, focus ring, asChild link |
| IconButton | missing label fails type/lint |
| Input / Textarea | invalid aria, readonly focus, addons |
| Select | keyboard listbox + portal |
| Checkbox / Switch | checked / mixed, label association |
| Badge | tone tokens |
| Avatar | fallback initials |
| Spinner | reduced motion |
| Tooltip | never sole name |
| Dropdown | keyboard menu, destructive item styling |
| Popover | Esc, focus return |
| Label / Separator | association / decorative semantics |

---

## 25. Storybook requirements

Each entry: default, sizes, variants, disabled, invalid (fields), loading (buttons), light / dark / HC, keyboard notes. No dashboard page stories.

---

## 26. Implementation order (Phase 12)

1. Bind shadcn theme CSS vars → `@joborc/tokens` Ash & Lime  
2. Button + IconButton + Spinner + asChild  
3. Label + Input / Textarea + addons  
4. Checkbox / Switch / Separator  
5. Select (+ SelectNative)  
6. Badge / Avatar / Tooltip  
7. Dropdown / Popover  
8. Storybook + axe  

---

## 27. Export surface (documentation target)

```ts
export { Button } from './button';
export { IconButton } from './icon-button';
export { Input } from './input';
export { Textarea } from './textarea';
export { Select, SelectNative } from './select';
export { Checkbox } from './checkbox';
export { Switch } from './switch';
export { Badge } from './badge';
export { Avatar } from './avatar';
export { Spinner } from './spinner';
export { Tooltip } from './tooltip';
export { Dropdown } from './dropdown';
export { Popover } from './popover';
export { Label } from './label';
export { Separator } from './separator';
```

Prefer named exports compatible with tree-shaking. Dashboard `components/ui/*` may mirror shadcn file layout but must not drift tokens.

---

## 28. Field control shared props

```ts
export interface FieldControlBase {
  id?: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  required?: boolean;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
}
```

Input, Textarea, Select, Checkbox, Switch align with this shape for FormField compatibility.

---

## 29. Decision log

| ADR | Selection |
|-----|-----------|
| PRIM-001 | Modest control radius; 16px cards at pattern layer |
| PRIM-002 | shadcn skinned via `@joborc/tokens` |
| PRIM-003 | Accent Button scarce; primary = black |
| PRIM-004 | IconButton tooltip default on |
| PRIM-005 | Custom/shadcn Select default + native escape hatch |
| PRIM-006 | Popover for interactive rich content |

---

## 30. FAQ

**Q: Why is primary black instead of lime?**  
A: Ops density needs a calm default action. Lime is brand signal — reserve Accent for rare moments.

**Q: May features import shadcn directly?**  
A: Prefer `@joborc/ui`. Local `components/ui` is scaffolding only; do not invent parallel Button APIs.

**Q: Success Button variant?**  
A: No — use primary/secondary + Toast success. Avoid green spam.

**Q: Generic Card primitive here?**  
A: No — Card is a **pattern** with canonical slots (`02-patterns.md`).

**Q: Hardcode `#D9FF3F` in a one-off?**  
A: Never — use `--brand` / `--accent`.

---

## 31. Review Checklist

- [ ] All listed primitives have API sketches  
- [ ] Shared size/state conventions defined  
- [ ] Ash & Lime button variants (primary / secondary / ghost / accent / danger) documented  
- [ ] Loading & disabled built into Button / IconButton  
- [ ] Dropdown + Popover + Label + Separator covered  
- [ ] Token refs only — no hardcoded color/spacing  
- [ ] IconButton requires label  
- [ ] Select + shadcn ADRs recorded  
- [ ] Accent scarcity ADR recorded  
- [ ] Keyboard / focus table present  
- [ ] Storybook + testing expectations listed  
- [ ] `@joborc/ui` + tokens + P2-09 + WCAG 2.2 AA+ cited  
- [ ] No page compositions  

---

## 32. Related

- [`00-index.md`](./00-index.md)
- [`02-patterns.md`](./02-patterns.md)
- [`../design-system/09-accessibility-rules.md`](../design-system/09-accessibility-rules.md)
