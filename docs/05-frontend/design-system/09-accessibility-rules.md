# Accessibility Rules — Jobinn (Ash & Lime)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-09` |
| **Phase** | 5 — Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Supersedes** | Ink & Signal / teal / Geist a11y guidance (2026-09-09 drafts) |
| **Depends on** | [`07-theme-rules.md`](./07-theme-rules.md), [`08-responsive-rules.md`](./08-responsive-rules.md), [`06-icons.md`](./06-icons.md), [`05-motion.md`](./05-motion.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) (SSE), WCAG 2.2 AA+ |
| **Consumers** | All `@jobinn/ui` primitives/patterns; `apps/dashboard` features |
| **Stack** | Next.js App Router · Tailwind CSS · shadcn/ui · Lucide · Framer Motion · next-themes · CSS variables |
| **Quality bar** | GitHub + Stripe a11y seriousness; Linear keyboard speed; Raycast command reachability |

---

## 1. Purpose

Bind Jobinn’s **Ash & Lime** design system to **WCAG 2.2 Level AA** as the minimum, with selected **AAA** practices where cheap (focus visibility, non-color status, target size diligence).

Coverage: keyboard navigation, **tokenized focus rings** (lime-aware on ash surfaces), forms, status/color, **live regions for SSE**, dialogs, tables, motion, and testing gates. Phase 6 screens must cite these rules.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| A11Y-G1 | WCAG 2.2 AA+ baseline | Checklist + CI axe on critical routes |
| A11Y-G2 | Full keyboard operability for primary jobs flows | No mouse-only actions |
| A11Y-G3 | Visible focus always from tokens | No `outline: none` without replacement |
| A11Y-G4 | SSE updates announced without chaos | Live region policy |
| A11Y-G5 | Job state never color-only | Icon + text + semantic color |
| A11Y-G6 | Forms associated and error-linked | Field primitive contract |
| A11Y-G7 | Lime accent contrast safe | Dark text on `#D9FF3F`; focus rings ≥ 3:1 |

---

## 3. Scope

### 3.1 In scope

Global a11y requirements, focus, keyboard, ARIA for library patterns, SSE live regions, motion, contrast (incl. Ash & Lime sidebar), testing.

### 3.2 Out of scope

- Full VPAT prose (Enterprise later).  
- Screen-by-screen Phase 6 annotations (they **reference** this doc).  
- Mobile native a11y.  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| A11Y-R01 | Conform to WCAG 2.2 AA for in-scope dashboard UI | P0 |
| A11Y-R02 | Focus indicators use `--focus-ring-*` tokens; 3:1+ against adjacent | P0 |
| A11Y-R03 | All interactive elements keyboard reachable/activatable | P0 |
| A11Y-R04 | Job status: **text + icon + semantic color** | P0 |
| A11Y-R05 | SSE-driven changes use intentional live regions | P0 |
| A11Y-R06 | Modals/drawers: focus trap, restore, `Esc` | P0 |
| A11Y-R07 | Forms: label, describe, error linkage | P0 |
| A11Y-R08 | Hit targets ≥40px (`08-responsive-rules.md`) | P0 |
| A11Y-R09 | `prefers-reduced-motion` honored (CSS + Framer) | P0 |
| A11Y-R10 | `lang` on document; UI strings not icon-only | P0 |
| A11Y-R11 | Lime-on-dark and dark-on-lime pairs audited | P0 |
| A11Y-R12 | `data-theme="hc"` usable for low-vision operators | P0 |

---

## 5. Decision — Baseline level (ADR-P5-A11Y-001)

| Alternative | Verdict |
|-------------|---------|
| AA only | Accept floor |
| **AA + selective AAA (“AA+”)** | **Select** |
| AAA everywhere | Reject blanket |

**AA+ means:** AA mandatory; plus enhanced focus, `hc` theme, target size diligence, always-visible status text, consistent help patterns.

---

## 6. Keyboard navigation model

### 6.1 Global

| Key | Behavior |
|-----|----------|
| `Tab` / `Shift+Tab` | Tab order; skip inert / `aria-hidden` |
| `Enter` / `Space` | Activate buttons; Space toggles switches/checkboxes |
| `Esc` | Close topmost overlay |
| Arrows | Within composite widgets |
| `/` or `Cmd/Ctrl+K` | Command palette |

### 6.2 Skip link

First focusable control: “Skip to main content” → `#main`. Same focus ring tokens.

### 6.3 Landmarks

```html
<header> <!-- top bar 72px -->
<nav aria-label="Primary"> <!-- side nav 280 / rail / drawer -->
<main id="main"> <!-- page -->
```

One `main` only. Filters: labelled complementary regions.

### 6.4 Roving tabindex

Tabs, side nav sections, command results, menus: one tab stop into widget; arrows move selection.

### 6.5 Keyboard traps

Forbidden except intentional modal/drawer traps. SSE banners must not trap.

---

## 7. Focus rings (ADR-P5-A11Y-002)

| Alternative | Verdict |
|-------------|---------|
| Browser default only | Reject sole |
| **Tokenized ring** | **Select** |
| Background fill only | Reject |

