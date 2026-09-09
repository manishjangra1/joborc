# Motion — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-05` |
| **Phase** | 5 — Frontend Design System |
| **Status** | Draft complete — Wave A |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md); [`01-design-tokens.md`](./01-design-tokens.md); [`03-colors.md`](./03-colors.md); [`04-spacing-radius-shadow.md`](./04-spacing-radius-shadow.md); [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) SSE; Phase 0 personas |
| **Blocks** | Interactive primitive behavior; Phase 6 live job UX copy |
| **Package** | `@jobinn/tokens` (durations/easing) + `@jobinn/ui` (motion primitives) |

---

## 1. Purpose

This document freezes Jobinn’s **motion principles**: intentional, sparse animation that creates **presence**, **hierarchy**, and **feedback** — never noise.

Feel targets (Linear quiet transitions, Stripe trustworthy feedback, Raycast focus snap) inform discipline. **No glow pulses, no emoji bursts, no decorative parallax.**

Phase 2 selected **SSE** for live job updates ([`JOBINN-P2-09` ADR-DASH-003](../../02-architecture/09-dashboard-architecture.md)). Motion must make those updates **noticeable yet calm**, especially for P2/P5 operators watching queues.

**Documentation only.** Durations, easing token **names**, and behavioral rules are normative. No React animation library implementation code.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| MO-G1 | Exactly **three** primary motion roles | Presence, hierarchy, feedback |
| MO-G2 | Tokenized duration + easing | `--jobinn-motion-*` |
| MO-G3 | First-class `prefers-reduced-motion` | Essential feedback remains without motion |
| MO-G4 | SSE updates subtle | No full-row flash loops |
| MO-G5 | Performance-safe | Transform/opacity preferred |
| MO-G6 | Persona-safe | SRE HC + reduced motion respected |

---

## 3. Scope

### 3.1 In scope

Motion roles, duration scale, easing, reduced-motion matrix, SSE live-update patterns, focus/keyboard motion, loading skeletons, toast enter/exit, forbidden patterns.

### 3.2 Out of scope

- Lottie marketing illustrations  
- Page transition choreography catalogs for every Phase 6 route (pages may cite these roles)  
- Gesture physics for mobile native  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| MO-R01 | Ship ≥2–3 intentional motion roles; document all three | P0 |
| MO-R02 | Honor `prefers-reduced-motion: reduce` globally | P0 |
| MO-R03 | SSE row/status updates ≤ one subtle highlight cycle; no infinite pulse | P0 |
| MO-R04 | No glow/bloom as primary feedback | P0 |
| MO-R05 | Durations from token scale only | P0 |
| MO-R06 | Interruptible / cancellable transitions on navigation | P1 |
| MO-R07 | Live regions announce critical status changes independently of motion | P0 |
| MO-R08 | Spinners allowed for indeterminate **running**; static icon when reduced-motion | P0 |

---

## 5. Architecture

### 5.1 Decision: three motion roles (ADR-MO-001)

| Role | Purpose | Examples |
|------|---------|----------|
| **Presence** | Soften enter/exit of ephemeral UI so elements don’t pop harshly | Dropdown open, toast in, modal backdrop fade |
| **Hierarchy** | Direct attention to structural change | Expanding job attempt row; accordion; command palette snap |
| **Feedback** | Confirm user or system action | Button press, copy API key success, SSE status tick |

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Motion everywhere | “Delight” | Noise; ops fatigue | Reject |
| Zero motion | Safe | Feels dead vs Linear/Raycast bar | Reject |
| **Three named roles** | Reviewable; matches product craft rules | Requires discipline | **Select** |

### 5.2 Decision: CSS-first, library optional (ADR-MO-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Framer Motion everywhere | Rich API | Bundle; RSC friction | Reject default |
| **CSS transitions/keyframes + small JS for orchestration** | Fast; token-friendly | Complex sequences harder | **Select MVP** |
| React Spring | Physics | Overkill | Reject MVP |

### 5.3 Decision: SSE subtlety over theatrical realtime (ADR-MO-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Flash entire row every event | Impossible to miss | Exhausting; looks broken under high churn | Reject |
| No visual change (cache only) | Calm | Users doubt liveness | Reject |
| **One-shot background tint + status icon change + optional timestamp fade** | Linear-like trust | Needs debounce | **Select** |

