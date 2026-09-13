# JOBORC-P6-16 — Audit Logs

> **CUT — deferred.** No audit-logs API in MVP alignment. Remove from SideNav and §19 build order. Do not ship coming-soon theater. Doc retained for future when `/v1/organizations/{org_id}/audit-logs` ships.

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-16` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Cut / deferred** — no backend in MVP alignment |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/audit` — **not shipped** |
| **SideNav id** | `audit` (removed from nav) |
| **Visual** | **Ash & Lime** — audit **Table** only; detail **Drawer**; entitlement Banner |
| **Depends on** | P3-08 audit schema, Enterprise soft-gate, session Auth |
| **Auth** | Session only; admin+ typically |
| **API note** | Track OpenAPI when `/v1/organizations/{org_id}/audit-logs` publishes; UI shaped by P3-08 |
| **Build order** | **Not in §19** (cut) |

---

## 1. Purpose

**Audit log** is the enterprise-ready viewer for security-relevant actions (login, key create/revoke, role changes, plan changes). MVP may **soft-gate** with Banner while backend still records events. Ash & Lime: dense **Table**, filter toolbar, optional metadata Drawer — **not** cards.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| AUD-G1 | Cursor Table of audit events | columns |
| AUD-G2 | Filters: time, actor, action, resource | URL sync |
| AUD-G3 | Row detail Drawer JSON | Drawer |
| AUD-G4 | Soft-gate Banner → Billing | entitlement |
| AUD-G5 | Export stub honest | disabled/coming soon |
| AUD-G6 | PageFrame template | yes |

---

## 3. Scope

**In:** table, filters, drawer, soft-gate, states.  
**Out:** Tamper UI; editing audit rows; card timelines as primary.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| AUD-R01 | Columns: time, actor, action, resource, ip/context | P0 |
| AUD-R02 | Filters sync query params | P0 |
| AUD-R03 | Detail Drawer metadata JSONViewer | P1 |
| AUD-R04 | Entitlement Banner | P0 |
| AUD-R05 | Session + RBAC | P0 |
| AUD-R06 | No fake CSV download | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb / Title: Audit log / Description
  Primary Actions: Export (disabled if not entitled)
  Filters: time, actor, action, resource
  Content: Table + Drawer
Banner entitlement
```

**ADR-P6-16-001** — Table forever.  
**ADR-P6-16-002** — Soft-gate UI; server still audits.

---

## 6. Folder Structure

```text
app/(app)/audit/page.tsx
features/audit/*
```

---

## 7. Component Hierarchy

```text
AuditPage
├── Banner entitlement?
├── PageFrame
│   ├── Filters
│   ├── Table
│   └── Drawer → JSONViewer
└── EmptyState | ErrorState
```

---

## 8. Data Flow

`GET` org audit-logs cursor via BFF; map P3-08 fields.

---

## 9. Sequence

Filter → GET page → open row Drawer.

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  F[Filters]
  T[Audit Table]
  D[Detail Drawer]
  F --> T --> D
```

---

## 11. Database

N/A — cite P3-08; SoR server.

---

## 12. Interfaces

```ts
export interface AuditRowVM {
  id: string;
  at: string;
  actor: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}
```

---

## 13. API Design

Expected `GET /v1/organizations/{org_id}/audit-logs` — OpenAPI SoT when published.

---

## 14. Events

None live required; manual refresh.

---

## 15. Security

Admin+; session; no client-side audit forgery; redact secrets in metadata viewer.

---

## 16. Performance

Cursor only; cap limit.

---

## 17. Testing

Soft-gate, filters, drawer, 403, empty vs no-results.

---

## 18. Future Expansion

Export CSV entitlement; SIEM webhook via Integrations.

---

## 19. Implementation Order

Build **#21** (last in frozen order).

---

## 20. Layout

PageFrame; Table full width; Drawer for detail.

---

## 21. States

Loading skeleton; empty (no events); error; offline; permission; no-results; entitlement locked; realtime N/A.

---

## 22. Loading / Errors / Empty

Distinguish entitlement lock vs empty project.

---

## 23. Keyboard

`/` filters; Enter open Drawer; Esc close.

---

## 24. Mobile

DataList adaptation of rows; filters in Sheet.

---

## 25. Review Checklist

- [ ] Ash & Lime; no Ink & Signal  
- [ ] Table only (no audit cards)  
- [ ] PageFrame template  
- [ ] Soft-gate honest  
- [ ] Session auth  
- [ ] Build order #21  
- [ ] States complete  

**End of P6-16.**
