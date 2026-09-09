# P5-09 — Accessibility Rules

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-09` |
| **Phase** | 5 — Design System |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`07-theme-rules.md`](./07-theme-rules.md), [`08-responsive-rules.md`](./08-responsive-rules.md), [`06-icons.md`](./06-icons.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) (SSE), WCAG 2.2 AA+ |
| **Consumers** | All `@jobinn/ui` primitives/patterns; `apps/dashboard` features |
| **Quality bar** | GitHub + Stripe a11y seriousness; Linear keyboard speed; Raycast command reachability |

---

## 1. Purpose

Bind Jobinn’s design system to **WCAG 2.2 Level AA** as the **minimum**, with selected **AAA** practices where cheap (focus visibility, non-color status). This document is the accessibility law for `@jobinn/ui` and the Next.js dashboard architecture in `JOBINN-P2-09`.

Coverage: keyboard navigation, **tokenized focus rings**, forms, status/color, **live regions for SSE job updates**, dialogs, tables, and testing gates. Phase 6 screens must cite these rules; they may not invent one-off a11y hacks.

**Documentation only** — interface sketches are contracts.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| A11Y-G1 | WCAG 2.2 AA+ baseline for MVP dashboard | Checklist + CI axe on critical routes |
| A11Y-G2 | Full keyboard operability for primary jobs flows | No mouse-only actions |
| A11Y-G3 | Visible focus always from tokens | No `outline: none` without replacement |
| A11Y-G4 | SSE updates announced without chaos | Live region policy |
| A11Y-G5 | Job state never color-only | Icon + text (+ optional tooltip) |
| A11Y-G6 | Forms associated and error-linked | Field primitive contract |

---

## 3. Scope

### 3.1 In scope

Global a11y requirements, focus, keyboard, ARIA patterns used by library components, SSE live regions, motion, contrast, testing.

### 3.2 Out of scope

- Full legal VPAT prose (Enterprise pack later).  
- Screen-by-screen Phase 6 annotations (they **reference** this doc).  
- Mobile native a11y.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| A11Y-R01 | Conform to WCAG 2.2 AA for in-scope dashboard UI | P0 |
| A11Y-R02 | Focus indicators use `--focus-ring-*` tokens; 3:1+ against adjacent | P0 |
| A11Y-R03 | All interactive elements reachable and activatable via keyboard | P0 |
| A11Y-R04 | Job status uses text + icon; color supplementary | P0 |
| A11Y-R05 | SSE-driven changes use intentional live regions / polite announcements | P0 |
| A11Y-R06 | Modals/drawers: focus trap, restore, `Esc` | P0 |
| A11Y-R07 | Forms: label, describe, error linkage | P0 |
| A11Y-R08 | Hit targets meet responsive target tokens | P0 |
| A11Y-R09 | `prefers-reduced-motion` honored | P0 |
| A11Y-R10 | Language `lang` on document; UI strings not icon-only | P0 |

---

## 5. Decision — Baseline level (ADR-P5-A11Y-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| AA only | Industry standard | Misses useful AAA | Accept floor |
| **AA + selective AAA** | Better focus, contrast options | Slightly more design work | **Select (“AA+”)** |
| AAA everywhere | Ideal | Blocks MVP density | Reject blanket |

**AA+ means:** AA mandatory; plus (1) enhanced focus, (2) contrast theme, (3) target size diligence, (4) status text always visible, (5) consistent help text patterns.

---

## 6. Keyboard navigation model

### 6.1 Global

| Key | Behavior |
|-----|----------|
| `Tab` / `Shift+Tab` | Move through tab order; skip `aria-hidden` inert |
| `Enter` / `Space` | Activate buttons; Space toggles switches/checkboxes |
| `Esc` | Close topmost overlay (menu, dialog, drawer, command palette) |
| Arrow keys | Within composite widgets (Tabs, menus, listboxes, command results) |
| `/` or `Cmd/Ctrl+K` | Open Command Palette-lite (pattern) |

### 6.2 Skip link

Root layout provides “Skip to main content” as first focusable control; target `#main` on content landmark. Uses same focus ring tokens.

### 6.3 Landmarks

```html
<!-- Contractual structure for app shell -->
<header> <!-- top bar -->
<nav aria-label="Primary"> <!-- side nav -->
<main id="main"> <!-- page -->
```

Do not nest multiple `main`. Complementary regions (filters) use `aria-label`.

### 6.4 Roving tabindex

Tabs, side nav sections, command results, and menu patterns use **roving tabindex** — one tab stop into the widget, arrows move selection. Documented per pattern in `components/`.

