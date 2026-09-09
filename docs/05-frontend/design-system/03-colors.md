# Colors — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-03` |
| **Phase** | 5 — Frontend Design System |
| **Status** | Draft complete — Wave A |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md) ADR-VIS-001; [`01-design-tokens.md`](./01-design-tokens.md); [`../../03-database/04-queues-jobs-attempts-schema.md`](../../03-database/04-queues-jobs-attempts-schema.md); Phase 0 personas; Phase 2 dashboard |
| **Blocks** | Component color slots; Phase 6 screens |
| **Package** | `@jobinn/tokens` |

---

## 1. Purpose

This document freezes Jobinn’s **color system** for Ink & Signal: cool ink/slate neutrals, electric teal/cyan accent, semantic status colors, and **job state** colors aligned to the domain enum (`queued`, `running`, `succeeded`, `failed`, `retrying`, `cancelled`).

It also records **ADR-COL-001 Anti-Purple** and contrast requirements (WCAG 2.2 AA path; HC amplified).

**Documentation only** — hex values and CSS variable **names** are specs for `@jobinn/tokens`. No React implementation. No page mockups.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| COL-G1 | Distinctive non-cliché palette | Ink + Signal locked; purple rejected |
| COL-G2 | Light default + dark + hc mappings | Full semantic tables |
| COL-G3 | Job states unambiguous with non-color cues | Icon + label + color |
| COL-G4 | AA contrast for text/UI components | Documented pairs ≥ 4.5:1 / 3:1 UI |
| COL-G5 | Accent used sparingly as “signal” | Not full-bleed purple/teal washes |
| COL-G6 | Same semantic keys across modes | Token architecture compliance |

---

## 3. Scope

### 3.1 In scope

Primitive scales, semantic roles, job states, focus rings, chart starter hues, mode mappings, contrast matrix, anti-patterns.

### 3.2 Out of scope

- Illustration/marketing photography grading  
- Per-customer white-label (future)  
- Page-specific hero art  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| COL-R01 | No purple/indigo primary brand accent | P0 |
| COL-R02 | No warm cream `#F4F1EA` system background | P0 |
| COL-R03 | Light mode default surfaces use cool ink paper, not pure `#FFFFFF` only — slight ink tint allowed | P1 |
| COL-R04 | Text/icon on bg ≥ 4.5:1 (AA); large text ≥ 3:1; UI non-text ≥ 3:1 | P0 |
| COL-R05 | Status never color-only — icon or text required | P0 |
| COL-R06 | Job state colors map 1:1 to schema enum | P0 |
| COL-R07 | Glow/bloom not used as primary state indicator | P0 |
| COL-R08 | Dark mode is first-class remap, not inverted CSS hack | P0 |

---

## 5. Architecture

### 5.1 Decision: Ink neutrals + Signal teal (ADR-COL-000 / aligns VIS-001)

Documented in [`00-index.md`](./00-index.md). Color specifics below.

### 5.2 Decision: Anti-purple & anti-cliché (ADR-COL-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Purple/indigo SaaS accent | Familiar “AI” cue | Cliché #1; low Jobinn distinctiveness; blends into template noise | **Reject** |
| Terracotta on cream | Warm “premium” | Cliché #2; editorial not ops | **Reject** |
| Neon multi-hue dark glow | Flashy demos | Glow primary forbidden; a11y poor | **Reject** |
| **Signal teal on ink slate** | Infra clarity; memorable; HC-friendly; light-first | Must prevent teal spam | **Select** |

**Accent discipline:** Teal is for focus rings, primary buttons, links, “live/running signal,” and key brand moments — not for every badge, chart series, and sidebar fill.

### 5.3 Decision: Separate `info` from `accent` (ADR-COL-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Accent doubles as info | Fewer tokens | Info banners steal brand color | Reject |
| **Independent info (cool blue-slate)** | Clear hierarchy | Extra scale | **Select** |

Info is calm blue-slate; accent remains electric teal.

