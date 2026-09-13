# Theme Rules — JobOrc (Ash & Lime)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P5-07` |
| **Phase** | 5 — Design System |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend Engineer |
| **Last updated** | 2026-09-10 |
| **Supersedes** | Ink & Signal / teal / Geist theme guidance (2026-09-09 drafts) |
| **Depends on** | Color/typography/spacing tokens, [`06-icons.md`](./06-icons.md), [`JOBORC-P2-09`](../../02-architecture/09-dashboard-architecture.md), WCAG 2.2 AA+ |
| **Consumers** | `@joborc/ui` theme provider, `apps/dashboard` root layout |
| **Stack** | Next.js App Router · Tailwind CSS · shadcn/ui · Lucide · Framer Motion · **next-themes** · CSS variables |
| **Visual direction** | **Ash & Lime** — monochrome ash + neon-lime `#D9FF3F`; light default; dark + hc; **avoid** purple gradients, cream/terracotta, broadsheet, glow stacks, pill spam |

---

## 1. Purpose

Specify how JobOrc delivers **light**, **dark**, and **high-contrast (`hc`)** themes under **Ash & Lime**: resolution order, persistence, flash prevention, and token switching via **next-themes** + `data-theme="light|dark|hc"` on the document root.

Themes switch **CSS custom properties**. Components never hardcode colors. Dark is **derived from semantic tokens** automatically — not a parallel component fork or CSS invert hack.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| THM-G1 | Three themes: light, dark, hc | Same semantic keys; different values |
| THM-G2 | Zero FOUC on auth’d shell | SSR / boot + next-themes |
| THM-G3 | Light is product default | First visit → light |
| THM-G4 | Dark from semantic tokens | No hardcoded dark-only hex in features |
| THM-G5 | Split shell: dark sidebar ≈ `#111` even in light mode | Documented region tokens |
| THM-G6 | Lime accent `#D9FF3F` on dark sidebar | Active nav = lime block + dark text |
| THM-G7 | One component tree; themes are data | No theme forks |

---

## 3. Scope

### 3.1 In scope

Theme IDs, token layers, next-themes contract, resolution, persistence, SSR flash prevention, shell region surfaces, settings UX, testing.

### 3.2 Out of scope

- Per-org white-label themes (Enterprise later).  
- Runtime user-uploaded palettes.  
- Full marketing campaign art (may share tokens).  

---

## 4. Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| THM-R01 | Themes via `data-theme="light" \| "dark" \| "hc"` | P0 |
| THM-R02 | Integrate **next-themes** with JobOrc token CSS | P0 |
| THM-R03 | Default first visit: **light** | P0 |
| THM-R04 | Dark / hc remap **semantic** tokens only | P0 |
| THM-R05 | No hardcoded hex in components; token refs only | P0 |
| THM-R06 | Flash prevention before interactive paint | P0 |
| THM-R07 | Light mode: content canvas `#F6F7F4`; surfaces white; sidebar stays near `#111` | P0 |
| THM-R08 | Brand accent `#D9FF3F`; active nav = lime block with dark text | P0 |
| THM-R09 | `prefers-reduced-motion` respected for theme transitions | P0 |
| THM-R10 | Theme control keyboard accessible | P0 |
| THM-R11 | SSE / live UI uses same theme tokens | P0 |

---

## 5. Visual direction (binding) — Ash & Lime

| Do | Don’t |
|----|-------|
| Monochrome ash neutrals + lime accent `#D9FF3F` | Purple-on-white / indigo glow |
| Light content `#F6F7F4` + white elevated surfaces | Warm cream `#F4F1EA` + terracotta |
| Dark sidebar ≈ `#111` in **light** product mode | Teal/Geist sidebar language |
| Active nav: lime fill + dark foreground text | Glow pill / neon outline pulse |
| Flat/soft elevation via border + soft card shadow | Multi-layer neon glow |
| Soft-rect radius (cards 16px — layout doc) | Pill-spam every chip |

Light is the **product default**. Dark is first-class semantic remap. `hc` is an **accessibility theme**, not a midnight aesthetic skin.

**Supersedes:** Ink & Signal electric teal, Geist-default chrome, cream/terracotta clichés.

---

## 6. Theme inventory

### 6.1 `light` (default)

| Region | Surface |
|--------|---------|
| Side nav (shell) | Near `#111` (ash-1100 family) — **stays dark** |
| Content canvas | `#F6F7F4` (`--joborc-color-bg`) |
| Cards / panels / topbar | White / elevated white (`--joborc-color-bg-elevated`) |
| Foreground | Deep ash ink; muted secondary |
| Accent | `#D9FF3F` for brand moments, focus-adjacent, active nav |
| Active nav item | Lime **block** background + **dark** text/icon |
| Borders | Low-contrast ash lines |
| Status | Semantic success/warning/danger/info — AA audited |

