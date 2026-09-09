# Typography — Jobinn

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-02` |
| **Phase** | 5 — Frontend Design System |
| **Status** | Draft complete — Wave A |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Depends on** | [`00-index.md`](./00-index.md) ADR-VIS-001; [`01-design-tokens.md`](./01-design-tokens.md); [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md); [`../../00-product/03-customer-personas.md`](../../00-product/03-customer-personas.md); [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) |
| **Blocks** | `@jobinn/ui` text styles; Phase 6 page type hierarchy |
| **Package** | `@jobinn/tokens` (font stacks + text roles) consumed by `@jobinn/ui` |

---

## 1. Purpose

This document freezes Jobinn’s **type system**: font selection, role scale, weights, line-heights, and numeric treatment for operational metrics.

Typography must signal **developer-infrastructure clarity** under Ink & Signal — expressive enough to pass the brand test (first viewport still feels like Jobinn if chrome is removed from marketing surfaces later), yet calm enough for all-day job list scanning by P2 Backend Engineers and P5 SREs.

**Documentation only.** No React components. Token **names** and scale tables are normative.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TY-G1 | Purposeful pairing — not Inter/Roboto/Arial/system-only as hero | Selected fonts + ADR |
| TY-G2 | Distinct UI vs code voices | Sans for chrome; mono for IDs, payloads, CLI echoes |
| TY-G3 | Tabular figures for metrics | Throughput, latency, counts align in columns |
| TY-G4 | Tokenized roles only | `--jobinn-text-*` / `--jobinn-font-*` |
| TY-G5 | Readable density for dashboards | Body ≥16px equivalent on default density |
| TY-G6 | License-clean for monorepo + web | Documented source |

---

## 3. Scope

### 3.1 In scope

Font families, fallbacks, weights, size/line-height scale, letter-spacing, numeric variants, code/pre treatment, loading strategy, a11y.

### 3.2 Out of scope

- Marketing campaign display experiments that diverge from product UI  
- Full iconography  
- Phase 6 per-page type mockups  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| TY-R01 | UI sans ≠ Inter, Roboto, Arial, or system-ui as the **primary branded** face | P0 |
| TY-R02 | Mono family required for job IDs, API keys (masked), JSON snippets, queue names when shown as code | P0 |
| TY-R03 | Metrics and numeric tables use `tabular-nums` (and `lining-nums` where applicable) | P0 |
| TY-R04 | Minimum body size 14px compact / 16px default; captions ≥12px | P0 |
| TY-R05 | Line length guidance: prose ≤70ch; tables exempt | P1 |
| TY-R06 | Font loading must not block app shell indefinitely (`font-display: swap`) | P0 |
| TY-R07 | Weights limited: 400, 500, 600, (700 sparingly) | P0 |
| TY-R08 | No emoji in typographic status | P0 |

---

## 5. Architecture

### 5.1 Decision: Geist Sans + IBM Plex Mono (ADR-TY-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Geist Sans + IBM Plex Mono** | Geist is engineered for product UI (geometric clarity, modern infra feel); Plex Mono is highly readable for IDs/logs; pairing is distinctive vs Inter-default AI UI; both widely usable with clear licensing paths | Geist association with Vercel ecosystem (mitigate by Ink palette + Jobinn accent, not cloning Vercel marketing) | **Select** |
| B. IBM Plex Sans + IBM Plex Mono | Cohesive family; excellent a11y reputation | Less “signal” distinctiveness; easier to look generic enterprise | Strong runner-up — reject for hero to keep sharper product edge |
| C. Source Sans 3 + Source Code Pro | Open, neutral, readable | Soft/utilitarian; weaker brand memorability | Reject primary |
| D. Inter + JetBrains Mono | Familiar DX | Inter is the AI-cliché default; fails TY-R01 spirit | **Reject** |
| E. System stack only | Zero bytes | Fails brand test; inconsistent metrics | Reject as primary |
| F. Display serif + sans | Editorial prestige | Conflicts with anti-cream-serif cliché; wrong for ops | **Reject** |
| G. Recoleta / fancy display | Memorable | Unreadable in tables; non-infra | Reject |

**Selected: Geist Sans (UI) + IBM Plex Mono (code/metrics mono).**

**Rationale:** Jobinn’s feel targets (Stripe Dashboard, Linear, GitHub, Vercel, Raycast) share **precision sans + respected mono**, not lifestyle serif. Geist gives purposeful, contemporary UI texture without Inter sameness. IBM Plex Mono outperforms generic monos for long job IDs and log lines — critical for P2/P5 trust loops (enqueue → see job → diagnose).

### 5.2 Decision: role-based type scale, not strict modular type for every pixel (ADR-TY-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Strict 1.25 modular scale everywhere | Mathematical purity | Awkward table densities | Reject sole |
| **Named roles mapped to sizes** | Matches components; Stripe-like practicality | Need discipline | **Select** |
| Per-component ad hoc px | Fast | Chaos | Reject |

### 5.3 Decision: tabular nums as default on metric & table cells (ADR-TY-003)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Proportional nums everywhere | Natural prose | Columns dance | Reject for data |
| **Tabular on data roles; proportional on prose** | Best of both | Two rules | **Select** |

---

## 6. Folder Structure

```text
packages/tokens/src/
├── primitives/typography.ts    # families, weights, raw sizes
├── semantic/typography.ts      # roles → size/line/weight
└── css/*.css                   # --jobinn-font-*, --jobinn-text-*

packages/ui/src/
└── primitives/
    ├── Text.tsx                 # (future) role prop
    ├── Code.tsx
    └── Heading.tsx

apps/dashboard/
└── (font loading via next/font or equivalent — implementation phase)
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Tokens[Font tokens]
  Tokens --> Text[Text role=body|caption|...]
  Tokens --> Heading[Heading level]
  Tokens --> Code[Code / Mono]
  Tokens --> Metric[MetricValue tabular]
  Text --> Patterns[EmptyState, FormLabel]
  Heading --> Patterns
  Code --> JobId[JobIdLink]
  Metric --> Stats[QueueDepth, Latency]
```

Phase 6 pages compose these; they do not invent new font families.

---

## 8. Data Flow

```mermaid
sequenceDiagram
  participant Layout as Root layout
  participant Font as Font files / next/font
  participant CSS as @jobinn/tokens
  participant UI as Text / Code

  Layout->>Font: load Geist + Plex Mono
  Font-->>CSS: set --jobinn-font-sans / mono
  UI->>CSS: var(--jobinn-text-body)
  Note over UI: MetricValue sets font-variant-numeric: tabular-nums
```

---

## 9. Mermaid — type roles

```mermaid
flowchart TB
  display[display] --> title[title]
  title --> body[body]
  body --> bodySm[body-sm]
  bodySm --> caption[caption]
  body --> code[code]
  body --> metric[metric / tabular]
```

---

## 10. Database

**N/A.**

---

## 11. Interfaces

```ts
export type FontFamilyToken = "sans" | "mono";

export type TextRole =
  | "display"
  | "title"
  | "subtitle"
  | "body"
  | "body-sm"
  | "caption"
  | "overline"
  | "code"
  | "code-sm"
  | "metric"
  | "metric-lg";

export type FontWeightToken = "regular" | "medium" | "semibold" | "bold";

export interface TextStyleContract {
  family: FontFamilyToken;
  role: TextRole;
  weight?: FontWeightToken;
  /** metrics/tables force true */
  tabularNums?: boolean;
}

