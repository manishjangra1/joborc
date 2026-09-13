# Typography — JobOrc

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-02` |
| **Phase** | 5 — Frontend Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Depends on** | [`00-index.md`](./00-index.md) **ADR-VIS-002**; [`01-design-tokens.md`](./01-design-tokens.md); [`../../01-engineering/02-naming-conventions.md`](../../01-engineering/02-naming-conventions.md); [`../../00-product/03-customer-personas.md`](../../00-product/03-customer-personas.md); [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) |
| **Blocks** | `@joborc/ui` text styles; Phase 6 page type hierarchy |
| **Package** | `@joborc/tokens` (font stacks + text roles) consumed by Tailwind / shadcn / `@joborc/ui` |
| **Supersedes** | Geist Sans + IBM Plex Mono (Ink & Signal); prior “ban Inter as primary” rule for this system |

---

## 1. Purpose

This document freezes JobOrc’s **type system**: font selection, role scale, weights, line-heights, and numeric treatment for operational metrics.

Typography must signal **developer-infrastructure clarity** under **Ash & Lime** — calm enough for all-day job list scanning by P2 Backend Engineers and P5 SREs, precise enough for enterprise infra SaaS demos (Stripe / Vercel / Linear / GitHub / Notion / Supabase feel).

**MOST IMPORTANT RULE:** Never hardcode spacing, colors, icons, labels, sizes, routes, typography, or API URLs in components. Use tokens, config, theme, i18n, API clients, reusable components, and typed models only. Font families and sizes come from `--joborc-font-*` / `--joborc-text-*` (or Tailwind theme mapped to those vars) — never from ad-hoc `fontFamily` / `fontSize` literals in feature code.

**Documentation only.** No React components. Token **names** and scale tables are normative.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| TY-G1 | Purposeful pairing for Ash & Lime | Inter + JetBrains Mono locked via ADR |
| TY-G2 | Distinct UI vs code voices | Sans for chrome; mono for IDs, payloads, CLI echoes |
| TY-G3 | Tabular figures for metrics | Throughput, latency, counts align in columns |
| TY-G4 | Tokenized roles only | `--joborc-text-*` / `--joborc-font-*` |
| TY-G5 | Readable density for dashboards | Body 16px default; Small 14; Caption 12 |
| TY-G6 | License-clean for monorepo + web | Documented source |
| TY-G7 | Explicit supersession of Geist/Plex | No regression to Ink & Signal type |

---

## 3. Scope

### 3.1 In scope

Font families, fallbacks, weights, size/line-height scale, letter-spacing, numeric variants, code/pre treatment, loading strategy, a11y, Tailwind fontFamily mapping.

### 3.2 Out of scope

- Marketing campaign display experiments that diverge from product UI  
- Full iconography  
- Phase 6 per-page type mockups  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| TY-R01 | UI sans = **Inter** with fallback `system-ui, sans-serif` (intentional redesign — supersedes prior Geist ban for this system) | P0 |
| TY-R02 | Mono family = **JetBrains Mono** for job IDs, API keys (masked), JSON snippets, queue names when shown as code | P0 |
| TY-R03 | Metrics and numeric tables use `tabular-nums` (and `lining-nums` where applicable) | P0 |
| TY-R04 | Normative scale: Display 48, H1 36, H2 30, H3 24, Title 20, Body 16, Small 14, Caption 12 | P0 |
| TY-R05 | Line length guidance: prose ≤70ch; tables exempt | P1 |
| TY-R06 | Font loading must not block app shell indefinitely (`font-display: swap`) | P0 |
| TY-R07 | Weights limited: 400, 500, 600, 700 sparingly | P0 |
| TY-R08 | No emoji in typographic status | P0 |
| TY-R09 | Never hardcode font-family / font-size in components — tokens / theme only | P0 |
| TY-R10 | Do not ship Geist Sans or IBM Plex Mono as primary product pairing | P0 |

---

## 5. Architecture

### 5.1 Decision: Inter + JetBrains Mono (ADR-TY-001)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| **A. Inter + JetBrains Mono** | Inter is the industry standard for dense product UI (Linear/Vercel-adjacent discipline); excellent metrics & tabular support; JetBrains Mono is highly readable for IDs/logs; intentional redesign choice for Ash & Lime | Inter is common — mitigate with Ash palette + lime accent + mono craft, not lifestyle branding | **Select** |
| B. Geist Sans + IBM Plex Mono | Previously locked under Ink & Signal | Superseded by redesign; Geist/Vercel association | **Supersede** |
| C. IBM Plex Sans + IBM Plex Mono | Cohesive family; excellent a11y reputation | Less alignment with Ash & Lime redesign intent | Reject primary |
| D. System stack only | Zero bytes | Inconsistent metrics; weak brand coherence | Reject as primary |
| E. Display serif + sans | Editorial prestige | Conflicts with anti-cream-serif cliché; wrong for ops | **Reject** |
| F. Recoleta / fancy display | Memorable | Unreadable in tables; non-infra | Reject |

**Selected: Inter (UI) + JetBrains Mono (code/metrics mono).**

**Rationale:** JobOrc’s feel targets (Stripe Dashboard, Vercel, Linear, GitHub, Notion, Supabase) share **precision sans + respected mono**, not lifestyle serif. Inter delivers purposeful, contemporary UI texture at enterprise density. JetBrains Mono outperforms generic monos for long job IDs and log lines — critical for P2/P5 trust loops (enqueue → see job → diagnose).

**Note on prior Inter ban:** Under Ink & Signal, Inter was rejected as “AI-cliché default.” **ADR-VIS-002 intentionally reverses that for typography** while keeping anti-purple / anti-cream / anti-broadsheet / anti-glow rules. Differentiation now comes from Ash & Lime color + layout discipline, not from avoiding Inter.

### 5.2 Decision: role-based type scale (ADR-TY-002)

| Alternative | Pros | Cons | Decision |
|-------------|------|------|----------|
| Strict modular scale everywhere | Mathematical purity | Awkward table densities | Reject sole |
| **Named roles mapped to fixed sizes** | Matches components; dashboard practicality | Need discipline | **Select** |
| Per-component ad hoc px | Fast | Chaos; violates no-hardcode rule | Reject |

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
└── css/*.css                   # --joborc-font-*, --joborc-text-*

packages/ui/src/
└── primitives/
    ├── Text.tsx                 # (future) role prop
    ├── Code.tsx
    └── Heading.tsx

apps/dashboard/
├── tailwind.config.ts          # fontFamily.sans/mono → var(--joborc-font-*)
└── (font loading via next/font — implementation phase)
```