### 6.2 `dark`

- Canvas and elevated surfaces step through ash dark scale (not pure `#000` unless hc).  
- Semantic tokens remap automatically; components unchanged.  
- Accent lime recalibrated for dark luminance (same `--accent` name).  
- Sidebar remains dark ash; ensure active lime still yields readable dark-on-lime text.  
- Borders slightly brighter than bg for separation without glow.  

### 6.3 `hc` (high contrast)

- Maximized `--fg` / `--bg` contrast.  
- Thicker focus rings; stronger borders; less shadow reliance.  
- Status colors chosen for distinguishability **with** icon + text.  
- Applied as `data-theme="hc"` (single attribute — see ADR).  

---

## 7. Decision — Theme modeling (ADR-P5-THM-001)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| **A. Three flat themes** `light` / `dark` / `hc` | Matches `@joborc/tokens` contract; simple | HC users pick one axis | **Select** |
| B. `data-theme` × `data-contrast` | Keeps dark+HC | More matrices; diverged from tokens doc | Reject (superseded) |
| C. OS only | Zero UI | Power users blocked | Reject |

**Selected: A** — `data-theme="light|dark|hc"` on `<html>` (aligned with [`01-design-tokens.md`](./01-design-tokens.md)).

Settings UI:

1. Appearance: Light / Dark / System (system resolves to light or dark — not hc)  
2. High contrast: toggle or third mode that sets `hc`  

When user selects High contrast, set `data-theme="hc"`. Leaving HC restores previous light/dark/system preference.

---

## 8. Decision — next-themes + tokens (ADR-P5-THM-002)

| Alternative | Pros | Cons | Verdict |
|-------------|------|------|---------|
| Hand-rolled Context only | Full control | Reinvent persistence/SSR | Incomplete |
| **next-themes + CSS vars** | SSR helpers; community; App Router fit | Must map `hc` as theme name | **Select** |
| CSS `color-scheme` only | Tiny | Insufficient for semantic remap | Reject sole |

**Contract:**

- Use `next-themes` `ThemeProvider` with `attribute="data-theme"` and `themes={['light','dark','hc']}`.  
- `defaultTheme="light"`.  
- `enableSystem` allowed; system never resolves to `hc`.  
- Token CSS sheets key off `[data-theme="…"]`.  
- Do **not** wait for React `useEffect` alone to paint theme (FOUC).  

---

## 9. Decision — Preference resolution (ADR-P5-THM-003)

Highest wins:

1. Explicit `hc` if user enabled high contrast.  
2. Else explicit `light` | `dark`.  
3. Else **System** → `prefers-color-scheme` → light/dark.  
4. First visit, no storage: **light**.  

| Alternative | Verdict |
|-------------|---------|
| Default follow system | Reject as first-visit default |
| **Default light** | **Select** |
| Default dark | Reject |

```mermaid
flowchart TD
  Start[Request / hydration] --> HC{HC preference?}
  HC -->|yes| ApplyHC[data-theme=hc]
  HC -->|no| Cookie{Appearance?}
  Cookie -->|light/dark| ApplyTheme[data-theme]
  Cookie -->|system or missing| OS{prefers-color-scheme}
  OS -->|dark| Dark[data-theme=dark]
  OS -->|light or no-pref| Light[data-theme=light]
```

---

## 10. Persistence

| Store | What | Why |
|-------|------|-----|
| next-themes storage (localStorage) | Theme name | Library default |
| Cookie mirror `joborc_theme` (readable by inline boot) | `light\|dark\|hc\|system` | First paint without flash |
| Account preference (optional P1) | Server copy | Cross-device |

Cookie: `Path=/; SameSite=Lax; Max-Age≈1y; Secure` in prod. **Not** httpOnly (boot script must read). No secrets.

---

## 11. Flash prevention (FOUC)

Next.js App Router root layout **must** apply theme before paint:

1. Inline blocking script **or** next-themes recommended SSR script: set `data-theme` on `<html>`.  
2. CSS ships all token sheets; attribute selectors activate the right map.  
3. Avoid hydration-only theme application.  
4. ThemeProvider hydrates from DOM attributes.  

```ts
export type ThemeMode = 'light' | 'dark' | 'hc' | 'system';

export interface ThemeProviderContract {
  /** next-themes attribute = data-theme */
  defaultTheme: 'light';
  themes: ['light', 'dark', 'hc'];
  enableSystem: boolean;
  children: React.ReactNode;
}
```

```mermaid
sequenceDiagram
  participant Browser
  participant HTML as html document
  participant Script as Theme boot / next-themes
  participant CSS as Token CSS
  participant React as ThemeProvider

  Browser->>HTML: navigate
  HTML->>Script: execute in head
  Script->>HTML: set data-theme
  CSS->>HTML: resolve tokens
  Note over Browser: First paint correct
  HTML->>React: hydrate
  React->>React: sync + listen if system
```

