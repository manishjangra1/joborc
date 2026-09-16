# Motion — JobOrc (Monochrome + Orange)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-05` |
| **Phase** | 5 — Frontend Design System |
| **Status** | **Revised — lifecycle motion 2026-09-16** |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Supersedes** | Ink & Signal / teal / Geist motion guidance (2026-09-09 drafts) |
| **Depends on** | [`00-index.md`](./00-index.md); [`01-design-tokens.md`](./01-design-tokens.md); [`03-colors.md`](./03-colors.md); [`04-spacing-radius-shadow.md`](./04-spacing-radius-shadow.md); [`09-accessibility-rules.md`](./09-accessibility-rules.md); [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) SSE |
| **Blocks** | Interactive primitive behavior; Phase 6 live job UX |
| **Package** | `@joborc/tokens` (durations/easing) + `@joborc/ui` (motion primitives) |
| **Stack** | Next.js App Router · Tailwind CSS · shadcn/ui · Lucide · **Framer Motion** · next-themes · CSS variables |

---

## 1. Purpose

This document freezes JobOrc’s motion principles: **precise, mechanical, controlled** animation that creates **presence**, **hierarchy**, and **feedback** — never noise.

Allowed product vocabulary: **state transition**, **path progression**, **timeline arrival**, restrained **fade**, and short **slide**. Burnt orange marks active execution via semantic tokens—never as glow or bloom.

Phase 2 selected **SSE** for live job updates ([`JOBORC-P2-09` ADR-DASH-003](../../02-architecture/09-dashboard-architecture.md)). Motion must make those updates **noticeable yet calm**. The marketing homepage additionally uses in-view staged lifecycles and one measured SVG execution signal that follows the navbar bottom border and both page rails through the full document.

**Documentation only.** Durations, easing token names, and behavioral rules are normative. No React implementation code in this file.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MO-G1 | Three primary motion roles | Presence, hierarchy, feedback |
| MO-G2 | Tokenized duration + easing | `--joborc-motion-*` |
| MO-G3 | First-class `prefers-reduced-motion` | Essential feedback remains without motion |
| MO-G4 | SSE updates subtle | One-shot highlight; no flash loops |
| MO-G5 | Performance-safe | Prefer `transform` / `opacity` |
| MO-G6 | Framer Motion for intentional presence/hierarchy only | Not decorative noise |
| MO-G7 | Persona-safe | SRE HC + reduced motion respected |
| MO-G8 | Product-specific landing motion | Lifecycle state is recognizable without decorative animation |

---

## 3. Scope

### 3.1 In scope

Motion roles, duration scale, easing, reduced-motion matrix, SSE live-update patterns, Framer Motion allowlist, hover elevation, focus/keyboard motion, skeletons, toasts, forbidden patterns.

### 3.2 Out of scope

- Lottie marketing illustrations  
- Per-route page transition catalogs (Phase 6 may cite roles)  
- Native mobile gesture physics  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| MO-R01 | Ship ≥2–3 intentional motion roles; document all three | P0 |
| MO-R02 | Honor `prefers-reduced-motion: reduce` globally | P0 |
| MO-R03 | SSE row/status updates ≤ one subtle highlight cycle; no infinite pulse | P0 |
| MO-R04 | No glow/bloom pulses as primary feedback | P0 |
| MO-R05 | Durations from token scale only | P0 |
| MO-R06 | Allowed patterns: hover elevation, fade, scale, slide | P0 |
| MO-R07 | Framer Motion allowed for intentional presence/hierarchy; CSS preferred for micro feedback | P0 |
| MO-R08 | Live regions announce critical status independently of motion | P0 |
| MO-R09 | Spinners allowed for indeterminate running; static icon when reduced-motion | P0 |
| MO-R10 | Interruptible / cancellable transitions on navigation | P1 |
| MO-R11 | Landing sequences pause offscreen and expose all information without motion | P0 |
| MO-R12 | Global execution signal follows measured page geometry; no fixed desktop coordinates | P0 |
| MO-R13 | Reduced motion preserves the static network and removes all signal loops/pulses | P0 |

---

## 5. Architecture

### 5.1 Decision: three motion roles (ADR-MO-001)

| Role | Purpose | Examples |
|------|---------|----------|
| **Presence** | Soften enter/exit of ephemeral UI | Dropdown open, toast in, modal fade, Framer enter |
| **Hierarchy** | Direct attention to structural change | Expanding attempt row; accordion; command palette snap; sidebar collapse |
| **Feedback** | Confirm user or system action | Button press, hover elevation, copy success, SSE status tick |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Motion everywhere | “Delight” | Ops fatigue | Reject |
| Zero motion | Safe | Feels dead | Reject |
| **Three named roles** | Reviewable; craft discipline | Requires restraint | **Select** |