---

## 7. Component Hierarchy

```mermaid
flowchart TB
  Tokens[Font tokens]
  Tokens --> Text[Text role=body|small|caption|...]
  Tokens --> Heading[Heading display|h1|h2|h3|title]
  Tokens --> Code[Code / Mono]
  Tokens --> Metric[MetricValue tabular]
  Text --> Patterns[EmptyState, FormLabel]
  Heading --> Patterns
  Code --> JobId[JobIdLink]
  Metric --> Stats[QueueDepth, Latency]
```

Phase 6 pages compose these; they do not invent new font families or sizes.

---

## 8. Data Flow

```mermaid
sequenceDiagram
  participant Layout as Root layout
  participant Font as Font files / next/font
  participant CSS as @joborc/tokens
  participant UI as Text / Code

  Layout->>Font: load Inter + JetBrains Mono
  Font-->>CSS: set --joborc-font-sans / mono
  UI->>CSS: var(--joborc-text-body-size)
  Note over UI: MetricValue sets font-variant-numeric: tabular-nums
```

---

## 9. Mermaid — type roles

```mermaid
flowchart TB
  display[display 48] --> h1[h1 36]
  h1 --> h2[h2 30]
  h2 --> h3[h3 24]
  h3 --> title[title 20]
  title --> body[body 16]
  body --> small[small 14]
  small --> caption[caption 12]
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
  | "h1"
  | "h2"
  | "h3"
  | "title"
  | "body"
  | "small"
  | "caption"
  | "code"
  | "metric";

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
  as?: "p" | "span" | "div" | "label" | "li" | "h1" | "h2" | "h3";
  tone?: "default" | "secondary" | "muted" | "inverse" | "brand" | "danger";
}
```

---

## 12. API Design (typography tokens)

### 12.1 Family stacks (normative)

```text
--joborc-font-sans:
  "Inter", system-ui, sans-serif;

--joborc-font-mono:
  "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
```

### 12.2 Weights

| Token | Value | Usage |
|-------|-------|-------|
| `--joborc-font-weight-regular` | 400 | Body, captions |
| `--joborc-font-weight-medium` | 500 | Labels, table headers |
| `--joborc-font-weight-semibold` | 600 | Titles, key CTAs |
| `--joborc-font-weight-bold` | 700 | Sparingly — rare emphasis / alerts |