### 6.5 Keyboard traps

Forbidden except intentional modal/drawer traps. SSE reconnect banners must not trap.

---

## 7. Focus rings (tokenized)

### 7.1 Decision (ADR-P5-A11Y-002)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Browser default outline | Free | Inconsistent with teal brand; hard to theme | Reject sole |
| **Tokenized ring** (`box-shadow` / outline color tokens) | Themeable; HC thicker | Need discipline | **Select** |
| Background fill only | Soft | Easy to miss; fails 1.4.11 often | Reject |

**Tokens (normative names):**

| Token | Role |
|-------|------|
| `--focus-ring-color` | Teal-family on light/dark; HC boosted |
| `--focus-ring-width` | Standard width |
| `--focus-ring-width-hc` | More contrast |
| `--focus-ring-offset` | Gap from control edge |
| `--focus-ring-offset-color` | Matches surface to create separation |

**Rules:**

1. Never `outline: none` without applying the focus token recipe.  
2. `:focus-visible` preferred over `:focus` for mouse users.  
3. Invalid fields use `--focus-ring-color-danger` when focused + error.  
4. Focus ring must remain visible on accent-filled primary buttons (offset obligatory).

```ts
/** CSS utility contract in @jobinn/ui */
export type FocusRingVariant = 'default' | 'danger' | 'inset';
```

---

## 8. Color and job states

### 8.1 Non-color encoding (binding)

Job states (`queued`, `running`, `succeeded`, `failed`, `retrying`, `cancelled`, DLQ facet):

| Channel | Required? |
|---------|-----------|
| Visible text label | **Yes** |
| Icon (`JobStateIcon`) | **Yes** in badges/lists |
| Semantic color token | Yes, supplementary |
| Shape/pattern | Optional extra in charts |

**Forbidden:** Dot of color with no text in the primary jobs table. Compact mode may truncate label visually **only if** `aria-label` on the cell still speaks the status — prefer abbreviated text (“Fail”) over none.

### 8.2 Contrast

- Text/UI components meet 4.5:1 (normal text) / 3:1 (large/UI) as applicable.  
- HC theme targets higher separation.  
- Teal accent on light: verify against `--bg` and on filled buttons against button fg token.  
- Charts: patterns or labels, not hue alone.

---

## 9. Live regions & SSE job updates

`JOBINN-P2-09` selects **SSE** for job list/detail. Accessibility risk: silent visual row updates vs announcement storms.

### 9.1 Decision (ADR-P5-A11Y-003)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Announce every SSE event | Transparent | Unusable noise | Reject |
| **Contextual policy** | Balanced | Needs rules | **Select** |
| Visual only | Quiet | Blind users miss critical changes | Reject |

### 9.2 Policy matrix

| Context | SSE event | Announcement |
|---------|-----------|--------------|
| Job **detail** focused | status change | `aria-live="polite"`: “Job status running” / “Job succeeded” |
| Job **detail** | attempt failure message | polite; include truncated error code, not huge payload |
| Jobs **list** in view | single row update | **No** per-event speech; update DOM; optional subtle visual |
| Jobs **list** | user-initiated retry then success | polite toast + live region on toast pattern |
| Connection lost | SSE error | `assertive` once: “Live updates disconnected. Reconnecting.” |
| Reconnected | restored | polite once: “Live updates restored.” |
| Bulk many events | burst | coalesce; announce summary “12 jobs updated” at most every N seconds token |

### 9.3 Implementation contracts

```ts
export interface LiveAnnouncer {
  /** polite default */
  announce: (message: string, opts?: { priority?: 'polite' | 'assertive' }) => void;
}

export interface UseJobEventsA11yOptions {
  /** 'detail' enables status announcements; 'list' suppresses per-row */
  surface: 'detail' | 'list';
  jobId?: string;
}
```

Use a **single** shared visually hidden live region in the shell (or toast region) to avoid multiple competing `aria-live` islands.

```mermaid
sequenceDiagram
  participant SSE as SSE client
  participant Cache as Query cache
  participant UI as Row/Detail UI
  participant Live as LiveAnnouncer

  SSE->>Cache: job.completed
  Cache->>UI: re-render
  alt surface=detail and same jobId
    Cache->>Live: polite announce status
  else surface=list
    Note over Live: no per-row announce
  else connection error
    SSE->>Live: assertive disconnect
  end
```

### 9.4 Toasts vs live regions

Toasts for **user-initiated** outcomes (retry queued, key created). SSE state ticks on detail use announcer without toast spam. Destructive confirmations never rely on toast alone.

---

## 10. Forms accessibility