---

## 12. Token switching architecture

### 12.1 Layers

```text
1. Base tokens     — ash scale, lime scale, spacing
2. Semantic tokens — --bg, --fg, --accent, --danger, --focus-ring-*, …
3. Component tokens — --button-bg-primary → semantic
```

Components bind to **semantic / component** tokens only.

### 12.2 Attribute → sheets

```css
:root, [data-theme="light"] { /* light semantic map + split shell */ }
[data-theme="dark"] { /* dark semantic map */ }
[data-theme="hc"] { /* high-contrast semantic map */ }
```

### 12.3 Split shell in light mode (normative)

Even when `data-theme="light"`:

| Token | Intent | Illustrative |
|-------|--------|--------------|
| `--joborc-color-bg-nav` / `--bg-sidebar` | Side nav | ≈ `#111` |
| `--joborc-color-bg` | Main canvas | `#F6F7F4` |
| `--joborc-color-bg-elevated` | Cards, panels, topbar | `#FFFFFF` |
| `--joborc-color-accent` | Brand / active | `#D9FF3F` |
| `--joborc-color-fg-on-accent` | Text on lime | dark ash / near-black |
| `--joborc-color-bg-topbar` | Top bar | light / white |

Active sidebar item:

```text
background: var(--joborc-color-accent)  /* #D9FF3F */
color: var(--joborc-color-fg-on-accent) /* dark text */
icon: currentColor
```

No glow, no outline-only active state as sole cue.

### 12.4 Architecture diagram

```mermaid
flowchart TB
  subgraph Persist
    Cookie[joborc_theme cookie]
    NT[next-themes storage]
    Acct[Optional account setting]
  end

  subgraph Boot
    Inline[Inline / next-themes script]
    HTML["html data-theme"]
  end

  subgraph Packages
    Tokens["@joborc/tokens CSS"]
    Primitives["@joborc/ui + shadcn"]
  end

  subgraph App
    Layout[apps/dashboard root]
    Provider[next-themes ThemeProvider]
    Settings[Appearance control]
  end

  Cookie --> Inline
  Inline --> HTML
  HTML --> Tokens
  Tokens --> Primitives
  Layout --> Provider
  Provider --> HTML
  Settings --> Cookie
  Settings --> NT
```

---

## 13. Component & chart behavior

| Surface | Rule |
|---------|------|
| App shell | Nav dark ash; content `#F6F7F4`; topbar light |
| Overlays | Scrim + elevated; never glow |
| CodeBlock | Theme-aware `--code-*` |
| Status badges | Semantic + icon + text |
| Cards | White on light canvas; soft shadow (layout doc) |
| Toasts | Same elevation tokens |

---

## 14. Settings UX contract

- Segmented / select: Light / Dark / System  
- High contrast control → `hc`  
- Announce via polite live region: “Appearance set to Dark”  
- Preview must use real tokens  

---

## 15. Security & privacy

- Theme cookie/storage contains no auth material.  
- Validate theme names before assigning `data-theme`.  
- Future org-forced theme policy may override user (deferred).  

---

## 16. Performance

- Boot script tiny.  
- Do not async-load dark CSS after paint.  
- Single CSS bundle with attribute overrides.  

---

## 17. Testing

| Test | Expectation |
|------|-------------|
| Cold load no cookie | light; content `#F6F7F4`; sidebar dark |
| Cookie dark | first paint dark |
| HC | `data-theme=hc`; stronger contrast |
| Active nav | lime block + dark text readable |
| System mode | OS toggle updates when appearance=system |
| Reduced motion | Theme transition animations disabled |
| axe | Critical routes in light/dark/hc |

---

## 18. Future expansion

- Per-org brand accent constrained to accent slot.  
- `forced-colors` / Windows HC mapping guide.  
- Scheduled appearance — low priority.  

---

## 19. Semantic token inventory (theme-switched)

| Semantic token | Role |
|----------------|------|
| `--bg` | Content canvas (`#F6F7F4` light) |
| `--bg-sidebar` / `--bg-nav` | Dark ash sidebar |
| `--bg-topbar` | Light top bar |
| `--bg-elevated` | Cards, dialogs, white surfaces |
| `--bg-overlay-scrim` | Modal/drawer scrim |
| `--fg` / `--fg-muted` / `--fg-on-accent` | Text hierarchy |
| `--border-subtle` / `--border-control` | Separation |
| `--accent` / `--accent-hover` / `--accent-muted` | Lime family `#D9FF3F` |
| `--success` / `--warning` / `--danger` / `--info` | Status |
| `--focus-ring-color` / `--focus-ring-offset-color` | Focus |
| `--code-*` | CodeBlock |
| `--shadow-card` | Soft card elevation |