### 5.4 Decision: Job colors derived from semantic status family (ADR-COL-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Arbitrary unique hues per state | Maximum differentiation | Rainbow UI; chart collisions | Reject |
| **Map to success/warn/danger/neutral/accent with distinct tokens** | Coherent | Need care for queued vs cancelled | **Select** |

---

## 6. Folder Structure

```text
packages/tokens/src/primitives/color.ts
packages/tokens/src/semantic/color.ts
packages/tokens/src/css/light.css
packages/tokens/src/css/dark.css
packages/tokens/src/css/high-contrast.css
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Ink[ink scale]
  Signal[signal scale]
  Status[success warn danger info]
  Ink --> Sem[semantic bg/fg/border]
  Signal --> SemAccent[semantic accent]
  Status --> SemStatus[semantic status]
  Sem --> Badge[Badge]
  SemAccent --> Button[Button primary]
  SemStatus --> JobBadge[JobStatusBadge]
  JobBadge --> Table[Jobs table]
```

---

## 8. Data Flow

```mermaid
sequenceDiagram
  participant API as Job DTO status
  participant VM as View model
  participant Tok as --jobinn-color-job-*
  participant UI as JobStatusBadge

  API-->>VM: status=failed
  VM->>UI: tone=job-failed + label Failed + icon
  UI->>Tok: background/border/fg vars
```

Colors never invent status — API/domain enum is source of truth.

---

## 9. Mermaid — mode remap

```mermaid
flowchart LR
  P[Primitives ink/signal/...] --> L[light semantic]
  P --> D[dark semantic]
  P --> H[hc semantic]
  L --> UI[same component bindings]
  D --> UI
  H --> UI
```

---

## 10. Database

**N/A** (job status enum lives in Postgres; colors are UI mapping only).

---

## 11. Interfaces

```ts
export type JobStatusColor =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "retrying"
  | "cancelled";

export interface ColorContrastPair {
  foreground: string; // token name
  background: string;
  minRatio: number;
  wcag: "AA" | "AAA";
}

export interface SemanticColorApi {
  /** Resolve CSS var name for role */
  varName(role: string): `--jobinn-color-${string}`;
}
```

---

## 12. API Design (color tokens)

### 12.1 Primitive — Ink (cool slate)

Undertone: blue-gray. Steps are normative MVP targets (may micro-tune in implementation QA without renaming).

| Step | Hex | Typical use |
|------|-----|-------------|
| ink-0 | `#F8FAFC` | Lightest paper |
| ink-50 | `#F1F5F9` | Subtle bg |
| ink-100 | `#E2E8F0` | Muted bg / chip |
| ink-200 | `#CBD5E1` | Borders subtle |
| ink-300 | `#94A3B8` | Disabled / placeholders |
| ink-400 | `#64748B` | Secondary icons |
| ink-500 | `#475569` | Muted fg |
| ink-600 | `#334155` | Body secondary |
| ink-700 | `#1E293B` | Titles on light |
| ink-800 | `#0F172A` | Primary ink text |
| ink-900 | `#0B1220` | Emphasis |
| ink-1000 | `#070B14` | Near-black |
| ink-1100 | `#05080F` | Dark mode deep |
| ink-1200 | `#03050A` | Darkest canvas |

CSS: `--jobinn-color-ink-0` … `--jobinn-color-ink-1200`.

### 12.2 Primitive — Signal (electric teal/cyan)

| Step | Hex | Typical use |
|------|-----|-------------|
| signal-50 | `#ECFEFF` | Accent muted bg light |
| signal-100 | `#CFFAFE` | Soft highlight |
| signal-200 | `#A5F3FC` | Charts light |
| signal-300 | `#67E8F9` | Dark mode accent soft |
| signal-400 | `#22D3EE` | Dark mode accent |
| signal-500 | `#14B8A6` | Mid signal |
| signal-600 | `#0D9488` | **Primary accent light** |
| signal-700 | `#0F766E` | Accent hover light |

CSS: `--jobinn-color-signal-*`.