`FormField` pattern owns:

| Concern | Rule |
|---------|------|
| Label | `<label htmlFor>` or wrapping; visible label required (placeholder ≠ label) |
| Description | `aria-describedby` |
| Error | `aria-invalid` + error element id in `aria-describedby`; `role="alert"` on error summary optional |
| Required | Visible indicator + `aria-required` / required attribute |
| Disabled | Not focusable if truly disabled; prefer readonly for copyable fields |
| Autocomplete | Use appropriate `autocomplete` on auth fields |

**Error summary:** On submit failure, focus moves to summary or first invalid field.

---

## 11. Composite patterns (ARIA)

| Pattern | Guidance |
|---------|----------|
| Modal/Dialog | `role="dialog"` + `aria-modal="true"` + labelledby; focus trap |
| Drawer | Dialog-like on mobile; confirm `Esc` |
| Menu | `aria-expanded`; arrow nav |
| Tabs | `tablist`/`tab`/`tabpanel`; arrows |
| Table | Real `<table>` for data; sort buttons announce state |
| Pagination (cursor) | Prev/Next disabled states announced; page status text |
| Command palette | Combobox pattern; listbox options; typeahead |
| Tooltip | Supplementary only; never sole label for icon buttons |
| Switch | `role="switch"` `aria-checked` |
| Progress (jobs) | `role="progressbar"` valuemin/max/now **or** text status if indeterminate |

---

## 12. Images, icons, media

See `06-icons.md`. Decorative `aria-hidden`. Meaningful named. No CSS background icons for status without text alternative.

---

## 13. Motion

| Token / media | Behavior |
|---------------|----------|
| `prefers-reduced-motion: reduce` | Disable non-essential transitions; spinners → static |
| Live status | Prefer text change over flashing |
| Attention | No infinite flashing; WCAG 2.3 considerations |

---

## 14. Auth & security UX a11y

- Show-once API key modal: focus to copy button; warn before close if not copied (ConfirmDialog).  
- Session expiry: assertive announce + focusable re-auth.  
- Do not auto-focus destructive buttons.

---

## 15. Testing strategy

| Layer | Tooling / method |
|-------|------------------|
| Unit | Testing-library roles/names; no `getByTestId` as sole a11y proof |
| Component | Storybook a11y addon; focus ring snapshots light/dark/HC |
| CI | axe-core on critical pages (login, jobs list, job detail, settings keys) |
| Manual | Keyboard-only pass; VoiceOver/NVDA smoke on detail SSE |
| Contrast | Token audit spreadsheet + automated checks |

**Definition of done for a `@jobinn/ui` component:** keyboard paths documented, roles correct, focus ring token applied, contrast checked, Storybook story with a11y notes.

---

## 16. Anti-patterns (reject in review)

- `div` buttons without roles/keyboard.  
- Color-only DLQ indicators.  
- Removing focus outline.  
- `aria-label` that disagrees with visible text.  
- Announcing every SSE tick on list views.  
- Placeholder-only fields.  
- Tooltips as the only name for icon-only controls.  
- Purple focus glows / animated neon rings (use sober teal token rings).

---

## 17. Detailed keyboard maps (composites)

### 17.1 Tabs

| Key | Action |
|-----|--------|
| Left/Right (horizontal) | Move to prev/next tab |
| Home/End | First/last enabled tab |
| Tab | Move into active tabpanel |

### 17.2 Command palette

| Key | Action |
|-----|--------|
| Cmd/Ctrl+K | Toggle |
| Type | Filter |
| Up/Down | Move option |
| Enter | Activate |
| Esc | Close |

### 17.3 Table

| Key | Action |
|-----|--------|
| Tab | Through interactive cells/actions |
| Enter on sort header | Toggle sort |
| Space on checkbox | Toggle selection |

Do not implement spreadsheet-style arrow navigation MVP — high cost, low benefit vs ops workflows.

---

## 18. Focus management cookbook

| Event | Focus target |
|-------|--------------|
| Open Dialog | First focusable **or** title if `autofocus` risk — prefer first field |
| Open ConfirmDialog (danger) | Cancel |
| Close overlay | Restores previously focused trigger |
| Submit error | Error summary or first invalid field |
| Route navigation | Optional: focus `h1` in PageHeader (feature flag; avoid if noisy) |
| Toast appears | Do not steal focus; rely on live region |
| Banner disconnect | May move focus only if user was mid-action; prefer assertive announce |

**Decision ADR-P5-A11Y-004 — Focus on route change:** Default **off** for MVP (Linear-like calm). Enable for marketing/docs later if needed.

---

