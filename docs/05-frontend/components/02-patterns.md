# P5-C02 — Patterns

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-C02` |
| **Phase** | 5 — Design System / Components |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Package** | `@jobinn/ui` |
| **Depends on** | [`01-primitives.md`](./01-primitives.md), [`../design-system/06-icons.md`](../design-system/06-icons.md)–[`10-layout-system.md`](../design-system/10-layout-system.md), job states ([`../../03-database/04-queues-jobs-attempts-schema.md`](../../03-database/04-queues-jobs-attempts-schema.md)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) SSE + cursor pagination, WCAG 2.2 AA+ |
| **Quality bar** | GitHub tables · Stripe dialogs · Linear empty states · Raycast command speed · Vercel code blocks |

---

## 1. Purpose

Specify **patterns**: reusable composites built from primitives for the Jobinn dashboard. Patterns may encode **thin domain presentation** (e.g., `JobStatusBadge`) but **must not** fetch APIs, own SSE clients, or implement retry policy math (`JOBINN-P2-09`).

**Prefer non-card layouts for job collections** — `Table` and `DataList` are canonical. Cards only when interaction containers require them (`10-layout-system.md`).

**Documentation only** — API sketches, states, a11y, token refs. No Phase 6 pages.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| PAT-G1 | Data-heavy patterns support comfortable/compact density |
| PAT-G2 | Cursor pagination matches API standards |
| PAT-G3 | Overlays share focus/Esc behavior |
| PAT-G4 | Command palette-lite delivers Raycast-like reach without cloning Raycast UI |
| PAT-G5 | Job status always text + icon + tone tokens |

---

## 3. Scope

Table, DataList, EmptyState, ErrorState, Skeleton, Pagination (cursor), Modal/Dialog, Drawer, Toast, Tabs, CommandPalette-lite, JobStatusBadge, CodeBlock, CopyButton, FormField.

Out of scope: SideNav/PageHeader (nav doc), feature tables with fetching, screen layouts.

---

## 4. Shared rules

- Tokens only for color/spacing/radius/shadow/z-index.  
- Density via CSS variables from `DensityProvider`.  
- Live announcements per `09-accessibility-rules.md`.  
- Visual: ink/slate + teal; no glow modals; no purple; no card grids for jobs.

---

## 5. Table

### 5.1 Purpose

Primary pattern for jobs, queues, workers, attempts, audit — **semantic `<table>`**.

```ts
export interface TableColumn<T> {
  id: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  /** numeric columns right-align via token */
  align?: 'start' | 'end';
  sortable?: boolean;
  width?: string; // tokenized fr/minmax preferred over px
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  density?: 'comfortable' | 'compact'; // optional override
  stickyHeader?: boolean;
  /** Optional first column sticky on horizontal scroll */
  stickyFirstColumn?: boolean;
  sort?: { id: string; direction: 'asc' | 'desc' };
  onSortChange?: (sort: { id: string; direction: 'asc' | 'desc' }) => void;
  selection?: {
    selectedIds: string[];
    onChange: (ids: string[]) => void;
  };
  caption?: string; // visually optional but a11y recommended
  empty?: React.ReactNode; // EmptyState slot
}
```

### 5.2 Tokens

`--table-row-min-*`, `--space-table-cell-*`, `--border-subtle`, `--bg-table-header`, `--bg-row-hover`, `--z-sticky`.

### 5.3 States

Loading → Skeleton rows. Empty → EmptyState. Error → ErrorState above or replace. Sorting → `aria-sort` on column headers.

### 5.4 A11y

Real table semantics; sort controls are buttons in `th`; selection checkboxes labelled; row actions via IconButton with labels. Do not implement grid as `div` soup.

### 5.5 Decision (ADR-P5-PAT-001) — Virtualization

Defer virtualization until measured; MVP cursor pages keep DOM bounded. Document hook point later.

### 5.6 Anti-pattern

Wrapping each row in a card. Nested tables without caption.

---

## 6. DataList

Stacked rows for **narrow breakpoints** or simple key/value collections.

```ts
export interface DataListItem {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;      // e.g., JobStatusBadge
  actions?: React.ReactNode;
  href?: string;               // whole-row link optional
}