### 5.2 Decision: CSS-first + Framer Motion for intentional presence (ADR-MO-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Framer Motion everywhere | Rich API | Bundle; RSC friction; easy overuse | Reject default |
| CSS only | Fast; token-friendly | Complex sequences harder | Incomplete |
| **CSS for micro feedback + Framer for intentional presence/hierarchy** | Best of both; matches JobOrc craft | Discipline required | **Select** |
| React Spring / GSAP | Physics / timeline | Overkill | Reject |

**Framer Motion allowlist (normative):**

| Use | Allowed? |
|-----|----------|
| Modal / drawer / command palette enter-exit | Yes (presence) |
| Accordion / disclosure height + opacity | Yes (hierarchy) |
| Page section staggered enter (marketing landing only) | Yes, restrained |
| Button hover / press | Prefer CSS |
| Table row SSE highlight | Prefer CSS one-shot |
| Continuous glow / pulse loops | **Never** |
| Layout thrash on large tables via Framer | **Never** |

### 5.3 Decision: SSE subtlety over theatrical realtime (ADR-MO-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Flash entire row every event | Impossible to miss | Exhausting under churn | Reject |
| No visual change | Calm | Users doubt liveness | Reject |
| **One-shot muted orange/ash tint + status icon/text change** | Trust without flash | Needs debounce | **Select** |

Highlight uses semantic `--joborc-color-accent-muted`, not a raw brand-color flash.

---

## 6. Folder Structure

```text
packages/tokens/src/primitives/motion.ts
packages/tokens/src/semantic/motion.ts
packages/tokens/src/css/*.css                 # duration/ease vars + reduced-motion overrides

packages/ui/src/
├── primitives/Spinner.tsx
├── primitives/Skeleton.tsx
├── motion/                                 # Framer wrappers (optional)
└── patterns/LiveUpdateHighlight.tsx        # one-shot feedback
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Tokens[motion tokens]
  Tokens --> CSS[CSS transitions]
  Tokens --> FM[Framer Motion]
  CSS --> Feedback[Feedback: hover press LiveHighlight]
  FM --> Presence[Presence: Toast Modal Menu]
  FM --> Hierarchy[Hierarchy: Expand Drawer Palette]
  Feedback --> SSE[SSE job.* merge]
  Presence --> A11y[reduced-motion variants]
  Hierarchy --> A11y
  Feedback --> A11y
```

---

## 8. Data Flow

```mermaid
sequenceDiagram
  participant SSE as EventSource BFF
  participant Cache as Query cache
  participant HL as LiveUpdateHighlight
  participant LR as aria-live region

  SSE-->>Cache: job.completed
  Cache-->>HL: status prop change
  HL->>HL: apply feedback highlight once (duration-normal)
  Cache-->>LR: "Job succeeded" (if detail / policy allows)
  Note over HL: reduced-motion → instant style swap, no keyframes
```

---

## 9. Mermaid — role selection

```mermaid
flowchart TD
  Start[UI change] --> Q1{Ephemeral chrome enter/exit?}
  Q1 -->|yes| Presence
  Q1 -->|no| Q2{Structure revealed/hidden?}
  Q2 -->|yes| Hierarchy
  Q2 -->|no| Q3{Confirm action or live data?}
  Q3 -->|yes| Feedback
  Q3 -->|no| None[No motion]
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

```ts
export type MotionRole = "presence" | "hierarchy" | "feedback";

export type MotionDurationToken =
  | "instant"   // 0ms
  | "fast"      // ~120ms
  | "normal"    // ~200ms
  | "slow";     // ~320ms

export type MotionEaseToken =
  | "standard"
  | "emphasized"
  | "exit"
  | "linear"; // progress bars only

export interface MotionStyleContract {
  role: MotionRole;
  duration: MotionDurationToken;
  ease: MotionEaseToken;
  reducedMotion?: boolean;
}

