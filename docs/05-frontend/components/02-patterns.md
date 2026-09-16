# P5-C02 — Patterns

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-C02` |
| **Phase** | 5 — Design System / Components |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Visual system** | Monochrome ash + burnt-orange brand via semantic tokens |
| **Package** | `@joborc/ui` (+ dashboard `components/charts` wrappers) |
| **Depends on** | [`01-primitives.md`](./01-primitives.md), [`00-index.md`](./00-index.md), design-system 06–10, job schema, [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Stack notes** | TanStack Table · Recharts · RHF + Zod (features) · Framer Motion |
| **Quality bar** | Dense tables · honest empty/error · constrained charts · Raycast-speed command |

---

## 1. Purpose

Specify **patterns**: reusable composites built from primitives for the JobOrc dashboard under the monochrome + orange system.

Patterns may encode **thin domain presentation** (`StatusBadge`, `PriorityBadge`, `QueueBadge`) but **must not** fetch APIs, own SSE clients, or run TanStack Query inside `@joborc/ui`.

**Prefer Table for job collections.** Cards are first-class for **interaction containers** and metrics — not for infinite job card grids.

**Documentation only** — API sketches, states, a11y, token refs. No Phase 6 pages.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| PAT-G1 | Data patterns support comfortable / compact density |
| PAT-G2 | Table covers sticky header, sort, filter, column visibility, bulk, keyboard |
| PAT-G3 | Overlays share focus / Esc behavior |
| PAT-G4 | Charts never rainbow — gray + brand + success + danger |
| PAT-G5 | Card has canonical slots; MetricCard is the KPI variant |
| PAT-G6 | Command palette delivers speed without cloning Raycast UI |
| PAT-G7 | Status always text + icon + tone tokens |

---

## 3. Scope

### In scope

Card · MetricCard · Table · Search · Filters · Modal/Dialog · Drawer · Toast · Tabs · Breadcrumb · Timeline · StatusBadge · PriorityBadge · QueueBadge · CodeViewer · JSONViewer · LogViewer · ActivityFeed · Charts · Pagination · Skeleton · EmptyState · ErrorState · FormField · CommandPalette · ConfirmDialog

### Out of scope

AppShell / SideNav / TopBar / PageHeader / Banner / Progress (nav doc), feature tables with fetching, screen layouts.

> **Note:** ConfirmDialog is catalogued with patterns (destructive specialization of Dialog) and cross-linked from navigation docs. Breadcrumb primitive-pattern lives here; shell Breadcrumbs composition also appears in nav.

---

## 4. Shared rules

- Tokens only for color / spacing / radius / shadow / z-index.  
- Card radius is low and restrained: square to `--joborc-radius-sm`/`lg` depending on semantic role; avoid oversized soft cards.
- Density via CSS variables from DensityProvider.  
- Live announcements per a11y rules.  
- Visual: ash monochrome + orange brand; no glow modals, purple, or rainbow charts.
- No page-local Card / Button / Badge duplicates.

---

## 5. Card

Canonical surface for interactive or self-contained sections (settings groups, metric tiles, wizard steps) — **not** a substitute for Table rows.

```ts
export interface CardProps {
  children: React.ReactNode;
  className?: string; // tokenized utilities only if needed
}

export interface CardHeaderProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export interface CardContentProps {
  children: React.ReactNode;
}

export interface CardFooterProps {
  children: React.ReactNode;
}
```

### Canonical slots

```text
Card
├── CardHeader     → title · description · actions
├── CardContent    → body
└── CardFooter     → secondary actions / meta
```

### Tokens

`--bg-elevated`, `--border`, low-radius semantic tokens, `--shadow-card`.

### Anti-patterns

`JobCardGrid`; nesting Tables inside Cards without reason; using Card as the only layout for entire pages (prefer PageHeader + content).

### Decision (ADR-P5-PAT-001) — Cards allowed when

| Use | Verdict |
|-----|---------|
| Job collection browsing | **Reject** — use Table |
| KPI / metric tile | **Allow** — MetricCard |
| Settings section container | **Allow** |
| Marketing highlight | **Allow** sparingly |

---

## 6. MetricCard

```ts
export interface MetricCardProps {
  label: string;
  value: React.ReactNode; // tabular nums
  delta?: {
    value: string;
    tone?: 'success' | 'danger' | 'neutral';
  };
  sparkline?: React.ReactNode; // Sparkline chart slot
  href?: string;
  loading?: boolean;
}
```

Composes Card slots. Value uses metric typography tokens. Delta never color-only — include sign/text. Loading → Skeleton inside card.

---

## 7. Table

Primary pattern for jobs, queues, workers, attempts, audit — semantic `<table>` powered by **TanStack Table**.

```ts
export interface TableColumnDef<T> {
  id: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  align?: 'start' | 'end';
  enableSorting?: boolean;
  enableHiding?: boolean;
  size?: number | string; // prefer tokenized fr/minmax
}