| Token | Role |
|-------|------|
| `--focus-ring-color` | Lime-aware / high-visibility per theme |
| `--focus-ring-width` | Standard |
| `--focus-ring-width-hc` | Thicker in `hc` |
| `--focus-ring-offset` | Gap from control |
| `--focus-ring-offset-color` | Matches surface |

**Rules:**

1. Never `outline: none` without focus token recipe.  
2. Prefer `:focus-visible`.  
3. Invalid + focused → danger focus token.  
4. Focus visible on lime-filled controls (active nav, primary) via offset.  
5. No animated neon glow rings; no Geist/teal leftovers.  

```ts
export type FocusRingVariant = 'default' | 'danger' | 'inset';
```

---

## 8. Color and job states

### 8.1 Non-color encoding (binding)

| Channel | Required? |
|---------|-----------|
| Visible text label | **Yes** |
| Icon (`JobStateIcon`) | **Yes** in badges/lists |
| Semantic color token | Yes, supplementary |

**Forbidden:** Color-only dots in primary jobs table. Compact may abbreviate (“Fail”) — not omit. Prefer visible text over `title`-only.

### 8.2 Ash & Lime contrast

- Text ≥ 4.5:1; large/UI ≥ 3:1 as applicable.  
- `#D9FF3F` lime fills: use **dark** foreground (`--fg-on-accent`).  
- Dark sidebar ≈ `#111`: muted labels must still meet muted-text targets or be boosted in `hc`.  
- Charts: patterns or labels, not hue alone.  

---

## 9. Live regions & SSE (ADR-P5-A11Y-003)

| Alternative | Verdict |
|-------------|---------|
| Announce every SSE event | Reject |
| **Contextual policy** | **Select** |
| Visual only | Reject |

### 9.1 Policy matrix

| Context | SSE event | Announcement |
|---------|-----------|--------------|
| Job **detail** focused | status change | polite: “Job status running” / “Job succeeded” |
| Job **detail** | attempt failure | polite; truncated error code |
| Jobs **list** | row update | **No** per-event speech; DOM + subtle motion highlight |
| User-initiated retry | outcome | polite toast + live region |
| Connection lost | SSE error | **assertive** once |
| Reconnected | restored | polite once |
| Burst | many events | coalesce summary ≤ every N seconds |

### 9.2 Contracts

```ts
export interface LiveAnnouncer {
  announce: (message: string, opts?: { priority?: 'polite' | 'assertive' }) => void;
}

export interface UseJobEventsA11yOptions {
  surface: 'detail' | 'list';
  jobId?: string;
}
```

Single shared visually hidden live region in the shell. Features call `useAnnouncer()` — no competing islands.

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

Motion highlight ([`05-motion.md`](./05-motion.md)) never substitutes for live regions.

---

## 10. Forms accessibility

| Concern | Rule |
|---------|------|
| Label | Visible; placeholder ≠ label |
| Description | `aria-describedby` |
| Error | `aria-invalid` + error id in describedby |
| Required | Visible + `aria-required` / required |
| Submit failure | Focus summary or first invalid field |
| Loading | `aria-busy` on form |

---

## 11. Composite patterns (ARIA)

| Pattern | Guidance |
|---------|----------|
| Dialog | `role="dialog"` + `aria-modal` + labelledby; focus trap |
| Drawer | Dialog-like; `Esc` |
| Menu | `aria-expanded`; arrows |
| Tabs | tablist / tab / tabpanel |
| Table | Real `<table>`; sort announces state |
| Command palette | Combobox + listbox |
| Tooltip | Never sole label for icon buttons |
| Switch | `role="switch"` `aria-checked` |
| Progress | progressbar or text if indeterminate |
| Card (metric/queue/etc.) | Interactive hosts named; not decorative wrappers for jobs |

---

## 12. Images, icons, media

See [`06-icons.md`](./06-icons.md). Decorative `aria-hidden`. Meaningful named. Stroke 1.75; sizes 16/18/20/24. No CSS-background status without text alternative.

---

## 13. Motion

| Signal | Behavior |
|--------|----------|
| `prefers-reduced-motion: reduce` | Disable non-essential; Framer short-circuit; spinners → static |
| Live status | Prefer text change over flashing |
| Attention | No infinite flashing; no lime glow pulses |

---

## 14. Auth & security UX a11y

- API key modal: focus Copy; warn before close if not copied; **never** aria-live the secret.  
- Session expiry: assertive + focusable Sign in.  
- Do not auto-focus destructive buttons.  

---

## 15. Testing strategy

| Layer | Method |
|-------|--------|
| Unit | Testing-library roles/names |
| Component | Storybook a11y; focus rings light/dark/hc |
| CI | axe on login, jobs list, job detail, settings keys |
| Manual | Keyboard-only; VoiceOver/NVDA on detail SSE |
| Contrast | Token audit incl. lime-on-`#111` and dark-on-lime |

**DoD for `@jobinn/ui` component:** keyboard paths, roles, focus tokens, contrast, Storybook a11y notes.

---

## 16. Anti-patterns (reject)