export interface LiveUpdateHighlightApi {
  /** One-shot highlight after SSE merge — never loop */
  pulse(target: { elementId: string }): void;
}
```

---

## 12. API Design (motion tokens)

### 12.1 Durations

| Token | Value | Roles |
|-------|-------|-------|
| `--joborc-motion-duration-instant` | `0ms` | Reduced / snap |
| `--joborc-motion-duration-fast` | `120ms` | Hover, press, focus micro |
| `--joborc-motion-duration-normal` | `200ms` | Presence menus; SSE highlight; fade/slide |
| `--joborc-motion-duration-slow` | `320ms` | Hierarchy expand; modal; sidebar |
| `--joborc-motion-duration-skeleton` | `1200ms` | Skeleton shimmer period |

Do **not** add 600ms+ decorative delays.

### 12.2 Easing

| Token | Cubic-bezier | Use |
|-------|--------------|-----|
| `--joborc-motion-ease-standard` | `cubic-bezier(0.2, 0.0, 0, 1.0)` | Default presence/feedback |
| `--joborc-motion-ease-emphasized` | Same family; snappier via shorter duration | Hierarchy open |
| `--joborc-motion-ease-exit` | `cubic-bezier(0.4, 0.0, 1, 1)` | Exit opacity |
| `--joborc-motion-ease-linear` | `linear` | Determinate progress only |

Avoid bouncy spring easings in the dashboard MVP. Marketing landing may use restrained Framer springs for hero presence only.

### 12.3 Role recipes

#### Presence

| Pattern | Property | Duration | Ease | Notes |
|---------|----------|----------|------|-------|
| Menu open | opacity 0→1; translateY -4→0 | normal | standard | 4px only |
| Toast in | opacity + translateY 8→0 | normal | standard | |
| Modal | overlay opacity; panel opacity/scale | slow | standard | Framer OK |
| Menu close | opacity | fast | exit | |

#### Hierarchy

| Pattern | Property | Duration | Ease | Notes |
|---------|----------|----------|------|-------|
| Expand row | height/grid + opacity | slow | emphasized | Prefer no thrash |
| Side nav collapse | width 280→rail | slow | standard | Persist state |
| Command palette | scale 0.98→1 + opacity | fast | emphasized | No glow |

#### Feedback

| Pattern | Property | Duration | Ease | Notes |
|---------|----------|----------|------|-------|
| Hover elevation | shadow/y translate ≤2px | fast | standard | Cards/buttons |
| Button active | scale 0.98 | fast | standard | |
| Copy success | check icon swap | fast | standard | |
| SSE highlight | bg → accent-muted → prior | normal | standard | **once** |
| Validation error | shake **forbidden** | — | — | Color + text |

### 12.4 Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --joborc-motion-duration-fast: 0ms;
    --joborc-motion-duration-normal: 0ms;
    --joborc-motion-duration-slow: 0ms;
    --joborc-motion-duration-skeleton: 0ms;
  }
}
```

| Pattern | Reduced behavior |
|---------|------------------|
| Spinner | Static running icon |
| Skeleton shimmer | Static solid skeleton |
| SSE highlight | Instant border/bg change; no timed fade |
| Menu / Modal / Framer | Instant appear/disappear (`initial={false}` / duration 0) |
| Toasts | Instant; still use aria-live |
| Hover elevation | Instant token swap OK; no animated lift |

Framer Motion components **must** read `useReducedMotion()` (or equivalent) and short-circuit animations.

### 12.5 SSE live update subtlety (normative)

1. On relevant `job.*` event, merge into cache (Phase 2).  
2. If row visible, apply `data-live-update="true"` for `--joborc-motion-duration-normal`.  
3. Style: background `var(--joborc-color-accent-muted)` then return — **single cycle**.  
4. Update `JobStatusBadge` (icon + text + semantic color).  
5. Debounce: coalesce to ≤ one highlight per 1s per row.  
6. Never auto-scroll the page on every event.  
7. Detail page: optional subtle status crossfade; payload JSON must **not** animate character-by-character.  
8. **No** orange glow pulse, infinite opacity blink, or full-row flash loops.

### 12.6 Loading

| Type | Motion |
|------|--------|
| Skeleton | Soft opacity shimmer; reduced → static |
| Spinner | Rotate stroke; reduced → static Lucide glyph |
| Route progress | Thin top bar without glow |

### 12.7 Focus

Focus rings appear instantly (`duration-instant` / ≤80ms). Do not animate focus ring color. Use `--joborc-color-focus` tokens.

### 12.8 Hover elevation

| Surface | Allowed hover motion |
|---------|----------------------|
| Metric / queue / integration / docs CTA **cards** | Soft shadow lift + optional 1px translateY |
| Primary / secondary buttons | Color token swap; optional scale 0.98 on press |
| Table rows | Background tint only — no lift |
| Nav items (dark sidebar) | Background swap; active = orange block (theme doc) — no pulse |

---

## 13. Events

Design-system motion **reacts** to product SSE events; it does not define bus contracts.

