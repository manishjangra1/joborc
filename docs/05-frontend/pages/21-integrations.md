# JOBINN-P6-21 — Integrations

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-21` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/integrations` |
| **SideNav id** | `integrations` |
| **Depends on** | P5 Card policy (integration cards **allowed**), P4 webhooks/integrations when published, Ash & Lime |
| **Visual** | **Ash & Lime** — **integration catalog Cards** (16px); connect Drawer/Modal |
| **Build order** | **#17** |

---

## 1. Purpose

**Integrations** is the catalog of outbound/inbound connections (Slack, webhooks, GitHub, Datadog, etc. as productized). Operators browse available integrations, see connected status, and configure via Drawer — using **allowed integration Cards** under Ash & Lime (not job card grids).

MVP may soft-gate unreleased tiles with “Coming soon” while webhook MVP ships first.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| I-G1 | Catalog scan via Cards | Card grid |
| I-G2 | Connected vs available states | Badge |
| I-G3 | Configure in Drawer | Form RHF+Zod |
| I-G4 | No secrets echoed after save | mask |
| I-G5 | Entitlement honesty | Banner |

---

## 3. Scope

**In:** catalog, search, connect/disconnect, webhook URL rotate, states.  
**Out:** Building arbitrary Zapier clones; OAuth provider sprawl without P4; job tables on this page.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| I-FR-01 | Card grid: name, description, status, action | P0 |
| I-FR-02 | Search/filter category | P1 |
| I-FR-03 | Connect Drawer | P0 |
| I-FR-04 | Disconnect ConfirmDialog | P0 |
| I-FR-05 | Secrets show-once / masked | P0 |
| I-FR-06 | Coming soon tiles disabled | P1 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb / Title / Description
  Primary Actions: Docs
  Filters: Search + category
  Content: Integration Card grid
Drawer configure
```

**ADR-P6-21-001** — Cards allowed for integrations (P5-10).  
**ADR-P6-21-002** — One Card skin; no vendor-colored glow borders.

---

## 6. Folder Structure

```text
app/(app)/integrations/page.tsx
features/integrations/components/{IntegrationCard,IntegrationDrawer}.tsx
```

---

## 7. Component Hierarchy

```text
IntegrationsPage
├── PageFrame
│   ├── Filters
│   └── IntegrationCard × N
│       ├── Title / Subtitle / Badge
│       └── Button Connect | Manage
└── Drawer + FormField + ConfirmDialog
```

---

## 8. Data Flow

`GET` integrations catalog + connections; `POST/PATCH/DELETE` connection via BFF.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as Integrations
  participant A as /v1
  U->>P: Connect Slack
  P->>A: POST connection
  A-->>P: connected
  P-->>U: Toast + Badge
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  F[Filters]
  G[Card grid 1-2-3]
  F --> G
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface IntegrationCardVM {
  id: string;
  name: string;
  description: string;
  category: string;
  status: "available" | "connected" | "error" | "coming_soon";
  iconKey: string; // Lucide registry key
}
```

---

## 13. API Design

Cite P4 integrations/webhooks when published; until then UI soft-gates writers.

---

## 14. Events

Toast on connect; entitlement Banner.

---

## 15. Security

Session; CSRF; never persist webhook secrets in JS storage; audit server-side.

---

## 16. Performance

Static catalog + light connection fetch.

---

## 17. Testing

Connect validation, mask secrets, coming soon, empty search.

---

## 18. Future Expansion

Custom webhook templates; marketplace.

---

## 19. Implementation Order

Build **#17** after API Keys (#16).

---

## 20. Layout

PageFrame; Card radius 16; grid responsive.

---

## 21. States

Loading skeletons; empty catalog (rare); error; offline; permission; no-results filter; realtime N/A.

---

## 22–25. Checklist

Integration cards OK; jobs not here; Ash & Lime; session secrets handling; build #17.

**End of P6-21.**