## 19. Name, role, value checklist for library

Every interactive `@jobinn/ui` control must expose:

1. **Role** (native element preferred).  
2. **Name** (label / aria-label / labelledby).  
3. **Value/state** (checked, expanded, invalid, current).  

PR template requires a screenshot of Accessibility Tree for new composites.

---

## 20. SSE announcer implementation notes

```ts
/** Shell-level singleton contract */
export interface AnnouncerOptions {
  politeness?: 'polite' | 'assertive';
  /** Deduplicate identical messages within window */
  dedupeMs?: number;
  /** Coalesce burst into summary */
  coalesceKey?: string;
}

// Pseudo:
// announce("Job succeeded", { politeness: "polite" })
// announce("Live updates disconnected. Reconnecting.", { politeness: "assertive", dedupeMs: 5000 })
```

Clear the live region text after a timeout token (`--live-region-clear-ms`) so repeated identical statuses can re-announce when needed.

Features call `useAnnouncer()`; they never mount their own `aria-live` islands for job ticks.

---

## 21. Forms — error UX detail

1. Inline error under field (associated).  
2. Optional page-level summary linking via anchors to field ids.  
3. Prefer `JOBINN-*` codes in monospace with human summary — do not show raw stack traces.  
4. Password managers: do not break with fake double fields.  
5. Disabled submit during loading with `aria-busy` on form.

---

## 22. Internationalization readiness

- Do not embed English in CSS `content` for critical UI.  
- Icons remain language-agnostic; labels come from i18n dictionaries later.  
- Respect `lang` and potential `dir` for chevrons (`06-icons.md`).  
- Truncation ellipsis must still allow access to full string (tooltip or expand) for job IDs.

---

## 23. Security UX a11y

- API key reveal: focus Copy; warn on close; never aria-live the secret value.  
- Confirm revoke: type-to-confirm when blasting many keys.  
- Session expiry modal: assertive, focusable primary “Sign in”.

---

## 24. Implementation order (Phase 12)

1. Focus ring utilities + lint ban on raw outline:none.  
2. LiveAnnouncer in shell + dedupe/coalesce.  
3. FormField + Dialog a11y.  
4. JobStatusBadge non-color encoding.  
5. SSE hook integration with surface policy.  
6. CI axe gate on critical routes.  
7. Manual NVDA/VoiceOver script for job detail.

---

## 25. Review Checklist

- [x] WCAG 2.2 AA+ baseline defined with ADR
- [x] Keyboard model + skip link + landmarks
- [x] Composite keyboard maps (tabs/command/table)
- [x] Focus rings fully tokenized; `:focus-visible` policy
- [x] Focus cookbook + route-focus ADR
- [x] Job state color-not-only rules
- [x] SSE live region policy matrix + coalescing + clear timeout
- [x] Forms label/error contracts
- [x] Dialog/drawer focus trap rules
- [x] Reduced motion rules
- [x] i18n readiness notes
- [x] Testing strategy includes axe + keyboard
- [x] P2-09 SSE cited; `@jobinn/ui` ownership clear
- [x] No Phase 6 page mockups
- [x] Visual direction: no glow/pill-spam focus treatments

---

## 26. Related documents

- [`10-layout-system.md`](./10-layout-system.md)
- [`../components/01-primitives.md`](../components/01-primitives.md)
- [`../components/02-patterns.md`](../components/02-patterns.md)
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md)


---

## 27. Appendix — WCAG 2.2 criteria mapping (selected)

| SC | Jobinn application |
|----|--------------------|
| 1.4.1 Use of Color | JobStatusBadge text+icon |
| 1.4.3 Contrast (Minimum) | Semantic token audit |
| 1.4.11 Non-text Contrast | Focus rings, controls |
| 2.1.1 Keyboard | All ops actions |
| 2.4.3 Focus Order | Shell + dialogs |
| 2.4.7 Focus Visible | Token rings |
| 2.4.11 Focus Not Obscured (Min) | Sticky headers vs focus |
| 2.5.8 Target Size (Min) | IconButton targets |
| 3.2.1 On Focus | No unexpected context change |
| 3.3.1 Error Identification | FormField errors |
| 3.3.2 Labels or Instructions | Visible labels |
| 4.1.2 Name Role Value | Primitive contracts |
| 4.1.3 Status Messages | LiveAnnouncer / Toast |

## 28. Appendix — Screen reader scripts

**Job detail:** Navigate heading → status badge text → attempts table → retry button → activate → hear polite success/failure.

**Jobs list:** Navigate table; confirm status column speaks text; perform filter; confirm no announcement storm from SSE while browsing list.