/** Pseudocode primitive */
export interface TextProps extends TextStyleContract {
  as?: "p" | "span" | "div" | "label" | "li";
  tone?: "default" | "muted" | "subtle" | "inverse" | "accent" | "danger";
}
```

---

## 12. API Design (typography tokens)

### 12.1 Family stacks (normative)

```text
--jobinn-font-sans:
  "Geist Sans", "GeistSans", ui-sans-serif, "Segoe UI", Helvetica, Arial, sans-serif;

--jobinn-font-mono:
  "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
```

Note: Arial appears **only** as deep fallback, never as designed primary.

### 12.2 Weights

| Token | Value | Usage |
|-------|-------|-------|
| `--jobinn-font-weight-regular` | 400 | Body, captions |
| `--jobinn-font-weight-medium` | 500 | Labels, table headers |
| `--jobinn-font-weight-semibold` | 600 | Titles, key CTAs |
| `--jobinn-font-weight-bold` | 700 | Rare emphasis (marketing subset / alerts) |

Avoid 300 light for UI chrome (contrast/legibility risk on slate).

### 12.3 Role scale (default density)

| Role | Token | Size | Line-height | Weight default | Family | Tracking |
|------|-------|------|-------------|----------------|--------|----------|
| display | `--jobinn-text-display` | 32px / 2rem | 1.25 | semibold | sans | -0.02em |
| title | `--jobinn-text-title` | 24px / 1.5rem | 1.3 | semibold | sans | -0.015em |
| subtitle | `--jobinn-text-subtitle` | 18px / 1.125rem | 1.4 | medium | sans | -0.01em |
| body | `--jobinn-text-body` | 16px / 1rem | 1.5 | regular | sans | 0 |
| body-sm | `--jobinn-text-body-sm` | 14px / 0.875rem | 1.45 | regular | sans | 0 |
| caption | `--jobinn-text-caption` | 12px / 0.75rem | 1.4 | regular | sans | +0.01em |
| overline | `--jobinn-text-overline` | 11px / 0.6875rem | 1.3 | medium | sans | +0.06em |
| code | `--jobinn-text-code` | 13px / 0.8125rem | 1.45 | regular | mono | 0 |
| code-sm | `--jobinn-text-code-sm` | 12px / 0.75rem | 1.4 | regular | mono | 0 |
| metric | `--jobinn-text-metric` | 14px / 0.875rem | 1.3 | medium | mono or sans+tabular | 0 |
| metric-lg | `--jobinn-text-metric-lg` | 20px / 1.25rem | 1.2 | semibold | sans+tabular | -0.01em |

Compact density (future): reduce body → 14px, title → 20px; tokens via density overlay — not Phase 6 pages inventing sizes.

### 12.4 Numeric & code rules

| Context | Rule |
|---------|------|
| Queue depth, success rate, latency ms, attempt counts | `font-variant-numeric: tabular-nums;` token `--jobinn-font-variant-numeric-metric` |
| Job UUIDs / ULID / API key prefixes | mono + `code` or `code-sm` |
| JSON payloads | mono; prefer soft wrap; never serif |
| Prose help text | proportional nums OK |
| Timestamps in tables | tabular nums; mono optional |

### 12.5 CSS variable examples

```css
:root {
  --jobinn-font-sans: "Geist Sans", "GeistSans", ui-sans-serif, "Segoe UI", Helvetica, Arial, sans-serif;
  --jobinn-font-mono: "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --jobinn-text-body-size: 1rem;
  --jobinn-text-body-line: 1.5;
  --jobinn-font-variant-numeric-metric: tabular-nums lining-nums;
}
```

---

## 13. Events

**N/A.**

---

## 14. Security

| Topic | Note |
|-------|------|
| API keys display | Mono + masking pattern; never style that encourages full-key screenshots in docs themes |
| User-generated fonts | Not supported MVP |
| Ligatures in mono IDs | Prefer `font-variant-ligatures: none` on job IDs to avoid `fi`-like confusion |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Subset | Latin + digits + common punctuation; add glyphs if i18n expands |
| `next/font` (dashboard) | Self-host; preloads for sans+mono |
| Weight subset | Ship 400/500/600 primarily; bold optional |
| FOIT/FOUT | `display: swap`; keep fallback metrics close to reduce layout shift |
| Critical path | Do not block SSE/shell on font network beyond preload |

---

## 16. Testing

| Test | Check |
|------|-------|
| Visual | Role gallery in Storybook |
| Tabular | Metric column alignment screenshot |
| Fallbacks | With fonts blocked, UI remains usable |
| A11y | Resize to 200%; no clipped labels on primitives |
| Lint | No raw `font-family: Inter` in repo UI |

---

## 17. Future Expansion

- Variable font files if licensing/performance win  
- Additional scripts (CJK) with separate mono strategy  
- Compact / comfortable density token packs  
- Marketing-only display role that still forbids serif cliché  

---

## 18. Implementation Order

1. Add font files / `next/font` wiring plan in dashboard scaffold notes.  
2. Define CSS vars in `@jobinn/tokens`.  
3. Implement `Text`, `Heading`, `Code`, `MetricValue` in `@jobinn/ui`.  
4. Enforce tabular on table numeric cells.  
5. Ban Inter/Roboto primary via lint.  

---

## 19. Usage guidance (non-page)

| Do | Don’t |
|----|-------|
| One display max per view region | Stack multiple display headings |
| Semibold for section titles | Bold entire paragraphs |
| Mono for identifiers | Mono for all body copy |
| Muted caption for secondary meta | Tiny low-contrast gray on gray |
| Consistent title → body hierarchy | Random 15/17/19px one-offs |

**Persona notes:** P1 Indie Hacker benefits from clear title/body on empty states (Phase 6). P5 SRE benefits from tabular metrics and mono IDs. P6 CTO demos should show polished title hierarchy without decorative serif.

---

## 20. Licensing & attribution (engineering notes)

| Family | Planned source | Notes |
|--------|----------------|-------|
| Geist Sans | Official Geist distribution compatible with project license | Verify SIL/ownership at scaffold time; pin version |
| IBM Plex Mono | IBM Plex (OFL) | Standard OFL attribution in `/licenses` or package NOTICE |

Do not hotlink fonts from third-party CDNs in production dashboard (privacy + availability).

---

## 21. Anti-patterns

- Inter as “temporary” primary that ships to prod  
- Mixed three+ unrelated families  
- Uppercase overline spam across the UI  
- Letter-spacing >0.08em on body  
- Fake code in sans with “hacker” green glow text  
- Emoji bullets as typography  

---

## 22. Review Checklist

- [x] ADR-TY-001 Geist + IBM Plex Mono with alternatives table  
- [x] Explicit rejection of Inter/Roboto/Arial/system-only hero  
- [x] Role scale with size/line-height/weight  
- [x] Tabular nums requirement for metrics  
- [x] Token names `--jobinn-font-*` / `--jobinn-text-*`  
- [x] Interfaces / TextRole pseudocode  
- [x] Database N/A; Events N/A  
- [x] Security / performance / testing / future / order  
- [x] Persona citations  
- [x] Checklist `- [ ]`  

---


---

## 24. Extended role examples (dashboard contexts)

These are **non-page** bindings showing how roles attach to Jobinn domains. Phase 6 cites roles; it does not invent sizes.

| UI location (conceptual) | Role | Family | Notes |
|--------------------------|------|--------|-------|
| App name in shell | title or subtitle | sans | Brand signal; not overpowering display on every view |
| Jobs table header | body-sm / medium | sans | |
| Job id cell | code-sm | mono | Ligatures off |
| Queue depth metric | metric | tabular | |
| Latency p95 widget | metric-lg | tabular | |
| API key prefix `jobinn_…` | code | mono | Mask remainder |
| Empty state headline | title | sans | |
| Empty state body | body | sans | |
| Form label | body-sm / medium | sans | |
| Helper text | caption | sans | muted tone |
| JSON payload viewer | code | mono | |
| Toast title | body-sm / semibold | sans | |
| Modal title | title | sans | |
| Overline “PROJECT” | overline | sans | Use sparingly |

---

## 25. Tracking & optical details

| Role | Letter-spacing | Rationale |
|------|----------------|-----------|
| display | -0.02em | Large sizes need tightening |
| title | -0.015em | |
| subtitle | -0.01em | |
| body / body-sm | 0 | Readability |
| caption | +0.01em | Small caps clarity |
| overline | +0.06em | Section markers; don’t overuse |
| mono | 0 | IDs must not shift |

**Paragraph spacing:** adjacent body blocks use `--jobinn-space-3` or `--jobinn-space-4`, not CSS `margin: 1em` ad hoc.

---

## 26. Decision: when mono vs sans for numbers (ADR-TY-004)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Always mono for numbers | Uniform | Body copy looks technical/noisy | Reject |
| Always sans + tabular | Clean prose | Some IDs weaker | Incomplete |
| **Sans+tabular for metrics; mono for identifiers & code** | Clear semantics | Two rules to teach | **Select** |

Identifiers = job IDs, worker IDs, API key prefixes, idempotency keys. Metrics = counts, rates, durations, percentages.

---

## 27. Font loading sequence (normative intent)

```mermaid
sequenceDiagram
  participant Browser
  participant Next as Next.js layout
  participant Sans as Geist files
  participant Mono as Plex Mono files

  Next->>Browser: preload sans 400/500/600
  Next->>Browser: preload mono 400/500
  Browser->>Sans: fetch
  Browser->>Mono: fetch
  Note over Browser: fallback metrics approximate to reduce CLS
  Browser->>Browser: swap to final faces