Avoid 300 light for UI chrome (contrast/legibility risk).

### 12.3 Role scale (normative — Ash & Lime)

| Role | Token | Size | Line-height | Weight default | Family | Tracking |
|------|-------|------|-------------|----------------|--------|----------|
| display | `--joborc-text-display` | **48px** | 1.15 | semibold | sans | -0.02em |
| h1 | `--joborc-text-h1` | **36px** | 1.2 | semibold | sans | -0.02em |
| h2 | `--joborc-text-h2` | **30px** | 1.25 | semibold | sans | -0.015em |
| h3 | `--joborc-text-h3` | **24px** | 1.3 | semibold | sans | -0.01em |
| title | `--joborc-text-title` | **20px** | 1.35 | medium / semibold | sans | -0.01em |
| body | `--joborc-text-body` | **16px** | 1.5 | regular | sans | 0 |
| small | `--joborc-text-small` | **14px** | 1.45 | regular | sans | 0 |
| caption | `--joborc-text-caption` | **12px** | 1.4 | regular | sans | +0.01em |
| code | `--joborc-text-code` | 13–14px | 1.45 | regular | mono | 0 |
| metric | `--joborc-text-metric` | 14–20px | 1.2–1.3 | medium / semibold | sans+tabular or mono | 0 |

Compact density (future): may remap via density overlay — not Phase 6 inventing sizes.

### 12.4 Numeric & code rules

| Context | Rule |
|---------|------|
| Queue depth, success rate, latency ms, attempt counts | `font-variant-numeric: tabular-nums;` token `--joborc-font-variant-numeric-metric` |
| Job UUIDs / ULID / API key prefixes | mono + `code` |
| JSON payloads | mono; prefer soft wrap; never serif |
| Prose help text | proportional nums OK |
| Timestamps in tables | tabular nums; mono optional |

### 12.5 CSS variable examples

```css
:root {
  --joborc-font-sans: "Inter", system-ui, sans-serif;
  --joborc-font-mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --joborc-text-display-size: 3rem;      /* 48px */
  --joborc-text-h1-size: 2.25rem;        /* 36px */
  --joborc-text-h2-size: 1.875rem;       /* 30px */
  --joborc-text-h3-size: 1.5rem;         /* 24px */
  --joborc-text-title-size: 1.25rem;     /* 20px */
  --joborc-text-body-size: 1rem;         /* 16px */
  --joborc-text-small-size: 0.875rem;    /* 14px */
  --joborc-text-caption-size: 0.75rem;   /* 12px */
  --joborc-font-variant-numeric-metric: tabular-nums lining-nums;
}
```

### 12.6 Tailwind mapping

```ts
fontFamily: {
  sans: ["var(--joborc-font-sans)"],
  mono: ["var(--joborc-font-mono)"],
},
fontSize: {
  display: ["var(--joborc-text-display-size)", { lineHeight: "var(--joborc-text-display-line)" }],
  h1: ["var(--joborc-text-h1-size)", { lineHeight: "var(--joborc-text-h1-line)" }],
  // … all roles via vars — never raw px in config as second SoT
},
```

---

## 13. Events

**N/A.**

---

## 14. Security

| Topic | Note |
|-------|------|
| API keys display | Mono + masking pattern; never style that encourages full-key screenshots |
| User-generated fonts | Not supported MVP |
| Ligatures in mono IDs | Prefer `font-variant-ligatures: none` on job IDs to avoid `fi`-like confusion |
| Labels / copy | i18n only — never hardcode user-facing strings in typography components |

---

## 15. Performance

| Rule | Detail |
|------|--------|
| Subset | Latin + digits + common punctuation; add glyphs if i18n expands |
| `next/font` (dashboard) | Self-host Inter + JetBrains Mono; preloads for sans+mono |
| Weight subset | Ship 400/500/600 primarily; bold optional |
| FOIT/FOUT | `display: swap`; keep fallback metrics close to reduce layout shift |
| Critical path | Do not block SSE/shell on font network beyond preload |

---

## 16. Testing