**Command palette:** Open via shortcut; type “jobs”; hear option count if exposed; activate; land on jobs; focus remains sane.

## 29. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| A11Y-001 | AA+ selective AAA |
| A11Y-002 | Tokenized focus rings |
| A11Y-003 | Contextual SSE announcements |
| A11Y-004 | No default focus-on-route |

## 30. Appendix — Failure modes

| Failure | User impact | Mitigation |
|---------|-------------|------------|
| Missing IconButton label | Unnamed control | Type + lint |
| outline:none without ring | Invisible focus | Lint + CI |
| Per-row SSE live regions | AT spam | Single announcer |
| Color-only status | Ambiguous state | Badge pattern review |
| Modal without trap | Focus loss | Dialog primitive only |


---

## 31. Appendix — Engineering rationale essay

Accessibility for a job platform is not a compliance sticker; it is how on-call engineers operate when they cannot rely on a mouse or when they use magnification and high contrast. WCAG 2.2 AA is the floor; AA+ adds focus quality, contrast theme, target diligence, and mandatory textual status. Tokenized focus rings in electric teal (recalibrated per theme) replace ad-hoc outlines and forbid `outline: none` without replacement.

SSE is the risky surface. Announcing every list tick would make assistive technology unusable; announcing nothing would hide failures on detail views. The contextual policy — detail polite updates, list silence, assertive disconnect — is the product decision that keeps Linear-like calm without sacrificing awareness.

Forms, dialogs, and command palette patterns inherit name/role/value discipline from primitives. Tables stay real tables. Job status never relies on color alone. Reduced motion stops spinner fetishism. Testing combines axe CI, keyboard passes, and targeted screen reader scripts.

These rules bind `@jobinn/ui` and `apps/dashboard`. Phase 6 may not invent page-local ARIA that contradicts this document. When conflicts arise, amend Phase 5 first.


---

## 32. Appendix — Reviewer anti-pattern gallery (textual)

1. “We’ll add aria later” on a new Dialog → reject.
2. Status column with green/red dots only → reject.
3. `div` with onClick for Retry → reject.
4. Toast for every SSE `job.updated` on list → reject.
5. Focus outline removed because “it looks ugly on teal buttons” → reject; fix offset token instead.
6. Placeholder “Email” without label → reject.
7. IconButton with Tooltip but empty aria-label → reject.
8. Modal primary focus on Delete → reject for danger confirms.

These gallery items should appear in frontend review checklists alongside Phase 1 process docs.


---

## 33. FAQ

**Q: Is AAA required everywhere?**  
A: No. AA is mandatory; AA+ selective practices are listed. Do not block MVP on AAA large-text everywhere.

**Q: Can we use `title` instead of visible status text?**  
A: No for primary status columns. `title` is a weak accessible name and unavailable to many AT users consistently.

**Q: Who owns LiveAnnouncer?**  
A: Shell in `apps/dashboard` using a tiny `@jobinn/ui` helper. Features call the hook.

**Q: Do charts need patterns?**  
A: Yes for color-only series; Phase 6 metrics must cite this. MVP metrics lite should label series in text/legend.

**Q: How do we handle timeout of live region clearing?**  
A: Token `--live-region-clear-ms`; clearing enables re-announce of identical strings after status flaps.

---

## Extended considerations

Accessibility debt compounds fastest on live job UIs. If SSE announcements are wrong, power users abandon AT; if status is color-only, incident response becomes guesswork. Enforce JobStatusBadge, LiveAnnouncer policy, tokenized focus rings, and FormField wiring as merge gates. Keyboard maps for Tabs, Command palette, and Tables should be demonstrated in Storybook, not inferred. AA+ is a product stance: we will spend design tokens on focus and contrast because ops software is used under stress.


---

## 34. Assistive technology matrix (MVP support)

| AT / browser | Support goal |
|--------------|--------------|
| VoiceOver + Safari (macOS) | P0 smoke on jobs list/detail |
| VoiceOver + Safari (iOS) | P1 drawer + DataList |
| NVDA + Chrome/Firefox (Windows) | P0 smoke |
| Keyboard only (no AT) | P0 full primary flows |
| Windows High Contrast / forced-colors | P1 document + basic operable |

MVP does not require certification against every AT, but regressions that break name/role/value on Button, Dialog, Table, or JobStatusBadge are release blockers.

### Focus not obscured

Sticky table headers and top bars must not permanently cover focused row actions. Use scroll-margin tokens on interactive row cells (`--scroll-margin-focus`) so keyboard focus scrolls into view below sticky chrome (WCAG 2.4.11 awareness).
