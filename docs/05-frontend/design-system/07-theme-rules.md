# P5-07 — Theme Rules

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P5-07` |
| **Phase** | 5 — Design System |
| **Status** | Draft — authorized 2026-09-09 |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-09 |
| **Depends on** | Color/typography/spacing token docs, [`06-icons.md`](./06-icons.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Consumers** | `@jobinn/ui` theme provider, `apps/dashboard` root layout (Next.js App Router) |
| **Visual direction** | Cool ink/slate surfaces + electric teal accent; light default; dark + high-contrast; **avoid** purple gradients, cream/terracotta, broadsheet hairlines, glow stacks, pill spam |

---

## 1. Purpose

Specify how Jobinn delivers **light**, **dark**, and **high-contrast** themes: resolution order (user preference → stored choice → system), persistence, **flash prevention** on first paint, and the **token switching architecture** consumed by `@jobinn/ui` inside the Next.js dashboard (`JOBINN-P2-09`).

Themes switch **CSS custom properties** (design tokens). Components never hardcode colors or spacing. Product feel should evoke the operational calm of Stripe/Linear/GitHub/Vercel/Raycast without copying proprietary chrome.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| THM-G1 | Three themes ship MVP | light, dark, high-contrast |
| THM-G2 | Zero FOUC / theme flash on auth’d shell | Documented SSR/cookie strategy |
| THM-G3 | System preference respected until explicit override | Resolution ADR |
| THM-G4 | Persistence across sessions | Cookie + optional account setting |
| THM-G5 | HC meets WCAG 2.2 AA+ contrast targets | Token audit checklist |
| THM-G6 | One component tree; themes are data | No parallel component forks |

---

## 3. Scope

### 3.1 In scope

Theme IDs, token layers, resolution algorithm, persistence, SSR flash prevention, Mermaid architecture, dashboard settings UX contracts, testing expectations.

### 3.2 Out of scope

- Per-org white-label themes (Enterprise later).
- Marketing landing pixel themes (may share tokens; Phase 6 marketing optional).
- Runtime user-uploaded palettes.

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| THM-R01 | Themes: `light` \| `dark` \| `high-contrast` | P0 |
| THM-R02 | Default for first visit: `light` unless user chose system-follow and OS is dark | P0 |
| THM-R03 | Explicit user choice overrides system until reset | P0 |
| THM-R04 | Tokens switch via `data-theme` (and optional `data-contrast`) on `<html>` | P0 |
| THM-R05 | No hardcoded hex in components; only token refs | P0 |
| THM-R06 | Flash prevention before interactive paint | P0 |
| THM-R07 | `prefers-reduced-motion` and `prefers-contrast` respected | P0 |
| THM-R08 | Theme control keyboard accessible | P0 |
| THM-R09 | SSE / live UI chrome uses same tokens (no separate “live skin”) | P0 |

---

## 5. Visual direction (binding)

| Do | Don’t |
|----|-------|
| Cool ink/slate neutrals (`--bg`, `--bg-elevated`, `--border-subtle`) | Warm cream canvas + terracotta accents |
| Electric teal accent (`--accent`) for primary actions / focus | Purple-on-white or indigo glow themes |
| Flat/soft elevation via border + subtle shadow tokens | Multi-layer neon glow, glassmorphism stacks |
| Sharp-but-human radius tokens (modest) | Pill-spam for every chip/nav item |
| Dense readable type for ops | Broadsheet multi-column newspaper chrome |

Light is the **product default**. Dark is a first-class peer, not an afterthought invert. High-contrast is an **accessibility theme**, not a “midnight aesthetic.”

---

## 6. Theme inventory

### 6.1 `light` (default)

- Background: cool slate-tinted off-white / ink-wash surfaces.
- Foreground: deep ink for primary text; muted slate for secondary.
- Accent: electric teal for primary buttons, links, focus rings (paired with focus offset tokens).
- Borders: low-contrast slate lines; tables use hairline **token** borders, not decorative rulesets.
- Status: semantic success/warning/danger/info — audited for AA on light bg.

### 6.2 `dark`

- Background: deep ink/slate (not pure `#000` unless HC).
- Elevated surfaces: stepped `--bg-elevated-*` tokens for shell vs panels.
- Accent teal recalibrated for dark luminance (same semantic name `--accent`).
- Borders slightly brighter than bg for separation without glow.
- Charts/metrics: use categorical tokens designed for dark (Phase 6 widgets).