- `div` buttons without roles/keyboard.  
- Color-only DLQ / status.  
- Removing focus outline.  
- `aria-label` disagreeing with visible text.  
- Announcing every SSE tick on lists.  
- Placeholder-only fields.  
- Tooltips as only name for icon-only controls.  
- Neon lime glow focus treatments.  
- Teal/Geist focus leftovers.  

---

## 17. Detailed keyboard maps

### Tabs

Left/Right move; Home/End extremes; Tab into panel.

### Command palette

Cmd/Ctrl+K; type filter; Up/Down; Enter; Esc.

### Table

Tab through interactive cells; Enter on sort; Space on checkbox. No spreadsheet arrow nav in MVP.

---

## 18. Focus management cookbook (ADR-P5-A11Y-004)

| Event | Focus target |
|-------|--------------|
| Open Dialog | First focusable (or first field) |
| Open danger Confirm | **Cancel** |
| Close overlay | Restore trigger |
| Submit error | Summary or first invalid |
| Route change | Default **off** (calm) |
| Toast | Do not steal focus |
| Drawer open (mobile nav) | First nav link / labelled container |

---

## 19. Name, role, value

Every interactive control: **Role**, **Name**, **Value/state**. PR template: Accessibility Tree screenshot for new composites.

---

## 20. SSE announcer notes

```ts
export interface AnnouncerOptions {
  politeness?: 'polite' | 'assertive';
  dedupeMs?: number;
  coalesceKey?: string;
}
```

Clear live region after `--live-region-clear-ms` so identical statuses can re-announce.

---

## 21. Internationalization readiness

- No critical English in CSS `content`.  
- Labels from copy/i18n; icons language-agnostic.  
- Respect `lang` / `dir` for chevrons.  
- Truncation: full string available via expand/tooltip for IDs.  

---

## 22. Implementation order

1. Focus ring utilities + lint ban on raw `outline:none`.  
2. LiveAnnouncer + dedupe/coalesce.  
3. FormField + Dialog a11y.  
4. JobStatusBadge non-color encoding.  
5. SSE hook × surface policy.  
6. CI axe gate.  
7. Manual NVDA/VoiceOver on job detail.  
8. Lime contrast sign-off on sidebar active + buttons.  

---

## 23. Review Checklist

- [ ] WCAG 2.2 AA+ with ADR  
- [ ] Keyboard model + skip link + landmarks  
- [ ] Tokenized focus rings; lime-safe  
- [ ] Job state icon + text + color  
- [ ] SSE live region policy + coalesce  
- [ ] Forms / dialogs / drawers  
- [ ] Reduced motion (CSS + Framer)  
- [ ] Targets ≥40px  
- [ ] `hc` theme cited  
- [ ] Supersedes Ink & Signal / teal / Geist  
- [ ] P2-09 SSE cited  

---

## 24. Related documents

- [`05-motion.md`](./05-motion.md)  
- [`06-icons.md`](./06-icons.md)  
- [`07-theme-rules.md`](./07-theme-rules.md)  
- [`08-responsive-rules.md`](./08-responsive-rules.md)  
- [`10-layout-system.md`](./10-layout-system.md)  

---

## 25. Appendix — WCAG mapping (selected)

| SC | Application |
|----|-------------|
| 1.4.1 Use of Color | JobStatusBadge text+icon |
| 1.4.3 Contrast | Semantic token audit + lime pairs |
| 1.4.11 Non-text Contrast | Focus rings, controls |
| 2.1.1 Keyboard | All ops actions |
| 2.4.7 Focus Visible | Token rings |
| 2.4.11 Focus Not Obscured | Sticky chrome + scroll-margin |
| 2.5.8 Target Size | ≥40px IconButtons |
| 4.1.2 Name Role Value | Primitives |
| 4.1.3 Status Messages | LiveAnnouncer / Toast |

---

## 26. Appendix — Decision log

| ADR | Selection |
|-----|-----------|
| A11Y-001 | AA+ |
| A11Y-002 | Tokenized focus rings |
| A11Y-003 | Contextual SSE announcements |
| A11Y-004 | No default focus-on-route |

---

## 27. Appendix — Failure modes

| Failure | Mitigation |
|---------|------------|
| Missing IconButton label | Type + lint |
| outline:none without ring | Lint + CI |
| Per-row SSE live regions | Single announcer |
| Color-only status | Badge pattern review |
| Lime text on lime | Enforce `--fg-on-accent` |

---

## 28. Assistive technology matrix (MVP)

| AT / browser | Support goal |
|--------------|--------------|
| VoiceOver + Safari (macOS) | P0 smoke jobs list/detail |
| NVDA + Chrome/Firefox | P0 smoke |
| Keyboard only | P0 primary flows |
| VoiceOver iOS | P1 drawer + DataList |
| forced-colors | P1 document + operable |

Sticky headers must not permanently obscure focused row actions — use `--scroll-margin-focus`.

---

## 29. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Ink & Signal a11y draft |
| 1.0 | 2026-09-10 | **Ash & Lime** — lime contrast; Framer reduced-motion; supersedes teal/Geist |