**Accent discipline:** Lime is the **only** brand accent for interactive emphasis in product chrome. Charts may use categorical tokens; controls stay on `--accent`.

### 19.1 Elevation (ADR-P5-THM-004)

| Option | Verdict |
|--------|---------|
| Shadow-heavy neon | Reject |
| **Border + soft card shadow token** | **Select** |
| Flat only | Reject sole |

---

## 20. Next.js + next-themes integration

- Root layout wraps with `ThemeProvider` (`attribute="data-theme"`).  
- Server Components consume CSS via attributes — no `window.matchMedia` in RSC.  
- Settings control is client; writes storage + optional server action.  
- BFF routes are theme-agnostic.  
- Set `color-scheme` to aid native controls (`light` / `dark`; hc maps appropriately).  

---

## 21. Contrast audit procedure

1. Export semantic pairs (fg/bg, accent/on-accent, danger/on-danger).  
2. AA check (note AAA misses).  
3. Focus ring ≥ 3:1 against adjacent.  
4. Lime on `#111` sidebar: dark text on `#D9FF3F` must pass.  
5. Status hues + icons+text for deuteranopia.  
6. Storybook matrix × light/dark/hc.  

---

## 22. Motion & theme transitions

Optional short cross-fade on toggle; **disabled** under `prefers-reduced-motion`. Never animate color channels on every SSE update ([`05-motion.md`](./05-motion.md)).

---

## 23. Anti-patterns

- `filter: invert(1)` for dark.  
- Hardcoding `bg-white` / `bg-black` without tokens.  
- Parallel dark component forks.  
- Teal/Geist accent leftovers.  
- Purple ambient gradients.  
- Cream paper textures.  
- Glassmorphism + glow on dialogs.  
- Theme only after `useEffect`.  
- Active nav as glow outline without lime fill + dark text.  

---

## 24. Implementation order

1. Semantic token sheets: light (split shell) / dark / hc.  
2. next-themes provider + boot script.  
3. `color-scheme` alignment.  
4. Settings appearance + HC control.  
5. Storybook theme toolbar.  
6. Contrast audit before Phase 6 freeze.  
7. Account preference sync (P1).  

---

## 25. Review Checklist

- [ ] `data-theme="light|dark|hc"` with ADR  
- [ ] next-themes integration specified  
- [ ] First-visit default light  
- [ ] Dark derived from semantic tokens  
- [ ] Light: sidebar ≈ `#111`; content `#F6F7F4`; white surfaces  
- [ ] Accent `#D9FF3F`; active nav lime block + dark text  
- [ ] Flash prevention / no useEffect-only theming  
- [ ] Token layers base → semantic → component  
- [ ] Supersedes Ink & Signal / teal / Geist  
- [ ] WCAG 2.2 AA+ and P2-09 cited  
- [ ] SSE uses same theme tokens  

---

## 26. Related documents

- [`03-colors.md`](./03-colors.md)  
- [`08-responsive-rules.md`](./08-responsive-rules.md)  
- [`09-accessibility-rules.md`](./09-accessibility-rules.md)  
- [`10-layout-system.md`](./10-layout-system.md)  

---

## 27. Appendix — Cookie / storage grammar

```
joborc_theme = light | dark | hc | system
```

Invalid → `light`. next-themes and cookie must stay in sync on user change.

---

## 28. Appendix — Decision log

| ADR | Selection |
|-----|-----------|
| THM-001 | Flat `light` / `dark` / `hc` via `data-theme` |
| THM-002 | next-themes + CSS variables |
| THM-003 | Explicit > system; first visit light |
| THM-004 | Border + soft card shadow elevation |

---

## 29. Appendix — QA script

1. Cold load: light canvas `#F6F7F4`, dark sidebar, no flash.  
2. Active Jobs nav: lime block, dark label readable.  
3. Switch dark: semantics remap; no component fork.  
4. Switch hc: stronger borders/focus.  
5. Hard reload: preference persists.  
6. axe on jobs list in all three themes.  
7. Confirm no raw teal/Geist leftovers in token sheets.  

---

## 30. FAQ

**Q: Why not default to system?**  
A: Predictable docs, demos, and support screenshots. Users can choose System.

**Q: Does hc imply dark?**  
A: No. `hc` is its own theme map optimized for contrast.

**Q: Why is the sidebar dark in light mode?**  
A: Ash & Lime product chrome — dark rail + lime active against light ops canvas.

**Q: Where did teal / Geist go?**  
A: Superseded 2026-09-10 by Ash & Lime (`#D9FF3F`).

---

## 31. Document control

| Version | Date | Notes |
|---------|------|-------|
| 0.1 | 2026-09-09 | Ink & Signal; data-theme × data-contrast draft |
| 1.0 | 2026-09-10 | **Ash & Lime** — next-themes; light\|dark\|hc; split shell; lime accent |