### 6.3 `high-contrast` (HC)

- Maximized contrast between `--fg` and `--bg`.
- Thicker focus rings (`--focus-ring-width-hc`).
- Stronger borders; reduced reliance on shadow for separation.
- Status colors chosen for distinguishability **and** non-color cues (icons + text).
- May set `data-theme="high-contrast"` as a distinct theme **or** `data-theme="light|dark"` + `data-contrast="more"` — **selected below**.

---

## 7. Decision — Theme modeling (ADR-P5-THM-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Three flat themes** (`light`/`dark`/`high-contrast`) | Simple mental model; one attribute | HC loses light/dark preference | Acceptable |
| **B. Color mode × contrast** (`light`/`dark` × `standard`/`more`) | HC users keep dark preference | More matrices to audit | **Select** |
| **C. OS only** | Zero UI | Power users blocked | Reject |

**Selected: B** — `data-theme="light|dark"` + `data-contrast="standard|more"`.

UI settings present:

1. Appearance: Light / Dark / System  
2. Contrast: Standard / More  

When Contrast = More, token sheets override luminances and focus metrics while preserving base theme hue family (still cool ink + teal, not a third unrelated palette).

**Legacy alias:** Document `high-contrast` in product copy as “More contrast”; storage may persist `contrast=more`.

---

## 8. Decision — Preference resolution (ADR-P5-THM-002)

Resolution order (highest wins):

1. **Explicit user appearance** (`light` | `dark`) if set.  
2. Else **System** → `prefers-color-scheme`.  
3. **Contrast:** explicit `more` | `standard`; if unset and `prefers-contrast: more`, default to `more`.  
4. First-ever visit with no cookie: appearance = **light** (product default), contrast = standard unless OS `prefers-contrast: more`.

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Default follow system | Matches OS | Brand/demo inconsistency; light is our ops default | Reject as first-visit default |
| Default light | Predictable screenshots, docs, sales | Dark-OS users flip once | **Select** |
| Default dark | “Dev aesthetic” | Fights visual direction + a11y assumptions in docs | Reject |

```mermaid
flowchart TD
  Start[Request / hydration] --> Cookie{Appearance cookie?}
  Cookie -->|light/dark| ApplyTheme[Apply data-theme]
  Cookie -->|system or missing| OS{prefers-color-scheme}
  OS -->|dark| Dark[data-theme=dark]
  OS -->|light or no-pref| Light[data-theme=light]
  Cookie -->|explicit| ApplyTheme
  ApplyTheme --> Contrast{Contrast cookie or prefers-contrast?}
  Contrast -->|more| HC[data-contrast=more]
  Contrast -->|else| Std[data-contrast=standard]
```

---

## 9. Persistence

| Store | What | Why |
|-------|------|-----|
| **Cookie** `jobinn_theme` (httpOnly optional **no** — must be readable by inline script) | `appearance=light\|dark\|system; contrast=standard\|more` | Available on first HTML paint |
| **localStorage** mirror | Same payload | Client resilience; sync |
| **Account preference** (optional P1) | Server copy via `/v1` settings | Cross-device |

**Decision ADR-P5-THM-003 — Cookie vs localStorage only:**

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| localStorage only | Simple | SSR/first paint flash | Reject sole |
| Cookie + inline bootstrap | First paint correct | Cookie size/privacy hygiene | **Select** |
| Server session only | Cross-device | Needs auth; slower guest | Additive P1 |

Cookie attributes: `Path=/; SameSite=Lax; Max-Age≈1y; Secure` in prod. **Not** httpOnly (inline script must read). No secrets in cookie.

---

## 10. Flash prevention (FOUC / FOIT theme)

Next.js App Router (`JOBINN-P2-09`) root layout **must** apply theme before paint:

1. **Inline blocking script** in root `<head>` (tiny): read cookie → set `data-theme` / `data-contrast` on `<html>`.  
2. **CSS** ships all token sheets; inactive theme vars overridden by attribute selectors.  
3. Avoid waiting for React `useEffect` to set theme (causes flash).  
4. ThemeProvider hydrates from DOM attributes (source of truth post-bootstrap).