```

**Fallback metric tuning (implementation):** choose system fallbacks with similar x-height where possible; accept minor CLS over FOIT blank text.

---

## 28. Content guidelines intersecting type

| Guideline | Type impact |
|-----------|-------------|
| No emoji status | Use icons + caption text |
| Sentence case for titles | Prefer sentence case over Title Case Spam |
| Truncation | Mono IDs truncate middle when needed (`abc…xyz`) |
| Localization later | Roles remain; avoid embedding text in font files |

---

## 29. Comparison vs feel targets (typography only)

| Target | What we borrow | What we skip |
|--------|----------------|--------------|
| Stripe | Clear hierarchy, restrained weights | Their exact faces |
| Linear | Tight UI sans discipline | Issue-tracker display quirks |
| GitHub | Readable mono for SHAs analog | Primer tokens |
| Vercel | Geist family familiarity for infra | Marketing black void type lockups |
| Raycast | Dense caption/mono mix | Extension store styling |

---

## 30. Accessibility typography checklist

- [x] Body contrast meets color doc pairs  
- [x] Zoom 200% does not clip `MetricValue`  
- [x] Line-height ≥1.4 for body roles  
- [x] Focus order not tied to animated type  
- [x] `lang` attribute left to app; fonts support Latin MVP  
- [x] User agent minimum font size respected (avoid px lock fights)  

---

## 31. Rejection gallery (do not ship)

1. Inter + blue-purple gradient headline on cream.  
2. Serif display “Jobinn” with terracotta underline.  
3. All-caps body paragraphs.  
4. Job IDs in Comic Sans / decorative scripts.  
5. Three font families on one jobs row.



---

## 32. Tabular metrics deep dive

Operational dashboards fail when digits dance. Jobinn requires:

| Element | Spec |
|---------|------|
| `font-variant-numeric` | `tabular-nums lining-nums` on metric roles |
| Mono metrics | Optional for latency strings `12.4ms` — still tabular |
| Units | Same family as number; muted caption weight for unit suffix OK |
| Alignment | Right-align numeric columns in tables |
| Empty | Use en-dash `–` not `n/a` emoji |

### 32.1 Sample metric column (conceptual)

```
 Depth   Failed   p95
  1,240       3   82ms
     18       0   11ms
 12,004      27  210ms