export interface TableProps<T> {
  columns: TableColumnDef<T>[];
  data: T[];
  getRowId: (row: T) => string;
  density?: 'comfortable' | 'compact';
  stickyHeader?: boolean; // default true for long lists
  stickyFirstColumn?: boolean;
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  columnFilters?: ColumnFiltersState;
  onColumnFiltersChange?: OnChangeFn<ColumnFiltersState>;
  columnVisibility?: VisibilityState;
  onColumnVisibilityChange?: OnChangeFn<VisibilityState>;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  /** Bulk action bar when selection non-empty */
  bulkActions?: React.ReactNode;
  caption?: string;
  empty?: React.ReactNode;
  loading?: boolean;
}
```

### Required capabilities

| Capability | Behavior |
|------------|----------|
| Sticky header | `position: sticky`; `--z-sticky`; header bg token |
| Sort | Button in `th`; `aria-sort` |
| Filter | Column filters + Filters pattern above table |
| Column visibility | Dropdown menu of checkable columns |
| Bulk selection | Checkbox column + bulk bar |
| Keyboard | Tab to sort controls; row action IconButtons labelled; selection Space |

### Tokens

`--table-row-min-*`, `--space-table-cell-*`, `--border-subtle`, `--bg-table-header`, `--bg-row-hover`, `--z-sticky`.

### States

Loading → Skeleton rows. Empty → EmptyState. Error → ErrorState (feature). Sorting → `aria-sort`.

### A11y

Real table semantics — not `div` grid soup. Selection checkboxes labelled. Do not wrap each row in Card.

### Decision (ADR-P5-PAT-002) — Virtualization

Defer until measured; cursor/page size keeps DOM bounded. Hook point documented for later.

### Decision (ADR-P5-PAT-003) — TanStack Table

| Option | Verdict |
|--------|---------|
| Homegrown table state | Reject |
| **TanStack Table + JobOrc chrome** | **Select** |

---

## 8. Search

```ts
export interface SearchProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** Debounce ms — feature may own debounce; UI may offer helper */
  debounceMs?: number;
  size?: 'sm' | 'md' | 'lg';
  'aria-label'?: string; // default "Search"
}
```

Composes Input `type="search"` + decorative Search icon addon. Clear control labelled. Prefer FormField when labelled visibly.

---

## 9. Filters

Toolbar pattern for faceted filters above Table.

```ts
export interface FilterChip {
  id: string;
  label: string;
  valueLabel: string;
  onRemove: () => void;
}

export interface FiltersProps {
  children: React.ReactNode; // Select / Popover filter controls
  chips?: FilterChip[];
  onClearAll?: () => void;
  search?: React.ReactNode; // Search slot
}
```

Layout: horizontal stack with wrap; chips use Badge subtle + dismiss IconButton. Mobile: Filters may open in Drawer.

---

## 10. Modal / Dialog

```ts
export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  modal?: boolean; // default true
}
```

Focus trap; restore focus; Esc closes; scrim click configurable. Tokens: `--z-modal`, `--bg-overlay-scrim`, `--bg-elevated`, `--radius-card`, `--modal-width-*`.

A11y: `role="dialog"` `aria-modal` labelledby/describedby. Initial focus: first field or primary — **not** destructive.

Prefer Drawer for bulky payload inspectors.

| Size | Use |
|------|-----|
| `sm` | Notices, short confirms |
| `md` | Forms, API key reveal |
| `lg` | Rare — prefer route or Drawer |

---

## 11. Drawer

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

## 12. Toast

```ts
export type ToastTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface ToastProps {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
  action?: { label: string; onClick: () => void };
}