```ts
/** Contract sketch — not implementation */
export type Appearance = 'light' | 'dark' | 'system';
export type Contrast = 'standard' | 'more';

export interface ThemePreference {
  appearance: Appearance;
  contrast: Contrast;
}

export interface ThemeProviderProps {
  /** From server-parsed cookie when available */
  initial: ThemePreference;
  children: React.ReactNode;
}
```

### 10.1 Anti-flash sequence

```mermaid
sequenceDiagram
  participant Browser
  participant HTML as html document
  participant Script as Inline theme boot
  participant CSS as Token CSS
  participant React as ThemeProvider

  Browser->>HTML: navigate
  HTML->>Script: execute in head
  Script->>HTML: set data-theme + data-contrast
  CSS->>HTML: resolve tokens via attributes
  Note over Browser: First paint correct
  HTML->>React: hydrate
  React->>React: sync state from DOM + listen to OS changes if system
```

---

## 11. Token switching architecture

### 11.1 Layers

```text
1. Base tokens     — raw scales (slate, teal, spacing) — not used raw in components
2. Semantic tokens — --bg, --fg, --accent, --danger, --focus-ring-color, …
3. Component tokens — --button-bg-primary → refs semantic
```

Components bind to **semantic / component** tokens only.

### 11.2 Attribute → sheets

```css
/* Normative pattern — values live in token docs */
:root, [data-theme="light"] { /* light semantic map */ }
[data-theme="dark"] { /* dark semantic map */ }
[data-contrast="more"] { /* contrast overrides layered last */ }
```

### 11.3 Architecture diagram

```mermaid
flowchart TB
  subgraph Persist
    Cookie[jobinn_theme cookie]
    LS[localStorage mirror]
    Acct[Optional account setting]
  end

  subgraph Boot
    Inline[Inline head script]
    HTML["html data-theme data-contrast"]
  end

  subgraph Packages
    Tokens["@jobinn/ui tokens CSS"]
    Primitives["@jobinn/ui primitives"]
    Patterns["@jobinn/ui patterns"]
  end

  subgraph App
    Layout[apps/dashboard root layout]
    Provider[ThemeProvider]
    Settings[Settings appearance control]
  end

  Cookie --> Inline
  Inline --> HTML
  HTML --> Tokens
  Tokens --> Primitives
  Tokens --> Patterns
  Layout --> Provider
  Provider --> HTML
  Settings --> Cookie
  Settings --> LS
  Settings --> Acct
  Acct -.->|hydrate after auth| Provider
```

### 11.4 System preference listeners

When `appearance=system`, subscribe to `matchMedia('(prefers-color-scheme: dark)')` and update `data-theme` without writing an explicit light/dark override (keep `system` in storage). Same for `prefers-contrast` when contrast preference is unset.

---

## 12. Component & chart behavior

| Surface | Rule |
|---------|------|
| App shell | Background `--bg-shell`; nav `--bg-nav`; content `--bg` |
| Overlays | `--bg-overlay-scrim` + `--bg-elevated`; never hard black `#000` except HC override |
| Syntax highlighting (CodeBlock) | Theme-aware tokenized palettes (`--code-*`) |
| Status badges | Semantic tokens; HC boosts border + icon |
| Toasts | Same elevation tokens; no glow |

---

## 13. Settings UX contract (not a page spec)

Appearance control lives in Settings (Phase 6 composes primitives):

- Segmented control or select: Light / Dark / System  
- Contrast switch: Standard / More  
- Preview strip optional; must use real tokens  
- Announce change via polite live region: “Appearance set to Dark”

---

## 14. Security & privacy

- Theme cookie contains no auth material.  
- Do not fingerprint beyond standard preference storage.  
- Respect enterprise future: org-forced theme policy flag (deferred) should override user when present.

---

## 15. Performance

- Inline script &lt; ~1KB gzipped goal.  
- Do not load dark CSS asynchronously after paint.  
- Prefer single CSS bundle with attribute overrides over JS theme injection of style objects.

---

## 16. Testing

| Test | Expectation |
|------|-------------|
| SSR snapshot | `data-theme` present on first HTML for cookied users |
| Flash e2e | Hard navigation shows no light→dark blink (visual / video CI optional) |
| Contrast audit | Automated axe + manual token contrast sheet |
| System mode | OS toggle updates without reload when appearance=system |
| Reduced motion | Theme transition animations disabled via motion tokens |