export interface DataListProps {
  items: DataListItem[];
  density?: 'comfortable' | 'compact';
  empty?: React.ReactNode;
}
```

**Layout:** horizontal rule separators / spacing tokens — **not** elevated cards per item. Below `--bp-md`, jobs views switch Table → DataList (`08-responsive-rules.md`).

### A11y

List semantics (`ul`/`li` or `role="list"`). If entire row is link, nest actions carefully (stop propagation patterns documented in Phase 12).

---

## 7. EmptyState

```ts
export interface EmptyStateProps {
  icon?: JobinnIconName;
  title: string;
  description?: string;
  action?: React.ReactNode; // Button
}
```

Centered in content region with `--space-section`. Icon `lg`, decorative if title present. Calm copy — no celebratory emoji. Used for zero jobs, empty DLQ, no workers.

---

## 8. ErrorState

```ts
export interface ErrorStateProps {
  title: string;
  description?: string;
  /** JOBINN-* code display optional */
  code?: string;
  action?: React.ReactNode; // Retry button
  tone?: 'danger' | 'warning';
}
```

Uses danger/warning tokens + icon. Does not parse error strings for logic — display only. Announce via polite live region when replacing a view.

---

## 9. Skeleton

```ts
export interface SkeletonProps {
  width?: string;  // token or %
  height?: string;
  variant?: 'text' | 'control' | 'row';
  count?: number;  // for row stacks
}
```

`--bg-skeleton` shimmer disabled when `prefers-reduced-motion` (static pulse off). Table loading: `Skeleton variant="row"`. Never skeleton over live SSE-updated cells without reconciliation strategy (features own that).

---

## 10. Pagination (cursor)

Aligns with Phase 1 API cursor / `page_token` standards — **not** page-number UX as primary.

```ts
export interface CursorPaginationProps {
  hasNext: boolean;
  hasPrev: boolean;
  onNext: () => void;
  onPrev: () => void;
  /** Optional status: "Showing 50" — no total required */
  statusText?: string;
  disabled?: boolean;
}
```

### Decision (ADR-P5-PAT-002)

| Option | Verdict |
|--------|---------|
| Page numbers | Misleading without cheap totals | Reject primary |
| **Prev/Next cursor** | Matches API | **Select** |
| Infinite scroll only | Poor for ops jump | Reject sole; optional Growth |

Buttons use Button primitives; disabled state when no cursor. Status text for AT.

---

## 11. Modal / Dialog

```ts
export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  /** Footer actions slot */
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Default true */
  modal?: boolean;
}
```

### Behavior

Focus trap; restore focus; Esc closes; scrim click configurable (default close for non-destructive). `--z-modal`, `--bg-overlay-scrim`, `--bg-elevated`, `--modal-width-*`.

### A11y

`role="dialog"` `aria-modal="true"` `aria-labelledby`/`describedby`. Initial focus: first field or primary action — **not** destructive.

### Use cases

API key show-once, short forms. Prefer Drawer for bulky job payload inspectors on desktop optional.

---

## 12. Drawer

Edge panel for filters (mobile), nav (&lt; `lg`), optional detail.

```ts
export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: 'left' | 'right';
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}
```

Same focus/Esc as dialog when modal. Width tokens `--drawer-width-*`. Do not stack three drawers.

---

## 13. Toast

```ts
export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface ToastProps {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number; // token default; danger longer
  action?: { label: string; onClick: () => void };
}