---

## 6. Folder Structure

```text
packages/tokens/src/primitives/motion.ts
packages/tokens/src/semantic/motion.ts
packages/tokens/src/css/*.css                 # duration/ease vars + reduced-motion overrides

packages/ui/src/ (future)
├── primitives/Spinner.tsx
├── primitives/Skeleton.tsx
└── patterns/LiveUpdateHighlight.tsx         # applies feedback role once
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Tokens[motion tokens]
  Tokens --> Presence[Presence: Toast Modal Menu]
  Tokens --> Hierarchy[Hierarchy: Expand Disclosure Palette]
  Tokens --> Feedback[Feedback: Button Press LiveHighlight]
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
  Cache-->>LR: "Job succeeded" (if focused detail / user opted)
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
  /** when true, skip transform/opacity animation */
  reducedMotion?: boolean;
}

/** Pseudocode — apply one-shot highlight after SSE merge */
export interface LiveUpdateHighlightApi {
  pulse(target: { elementId: string }): void;
}
```

---

## 12. API Design (motion tokens)

### 12.1 Durations

| Token | Value | Roles |
|-------|-------|-------|
| `--jobinn-motion-duration-instant` | `0ms` | Reduced / snap |
| `--jobinn-motion-duration-fast` | `120ms` | Feedback micro (button, focus) |
| `--jobinn-motion-duration-normal` | `200ms` | Presence menus; SSE highlight |
| `--jobinn-motion-duration-slow` | `320ms` | Hierarchy expand; modal |
| `--jobinn-motion-duration-skeleton` | `1200ms` | Skeleton shimmer loop period |

Do **not** add 600ms+ decorative delays.

### 12.2 Easing

| Token | Cubic-bezier | Use |
|-------|--------------|-----|
| `--jobinn-motion-ease-standard` | `cubic-bezier(0.2, 0.0, 0, 1.0)` | Default presence/feedback |
| `--jobinn-motion-ease-emphasized` | `cubic-bezier(0.2, 0.0, 0, 1.0)` with slightly snappier perceived via duration | Hierarchy open |
| `--jobinn-motion-ease-exit` | `cubic-bezier(0.4, 0.0, 1, 1)` | Exit opacity |
| `--jobinn-motion-ease-linear` | `linear` | Determinate progress only |

Avoid bouncy spring easings in MVP dashboard.

### 12.3 Role recipes

#### Presence

| Pattern | Property | Duration | Ease | Notes |
|---------|----------|----------|------|-------|
| Menu open | opacity 0→1; translateY -4→0 | normal | standard | 4px only |
| Toast in | opacity + translateY 8→0 | normal | standard | |
| Modal | overlay opacity; panel opacity | slow | standard | |
| Menu close | opacity | fast | exit | |

#### Hierarchy

| Pattern | Property | Duration | Ease | Notes |
|---------|----------|----------|------|-------|
| Expand row | grid-template-rows / height | slow | emphasized | Prefer disclosure without layout thrash |
| Side nav collapse | width | slow | standard | Persist state |
| Command palette | scale 0.98→1 + opacity | fast | emphasized | Raycast-like snap, no glow |

#### Feedback

| Pattern | Property | Duration | Ease | Notes |
|---------|----------|----------|------|-------|
| Button active | opacity/scale 0.98 | fast | standard | |
| Copy success | check icon swap | fast | standard | |
| SSE highlight | bg → accent-muted → prior | normal | standard | **once** |
| Validation error | shake **forbidden**; use color+text | — | — | Prefer no lateral shake |