---

## 17. Future expansion

- Per-org brand accent (constrained to accent token slot only).  
- Scheduled appearance (auto dark after hours) — low priority.  
- `forced-colors` / Windows High Contrast mapping guide.

---

## 18. Semantic token inventory (theme-switched)

Themes do not invent new component APIs; they remap semantics. Minimum semantic set that **must** differ (or be verified) across light / dark / contrast=more:

| Semantic token | Role |
|----------------|------|
| `--bg` | App canvas |
| `--bg-shell` / `--bg-nav` / `--bg-topbar` | Shell regions |
| `--bg-elevated` | Dialogs, popovers, elevated panels |
| `--bg-overlay-scrim` | Modal/drawer scrim |
| `--bg-control` / `--bg-control-hover` | Inputs, secondary buttons |
| `--fg` / `--fg-muted` / `--fg-on-accent` | Text hierarchy |
| `--border-subtle` / `--border-control` | Separation without glow |
| `--accent` / `--accent-hover` | Electric teal family |
| `--success` / `--warning` / `--danger` / `--info` | Status |
| `--focus-ring-color` / `--focus-ring-offset-color` | Focus |
| `--code-bg` / `--code-fg` / `--code-keyword` … | CodeBlock |
| `--banner-bg-info` … | Banners |
| `--shadow-elevated` | Modest elevation (not neon) |

**Rule:** Component authors reference these names only. Raw slate/teal scales live in base token docs and are **forbidden** in feature JSX/CSS modules.

### 18.1 Accent discipline

Electric teal is the **only** brand accent for interactive emphasis. Do not introduce a second accent for “marketing moments” inside the app shell. Charts may use a categorical palette token set, but interactive controls stay on `--accent`.

### 18.2 Decision ADR-P5-THM-004 — Shadow vs border elevation

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| Shadow-heavy dark | Trendy | Glow risk; muddy HC | Reject default |
| **Border-first + light shadow token** | Matches GitHub/Stripe ops | Less “airy” | **Select** |
| Flat only | Max HC clarity | Hierarchy weak on dark | Reject sole |

---

## 19. Next.js integration contract (P2-09)

```ts
/** apps/dashboard — documentation sketch */
// Root layout reads cookie on server, passes initial preference:
// <html data-theme={resolved} data-contrast={contrast}>
//   <head><script dangerouslySetInnerHTML={themeBootScript} /></head>
//   <ThemeProvider initial={...}>{children}</ThemeProvider>
// </html>
```

### 19.1 RSC / client boundary

- `ThemeProvider` is a client component.  
- Server Components consume CSS tokens automatically via attributes on `<html>` — they must **not** read `window.matchMedia`.  
- Settings appearance control is client; writes cookie via `document.cookie` **and** optional server action to persist account preference.  
- BFF routes are theme-agnostic (no theming in JSON).

### 19.2 Flash prevention edge cases

| Scenario | Mitigation |
|----------|------------|
| User clears cookies mid-session | Fall back to light; optional localStorage restore |
| Cookie says `system`, OS dark | Boot script evaluates `matchMedia` before paint |
| Extension forces colors | Document `forced-colors` follow-up; do not fight OS HC with !important stacks |
| iframe embeds (rare) | Inherit parent not guaranteed — Jobinn app is top-level |

### 19.3 Pseudo-code boot script responsibilities

1. Parse `jobinn_theme` cookie.  
2. Resolve appearance → `light|dark`.  
3. Resolve contrast → `standard|more`.  
4. Set attributes on `document.documentElement`.  
5. Optionally set `color-scheme` CSS property to aid native form controls (`light`, `dark`).

Setting `color-scheme` keeps scrollbars and native inputs aligned with Jobinn themes without hardcoded UA colors.

---

## 20. Contrast audit procedure (documentation)

Before Phase 6 pages:

1. Export semantic pairs (fg/bg, accent/on-accent, danger/on-danger, border/bg).  
2. Run contrast calculator for AA (and note AAA misses).  
3. Verify focus ring ≥ 3:1 against adjacent.  
4. Verify status hues distinguishable for deuteranopia **with** icons+text still present.  
5. Capture Storybook matrix: Button/Badge/Table/Banner × themes.  
6. Sign-off in this doc’s checklist.

