# JOBORC-P6-11 — Workflow Builder

> **CUT — deferred.** No backend in MVP alignment. Remove from SideNav and §19 build order. Do not ship coming-soon theater. Doc retained for future when `/v1` workflows exist.

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-11` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Cut / deferred** — no backend in MVP alignment |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/workflows/[workflowId]/builder` — **not shipped** |
| **Depends on** | [`09-workflows.md`](./09-workflows.md), P4 WF API, P5 layout flush editors |
| **Auth** | Session cookie only |
| **Build order** | **Not in §19** (cut) |

---

## 1. Purpose

**Workflow Builder** is the graph editor for workflow definitions (steps, edges, compensate, fan-out). MVP may show an honest **Coming soon / EmptyState** when writers are unmounted. Full design: palette, canvas (feature-local SVG/div graph), inspector Drawer with FormFields, validate, publish version.

Ash & Lime: monochrome nodes, lime only for selection/accent sparingly; **never** invent `GlowNode` atoms in `@joborc/ui` — feature-local canvas + primitives.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| WFB-G1 | Full builder IA documented | Phase 12 ready |
| WFB-G2 | Honest MVP gate | no fake POST |
| WFB-G3 | Inspector = Drawer + FormField | no floating prop cards |
| WFB-G4 | Publish → version Table elsewhere | Toast |
| WFB-G5 | Keyboard-primary paths | shortcuts |
| WFB-G6 | Mobile: read-only or “use desktop” | responsive |

---

## 3. Scope

**In:** canvas UX spec, palette, inspector, validate/publish, gate, states.  
**Out:** New design-system node primitives; collaborative cursors MVP.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| WFB-R01 | Route inside AppShell with flush content | P0 |
| WFB-R02 | Coming soon if API disabled | P0 |
| WFB-R03 | Palette + canvas + Drawer inspector | P0 |
| WFB-R04 | Validate against P4 caps | P0 |
| WFB-R05 | Publish with ConfirmDialog | P0 |
| WFB-R06 | Token-only colors; no purple glow | P0 |
| WFB-R07 | Session auth | P0 |

---

## 5. Architecture

```text
AppShell
  PageFrame flush
    Top builder toolbar (Save draft, Validate, Publish)
    Body split: Palette | Canvas | (Drawer inspector)
```

**ADR-P6-11-001** — Feature-local canvas, not `@joborc/ui` graph kit.  
**ADR-P6-11-002** — Inspector Drawer only.  
**ADR-P6-11-003** — Gate when writers missing.

---

## 6. Folder Structure

```text
app/(app)/workflows/[workflowId]/builder/page.tsx
features/workflows/builder/{Canvas,Palette,InspectorDrawer,useBuilderStore}.tsx
```

---

## 7. Component Hierarchy

```text
WorkflowBuilderPage
├── Banner? gate
├── Toolbar Buttons
├── Palette
├── Canvas (feature-local)
└── Drawer → FormField × N
ConfirmDialog publish
```

---

## 8. Data Flow

GET definition → local graph VM → validate client → POST publish when enabled.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant B as Builder
  participant A as /v1
  U->>B: edit graph
  U->>B: Validate
  B-->>U: errors Toast/inline
  U->>B: Publish confirm
  B->>A: PUT/POST definition version
```

---

## 10. Layout Mermaid

```mermaid
flowchart LR
  P[Palette] --> C[Canvas]
  C --> D[Drawer inspector]
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface BuilderNodeVM {
  id: string;
  type: string;
  label: string;
  config: Record<string, unknown>;
}
export interface BuilderEdgeVM {
  id: string;
  from: string;
  to: string;
  kind?: "next" | "compensate" | "fanout";
}
```

---

## 13. API Design

P4 workflow definition read/write when mounted; else gate.

---

## 14. Events

Dirty-state warn on navigate; Toast publish.

---

## 15. Security

Session; CSRF; RBAC publish; no API keys in JS.

---

## 16. Performance

Avoid full React re-render per drag (canvas local state); honor reduced-motion.

---

## 17. Testing

Gate, validate errors, publish confirm, keyboard, mobile message.

---

## 18. Future Expansion

Auto-layout; templates; run overlay.

---

## 19. Implementation Order

Build **#9** (before Workflow Details #10 per product order — Details can consume published versions from Builder).

---

## 20. Layout

`PageFrame.flush` per P5-10; dark SideNav remains; canvas on light/ash surface.

---

## 21. States

Loading skeleton toolbar; empty gate; error load; offline Banner; permission disable publish; no-results N/A; realtime N/A.

---

## 22–25. Checklist

Ash & Lime; no card-grid workflow; Drawer inspector; build #9; session auth.

**End of P6-11.**