**Do not** introduce `purple-*` primitives in `@jobinn/tokens`.

### 12.3 Primitive — Success / Warning / Danger / Info

| Scale | 100 | 500 | 700 |
|-------|-----|-----|-----|
| success | `#D1FAE5` | `#10B981` | `#047857` |
| warning | `#FEF3C7` | `#F59E0B` | `#B45309` |
| danger | `#FEE2E2` | `#EF4444` | `#B91C1C` |
| info | `#E0F2FE` | `#0EA5E9` | `#0369A1` |

Full steps 100–700 generated analogously; mid 500 is icon/stroke default on light; 700 for text on tinted bg when needed.

### 12.4 Semantic — Light (`data-theme="light"`)

| Semantic token | Maps to | Notes |
|----------------|---------|-------|
| `--jobinn-color-bg` | ink-0 | App canvas |
| `--jobinn-color-bg-subtle` | ink-50 | Sidebars / wells |
| `--jobinn-color-bg-muted` | ink-100 | Table hover alt |
| `--jobinn-color-bg-emphasis` | ink-800 | Inverse blocks |
| `--jobinn-color-fg` | ink-800 | Primary text |
| `--jobinn-color-fg-muted` | ink-500 | Secondary |
| `--jobinn-color-fg-subtle` | ink-400 | Tertiary |
| `--jobinn-color-fg-inverse` | ink-0 | On emphasis |
| `--jobinn-color-border` | ink-200 | Default hairline |
| `--jobinn-color-border-strong` | ink-300 | Inputs |
| `--jobinn-color-accent` | signal-600 | Primary actions |
| `--jobinn-color-accent-hover` | signal-700 | |
| `--jobinn-color-accent-fg` | `#FFFFFF` | Text on accent (verify ≥4.5) |
| `--jobinn-color-accent-muted` | signal-50 | Soft selected |
| `--jobinn-color-success` | success-500 | |
| `--jobinn-color-success-fg` | success-700 | Text on success-100 |
| `--jobinn-color-warning` | warning-500 | |
| `--jobinn-color-warning-fg` | warning-700 | |
| `--jobinn-color-danger` | danger-500 | |
| `--jobinn-color-danger-fg` | danger-700 | |
| `--jobinn-color-info` | info-500 | |
| `--jobinn-color-info-fg` | info-700 | |
| `--jobinn-color-focus` | signal-600 | Focus ring |

### 12.5 Semantic — Dark (`data-theme="dark"`)

| Semantic token | Maps to | Notes |
|----------------|---------|-------|
| bg | ink-1200 | |
| bg-subtle | ink-1100 | |
| bg-muted | ink-900 | |
| bg-emphasis | ink-100 | |
| fg | ink-50 | |
| fg-muted | ink-300 | |
| fg-subtle | ink-400 | |
| fg-inverse | ink-1100 | |
| border | ink-800 | |
| border-strong | ink-600 | |
| accent | signal-400 | Brighter for dark canvases |
| accent-hover | signal-300 | |
| accent-fg | ink-1200 | Dark text on bright teal — verify contrast |
| accent-muted | `#0A2A2E` approx ink+signal blend | Soft selected |
| success/warn/danger/info | lighten mid tones (~400) | Avoid neon glow |
| focus | signal-400 | |

Exact blend hex for `accent-muted` dark: `#082F32` (normative MVP).

### 12.6 Semantic — High contrast (`data-theme="hc"`)

| Rule | Application |
|------|-------------|
| bg / fg | Near `#FFFFFF` / `#000000` or ink-0 / ink-1200 with **stronger** borders |
| borders | ≥ 2px effective; `border-strong` near max contrast |
| accent | Teal that still contrasts on both; prefer signal-700 on light HC, signal-300 on dark HC |
| disabled | Opacity alone insufficient — use explicit muted + strikethrough/icon |
| focus | 3px ring; offset preserved |