```

Proportional nums would misalign thousands separators — hence the rule.

### 32.2 Job ID truncation pattern

Prefer middle truncation with mono:

`01HZX9…K3Q8`  

Never truncate only the start (loses uniqueness perception). Tooltip / copy shows full id.

### 32.3 Weight discipline in tables

Headers: medium. Cells: regular. Status badges: medium caption. Do not bold entire rows on hover.

### 32.4 Multilingual outlook

Geist + Plex Mono Latin MVP. When CJK lands, keep roles; consider Noto Sans as additional stack entry **after** ADR — do not silently replace Geist globally.



---

## 33. Implementation acceptance tests (typography)

| ID | Acceptance |
|----|------------|
| TY-AT-01 | Computed `font-family` on body contains Geist before Arial |
| TY-AT-02 | Job id cells use mono stack |
| TY-AT-03 | Metric cells have tabular-nums |
| TY-AT-04 | No Inter `@font-face` in dashboard bundle |
| TY-AT-05 | Caption ≥12px |
| TY-AT-06 | Reduced motion does not affect font loading |

### 33.1 Pairing rationale recap (executive)

Geist Sans gives Jobinn a contemporary infra product voice without the Inter sameness that plagues AI SaaS templates. IBM Plex Mono gives trustworthy identifiers and logs for engineers who live in the jobs table. Together with Ink neutrals and Signal teal, typography completes a brand that can sit beside Stripe/GitHub/Vercel dashboards without impersonating them.

### 33.2 Long-form documentation sites

Docs.jobinn (future) may use the same pairing for coherence. Blog posts may allow slightly larger display sizes but must not introduce serif cliché themes.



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


## 23. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Typography locked for Ink & Signal |