| Test | Check |
|------|-------|
| Visual | Role gallery in Storybook |
| Tabular | Metric column alignment screenshot |
| Fallbacks | With fonts blocked, UI remains usable (system-ui) |
| A11y | Resize to 200%; no clipped labels on primitives |
| Lint | No raw `font-family: Geist` / ad-hoc sizes in feature UI |
| Scale | Computed sizes match Display 48 … Caption 12 |

---

## 17. Future Expansion

- Variable font files if licensing/performance win  
- Additional scripts (CJK) with separate mono strategy  
- Compact / comfortable density token packs  
- Marketing-only display role that still forbids serif cliché  

---

## 18. Implementation Order

1. Add font files / `next/font` wiring plan in dashboard scaffold notes.  
2. Define CSS vars in `@joborc/tokens`.  
3. Map Tailwind `fontFamily` / `fontSize` to vars.  
4. Implement `Text`, `Heading`, `Code`, `MetricValue` in `@joborc/ui`.  
5. Enforce tabular on table numeric cells.  
6. Ban Geist/Plex primary and ad-hoc font sizes via lint.  

---

## 19. Usage guidance (non-page)

| Do | Don’t |
|----|-------|
| One display max per view region | Stack multiple display headings |
| Semibold for section titles | Bold entire paragraphs |
| Mono for identifiers | Mono for all body copy |
| Muted caption for secondary meta | Tiny low-contrast gray on gray |
| Consistent display → h1 → … → caption hierarchy | Random 15/17/19px one-offs |
| i18n for all labels | Hardcoded English strings in components |

**Persona notes:** P1 Indie Hacker benefits from clear title/body on empty states (Phase 6). P5 SRE benefits from tabular metrics and mono IDs. P6 CTO demos should show polished hierarchy without decorative serif.

---

## 20. Licensing & attribution (engineering notes)

| Family | Planned source | Notes |
|--------|----------------|-------|
| Inter | Official Inter (OFL) | Pin version; self-host |
| JetBrains Mono | JetBrains Mono (OFL) | Standard OFL attribution in `/licenses` or package NOTICE |

Do not hotlink fonts from third-party CDNs in production dashboard (privacy + availability).

---

## 21. Anti-patterns

- Ad-hoc `font-size: 15px` / `fontFamily: "…"` in feature components  
- Reintroducing Geist Sans or IBM Plex Mono as primary pairing  
- Mixed three+ unrelated families  
- Uppercase overline spam across the UI  
- Letter-spacing >0.08em on body  
- Fake code in sans with “hacker” green/lime glow text  
- Emoji bullets as typography  
- Serif editorial headlines on cream  

---

## 22. Review Checklist

- [ ] ADR-TY-001 Inter + JetBrains Mono with alternatives table  
- [ ] Explicit supersession of Geist + IBM Plex Mono  
- [ ] Role scale with sizes Display 48 … Caption 12  
- [ ] Tabular nums requirement for metrics  
- [ ] Token names `--joborc-font-*` / `--joborc-text-*`  
- [ ] MOST IMPORTANT RULE (no hardcoding) stated  
- [ ] Interfaces / TextRole pseudocode  
- [ ] Tailwind mapping documented  
- [ ] Database N/A; Events N/A  
- [ ] Security / performance / testing / future / order  
- [ ] Persona citations  
- [ ] Checklist `- [ ]`  

---

## 23. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Typography locked for Ink & Signal (Geist + Plex Mono) |
| 0.2 | 2026-09-10 | **Redesign:** Inter + JetBrains Mono; scale Display→Caption; supersedes Geist |

---

## 24. Extended role examples (dashboard contexts)

These are **non-page** bindings showing how roles attach to JobOrc domains. Phase 6 cites roles; it does not invent sizes.

| UI location (conceptual) | Role | Family | Notes |
|--------------------------|------|--------|-------|
| App name in shell | title or h3 | sans | Brand signal; not display on every view |
| Jobs table header | small / medium | sans | |
| Job id cell | code | mono | Ligatures off |
| Queue depth metric | metric | tabular | |
| Latency p95 widget | metric (larger) | tabular | |
| API key prefix | code | mono | Mask remainder; never hardcode sample keys in components |
| Empty state headline | h2 / title | sans | Copy from i18n |
| Empty state body | body | sans | |
| Form label | small / medium | sans | |
| Helper text | caption | sans | muted tone |
| JSON payload viewer | code | mono | |
| Toast title | small / semibold | sans | |
| Modal title | title / h3 | sans | |

---

## 25. Tracking & optical details