### 12.4 Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --jobinn-motion-duration-fast: 0ms;
    --jobinn-motion-duration-normal: 0ms;
    --jobinn-motion-duration-slow: 0ms;
    --jobinn-motion-duration-skeleton: 0ms;
  }
}
```

| Pattern | Reduced behavior |
|---------|------------------|
| Spinner | Static running icon |
| Skeleton shimmer | Static muted pulse off — solid skeleton |
| SSE highlight | Instant border/fg change; no timed fade |
| Menu | Instant appear/disappear |
| Toasts | Instant; still use aria-live |

### 12.5 SSE live update subtlety (normative)

1. On relevant `job.*` event, merge into cache (Phase 2).  
2. If row visible, apply `data-live-update="true"` for `--jobinn-motion-duration-normal`.  
3. Style: background `var(--jobinn-color-accent-muted)` at ≤100% then return to transparent/prior — **single cycle**.  
4. Update `JobStatusBadge` token mapping.  
5. Debounce: if >N events/sec on same row, coalesce to one highlight per 1s.  
6. Never auto-scroll the page on every event (user-initiated pin/follow optional in Phase 6).  
7. Detail page: subtle status text crossfade optional; payload JSON should **not** animate character-by-character.

### 12.6 Loading

| Type | Motion |
|------|--------|
| Skeleton | Soft shimmer using opacity 0.5↔1 linear; reduced → static |
| Spinner | 360° rotate 0.8s linear on stroke; reduced → static |
| Route progress | Optional top bar linear determinate unknown → indeterminate thin bar **without** glow |

### 12.7 Focus

Focus rings appear instantly (`duration-instant` / fast ≤80ms opacity). Do not animate focus ring color through rainbow. Use `--jobinn-color-focus`.

---

## 13. Events

Design-system motion **reacts** to product SSE events; it does not define bus contracts.

| Product event (examples) | Motion reaction |
|--------------------------|-----------------|
| `jobinn.jobs.job.enqueued.v1` | List insert presence (optional subtle); badge queued |
| `jobinn.jobs.job.started.v1` / running | Badge → running; optional spinner |
| `jobinn.jobs.job.completed.v1` / succeeded | Feedback highlight + succeeded badge |
| `jobinn.jobs.job.failed.v1` | Feedback highlight + danger badge; assertive live region on detail |
| retrying / cancelled | Badge remap + one-shot highlight |

Exact event type strings owned by Phase 4; UI maps by status field primarily.

---

## 14. Security

| Topic | Rule |
|-------|------|
| Distraction | Motion must not obscure security modals (API key show-once) — modal presence OK; no background carnival |
| Timing attacks | N/A |
| Seizure risk | No flashing >3Hz; SSE coalesce prevents strobing |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Compositor-friendly | Prefer `transform` / `opacity` |
| List virtualization | Highlight class on visible rows only |
| Avoid layout thrash | Don’t animate `top/left/width` on large tables |
| FPS | Interactions target 60fps on reference laptop |
| Battery | No continuous animations on idle dashboards except optional single running spinner in viewport |

---

## 16. Testing

| Test | Check |
|------|-------|
| Reduced motion | Storybook/`prefers-reduced-motion` visual tests |
| SSE fixture | Burst of 50 events → ≤1 highlight/sec/row |
| Duration tokens | Computed style matches scale |
| A11y | Toasts and failures announced without relying on motion |
| Perf | No infinite animations in idle job list (except in-view running spinners) |

---

## 17. Future Expansion

- View Transitions API for soft route changes (optional, progressive)  
- Shared element job-list → detail (careful; not MVP)  
- Sound design: **out of scope** unless accessibility settings explicitly add earcons later  

---

## 18. Implementation Order

1. Add motion duration/ease CSS vars to `@jobinn/tokens`.  
2. Global reduced-motion overrides.  
3. Presence recipes on Menu/Toast/Modal in `@jobinn/ui`.  
4. Feedback button + LiveUpdateHighlight.  
5. Wire dashboard SSE merge → highlight.  
6. Hierarchy disclosures.  
7. Test burst SSE + reduced motion.

---

## 19. Persona notes

| Persona | Motion expectation |
|---------|-------------------|
| P1 Indie Hacker | Subtle delight on first enqueue→appear; not gimmicky |
| P2 Backend Eng | Trust live badge changes; hate strobing |
| P5 SRE | Reduced motion + HC; clear failure announce |
| P6 CTO | Demo smoothness without “AI product” glow |

---

## 20. Anti-patterns (review reject)

- Purple/teal glow pulse on running jobs  
- Confetti/emoji on success  
- Bounce/spring on every hover  
- Parallax backgrounds  
- Infinite skeleton shimmer after loaded  
- Animating large JSON blobs  
- Multi-second page entrance choreography  

---

## 21. Review Checklist

- [x] Three roles defined with ADR alternatives  
- [x] Duration + easing token tables  
- [x] Reduced-motion behavior matrix  
- [x] SSE subtlety rules + debounce  
- [x] No glow/emoji/confetti  
- [x] Interfaces / LiveUpdateHighlight pseudocode  
- [x] Events section maps job.* → reaction  
- [x] Database N/A  
- [x] Security / performance / testing / future / order  
- [x] Phase 2 SSE citation  
- [x] Checklist `- [ ]`  

---


---

## 23. Duration selection guide

| Human situation | Duration token | Role |
|-----------------|----------------|------|
| Hover color | fast / instant | feedback |
| Button press | fast | feedback |
| Menu open | normal | presence |
| Modal open | slow | presence |
| Accordion | slow | hierarchy |
| SSE highlight | normal | feedback |
| Skeleton loop | skeleton | presence (loading) |
| Route change | prefer none MVP | — |

If unsure, **choose none**.

---

## 24. Debounce & coalesce algorithm (SSE)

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

Bursting workers should not strobe the UI. Operators still see final status via badge binding.

---

## 25. Decision: animation library allowlist (ADR-MO-004)

| Library | MVP | Notes |
|---------|-----|-------|
| CSS transitions/keyframes | **Allow** | Default |
| Web Animations API | Allow | Small orchestration |
| Framer Motion | Defer | Bundle; revisit for palette |
| GSAP | Reject | Unnecessary weight |
| Lottie | Reject in product chrome | Marketing only later |

---

## 26. Skeleton rules

- Match approximate layout geometry (rows, not random gray boxes).  
- Use `bg-muted` bars with radius-sm.  
- Shimmer opacity only; no multi-color.  
- Replace with content without long crossfade (>normal).  
- Never skeleton forever — timeout to error state (Phase 6).  

---

## 27. Toast motion + a11y

| Kind | aria-live | Motion |
|------|-----------|--------|
| Success copy key | polite | presence in |
| Job failed (detail subscribed) | assertive | feedback + presence |
| Neutral info | polite | presence |

Motion never substitutes for live regions.

---

## 28. Keyboard & motion

Focus rings do not animate around the screen. Skip links appear instantly. Command palette (future) uses hierarchy snap (scale/opacity) with reduced-motion instant show.

---

## 29. QA scenarios

1. Toggle `prefers-reduced-motion` — all loops stop; status still updates.  
2. Fire 100 SSE events to one job — ≤1 highlight/sec.  
3. Open/close modal 20× — no leftover overlays; durations tokenized.  
4. HC mode + reduced motion + failed job — readable, announced.  
5. Idle dashboard 5 minutes — no continuous animation except optional in-view running spinners.

---

## 30. Relationship to feel targets

| Target | Motion lesson |
|--------|----------------|
| Linear | Quiet, purposeful, fast |
| Stripe | Trustworthy feedback, low drama |
| GitHub | Minimal; status change clarity |
| Vercel | Snappy presence without glow |
| Raycast | Hierarchy snap for palette |

Jobinn’s differentiator: **SSE live subtlety** tailored to job queues — not chatty “realtime theater.”



---

## 31. Presence recipes (detailed)

### Menu / listbox

- Trigger click → panel `opacity 0→1` + `translateY(-4px→0)` in `normal` / `standard`.  
- Origin top; do not bounce.  
- Exit `fast` / `exit` opacity only.

### Toast

- Enter from top or bottom (tokenize `--jobinn-toast-enter-offset: 8px`).  
- Auto-dismiss timer visual is optional thin progress with `linear` — not glow.  
- Stack gap `space-2`.

### Modal

- Backdrop opacity 0→0.4 (use ink-1200 at 40%, not purple).  
- Panel presence slow.  
- Focus trap immediate; animation must not delay focus >1 frame when reduced-motion.

---

## 32. Hierarchy recipes (detailed)

### Expandable attempt list

Prefer animating `opacity` of revealed content + discrete height if possible; avoid janky table reflow. If performance poor, instant expand under reduced-motion **and** under tables >50 rows.

### Side nav collapse

Width transition `slow`; content icons remain; labels fade `fast`. Persist collapsed state.

### Spotlight / command palette (future)

Scale `0.98→1` + opacity `fast` / emphasized. Backdrop presence. No blur-heavy frosted glass if it tanks FPS — solid `bg` + border preferred.

---

## 33. Feedback recipes (detailed)

### Primary button

- Hover: color token swap instant/fast.  
- Active: `transform: scale(0.98)` fast.  
- Loading: replace label with Spinner; disable double submit.

### Copy API key

- Icon swap to check for 1.5s (timer, not motion duration token for dwell).  
- Toast polite.  
- Never confetti.

### SSE highlight CSS conceptual

```css
@keyframes jobinn-live-fade {
  0% { background-color: var(--jobinn-color-accent-muted); }
  100% { background-color: transparent; }
}
[data-live-update="true"] {
  animation: jobinn-live-fade var(--jobinn-motion-duration-normal) var(--jobinn-motion-ease-standard) 1;
}
@media (prefers-reduced-motion: reduce) {
  [data-live-update="true"] {
    animation: none;
    background-color: var(--jobinn-color-accent-muted);
  }
}
```

---

## 34. Motion token freeze list

```
--jobinn-motion-duration-instant
--jobinn-motion-duration-fast
--jobinn-motion-duration-normal
--jobinn-motion-duration-slow
--jobinn-motion-duration-skeleton
--jobinn-motion-ease-standard
--jobinn-motion-ease-emphasized
--jobinn-motion-ease-exit
--jobinn-motion-ease-linear
--jobinn-toast-enter-offset
```

### 34.1 Exit criteria for motion doc

- [x] Three roles understood by FE team  
- [x] SSE coalesce specified  
- [x] Reduced-motion matrix complete  
- [x] No glow/confetti/emoji  
- [x] Tokens named for `@jobinn/tokens`



---

## 35. Implementation acceptance tests (motion)

| ID | Acceptance |
|----|------------|
| MO-AT-01 | `prefers-reduced-motion: reduce` zeros duration tokens |
| MO-AT-02 | SSE burst test ≤1 highlight/sec/row |
| MO-AT-03 | No infinite animations on idle list without running jobs |
| MO-AT-04 | Running spinner becomes static under reduced motion |
| MO-AT-05 | Toasts still announce via live regions without motion |
| MO-AT-06 | No glow keyframes in `@jobinn/ui` |

### 35.1 Operator empathy statement

P5 SREs may watch Jobinn during incidents alongside Grafana. Motion that competes with alerts creates fatigue and distrust. Phase 5 therefore biases to **feedback brevity** and **SSE subtlety** — the product feels alive without performing.

### 35.2 Closing constraint

If a Phase 6 screen spec requires motion outside presence/hierarchy/feedback, it must amend this document first. Pages do not invent animation languages.



---

## Appendix — Cross-references & glossary (shared)

| Term | Meaning |
|------|---------|
| Ink & Signal | Locked visual direction (ADR-VIS-001) |
| Primitive | Raw scale token (ink-500, space-4) |
| Semantic | Intent token (color-bg, text-body) |
| Component token | Slot for a primitive widget (button-primary-bg) |
| Presence / Hierarchy / Feedback | Motion roles |
| SSE highlight | One-shot live update affordance |
| HC | High-contrast theme mode `data-theme=hc` |
| `@jobinn/tokens` | Token package |
| `@jobinn/ui` | UI package consuming tokens only |

**Citations:** Phase 0 personas `JOBINN-P0-03`; Phase 1 naming `JOBINN-P1-02` (`--jobinn-*`); Phase 1 folders `JOBINN-P1-03`; Phase 2 dashboard `JOBINN-P2-09` (Next.js, SSE, session, `@jobinn/ui`); job states `JOBINN-P3-04`.

**Phase 6 block:** Do not author `docs/05-frontend/pages/*` until Wave A exit criteria are green.


## 22. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Motion roles + SSE subtlety frozen |