| Product event (examples) | Motion reaction |
|--------------------------|-----------------|
| `joborc.jobs.job.enqueued.v1` | Optional list insert presence; badge queued |
| `joborc.jobs.job.started.v1` / running | Badge → running; optional spinner |
| `joborc.jobs.job.succeeded.v1` | Feedback highlight + succeeded badge |
| `joborc.jobs.job.failed.v1` | Feedback highlight + danger badge; assertive live region on detail |
| retrying / cancelled | Badge remap + one-shot highlight |

Exact event type strings owned by Phase 4; UI maps by status field primarily.

---

## 14. Security

| Topic | Rule |
|-------|------|
| Distraction | Motion must not obscure security modals (API key show-once) |
| Seizure risk | No flashing >3Hz; SSE coalesce prevents strobing |
| Secrets | Never animate secret reveal character-by-character |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Compositor-friendly | Prefer `transform` / `opacity` |
| List virtualization | Highlight class on visible rows only |
| Avoid layout thrash | Don’t animate `top/left/width` on large tables |
| Framer scope | Mount Framer only where intentional; tree-shake |
| Battery | No continuous animations on idle dashboards except in-view running spinners |

---

## 16. Testing

| Test | Check |
|------|-------|
| Reduced motion | Storybook + `prefers-reduced-motion` visual tests; Framer short-circuit |
| SSE fixture | Burst of 50 events → ≤1 highlight/sec/row |
| Duration tokens | Computed style matches scale |
| A11y | Toasts and failures announced without relying on motion |
| Perf | No infinite animations in idle job list |

---

## 17. Future Expansion

- View Transitions API for soft route changes (optional)  
- Shared element list → detail (not MVP)  
- Sound / earcons: out of scope unless accessibility settings add them later  

---

## 18. Implementation Order

1. Add motion duration/ease CSS vars to `@joborc/tokens`.  
2. Global reduced-motion overrides.  
3. CSS feedback: hover elevation, button press, LiveUpdateHighlight.  
4. Presence recipes on Menu/Toast/Modal (CSS and/or Framer).  
5. Wire dashboard SSE merge → highlight.  
6. Hierarchy disclosures + sidebar collapse.  
7. Test burst SSE + reduced motion + Framer short-circuit.

---

## 19. Persona notes

| Persona | Motion expectation |
|---------|-------------------|
| P1 Indie Hacker | Subtle delight on first enqueue→appear |
| P2 Backend Eng | Trust live badge changes; hate strobing |
| P5 SRE | Reduced motion + HC; clear failure announce |
| P6 CTO | Demo smoothness without neon glow theater |

---

## 20. Anti-patterns (review reject)

- Orange/teal glow pulse on running jobs
- Confetti/emoji on success  
- Bounce/spring on every hover  
- Parallax backgrounds in app shell  
- Infinite skeleton shimmer after loaded  
- Animating large JSON blobs  
- Multi-second page entrance choreography in ops UI  
- Framer Motion on every table cell  

---

## 21. Review Checklist

- [ ] Three roles defined with ADR alternatives  
- [ ] Duration + easing token tables  
- [ ] Reduced-motion behavior matrix (CSS + Framer)  
- [ ] SSE subtlety rules + debounce  
- [ ] Framer allowlist documented  
- [ ] Hover elevation / fade / scale / slide covered  
- [ ] No glow/emoji/confetti as primary feedback  
- [ ] Orange accent used only via semantic muted highlight
- [ ] Interfaces / LiveUpdateHighlight contract  
- [ ] Events section maps job.* → reaction  
- [ ] Security / performance / testing / order  
- [ ] Supersedes Ink & Signal / teal / Geist noted  

---

## 22. Duration selection guide

| Human situation | Duration token | Role |
|-----------------|----------------|------|
| Hover elevation | fast | feedback |
| Button press | fast | feedback |
| Menu open | normal | presence |
| Modal open | slow | presence |
| Accordion | slow | hierarchy |
| SSE highlight | normal | feedback |
| Skeleton loop | skeleton | presence (loading) |
| Route change | prefer none MVP | — |

If unsure, **choose none**.

---

## 23. Debounce & coalesce algorithm (SSE)

```text
onJobEvent(jobId, event):
  mergeCache(event)
  if not rowVisible(jobId): return
  now = clock()
  if now - lastHighlight[jobId] < 1000ms:
    markPending[jobId] = true
    scheduleFlush(jobId, 1000ms - elapsed)
    return
  applyHighlight(jobId)  // data-live-update for duration-normal
  lastHighlight[jobId] = now
```

---

## 24. Skeleton rules