export interface ToastRegionProps {
  toasts: ToastProps[];
  onDismiss: (id: string) => void;
}
```

User-initiated feedback only — not every SSE tick. `aria-live="polite"` (assertive disconnect → Banner). `--z-toast`.

| Event | Tone | Pattern |
|-------|------|---------|
| Copied / saved | success | Toast |
| Retry accepted | success / info | Toast |
| Validation fail | danger | FormField ± Toast |
| SSE disconnect | danger / warning | **Banner** |

---

## 13. Tabs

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

Roving tabindex; `tablist` / `tab` / `tabpanel`. Active indicator via brand or primary underline — not pill-tab spam. Job detail: Overview / Attempts / Payload / Events.

---

## 14. Breadcrumb

```ts
export interface BreadcrumbItem {
  label: string;
  href?: string; // omit for current
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
}
```

`nav aria-label="Breadcrumb"` + ordered list. Separators decorative. Truncate middle on narrow. Tokens: `--fg-muted` ancestors, `--fg` current. No card wrapper.

---

## 15. Timeline

```ts
export interface TimelineItem {
  id: string;
  timestamp: string; // display string from feature
  title: string;
  description?: string;
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger';
  icon?: JobOrcIconName;
}

export interface TimelineProps {
  items: TimelineItem[];
  empty?: React.ReactNode;
}
```

Vertical rail with tokenized markers. Used for attempt history, audit-lite. Never color-only — icon + text required.

---

## 16. StatusBadge

Domain status chip for jobs / attempts (replaces older `JobStatusBadge` naming in catalog; alias OK in `@joborc/ui`).

```ts
export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export interface StatusBadgeProps {
  status: JobStatus;
  deadLetter?: boolean;
  labelStyle?: 'full' | 'short';
  size?: 'sm' | 'md';
}
```

Composes Badge + JobStateIcon. Always visible text + icon + tone tokens.

---

## 17. PriorityBadge

```ts
export type Priority = 'low' | 'normal' | 'high' | 'critical';

export interface PriorityBadgeProps {
  priority: Priority;
  size?: 'sm' | 'md';
}
```

Tone mapping via semantic tokens (critical → danger family; high → warning; others neutral). Text always present.

---

## 18. QueueBadge

```ts
export interface QueueBadgeProps {
  name: string;
  /** Optional health hint — never color-only */
  health?: 'healthy' | 'degraded' | 'paused';
  size?: 'sm' | 'md';
}
```

Identifies queue context in tables and headers. Prefer monospace-leaning type token for queue names when specified in typography docs.

---

## 19. CodeViewer

```ts
export interface CodeViewerProps {
  code: string;
  language?: 'bash' | 'ts' | 'tsx' | 'text' | 'sql';
  copyable?: boolean;
  maxCollapsedLines?: number;
  lineNumbers?: boolean;
}
```

Theme-aware `--code-*` tokens. Expand control keyboard-accessible. Copy announces via toast — never announce secrets assertively.

---

## 20. JSONViewer

```ts
export interface JSONViewerProps {
  value: unknown;
  copyable?: boolean;
  defaultCollapsed?: boolean;
  maxCollapsedLines?: number;
}
```

Pretty-print via safe stringify; collapse large trees. Prefer for payloads over inventing business pretty-printers. Builds on CodeViewer (`language` effectively json).

---

## 21. LogViewer

```ts
export interface LogLine {
  id: string;
  timestamp?: string;
  level?: 'debug' | 'info' | 'warn' | 'error';
  message: string;
}

export interface LogViewerProps {
  lines: LogLine[];
  follow?: boolean; // auto-scroll when at bottom
  search?: string;
  empty?: React.ReactNode;
}
```

Monospace; level tones from semantic tokens (error → danger, warn → warning). Virtualization optional later. Keyboard: searchable; do not trap focus inside endless scroll without escape.

---

## 22. ActivityFeed

```ts
export interface ActivityItem {
  id: string;
  actor?: string;
  summary: string;
  timestamp: string;
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger';
  href?: string;
}

export interface ActivityFeedProps {
  items: ActivityItem[];
  empty?: React.ReactNode;
}
```

List semantics. Prefer for org activity / audit teasers. Dense; not card-per-event.

---

## 23. Charts (Recharts)

Wrappers in `@joborc/ui` or `components/charts/` — pages pass data only.

```ts
export type ChartSeriesTone = 'neutral' | 'brand' | 'success' | 'danger';

export interface ChartSeries {
  id: string;
  label: string;
  tone: ChartSeriesTone; // REQUIRED — no freeform colors
  dataKey: string;
}

export type ChartType = 'area' | 'bar' | 'line' | 'donut' | 'sparkline';

