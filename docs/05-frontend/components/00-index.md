# P5-C00 — Component Library Index

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-C00` |
| **Phase** | 5 — Design System / Components |
| **Status** | **Complete / Approved** — checklists green 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Package** | `@jobinn/ui` |
| **Depends on** | Design-system tokens + [`../design-system/06-icons.md`](../design-system/06-icons.md)–[`10-layout-system.md`](../design-system/10-layout-system.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Blocks** | Phase 6 page specs (must name components from this library) |

---

## 1. Purpose

Index the Jobinn **component library**: taxonomy (**primitives → patterns → navigation/feedback**), contribution rules, versioning expectations, and reading order. This phase specifies **APIs and behavior** — not React implementations and **not** page compositions.

Feel targets: Stripe Dashboard discipline, Linear calm, GitHub density, Vercel restraint, Raycast command speed — **without** copying proprietary visuals. Visual system: cool ink/slate + electric teal; light default; dark + HC; tokens only.

---

## 2. Goals

| Goal ID | Goal |
|---------|------|
| LIB-G1 | Clear taxonomy so Phase 6 authors pick the right layer |
| LIB-G2 | Contribution gate prevents one-off dashboard components that belong in `@jobinn/ui` |
| LIB-G3 | Every component doc cites a11y + tokens |
| LIB-G4 | Exit criteria for Phase 5 library (separate from Phase 6 screens) |

---

## 3. Taxonomy

```mermaid
flowchart BT
  Tokens[Design tokens]
  Prim[Primitives]
  Pat[Patterns]
  Nav[Navigation / Feedback]
  Feat[apps/dashboard features]
  Pages[Phase 6 pages]

  Tokens --> Prim
  Prim --> Pat
  Prim --> Nav
  Pat --> Feat
  Nav --> Feat
  Feat --> Pages
```

| Layer | Doc | Examples | May contain domain job enums? |
|-------|-----|----------|-------------------------------|
| Primitives | [`01-primitives.md`](./01-primitives.md) | Button, Input, Badge | No (generic) |
| Patterns | [`02-patterns.md`](./02-patterns.md) | Table, Modal, JobStatusBadge | Yes, thin view-model |
| Navigation / Feedback | [`03-navigation-feedback.md`](./03-navigation-feedback.md) | SideNav, Banner, Progress | Labels only |
| Feature composites | `apps/dashboard/features/*` | `JobAttemptsTable` | Yes |
| Pages | Phase 6 | `/jobs` composition | Compose only |

**Rule:** If it is reused across ≥2 features and has no API fetching, it belongs in `@jobinn/ui`. If it calls BFF/SSE, it stays in `features/`.

---

## 4. Catalog

### 4.1 Primitives

Button · Input · Select · Checkbox · Switch · Textarea · Badge · Avatar · Spinner · Tooltip · IconButton

### 4.2 Patterns

Table · DataList · EmptyState · ErrorState · Skeleton · Pagination (cursor) · Modal/Dialog · Drawer · Toast · Tabs · CommandPalette-lite · JobStatusBadge · CodeBlock · CopyButton · FormField

### 4.3 Navigation / Feedback

SideNav · Breadcrumbs · PageHeader · ConfirmDialog · Banner · Progress (long jobs)

### 4.4 Layout (design-system)

AppShell · PageFrame · OverlayPortal — specified in [`../design-system/10-layout-system.md`](../design-system/10-layout-system.md); implemented in `@jobinn/ui`.

---

## 5. Contribution rules

1. **RFC lite:** New component → short ADR in PR (problem, alternatives, token needs, a11y).  
2. **Tokens only:** No hex, raw px spacing, or ad-hoc z-index.  
3. **A11y first:** Roles, keyboard, focus rings, labels documented before merge.  
4. **No page composition** in library stories beyond minimal harness.  
5. **API shape:** Prefer variant props over boolean prop explosion; document states: default/hover/focus/active/disabled/loading/error.  
6. **Naming:** PascalCase components; `variant` / `size` / `tone` consistent.  
7. **Ban cards by default** for collection UIs — reviewers reject job card grids.  
8. **Icons:** Only via `@jobinn/ui` Icon registry (`06-icons.md`).  
9. **Dependency:** `packages/ui` must not import `apps/dashboard` or domain packages.  
10. **Testing:** Unit + a11y story required for primitives/patterns.

---

## 6. Versioning & stability

| Level | Meaning |
|-------|---------|
| Draft (Phase 5 docs) | Spec unstable until Phase 5 exit |
| Experimental | Implemented; API may break |
| Stable | Semver; changelog |

Phase 12 implements from these specs. Breaking prop renames after Stable require major version of `@jobinn/ui`.

---

## 7. Decision — Headless vs styled (ADR-P5-LIB-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Fully headless (Radix-only wrappers) | Max flexibility | Slow consistency | Partial |
| **Radix/react-aria primitives + Jobinn styles** | A11y + tokens | Dependency care | **Select** |
| Fully custom from scratch | Control | Reinvent focus traps | Reject |

Use accessible headless foundations where they accelerate AA+; skin exclusively with Jobinn tokens.

---

## 8. Reading order

1. Design-system tokens + themes + icons + a11y + layout  
2. This index  
3. Primitives → Patterns → Navigation/Feedback  
4. Only then Phase 6 pages

---

## 9. Phase 5 library exit criteria (≠ Phase 6)

- [x] All catalog components have API sketches + states + a11y notes  
- [x] Token-only rule enforced in docs  
- [x] JobStatusBadge + Table/DataList card policy clear  
- [x] Command palette-lite specified  
- [x] Contribution rules accepted  
- [x] Cross-links to P2-09 / WCAG 2.2 AA+ present  

Phase 6 exit (screens) is **separate** — see [`../README.md`](../README.md).

---

## 10. Review Checklist

- [x] Taxonomy primitives → patterns → nav/feedback complete
- [x] Catalog lists match docs 01–03
- [x] Contribution rules include tokens + a11y + anti-card
- [x] Feature vs ui ownership clear
- [x] Phase 5 vs Phase 6 exit criteria separated
- [x] Headless+tokens ADR recorded
- [x] No page compositions in index
- [x] `@jobinn/ui` named as package

---

## 11. Related

- [`01-primitives.md`](./01-primitives.md)
- [`02-patterns.md`](./02-patterns.md)
- [`03-navigation-feedback.md`](./03-navigation-feedback.md)
- [`../README.md`](../README.md)
