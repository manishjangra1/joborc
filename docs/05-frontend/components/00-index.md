# P5-C00 — Component Library Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-C00` |
| **Phase** | 5 — Design System / Components |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Visual system** | **Ash & Lime** — monochrome foundation + neon-lime brand `#D9FF3F` |
| **Packages** | `@joborc/tokens` · `@joborc/ui` |
| **Depends on** | Design-system tokens + [`../design-system/06-icons.md`](../design-system/06-icons.md)–[`10-layout-system.md`](../design-system/10-layout-system.md), [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Blocks** | Phase 6 page specs (must name components from this library) |

---

## 1. Purpose

Index the JobOrc **component library** after the **Ash & Lime** redesign: taxonomy (**primitives → patterns → navigation/feedback**), stack contracts, contribution gates, ownership boundaries, and reading order.

This phase specifies **APIs, behavior, and visual slots** — not React implementations and **not** page compositions.

Feel targets remain Stripe Dashboard discipline, Linear calm, GitHub density, Vercel restraint, Raycast command speed — **without** copying proprietary visuals. Brand signal is **neon lime on ash/monochrome**, not teal-on-ink.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| LIB-G1 | Clear taxonomy so Phase 6 authors pick the right layer |
| LIB-G2 | Contribution gate prevents one-off dashboard primitives/cards/buttons |
| LIB-G3 | Every component doc cites a11y + semantic tokens from `@joborc/tokens` |
| LIB-G4 | Normative stack: shadcn/ui foundation + JobOrc wrappers in `@joborc/ui` |
| LIB-G5 | Charts, tables, forms share one interaction grammar |
| LIB-G6 | Exit criteria for Phase 5 library remain separate from Phase 6 screens |

---

## 3. Normative stack

| Layer | Choice | Role |
|-------|--------|------|
| App framework | **Next.js App Router** + **TypeScript** | Dashboard shell & routes |
| Styling | **Tailwind CSS** + semantic CSS variables from **`@joborc/tokens`** | Surfaces, type, space, motion |
| Accessible primitives | **shadcn/ui** (Radix-based) | Focus traps, dialogs, menus, form controls |
| JobOrc skin / patterns | **`@joborc/ui`** | Tokenized wrappers, re-exports, and composites on top of shadcn |
| Tables | **TanStack Table** | Sort, filter, column visibility, selection, sticky headers |
| Server state | **TanStack Query** | Features only — never inside `@joborc/ui` |
| Forms | **React Hook Form** + **Zod** | Features wire schema; `FormField` stays presentation |
| Charts | **Recharts** | Area / Bar / Line / Donut / Sparkline — palette constrained |
| Icons | **Lucide React** via `@joborc/ui` registry | No direct Lucide sprawl in features |
| Motion | **Framer Motion** | Presence & hierarchy; honor `prefers-reduced-motion` |
| Themes | **next-themes** | Light / dark (+ HC via token sheet) |

### 3.1 Package vs app ownership

| Concern | Home |
|---------|------|
| Semantic CSS variables, radii, shadows, chart hues | `@joborc/tokens` |
| JobOrc-styled primitives & patterns (or shadcn re-exports skinned to tokens) | `@joborc/ui` |
| Local shadcn copies configured to JobOrc tokens (dashboard scaffolding) | `apps/dashboard/components/ui/` |
| Layout chrome (AppShell, SideNav, TopBar) | `@joborc/ui` and/or `components/layout/` consuming tokens |
| Chart wrappers | `@joborc/ui` and/or `components/charts/` — **never** rainbow series in pages |
| Data fetching, SSE, BFF clients | `features/*`, `services/*` — **not** `@joborc/ui` |

**Rule for Phase 6:** Pages must not invent one-off buttons, cards, badges, or chart color arrays. Compose from this catalog.

---

## 4. Visual contract (Ash & Lime)

| Token concern | Normative direction |
|---------------|---------------------|
| Foundation | Monochrome ash / graphite surfaces |
| Brand | Neon lime **`#D9FF3F`** → exposed only as semantic tokens (e.g. `--brand`, `--accent`) — **never hardcode hex in components** |
| Cards | Radius **16px** (`--radius-card`); subtle border + restrained shadow |
| Charts | Gray + brand lime + success + danger **only** |
| Buttons | See §4.1 |

### 4.1 Button variant map (library-wide)

| Variant | Appearance | Use |
|---------|------------|-----|
| **Primary** | Black background / white text | Default main action |
| **Secondary** | White + border | Secondary actions |
| **Ghost** | Transparent | Tertiary / toolbar |
| **Accent** | Brand lime | Marketing CTA / rare key highlight — **sparingly** |
| **Danger** | Red semantic | Destructive |
| Loading / disabled | Built into Button & IconButton | Width-stable loading |

Primary is **ink black**, not lime fill. Lime accent is intentional and scarce.

### 4.2 Anti-patterns (reject in review)

- Hardcoded colors, spacing, or z-index
- Page-local Button/Card duplicates
- Rainbow Recharts palettes
- Purple/indigo SaaS gradients; cream–terracotta clichés; glow primaries; emoji status
- Card grids for job collections (prefer Table)
- Direct `lucide-react` imports bypassing the icon registry

---

## 5. Taxonomy

```mermaid
flowchart BT
  Tokens["@joborc/tokens"]
  Shadcn[shadcn/ui primitives]
  Prim[Primitives]
  Pat[Patterns]
  Nav[Navigation / Feedback]
  Feat[apps/dashboard features]
  Pages[Phase 6 pages]

  Tokens --> Prim
  Tokens --> Pat
  Tokens --> Nav
  Shadcn --> Prim
  Prim --> Pat
  Prim --> Nav
  Pat --> Feat
  Nav --> Feat
  Feat --> Pages
```

| Layer | Doc | Examples | Domain enums? |
|-------|-----|----------|---------------|
| Primitives | [`01-primitives.md`](./01-primitives.md) | Button, Input, Dropdown, Popover | No |
| Patterns | [`02-patterns.md`](./02-patterns.md) | Card, Table, StatusBadge, Charts | Thin view-model only |
| Navigation / Feedback | [`03-navigation-feedback.md`](./03-navigation-feedback.md) | AppShell, SideNav, Banner | Labels only |
| Feature composites | `features/*` | `JobAttemptsTable` | Yes + fetching |
| Pages | Phase 6 | `/jobs` composition | Compose only |

**Ownership rule:** Reused across ≥2 features and no API fetching → `@joborc/ui` (or shared pattern). Fetches BFF/SSE → `features/`.

---

## 6. Catalog

### 6.1 Primitives

Button · IconButton · Input · Textarea · Select · Checkbox · Switch · Badge · Avatar · Spinner · Tooltip · Dropdown · Popover · Label · Separator

### 6.2 Patterns

Card (canonical slots) · MetricCard · Table · Search · Filters · Modal/Dialog · Drawer · Toast · Tabs · Breadcrumb · Timeline · StatusBadge · PriorityBadge · QueueBadge · CodeViewer · JSONViewer · LogViewer · ActivityFeed · Charts (Area / Bar / Line / Donut / Sparkline) · Pagination · Skeleton · EmptyState · ErrorState · FormField · CommandPalette · ConfirmDialog

### 6.3 Navigation / Feedback

AppShell · SideNav (dark) · TopBar · PageHeader · Banner · Progress · Breadcrumbs

---

## 7. Dashboard folder structure (target)

```text
app/
features/
components/
components/ui/          # shadcn-based, wired to JobOrc tokens
components/layout/
components/charts/
hooks/
lib/
services/
store/
types/
config/
styles/
```

Monorepo packages remain authoritative for shared design system:

```text
packages/tokens/   → @joborc/tokens
packages/ui/       → @joborc/ui
```

Dashboard may keep local `components/ui` shadcn copies **configured to JobOrc tokens**; product patterns still prefer `@joborc/ui` exports so Phase 6 does not fork chrome.

---

## 8. Contribution rules

1. **RFC / ADR gate:** New component → short ADR in PR (problem, alternatives, token needs, a11y, why not compose existing).
2. **Tokens only:** No hex, raw px spacing, or ad-hoc z-index in component source.
3. **A11y first:** Roles, keyboard, focus rings, labels documented before merge; WCAG 2.2 AA+.
4. **No page composition** in library stories beyond minimal harness.
5. **API shape:** Prefer `variant` / `size` / `tone` over boolean prop explosion; document states: default / hover / focus / active / disabled / loading / error.
6. **Naming:** PascalCase components; consistent prop vocabulary.
7. **No duplicate primitives:** Reviewers reject page-local buttons/cards/inputs.
8. **Icons:** Lucide only via `@joborc/ui` registry ([`06-icons.md`](../design-system/06-icons.md)).
9. **Dependency:** `packages/ui` must not import `apps/dashboard` or domain packages.
10. **Charts:** Series colors from chart tokens only (gray + brand + success + danger).
11. **Testing:** Unit + a11y story required for primitives/patterns before Stable.
12. **shadcn sync:** Upstream shadcn updates must re-bind CSS variables to `@joborc/tokens` — never ship default shadcn theme colors.

---

## 9. Decision — Foundation stack (ADR-P5-LIB-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Fully custom from scratch | Max control | Reinvent focus traps, menus | Reject |
| Headless-only (no skin package) | Flexible | Inconsistent Ash & Lime | Reject |
| **shadcn/ui + `@joborc/tokens` + `@joborc/ui` wrappers** | A11y + speed + brand | Must police defaults | **Select** |
| Copy-paste components per page | Fast short-term | Library death | Reject |

Use shadcn/Radix where it accelerates AA+; skin exclusively with JobOrc semantic tokens; expose JobOrc APIs from `@joborc/ui`.

### 9.1 Decision — Primary vs accent (ADR-P5-LIB-002)

| Alternative | Verdict |
|-------------|---------|
| Lime as default primary button fill | Reject — too loud for ops density |
| **Black primary + sparse lime accent** | **Select** |

---

## 10. Versioning & stability

| Level | Meaning |
|-------|---------|
| Draft / Revised | Spec may still move with redesign waves |
| Experimental | Implemented; API may break |
| Stable | Semver; changelog in `packages/ui` |

Breaking prop renames after Stable require major version of `@joborc/ui`.

---

## 11. Reading order

1. Design-system tokens, colors (Ash & Lime), themes, icons, a11y, layout  
2. This index  
3. [`01-primitives.md`](./01-primitives.md) → [`02-patterns.md`](./02-patterns.md) → [`03-navigation-feedback.md`](./03-navigation-feedback.md)  
4. Only then Phase 6 pages

---

## 12. Phase 5 library exit criteria (≠ Phase 6)

- [ ] All catalog components have API sketches + states + a11y notes  
- [ ] Token-only + Ash & Lime button/chart rules enforced in docs  
- [ ] shadcn + `@joborc/ui` ownership clear  
- [ ] Table (TanStack) + Chart palette constraints documented  
- [ ] Card slots + anti-duplicate-primitive rules accepted  
- [ ] Contribution RFC gate accepted  
- [ ] Cross-links to P2-09 / WCAG 2.2 AA+ present  

Phase 6 exit (screens) is **separate** — see [`../README.md`](../README.md).

---

## 13. Review Checklist

- [ ] Taxonomy primitives → patterns → nav/feedback complete  
- [ ] Catalog lists match docs 01–03  
- [ ] Normative stack table present (shadcn, TanStack, RHF, Zod, Recharts, etc.)  
- [ ] Ash & Lime visual + button variants documented  
- [ ] Folder structure + package ownership documented  
- [ ] Contribution rules include tokens + a11y + RFC + no page-local duplicates  
- [ ] ADR-P5-LIB-001 / LIB-002 recorded  
- [ ] No page compositions in index  
- [ ] `@joborc/tokens` and `@joborc/ui` named  

---

## 14. Related

- [`01-primitives.md`](./01-primitives.md)
- [`02-patterns.md`](./02-patterns.md)
- [`03-navigation-feedback.md`](./03-navigation-feedback.md)
- [`../design-system/00-index.md`](../design-system/00-index.md)
- [`../README.md`](../README.md)