export interface ChartProps {
  type: ChartType;
  data: Record<string, unknown>[];
  series: ChartSeries[];
  xKey?: string;
  height?: number; // maps to tokenized sizes preferred
  loading?: boolean;
  empty?: React.ReactNode;
}
```

### Palette rule (normative)

| Tone | Use |
|------|-----|
| `neutral` | Gray series, baselines, comparison |
| `brand` | Orange highlight series (one primary series max by default) |
| `success` | Healthy / succeeded metrics |
| `danger` | Failures / errors / breaches |

**Forbidden:** rainbow categorical palettes, purple series, random hex arrays in pages.

### Decision (ADR-P5-PAT-004) — Chart colors

| Option | Verdict |
|--------|---------|
| Recharts default palette | **Reject** |
| **Tokenized 4-tone JobOrc palette** | **Select** |

Tooltips / legends must not rely on color alone — include labels. Reduced motion: disable decorative animation.

---

## 24. Pagination

Align with API cursor / `page_token` — not page-number UX as primary.

```ts
export interface CursorPaginationProps {
  hasNext: boolean;
  hasPrev: boolean;
  onNext: () => void;
  onPrev: () => void;
  statusText?: string;
  disabled?: boolean;
}
```

### Decision (ADR-P5-PAT-005)

| Option | Verdict |
|--------|---------|
| Page numbers primary | Reject |
| **Prev / Next cursor** | **Select** |
| Infinite scroll only | Reject sole |

---

## 25. Skeleton

```ts
export interface SkeletonProps {
  width?: string;
  height?: string;
  variant?: 'text' | 'control' | 'row' | 'card';
  count?: number;
}
```

`--bg-skeleton`; shimmer off when `prefers-reduced-motion`. Approximate final geometry to reduce CLS.

---

## 26. EmptyState

```ts
export interface EmptyStateProps {
  icon?: JobOrcIconName;
  title: string;
  description?: string;
  action?: React.ReactNode;
}
```

Calm copy — no emoji. Zero entities vs zero-filter matches are different copy (feature-owned).

---

## 27. ErrorState

```ts
export interface ErrorStateProps {
  title: string;
  description?: string;
  code?: string; // JOBORC-* optional
  action?: React.ReactNode;
  tone?: 'danger' | 'warning';
}
```

Display only — does not parse errors for logic. Announce via polite live region when replacing a view.

---

## 28. FormField

```ts
export interface FormFieldProps {
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactElement;
}
```

Wires `htmlFor`, `aria-describedby`, `aria-invalid`. Canonical for Input / Select / Textarea / Switch. Features: React Hook Form + Zod at the form layer; FormField stays presentational.

---

## 29. CommandPalette

```ts
export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  icon?: JobOrcIconName;
  shortcut?: string;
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

Open: `Cmd/Ctrl+K` or `/` when not in a field. Combobox + listbox; Enter runs; Esc closes. Groups: Navigate, Jobs, Settings. `--z-command`. Destructive commands → ConfirmDialog after select. Features register commands; palette UI stays dumb.

### Decision (ADR-P5-PAT-006)

| Option | Verdict |
|--------|---------|
| Full Raycast clone | Reject |
| **Lite jump + actions** | **Select** |

---

## 30. ConfirmDialog

```ts
export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'neutral';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  confirmTextToType?: string;
}
```

Specializes Dialog. Cancel is safe default focus for `danger`. Confirm uses `Button variant="danger"`. Esc cancels. Loading locks confirm. Copy: verb + object titles; specific confirm labels (“Revoke key”, not “OK”).

### Decision (ADR-P5-PAT-007)

Reuse Dialog — do not invent a second modal system.

---

## 31. Pattern composition map

```mermaid
flowchart LR
  FormField --> Input
  FormField --> Select
  StatusBadge --> Badge
  PriorityBadge --> Badge
  QueueBadge --> Badge
  MetricCard --> Card
  Table --> StatusBadge
  Table --> Checkbox
  JSONViewer --> CodeViewer
  CodeViewer --> IconButton
  Dialog --> Button
  ConfirmDialog --> Dialog
  CommandPalette --> Input
  Charts --> tokens
```

---

## 32. Jobs collection contract (binding for Phase 6)

1. Use `Table` for ≥ `md` (or always on desktop).  
2. Stacked / responsive row alternative may use list density — **not** card grids.  
3. `StatusBadge` in a dedicated status column.  
4. Row actions: labelled IconButton or Dropdown.  
5. Cursor `Pagination` footer.  
6. No `JobCardGrid` without Phase 5 amendment ADR.

