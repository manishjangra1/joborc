# JOBORC-P6-09 — Workflows & Workflow Details

> **CUT — deferred.** No workflow-engine backend in MVP alignment. Remove from SideNav and §19 build order. Do not ship coming-soon theater. Doc retained for future when `/v1` workflows exist.

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-09` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Cut / deferred** — no backend in MVP alignment |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Routes** | `/workflows` (list); `/workflows/[workflowId]` — **not shipped** |
| **SideNav id** | `workflows` (removed from nav) |
| **Visual** | **Ash & Lime** — list Table; details PageFrame + run Table; builder separate |
| **Depends on** | P4 workflow-engine, [`11-workflow-builder.md`](./11-workflow-builder.md) |
| **Auth** | Session cookie only |
| **Build order** | **Not in §19** (cut) |

---

## 1. Purpose

**Workflows** lists durable workflow definitions and recent runs. **Workflow Details** (`/workflows/[workflowId]`) is the mid-page between list and Builder: metadata, versions, run history Table, and CTA **Open builder**. Canvas editing lives only in [`11-workflow-builder.md`](./11-workflow-builder.md).

Ash & Lime: no workflow card mosaics; runs are Tables; definition summary in Cards.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| WF-G1 | List workflows Table | cursor |
| WF-G2 | Workflow Details overview + runs | route #10 |
| WF-G3 | Open Builder CTA | `/builder` |
| WF-G4 | Feature gate if writers absent | EmptyState |
| WF-G5 | PageFrame on both routes | template |

---

## 3. Scope

**In:** list, details, runs Table, version Badge, soft-gate.  
**Out:** Canvas (see Builder); inventing graph atoms in list.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| WF-R01 | List columns: name, version, status, updated, actions | P0 |
| WF-R02 | Details: summary Card + runs Table | P0 |
| WF-R03 | Primary: Open builder, Start run (when API allows) | P0 |
| WF-R04 | Soft-gate Coming soon | P0 |
| WF-R05 | Jobs remain tables inside runs | P0 |

---

## 5. Architecture

### List
```text
PageFrame → Filters → Workflows Table → row → Details
```

### Workflow Details (#10)
```text
PageFrame
  Breadcrumb: Workflows / {name}
  Title + version Badge
  Description
  Primary Actions: Open builder | Start run
  Content: Summary Card | Versions | Runs Table
```

**ADR-P6-09-001** — Details route required before Builder deep work.  
**ADR-P6-09-002** — Canvas never on list/details.

---

## 6. Folder Structure

```text
app/(app)/workflows/page.tsx
app/(app)/workflows/[workflowId]/page.tsx
features/workflows/*
```

---

## 7. Component Hierarchy

```text
WorkflowsListPage → Table
WorkflowDetailsPage
├── PageFrame
│   ├── Card summary
│   ├── Card versions
│   └── Card → Runs Table
└── ConfirmDialog start run
```

---

## 8. Data Flow

`GET` workflows / workflow / runs via BFF; mutations when enabled.

---

## 9. Sequence

List → Details → Open builder → publish (Builder doc).

---

## 10. Layout Mermaid

```mermaid
flowchart LR
  L[List Table] --> D[Details]
  D --> B[Builder]
```

---

## 11. Database

N/A — P3/P4 workflows.

---

## 12. Interfaces

```ts
export interface WorkflowListItemVM {
  id: string;
  name: string;
  version: string;
  status: "draft" | "published" | "disabled";
  updatedAt: string;
}
export interface WorkflowDetailVM extends WorkflowListItemVM {
  description?: string;
  runs: { id: string; status: string; startedAt: string }[];
}
```

---

## 13. API Design

Cite [`../../04-backend/workflow-engine/api.md`](../../04-backend/workflow-engine/api.md).

---

## 14. Events

Toast on start run; poll runs optional.

---

## 15. Security

Session; CSRF; RBAC publish.

---

## 16. Performance

Cursor runs.

---

## 17. Testing

Gate, navigate builder, empty runs.

---

## 18. Future Expansion

Run timeline visualization lite.

---

## 19. Implementation Order

Builder is **#9**; **Workflow Details is #10** (this doc). List can ship with Details.

---

## 20–21. Layout & States

PageFrame; loading/empty/error/offline/permission/no-results; realtime optional on runs.

---

## 22–25. Checklist

Details route specified; Ash & Lime; Table for runs; link Builder; build #10 noted.

**End of P6-09.**