HC (`contrast=more`) is allowed to sacrifice “softness” for clarity — thicker borders, stronger muted text, no reliance on shadow alone.

---

## 21. Motion & theme transitions

Optional short cross-fade when user toggles appearance: duration from `--motion-theme` token; **disabled** when `prefers-reduced-motion: reduce`. Never animate color channels on every SSE update.

---

## 22. Anti-patterns (expanded)

- Inverting the entire light palette with `filter: invert(1)`.  
- Hardcoding `bg-white` / `bg-black` in Tailwind without token mapping.  
- Separate “dark mode components” forks.  
- Purple ambient gradients behind nav.  
- Cream paper textures.  
- Glassmorphism + glow stacked on dialogs.  
- Storing theme only after React hydration.

---

## 23. Implementation order (Phase 12)

1. Semantic token sheets for light/dark + contrast overrides.  
2. Inline boot script + cookie parser in Next root layout.  
3. `color-scheme` alignment.  
4. `ThemeProvider` + settings control.  
5. Storybook theme toolbar.  
6. Contrast audit pass before Phase 6 pages.  
7. Account preference sync (P1).

---

## 24. Review Checklist

- [x] Light / dark / more-contrast modeled with ADR
- [x] First-visit default is light; system follow is opt-in appearance mode
- [x] Cookie + inline script flash prevention specified
- [x] `useEffect`-only theming explicitly forbidden
- [x] Token layers: base → semantic → component
- [x] Mermaid architecture included
- [x] Components forbidden from hardcoded colors/spacing
- [x] Visual anti-patterns listed (purple/cream/glow/pills/broadsheet)
- [x] WCAG 2.2 AA+ and P2-09 cited
- [x] `@jobinn/ui` ownership clear
- [x] SSE/live UI uses same theme tokens
- [x] No Phase 6 page layouts in this doc

---

- [x] Semantic token inventory listed for theme switching
- [x] Border-first elevation ADR recorded
- [x] Next.js RSC/boot edge cases documented
- [x] `color-scheme` alignment noted
- [x] Contrast audit procedure defined

---

## 25. Related documents

- [`08-responsive-rules.md`](./08-responsive-rules.md)
- [`09-accessibility-rules.md`](./09-accessibility-rules.md)
- [`10-layout-system.md`](./10-layout-system.md)
- [`../components/00-index.md`](../components/00-index.md)


---

## 26. Appendix — Token switching worked example

Assume light → dark toggle:

1. User selects Dark in Settings.
2. Client writes `jobinn_theme=appearance=dark;contrast=standard`.
3. Client sets `document.documentElement.dataset.theme = "dark"`.
4. CSS `[data-theme="dark"]` remaps `--bg`, `--fg`, `--accent`, etc.
5. Button primary still references `--accent`; its teal luminance differs but prop API unchanged.
6. CodeBlock swaps `--code-*` automatically.
7. SSE Banner remains mounted; its `--banner-bg-warning` updates without remount.

No React tree teardown is required. Avoid keying the entire app on theme string.

## 27. Appendix — Cookie payload grammar

```
jobinn_theme = appearance=(light|dark|system);contrast=(standard|more)
```

Parser must be tolerant of ordering and ignore unknown keys for forward compatibility. Invalid appearance → `light`. Invalid contrast → `standard`.

## 28. Appendix — Storybook theme toolbar contract

Toolbar modes: Light, Dark, System (emulated), Contrast more. Each story inherits provider. Visual regression baselines stored per mode for Button, Table, Banner, Dialog. Theme flash tests are Playwright-level against Next root layout, not Storybook alone.

## 29. Appendix — Enterprise preview (non-binding)

Future org policy may force `appearance=light` for screenshots/compliance. Architecture leaves a `policyTheme` override input on `ThemeProvider` that wins over user cookie when present. Not MVP — document hook only so Phase 11 does not redesign tokens.

## 30. Appendix — Decision log summary

| ADR | Selection |
|-----|-----------|
| THM-001 | `data-theme` × `data-contrast` |
| THM-002 | Explicit > system; first visit light |
| THM-003 | Cookie + inline boot script |
| THM-004 | Border-first elevation |

## 31. Appendix — QA script