---

## 33. Empty vs Error vs zero-filter

| Condition | Pattern |
|-----------|---------|
| Never had data | EmptyState onboarding |
| Filters match nothing | EmptyState + clear filters |
| API failure | ErrorState retry |
| Loading | Skeleton |

---

## 34. Testing

| Pattern | Focus |
|---------|-------|
| Table | semantics, sort aria, selection, column visibility, keyboard |
| Card / MetricCard | slots, loading skeleton |
| Dialog / Drawer / Confirm | trap, restore, Esc, danger focus |
| Toast | live region |
| CommandPalette | combobox a11y |
| Status / Priority / Queue badges | text + icon; color not only |
| Charts | only 4 tones; legend labels |
| FormField | error linkage |
| LogViewer / JSONViewer | keyboard expand / copy |

---

## 35. Implementation order (Phase 12)

1. FormField + Dialog + ConfirmDialog + Toast  
2. Card + MetricCard + Skeleton + Empty / Error  
3. Table (TanStack) + Search + Filters + Pagination  
4. StatusBadge / PriorityBadge / QueueBadge  
5. CodeViewer / JSONViewer / LogViewer / Timeline / ActivityFeed  
6. Tabs + Drawer + Breadcrumb  
7. Charts wrappers (Recharts + palette)  
8. CommandPalette  
9. Storybook a11y + density + dark  

---

## 36. Export surface (documentation target)

```ts
export { Card, CardHeader, CardContent, CardFooter } from './card';
export { MetricCard } from './metric-card';
export { Table } from './table';
export { Search } from './search';
export { Filters } from './filters';
export { Dialog, Drawer, ToastRegion, toast } from './overlays';
export { Tabs } from './tabs';
export { Breadcrumb } from './breadcrumb';
export { Timeline } from './timeline';
export { StatusBadge, PriorityBadge, QueueBadge } from './badges';
export { CodeViewer, JSONViewer, LogViewer } from './code';
export { ActivityFeed } from './activity-feed';
export { Chart } from './charts';
export { CursorPagination } from './pagination';
export { Skeleton, EmptyState, ErrorState } from './feedback';
export { FormField } from './form-field';
export { CommandPalette } from './command-palette';
export { ConfirmDialog } from './confirm-dialog';
```

---

## 37. Decision log

| ADR | Selection |
|-----|-----------|
| PAT-001 | Cards for containers/metrics — not job grids |
| PAT-002 | Defer table virtualization |
| PAT-003 | TanStack Table + JobOrc chrome |
| PAT-004 | Chart palette: gray + brand + success + danger |
| PAT-005 | Cursor prev/next pagination |
| PAT-006 | Command palette lite |
| PAT-007 | ConfirmDialog specializes Dialog |

---

## 38. FAQ

**Q: Can pages pass custom chart colors?**  
A: No — only `ChartSeriesTone`.

**Q: Is DataList still a thing?**  
A: Prefer Table + responsive column hiding; stacked row layouts may live as a Table density/responsive mode. Do not revive card grids under a new name.

**Q: RHF inside `@joborc/ui`?**  
A: No — features own RHF + Zod; FormField is dumb wiring.

**Q: CopyButton?**  
A: Prefer IconButton / CodeViewer `copyable` — no separate catalog primitive required.

---

## 39. Review Checklist

- [ ] All catalog patterns specified with APIs  
- [ ] Card slots + MetricCard documented; anti-job-card-grid stated  
- [ ] Table: sticky, sort, filter, visibility, bulk, keyboard  
- [ ] Charts palette constraint (4 tones) + ADR  
- [ ] StatusBadge / PriorityBadge / QueueBadge covered  
- [ ] Code / JSON / Log viewers + ActivityFeed + Timeline  
- [ ] Search + Filters + Pagination (cursor)  
- [ ] CommandPalette + ConfirmDialog ADRs  
- [ ] Overlay focus / Esc cited  
- [ ] Tokens only; monochrome + orange respected
- [ ] No page compositions; no fetching in `@joborc/ui`  
- [ ] `@joborc/ui`, P2-09, WCAG 2.2 AA+ cited  

---

## 40. Related

- [`00-index.md`](./00-index.md)
- [`01-primitives.md`](./01-primitives.md)
- [`03-navigation-feedback.md`](./03-navigation-feedback.md)
