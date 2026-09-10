# JOBINN-P6-13 — Settings

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-13` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/settings` (hub); nested routes for keys/billing |
| **SideNav id** | `settings` |
| **Visual** | **Ash & Lime** — settings **section Cards**; links to API Keys / Billing |
| **Depends on** | next-themes, density provider, Ash & Lime theme rules |
| **Auth** | Session cookie only |
| **Build order** | **#20** |

---

## 1. Purpose

**Settings** is the preference hub: profile, appearance (theme light/dark/hc), density, notification prefs lite, and navigation tiles to API Keys and Billing. Ash & Lime allows **settings Cards/panels** (P5-10). Not a dumping ground for ops tables.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| SET-G1 | Theme + density controls | next-themes + DensityProvider |
| SET-G2 | Profile FormFields | PATCH me |
| SET-G3 | Hub links to keys/billing | Cards CTAs |
| SET-G4 | PageFrame template | yes |
| SET-G5 | No API keys stored in JS | keys on subroute |

---

## 3. Scope

**In:** hub sections, theme, density, profile, deep links.  
**Out:** Implementing full Billing/Keys UI here (separate docs); org members (Org page).

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| SET-R01 | Sections as Cards | P0 |
| SET-R02 | Theme Select/Radio | P0 |
| SET-R03 | Density Switch/Select | P0 |
| SET-R04 | Links to `/settings/api-keys`, `/settings/billing` | P0 |
| SET-R05 | Session auth | P0 |

---

## 5. Architecture

```text
PageFrame
  Title: Settings
  Content grid of Cards:
    Profile | Appearance | Density | Notifications | Security links
```

**ADR-P6-13-001** — Hub + nested routes.  
**ADR-P6-13-002** — Appearance uses semantic tokens only.

---

## 6. Folder Structure

```text
app/(app)/settings/page.tsx
features/settings/*
```

---

## 7. Component Hierarchy

```text
SettingsPage
├── PageFrame
│   ├── Card Profile FormFields
│   ├── Card Appearance (theme)
│   ├── Card Density
│   └── Card Links → ApiKeys / Billing
```

---

## 8. Data Flow

`GET/PATCH /v1/auth/me`; theme/density local + preference persist if API supports.

---

## 9. Sequence

Change theme → next-themes → `data-theme` update; optional PATCH preference.

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  P[Profile Card]
  A[Appearance Card]
  D[Density Card]
  L[Links Card]
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface SettingsVM {
  profile: { name: string; email: string };
  theme: "light" | "dark" | "hc" | "system";
  density: "comfortable" | "compact";
}
```

---

## 13. API Design

Auth me; preferences if published.

---

## 14. Events

Toast save.

---

## 15. Security

Session; CSRF on profile PATCH.

---

## 16. Performance

No charts.

---

## 17. Testing

Theme persistence FOUC-safe; density; links.

---

## 18. Future Expansion

Notification matrix; keyboard shortcut cheat sheet.

---

## 19. Implementation Order

Build **#20** after Billing (#19) so hub links resolve.

---

## 20–21. Layout & States

PageFrame; Cards 16px; loading/error/offline/permission.

---

## 22–25. Checklist

Ash & Lime; settings Cards OK; build #20; no keys in JS.

**End of P6-13.**