export interface ToastRegionProps {
  toasts: ToastProps[];
  onDismiss: (id: string) => void;
}
```

### Rules

User-initiated feedback (retry accepted, copied, saved). Not for every SSE tick. Region `aria-live="polite"` (assertive for disconnect — usually Banner). `--z-toast`. Stack with gap token; max visible count tokenized.

---

## 14. Tabs

```ts
export interface TabItem {
  id: string;
  label: string;
  panel: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
}
```

Roving tabindex; arrows; `tablist`/`tab`/`tabpanel`. Underline active indicator via accent token — **not** pill tabs spam. Use for Job detail sections (Overview / Attempts / Payload / Events).

---

## 15. CommandPalette-lite

Raycast-inspired **speed** and keyboard reach; Jobinn visual language (slate/teal, no cloned Raycast chrome).

```ts
export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  icon?: JobinnIconName;
  shortcut?: string; // display only
  onSelect: () => void;
  keywords?: string[];
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandItem[];
  placeholder?: string;
}
```

### Behavior

- Open: `Cmd/Ctrl+K` or `/` (when not in field).  
- Combobox + listbox pattern; typeahead filter.  
- Enter runs; Esc closes; arrows move.  
- Groups: Navigate, Jobs, Settings.  
- `--z-command` above modal.

### Decision (ADR-P5-PAT-003)

| Option | Verdict |
|--------|---------|
| Full Raycast clone | IP/feel risk; scope creep | Reject |
| **Lite command jump + actions** | High leverage | **Select** |
| Search-only | Weak | Reject |

No plugins marketplace MVP. Features register commands via dashboard registry — palette UI stays dumb.

---

## 16. JobStatusBadge

```ts
export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export interface JobStatusBadgeProps {
  status: JobStatus;
  deadLetter?: boolean;
  /** compact tables may use short labels */
  labelStyle?: 'full' | 'short';
  size?: 'sm' | 'md';
}
```

Composes `Badge` + `JobStateIcon`. **Always** visible text + icon; tone from semantic tokens (`06-icons.md`, `09-accessibility-rules.md`). Short labels: Queued, Run, OK, Fail, Retry, Cancel — still text.

---

## 17. CodeBlock

```ts
export interface CodeBlockProps {
  code: string;
  language?: 'json' | 'bash' | 'ts' | 'text';
  /** Show CopyButton */
  copyable?: boolean;
  /** Truncate large payloads with expand */
  maxCollapsedLines?: number;
}
```

Theme-aware `--code-*` tokens (light/dark/HC). Prefer for payloads, curl, SDK snippets. Do not invent business pretty-printers beyond JSON stringify indent.

### A11y

Keyboard accessible expand; copy announced via toast/announcer “Copied”.

---

## 18. CopyButton

```ts
export interface CopyButtonProps {
  value: string;
  label?: string; // default "Copy"
  /** Called after successful clipboard write */
  onCopied?: () => void;
}
```

IconButton + Clipboard API. Failure toast. Essential for API key show-once and job IDs.

---

## 19. FormField

```ts
export interface FormFieldProps {
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactElement; // single control
}
```

Wires `htmlFor`, `aria-describedby`, `aria-invalid`. Layout stack with `--space-stack` tokens. **Canonical** way to ship Input/Select/Textarea/Switch in product UI.

---

## 20. Pattern composition map

```mermaid
flowchart LR
  FormField --> Input
  FormField --> Select
  JobStatusBadge --> Badge
  JobStatusBadge --> JobStateIcon
  Table --> JobStatusBadge
  DataList --> JobStatusBadge
  CodeBlock --> CopyButton
  Dialog --> Button
  CommandPalette --> Input