HC may use a dual submode later; MVP single `hc` sheet optimized for dark-preference operators (P5) with light text on near-black, **or** document two sheets `hc-light` / `hc-dark` if QA requires — **decision MVP:** one `hc` dark-leaning sheet + follow-up ADR if enterprise needs both.

**Selected MVP HC:** dark-leaning high contrast (P5 SRE primary ask), with AA+ pairs.

### 12.7 Job state colors

Aligned to [`JOBINN-P3-04`](../../03-database/04-queues-jobs-attempts-schema.md):

| Status | Light bg tint | Light fg/stroke | Dark stroke | Non-color cue |
|--------|---------------|-----------------|-------------|---------------|
| queued | ink-100 | ink-600 | ink-300 | clock / queue icon |
| running | signal-50 | signal-700 | signal-400 | animated **stroke** spinner (motion doc; reduced-motion → static) |
| succeeded | success-100 | success-700 | success-400 | check icon |
| failed | danger-100 | danger-700 | danger-400 | x / alert icon |
| retrying | warning-100 | warning-700 | warning-400 | retry arrows icon |
| cancelled | ink-100 | ink-500 | ink-400 | dash / ban icon |

Tokens:

```text
--jobinn-color-job-queued
--jobinn-color-job-queued-fg
--jobinn-color-job-running
--jobinn-color-job-running-fg
--jobinn-color-job-succeeded
--jobinn-color-job-succeeded-fg
--jobinn-color-job-failed
--jobinn-color-job-failed-fg
--jobinn-color-job-retrying
--jobinn-color-job-retrying-fg
--jobinn-color-job-cancelled
--jobinn-color-job-cancelled-fg
```

`running` may use accent family but **must not** rely on glow.

### 12.8 Contrast matrix (targets)

| Pair | Min ratio | Notes |
|------|-----------|-------|
| fg on bg | 7:1 aim / 4.5:1 must | Body text |
| fg-muted on bg | 4.5:1 must | |
| accent-fg on accent | 4.5:1 must | Primary button |
| job-*-fg on job-* tint | 4.5:1 must | Badges |
| border on bg | 3:1 for UI separation where required | Inputs |
| focus ring vs adjacent | 3:1 | |

Implementation CI should compute actual ratios from shipped hex; if a pair fails, adjust primitive step — **do not** invent purple workaround.

### 12.9 Chart starter (metrics lite)

| Series | Light | Dark |
|--------|-------|------|
| 1 primary | signal-600 | signal-400 |
| 2 | info-500 | info-400 |
| 3 | success-500 | success-400 |
| 4 | warning-500 | warning-400 |
| 5 | ink-500 | ink-300 |

Max 5 series without custom; avoid rainbow. No purple series in default set.

---

## 13. Events

**N/A** for color package. SSE `job.*` events drive which job token applies ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)).

---

## 14. Security

| Topic | Rule |
|-------|------|
| User theme | Allowlisted modes only |
| Contrast | HC supports accessibility compliance narratives for P7 |
| No color-only security state | e.g. “revoked key” needs text |

---

## 15. Performance

Prefer CSS variables over JS color recalculation. Avoid large backdrop blurs / glow filters. SVG status icons stroke currentColor from tokens.

---

## 16. Testing

| Test | Detail |
|------|--------|
| Contrast automation | axe / custom ratio script on token pairs |
| Mode gallery | Visual regression light/dark/hc |
| Job badge matrix | All six statuses × three modes |
| Lint | Ban `#7C3AED` / indigo hex ranges in UI packages |
| Color-blind check | Spot-check deuteranopia on failed vs succeeded |

---

## 17. Future Expansion

- `hc-light` sheet  
- Data viz extended palettes  
- Org accent override via semantic remap  
- Forced-colors / Windows High Contrast media queries bridge  

---

## 18. Implementation Order

1. Author primitive CSS for ink/signal/status.  
2. Wire light semantic.  
3. Wire dark semantic; verify accent-fg contrast.  
4. Wire hc.  
5. Job state tokens + badge component slots.  
6. Contrast CI.  
7. Lint anti-purple.

---

## 19. Feel targets without copying IP