1. Cold load with no cookie: light, no flash to dark.
2. Cookie dark: first paint dark.
3. Appearance system + OS dark: dark without storing explicit dark.
4. Toggle contrast more: focus rings thicken; borders stronger.
5. Hard reload: preference persists.
6. axe on jobs list in all three effective themes.
7. Confirm no hex in `@jobinn/ui` component CSS modules.


---

## 32. Appendix — Engineering rationale essay

Theming is where design systems usually accrue debt: parallel dark components, `useEffect` flashes, and hardcoded greys. Jobinn rejects that path. One component tree reads semantic CSS variables; themes only remap those variables. Light is the default because documentation, sales demos, and first-run comprehension benefit from predictable daytime surfaces; dark is first-class, not an invert filter; more-contrast is an accessibility mode layered atop light or dark rather than a third unrelated aesthetic.

Flash prevention is an architecture requirement tied to Next.js App Router in P2-09. If React hydration owns the first theme paint, users see a white flash on dark preference — unacceptable for an ops console opened all day. The inline boot script plus readable cookie is the smallest reliable fix. Account-level sync can come later; correctness of first paint cannot.

Token layering (base → semantic → component) prevents accent drift. Features never pick raw teal-500; they use `--accent` or component tokens. Elevation prefers borders over glow so high-contrast and dark modes remain coherent. Electric teal remains the sole interactive accent; categorical chart colors are separate and still tokenized.

System preference support is available via `appearance=system` without making system the first-visit default. Contrast respects `prefers-contrast` when unset. Reduced motion disables theme transition animations. These choices align with WCAG 2.2 AA+ without turning the settings page into a lab.

Operationally, theme must not fork SSE or BFF logic. Live banners and toasts consume the same semantics. Storybook and Playwright cover matrices before Phase 6 pages freeze screenshots. Enterprise forced-theme hooks are reserved extension points, not MVP scope.


---

## 33. Appendix — Theme × component verification matrix

| Component | Light | Dark | Contrast more | Notes |
|-----------|-------|------|---------------|-------|
| Button primary | ✓ | ✓ | ✓ | on-accent contrast |
| Button ghost | ✓ | ✓ | ✓ | hover ≥ 3:1 |
| Input invalid | ✓ | ✓ | ✓ | danger border |
| Table header | ✓ | ✓ | ✓ | sticky readable |
| JobStatusBadge all states | ✓ | ✓ | ✓ | text+icon |
| Dialog scrim | ✓ | ✓ | ✓ | no glow |
| Banner warning | ✓ | ✓ | ✓ | |
| CodeBlock JSON | ✓ | ✓ | ✓ | code tokens |
| SideNav active | ✓ | ✓ | ✓ | no pill glow |
| Focus ring on accent btn | ✓ | ✓ | ✓ | offset required |

Sign-off requires screenshots attached to the Phase 5 exit review PR, not informal Slack images.


---

## 34. FAQ

**Q: Why not default to system appearance?**  
A: Jobinn’s product default is light for predictable docs, demos, and support screenshots. Users who want system follow can choose System explicitly; we still honor OS contrast hints when contrast preference is unset.

**Q: Can features ship a one-off dark stylesheet?**  
A: No. That forks the system. Remap semantics or request a new semantic token.

**Q: Does high contrast imply dark?**  
A: No. Contrast is orthogonal. Users may want light + more contrast for glare environments or dark + more contrast for low vision.

**Q: Where does theme live relative to SSR auth?**  
A: Theme cookie is independent of session cookie. Unauthenticated login pages still boot theme to avoid flash.

**Q: How do we test flash prevention?**  
A: Playwright hard navigation with dark cookie asserting computed background token before timeout; video optional in CI nightly.

---

## Extended considerations

Theme work fails when teams treat dark mode as a filter and high contrast as a skin. Jobinn’s attribute-driven token sheets keep one React tree honest across light, dark, and more-contrast while the Next.js boot script (P2-09) eliminates FOUC. Reviewers should reject PRs that introduce component-local hex, `useEffect`-only theme application, or purple/glow aesthetics. Before Phase 6, run the verification matrix and contrast audit; without those, screen specs will freeze inaccessible color pairs. Account sync and enterprise forced themes remain extension points — do not block Phase 5 exit on them, but do not design tokens that make them impossible later.