```

---

## 21. Card reminder

Patterns **do not** include a generic `Card` primitive. If Phase 6 needs an interactive container, add `Surface` with explicit ADR — default remains borderless stacks + tables.

---

## 22. Testing

| Pattern | Focus |
|---------|-------|
| Table | semantics, sort aria, keyboard row actions |
| Pagination | disabled ends |
| Dialog/Drawer | trap, restore, Esc |
| Toast | live region |
| CommandPalette | combobox a11y |
| JobStatusBadge | every status + DLQ; color-not-only |
| FormField | error linkage |

---

## 22. Jobs collection layout contract (binding for Phase 6)

When Phase 6 specifies Jobs / Queues / Workers screens, authors **must**:

1. Use `Table` for ≥ `md` viewports (or always on desktop).  
2. Use `DataList` below `md` (or equivalent stacked rows).  
3. Place `JobStatusBadge` in a dedicated status column/meta slot.  
4. Put row actions in an actions column with labelled `IconButton`s or overflow menu.  
5. Use cursor `Pagination` footer — not page number lists as primary.  
6. **Not** introduce `JobCardGrid` without a Phase 5 amendment ADR.

This keeps the design-system promise: Stripe/GitHub density without consumer card feeds.

---

## 23. Dialog size guide

| Size | Typical use |
|------|-------------|
| `sm` | Confirmations, short notices |
| `md` | API key reveal, small forms |
| `lg` | Rare; prefer route or Drawer for large payloads |

Payload JSON viewing: prefer page `CodeBlock` or right Drawer `lg`, not a giant centered modal that traps context.

---

## 24. Toast tone mapping to product events

| Event | Tone | Pattern |
|-------|------|---------|
| Copied | success | Toast |
| Retry accepted | info/success | Toast |
| Save settings | success | Toast |
| Validation fail | danger | Inline FormField; optional Toast summary |
| SSE disconnect | danger/warning | **Banner**, not Toast |
| Permission denied | danger | Toast + ErrorState if page-level |

---

## 25. Command palette item hygiene

- Labels are verbs or destinations: “Go to Jobs”, “Retry job…”, “Create API key”.  
- Destructive commands require ConfirmDialog after select — palette does not nuke immediately.  
- Shortcuts displayed are documentation; actual binding lives in dashboard keymap.  
- No emoji in items. Icons from registry only.

---

## 26. Skeleton ethics

Skeletons approximate final layout geometry (row heights from density tokens) to reduce CLS. Do not skeleton the SideNav on soft navigations. If SSE updates a cell, prefer swap in place over full-table skeleton.

---

## 27. Implementation order (Phase 12)

1. FormField + Dialog + Toast  
2. Table + DataList + Skeleton + Empty/Error  
3. Cursor Pagination  
4. JobStatusBadge  
5. CodeBlock + CopyButton  
6. Tabs + Drawer  
7. CommandPalette-lite  
8. Storybook a11y + density matrix  

---

## 28. Review Checklist

- [x] All catalog patterns specified with APIs
- [x] Jobs prefer Table/DataList — anti-card stated
- [x] Phase 6 jobs collection contract explicit
- [x] Cursor pagination ADR matches API standards
- [x] SSE-related toast vs live region / Banner boundaries clear
- [x] CommandPalette-lite ADR (not Raycast clone)
- [x] JobStatusBadge covers all schema statuses + DLQ
- [x] Dialog/Drawer focus behavior cited
- [x] Dialog size guide + payload viewing guidance
- [x] Density + token refs only
- [x] No page compositions
- [x] `@jobinn/ui`, P2-09, WCAG 2.2 AA+ cited
- [x] Visual direction respected

---

## 29. Related

- [`03-navigation-feedback.md`](./03-navigation-feedback.md)
- [`00-index.md`](./00-index.md)


---

## 30. Appendix — Table column priority example (jobs)

| Column | Priority | Hidden below |
|--------|----------|--------------|
| Status | P0 | never |
| Job id / name | P0 | never |
| Queue | P1 | sm |
| Created | P1 | md |
| Duration | P2 | lg |
| Attempts | P2 | lg |
| Actions | P0 | never (overflow ok) |

Features pass visibility; Table does not hardcode Jobinn domain columns — this appendix guides Phase 6.

## 31. Appendix — Empty vs Error vs zero-filter

| Condition | Pattern |
|-----------|---------|
| Never had jobs | EmptyState onboarding |
| Filters match nothing | EmptyState “No jobs match” + clear filters action |
| API failure | ErrorState retry |
| Still loading | Skeleton rows |

Do not reuse ErrorState for empty filters.

## 32. Appendix — Command palette groups (MVP)

1. Navigate — routes  
2. Project — switch project (if multi)  
3. Job actions — contextual when on detail  
4. Settings — appearance, API keys  

Contextual commands register/unregister on route mount in dashboard features.

## 33. Appendix — CodeBlock disclosure

Large payloads collapse to `maxCollapsedLines` with “Show more” Button. Expanded region remains in tab order. Copy copies **full** value even when collapsed.

## 34. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| PAT-001 | Defer virtualization |
| PAT-002 | Cursor prev/next pagination |
| PAT-003 | Command palette lite |


---

## 35. Appendix — Engineering rationale essay

Patterns assemble primitives into the vocabulary Phase 6 will name in screen specs: Table, DataList, Dialog, Toast, CommandPalette-lite, JobStatusBadge, and friends. The strongest product rule is anti-card for job collections — tables and lists scale to incidents; card grids do not. Cursor pagination matches backend API standards so UI does not invent page numbers the API cannot cheaply provide.

Overlays share focus and Esc behavior. Toasts are for user-initiated outcomes; banners and live regions cover SSE environment and detail status. Command palette delivers Raycast-like speed with Jobinn chrome and no plugin fantasy. JobStatusBadge encodes schema statuses with icon+text+tone tokens. CodeBlock and CopyButton make payloads and keys operable without trapping secrets in live regions.

Phase 6 authors must follow the jobs collection contract appendix. Virtualization waits for measurement. Empty, error, and zero-filter states stay distinct. This is how the library stays Linear/GitHub calm while remaining uniquely Jobinn.


---

## 36. Appendix — Pattern interaction sequences

### Retry failed job (pattern-level, not page)

1. Row IconButton `label="Retry job"`.
2. Optional ConfirmDialog if product marks retry as risky in context; else immediate.
3. Button/IconButton `loading`.
4. Toast success “Retry queued”.
5. Table cell JobStatusBadge flips to `queued`/`retrying` via feature cache; list SSE silent.

### Reveal API key

1. Dialog opens with title “API key created”.
2. CodeBlock/monospace + CopyButton autofocused path.
3. ConfirmDialog if user closes without copy.
4. Toast “Copied” on copy; never live-announce secret.

### Command jump to queues

1. Cmd+K opens palette.
2. Type “que”.
3. Select “Go to Queues”.
4. Navigate; palette closes; focus to main h1 optional off.


---

## 37. FAQ

**Q: Why not infinite scroll for jobs?**  
A: Ops users need stable positions and cursor boundaries; infinite scroll fights incident workflows. Optional Growth later.

**Q: Can Table be headless?**  
A: Internally yes; externally Jobinn styles are mandatory for product.

**Q: Is JobStatusBadge allowed outside jobs?**  
A: Only for job-like enums. Queue health should use Badge tones + text, not misuse job statuses.

**Q: Command palette vs browser find?**  
A: Palette is for navigation/actions; not a replacement for in-page text find.

**Q: Skeleton vs Spinner page-level?**  
A: Prefer skeletons for lists; spinners for inline button async; avoid blocking full shell.

---

## Extended considerations

Patterns are the language Phase 6 will speak. If Jobs screens invent card grids or page-number pagination, the API and design system diverge. Keep cursor pagination, Table/DataList switching, and JobStatusBadge as non-negotiables. CommandPalette-lite should stay lite: navigation and actions, not a plugin platform. Toast vs Banner vs live region boundaries protect operators from noise while preserving trust during SSE degradation.


---

## 38. Pattern token reference (summary)

| Pattern | Key tokens |
|---------|------------|
| Table | row min, cell space, header bg, row hover, sticky z |
| DataList | stack space, separator border |
| Empty/Error | section space, semantic tones |
| Skeleton | `--bg-skeleton`, motion disable |
| Pagination | control spacing |
| Dialog/Drawer | scrim, elevated bg, modal/drawer widths, z |
| Toast | z-toast, tone bgs, stack gap |
| Tabs | accent underline, tab gap |
| Command palette | z-command, elevated bg, control heights |
| JobStatusBadge | badge + status semantic colors |
| CodeBlock | `--code-*` |
| FormField | stack space, error danger tokens |

### Pattern review questions

1. Does this pattern fetch data? If yes, it belongs in features, not `@jobinn/ui`.  
2. Does a jobs collection use cards? If yes, reject.  
3. Are loading/empty/error slots defined?  
4. Are focus and Esc behaviors inherited correctly for overlays?  
5. Are announcements policy-compatible for any live updates?


---

## 39. Pattern dependency graph (textual)

FormField → Input/Select/Textarea/Switch  
JobStatusBadge → Badge + JobStateIcon  
Table → Checkbox + IconButton + JobStatusBadge (cells)  
DataList → JobStatusBadge + IconButton  
CodeBlock → CopyButton → IconButton  
Dialog → Button (+ FormField children)  
ConfirmDialog → Dialog  
Drawer → same focus layer as Dialog  
ToastRegion → Toast  
CommandPalette → Input + listbox options + icons  
Tabs → Button-like tabs  
Pagination → Button  
EmptyState/ErrorState → Button + Icon  
Skeleton → none  

### Acceptance tests per pattern (minimum)

| Pattern | Minimum tests |
|---------|---------------|
| Table | renders headers/rows; sort aria; empty slot |
| Dialog | open focus; Esc; restore |
| JobStatusBadge | six statuses + DLQ text |
| Pagination | next disabled when !hasNext |
| CommandPalette | filter + Enter selects |
| FormField | error id linkage |
| Toast | polite live region exists |

Phase 12 maps these to Vitest/Testing Library suites inside `packages/ui`.


---

## 40. Closing note

Patterns translate Jobinn’s ops workflows into reusable UI without fetching `/v1` themselves. The jobs collection contract, cursor pagination, and non-color status encoding are the three rules most likely to be violated under delivery pressure — defend them in review. CommandPalette-lite should remain an accelerator, not a product surface that rivals the SideNav.


---

## 41. Example TypeScript export surface

```ts
export { Table } from "./table";
export { DataList } from "./data-list";
export { EmptyState, ErrorState, Skeleton } from "./feedback";
export { CursorPagination } from "./pagination";
export { Dialog, Drawer, ToastRegion, toast } from "./overlays";
export { Tabs } from "./tabs";
export { CommandPalette } from "./command-palette";
export { JobStatusBadge } from "./job-status-badge";
export { CodeBlock, CopyButton } from "./code";
export { FormField } from "./form-field";
```

Features import named patterns only. JobStatusBadge is the sole pattern tightly coupled to job status enums; other patterns remain domain-agnostic.

---

## Additional review notes

- Confirm documentation-only constraint: no React implementations in this file (components/02-patterns.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.
- Cross-link related design-system and component docs after edits.
- Record ADR amendments in-place rather than inventing page-local exceptions.
- Confirm documentation-only constraint: no React implementations in this file (components/02-patterns.md).
- Cite `@jobinn/ui`, Next.js dashboard P2-09, and WCAG 2.2 AA+ in downstream PRs.
- Reject hardcoded colors/spacing; use semantic tokens exclusively.
- Keep Phase 6 pages blocked until Phase 5 exit checklists are green.
- Preserve cool ink/slate + electric teal; avoid purple, cream-terracotta, broadsheet, glow, pill-spam.
- Prefer tables/lists for jobs; cards only as interaction containers.
- Ensure Review Checklist items remain unchecked `- [ ]` until human sign-off.
- Validate Mermaid diagrams render in the docs preview.