| Role | Letter-spacing | Rationale |
|------|----------------|-----------|
| display / h1 | -0.02em | Large sizes need tightening |
| h2 / h3 | -0.015em … -0.01em | |
| title | -0.01em | |
| body / small | 0 | Readability |
| caption | +0.01em | Small size clarity |
| mono | 0 | IDs must not shift |

**Paragraph spacing:** adjacent body blocks use allowlisted space tokens (`--joborc-space-12` / `--joborc-space-16`), not CSS `margin: 1em` ad hoc.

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
  participant Sans as Inter files
  participant Mono as JetBrains Mono files

  Next->>Browser: preload sans 400/500/600
  Next->>Browser: preload mono 400/500
  Browser->>Sans: fetch
  Browser->>Mono: fetch
  Note over Browser: fallback system-ui approximates to reduce CLS
  Browser->>Browser: swap to final faces
```

---

## 28. Content guidelines intersecting type

| Guideline | Type impact |
|-----------|-------------|
| No emoji status | Use icons + caption text |
| Sentence case for titles | Prefer sentence case over Title Case Spam |
| Truncation | Mono IDs truncate middle when needed (`abc…xyz`) |
| Localization | Roles remain; all labels via i18n |
| Routes / API | Never embedded in typography components |

---

## 29. Comparison vs feel targets (typography only)

| Target | What we borrow | What we skip |
|--------|----------------|--------------|
| Stripe | Clear hierarchy, restrained weights | Their exact faces |
| Vercel | Infra sans discipline, mono craft | Marketing lockups; Geist as requirement |
| Linear | Tight UI sans density | Issue-tracker display quirks |
| GitHub | Readable mono for SHAs analog | Primer tokens |
| Notion | Content hierarchy calm | Consumer editor chrome |
| Supabase | Console-readable density | Exact brand type |

---

## 30. Accessibility typography checklist

- [ ] Body contrast meets color doc pairs  
- [ ] Zoom 200% does not clip `MetricValue`  
- [ ] Line-height ≥1.4 for body roles  
- [ ] Focus order not tied to animated type  
- [ ] `lang` attribute left to app; fonts support Latin MVP  
- [ ] User agent minimum font size respected  

---

## 31. Rejection gallery (do not ship)

1. Purple gradient headline on cream with serif display.  
2. Geist primary + teal accent regression (Ink & Signal).  
3. All-caps body paragraphs.  
4. Job IDs in decorative scripts.  
5. Three font families on one jobs row.  
6. Hardcoded `style={{ fontSize: 17 }}` in a feature.

---

## 32. Tabular metrics deep dive

| Element | Spec |
|---------|------|
| `font-variant-numeric` | `tabular-nums lining-nums` on metric roles |
| Mono metrics | Optional for latency strings `12.4ms` — still tabular |
| Units | Same family as number; muted caption weight for unit suffix OK |
| Alignment | Right-align numeric columns in tables |
| Empty | Use en-dash `–` not emoji |

### 32.1 Sample metric column (conceptual)

```
 Depth   Failed   p95
  1,240       3   82ms
     18       0   11ms
 12,004      27  210ms
```

### 32.2 Job ID truncation pattern

Prefer middle truncation with mono: `01HZX9…K3Q8`  
Never truncate only the start. Tooltip / copy shows full id.

### 32.3 Weight discipline in tables

Headers: medium. Cells: regular. Status badges: medium caption. Do not bold entire rows on hover.

---

## 33. Implementation acceptance tests (typography)

| ID | Acceptance |
|----|------------|
| TY-AT-01 | Computed `font-family` on body contains Inter before generic sans |
| TY-AT-02 | Job id cells use JetBrains Mono stack |
| TY-AT-03 | Metric cells have tabular-nums |
| TY-AT-04 | No Geist `@font-face` as primary UI in dashboard bundle |
| TY-AT-05 | Caption = 12px; Body = 16px; Display = 48px |
| TY-AT-06 | Reduced motion does not affect font loading |
| TY-AT-07 | No hardcoded font-size in `packages/ui` features |

### 33.1 Pairing rationale recap (executive)

Inter gives JobOrc a contemporary infra product voice aligned with Stripe/Linear/Vercel dashboard discipline. JetBrains Mono gives trustworthy identifiers and logs for engineers who live in the jobs table. Together with Ash neutrals and Lime accent, typography completes a brand that can sit beside enterprise infra consoles without impersonating them — and without regressing to Ink & Signal.