- Match approximate layout geometry (rows, not random gray boxes).  
- Use muted bars with radius tokens.  
- Shimmer opacity only; no multi-color neon.  
- Replace with content without long crossfade (>normal).  
- Never skeleton forever — timeout to error state (Phase 6).  

---

## 25. Toast motion + a11y

| Kind | aria-live | Motion |
|------|-----------|--------|
| Success copy key | polite | presence in |
| Job failed (detail subscribed) | assertive | feedback + presence |
| Neutral info | polite | presence |

Motion never substitutes for live regions ([`09-accessibility-rules.md`](./09-accessibility-rules.md)).

---

## 26. Keyboard & motion

Focus rings do not animate around the screen. Skip links appear instantly. Command palette uses hierarchy snap (scale/opacity) with reduced-motion instant show.

---

## 27. QA scenarios

1. Toggle `prefers-reduced-motion` — all loops stop; status still updates; Framer short-circuits.  
2. Fire 100 SSE events to one job — ≤1 highlight/sec.  
3. Open/close modal 20× — no leftover overlays; durations tokenized.  
4. HC mode + reduced motion + failed job — readable, announced.  
5. Idle dashboard 5 minutes — no continuous animation except optional in-view running spinners.  
6. Hover metric card — soft elevation only; no glow.

---

## 28. Relationship to feel targets

| Target | Motion lesson |
|--------|----------------|
| Linear | Quiet, purposeful, fast |
| Stripe | Trustworthy feedback, low drama |
| GitHub | Minimal; status change clarity |
| Vercel | Snappy presence without glow |
| Raycast | Hierarchy snap for palette |

JobOrc differentiator: **SSE live subtlety** for job queues—not realtime theater. Burnt orange signals active execution; motion must not weaponize it as a glow or flash.

---

## 29. SSE highlight CSS (conceptual)

```css
@keyframes joborc-live-fade {
  0% { background-color: var(--joborc-color-accent-muted); }
  100% { background-color: transparent; }
}
[data-live-update="true"] {
  animation: joborc-live-fade var(--joborc-motion-duration-normal) var(--joborc-motion-ease-standard) 1;
}
@media (prefers-reduced-motion: reduce) {
  [data-live-update="true"] {
    animation: none;
    background-color: var(--joborc-color-accent-muted);
  }
}
```

---

## 30. Motion token freeze list

```
--joborc-motion-duration-instant
--joborc-motion-duration-fast
--joborc-motion-duration-normal
--joborc-motion-duration-slow
--joborc-motion-duration-skeleton
--joborc-motion-ease-standard
--joborc-motion-ease-emphasized
--joborc-motion-ease-exit
--joborc-motion-ease-linear
--joborc-toast-enter-offset
```

---

## 31. Implementation acceptance tests

| ID | Acceptance |
|----|------------|
| MO-AT-01 | `prefers-reduced-motion: reduce` zeros duration tokens |
| MO-AT-02 | SSE burst test ≤1 highlight/sec/row |
| MO-AT-03 | No infinite animations on idle list without running jobs |
| MO-AT-04 | Running spinner becomes static under reduced motion |
| MO-AT-05 | Toasts still announce via live regions without motion |
| MO-AT-06 | No glow-pulse keyframes as primary feedback in `@joborc/ui` |
| MO-AT-07 | Framer Motion components respect reduced-motion |

### Closing constraint

If a Phase 6 screen requires motion outside presence/hierarchy/feedback, amend this document first. Pages do not invent animation languages.

**Marketing homepage:** product-led job-lifecycle motion is specified in [`../pages/17-landing.md`](../pages/17-landing.md) and implemented under `apps/dashboard/src/features/landing/motion/` (`useJobLifecycle`, `useStagedSequence`, `ExecutionStages`). Brand live accents use burnt orange via `--joborc-color-brand`—not glow pulses.

---

## 32. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Ink & Signal motion roles + SSE subtlety |
| 1.0 | 2026-09-10 | **Ash & Lime redesign** — Framer allowlist; hover elevation; lime muted highlight; supersedes teal/Geist motion |
| 1.1 | 2026-09-16 | Landing motion primitives + brand accent `#C65D2E`; see `17-landing.md` |

---

## Appendix — Glossary

| Term | Meaning |
|------|---------|
| Ash foundation + brand orange | Visual direction: monochrome ash + burnt-orange `#C65D2E` (tokens); older “Ash & Lime” draft language superseded in implementation |
| Presence / Hierarchy / Feedback | Motion roles |
| SSE highlight | One-shot live update affordance |
| HC | High-contrast theme `data-theme="hc"` |
| `@joborc/tokens` | Token package |
| `@joborc/ui` | UI package consuming tokens |