| Target | Borrow | Avoid |
|--------|--------|-------|
| Stripe | Calm neutrals, restrained accent | Exact Stripe blue |
| Linear | Quiet surfaces | Brand violet if any |
| GitHub | Status clarity | Primer purple accents as ours |
| Vercel | Infra crispness | Black-only identity |
| Raycast | Focus affordance | Glow-heavy marketing |

---

## 20. Persona mapping

| Persona | Color implication |
|---------|-------------------|
| P1–P3 | Light default; clear failed red; running teal signal |
| P5 SRE | HC mode; strong danger; no color-only |
| P6 CTO | Polished light demo; accent CTA |
| P7 | Documented contrast + HC |

---

## 21. Review Checklist

- [x] Full ink + signal + status primitive tables  
- [x] Light/dark/hc semantic mappings  
- [x] Job state tokens match domain enum  
- [x] ADR-COL-001 anti-purple with alternatives  
- [x] Contrast targets documented  
- [x] Non-color cues required  
- [x] No cream/terracotta system bg  
- [x] Interfaces + token API names  
- [x] Database N/A; Events N/A  
- [x] Security / performance / testing / future / order  
- [x] Checklist `- [ ]`  

---


---

## 23. Full primitive tables (expanded steps)

### 23.1 Success scale

| Step | Hex |
|------|-----|
| 100 | `#D1FAE5` |
| 200 | `#A7F3D0` |
| 300 | `#6EE7B7` |
| 400 | `#34D399` |
| 500 | `#10B981` |
| 600 | `#059669` |
| 700 | `#047857` |

### 23.2 Warning scale

| Step | Hex |
|------|-----|
| 100 | `#FEF3C7` |
| 200 | `#FDE68A` |
| 300 | `#FCD34D` |
| 400 | `#FBBF24` |
| 500 | `#F59E0B` |
| 600 | `#D97706` |
| 700 | `#B45309` |

### 23.3 Danger scale

| Step | Hex |
|------|-----|
| 100 | `#FEE2E2` |
| 200 | `#FECACA` |
| 300 | `#FCA5A5` |
| 400 | `#F87171` |
| 500 | `#EF4444` |
| 600 | `#DC2626` |
| 700 | `#B91C1C` |

### 23.4 Info scale (non-accent)

| Step | Hex |
|------|-----|
| 100 | `#E0F2FE` |
| 200 | `#BAE6FD` |
| 300 | `#7DD3FC` |
| 400 | `#38BDF8` |
| 500 | `#0EA5E9` |
| 600 | `#0284C7` |
| 700 | `#0369A1` |

CSS names: `--jobinn-color-success-100` … `--jobinn-color-info-700`.

---

## 24. Contrast worked examples (targets)

| Pair | Approx intent | Must |
|------|---------------|------|
| ink-800 on ink-0 | Body | ≥7:1 aim |
| ink-500 on ink-0 | Muted | ≥4.5:1 |
| `#FFFFFF` on signal-600 | Button label | ≥4.5:1 |
| success-700 on success-100 | Badge text | ≥4.5:1 |
| danger-700 on danger-100 | Badge text | ≥4.5:1 |
| signal-400 on ink-1200 | Dark accent text/icon | ≥4.5:1 |
| ink-50 on ink-1200 | Dark body | ≥7:1 aim |

If CI measures fail, adjust **primitive step**, not semantic key names.

---

## 25. Surface elevation vs color

Prefer:

1. `bg` → `bg-subtle` → `bg-muted` steps for nested regions  
2. `border` hairlines  
3. Only then `shadow-1/2`

Do not simulate elevation with heavy teal washes.

---

## 26. Disabled / skeleton / selection

| State | Color rule |
|-------|------------|
| Disabled fg | fg-subtle; opacity ≥0.5 insufficient alone on HC |
| Disabled bg | bg-muted |
| Skeleton | bg-muted strips; no shimmer color rainbow |
| Text selection | accent-muted background; fg remains readable |
| Selection in tables | accent-muted row; keep borders |

---

## 27. Links

| Mode | Default link | Visited | Hover |
|------|--------------|---------|-------|
| Light | accent (signal-600) | accent-hover or same + underline | underline + accent-hover |
| Dark | signal-400 | signal-300 | underline |
| HC | underline always on; accent high contrast |

Never use purple for links.

---

## 28. ADR-COL-004: DLQ / dead-letter visual

Dead-letter is a **queue concern** often filtered from `failed` jobs. Color:

| Alternative | Decision |
|-------------|----------|
| Separate neon orange DLQ color | Reject — rainbow |
| **Use failed/danger family + “DLQ” label/badge text** | **Select** |

Token: reuse `job-failed` with additional text label `Dead letter`; optional `info` for meta, not a new hue.

---

## 29. Marketing vs product

Product dashboard **must not** adopt marketing campaign seasonal palettes. Marketing may use Ink & Signal subset; campaigns that require purple/cream need separate ADR and must not leak into `@jobinn/tokens` semantic defaults.

---

## 30. Color QA script (conceptual)

```text
for mode in light dark hc:
  for pair in CONTRAST_PAIRS:
    assert ratio(fg, bg) >= pair.min
for status in JOB_STATUSES:
  assert token exists job-{status} and job-{status}-fg
assert no primitive purple-* in package
```



---

## 31. Job state × mode matrix (explicit)

| Status | Light bg token | Light fg | Dark stroke/fg | HC |
|--------|----------------|----------|----------------|----|
| queued | ink-100 | ink-600 | ink-300 | strong border + label |
| running | signal-50 | signal-700 | signal-400 | accent + spinner/static |
| succeeded | success-100 | success-700 | success-400 | success + check |
| failed | danger-100 | danger-700 | danger-400 | danger + alert |
| retrying | warning-100 | warning-700 | warning-400 | warning + retry |
| cancelled | ink-100 | ink-500 | ink-400 | muted + ban |

### 31.1 Running vs accent CTA

Running may share signal family with primary buttons but **badges use muted tints**; primary buttons use solid accent. This prevents every running job looking like a CTA.

### 31.2 Focus ring vs accent button

Focus ring uses `--jobinn-color-focus` (signal). On primary button, ring offset against accent-fg/bg must remain visible — use offset `2px` and ring outside.

### 31.3 Forbidden palettes (explicit hex examples to reject in review)

| Hex / pattern | Why |
|---------------|-----|
| `#7C3AED`, `#8B5CF6`, `#6366F1` | Purple/indigo cliché |
| `#F4F1EA` system bg | Cream cliché |
| `#C2410C` terracotta brand | Cliché pairing |
| `#22C55E` glow + blur | Glow primary |
| Random `#FF00FF` debug left in UI | Unprofessional |

### 31.4 Color + personas scenarios

- **P1** first enqueue success: succeeded green badge + calm toast; no confetti.  
- **P5** incident: failed danger + assertive live region; HC optional.  
- **P6** demo: light mode, accent CTA “Create API key”, ink neutrals.



---

## 32. Implementation acceptance tests (color)

| ID | Acceptance |
|----|------------|
| COL-AT-01 | No purple primitive keys in `@jobinn/tokens` |
| COL-AT-02 | Light default on first visit without preference |
| COL-AT-03 | Dark semantic keys ⊇ light keys |
| COL-AT-04 | HC semantic keys ⊇ light keys |
| COL-AT-05 | All six job statuses render distinct non-color cues |
| COL-AT-06 | Primary button contrast ≥4.5:1 |
| COL-AT-07 | Link color ≠ purple |

### 32.1 Narrative — why teal “signal”

Queues and workers are about **signals in time**: enqueued, claimed, completed, failed. Electric teal reads as instrumented clarity — oscilloscope / terminal cursor energy — without neon glow. It remains distinguishable from success green and danger red, which is mandatory for P5 incident response.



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
| 0.1 | 2026-09-09 | Ink & Signal color system frozen |
