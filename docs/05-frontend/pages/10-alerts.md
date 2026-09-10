# JOBINN-P6-10 — Alerts

> **CUT — deferred.** No alerts API backend in MVP alignment. Remove from SideNav and §19 build order. Do not ship coming-soon theater. Doc retained for future when `/v1` alerts exist.

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-10` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Cut / deferred** — no backend in MVP alignment |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/alerts` — **not shipped** |
| **SideNav id** | `alerts` (removed from nav) |
| **Visual** | **Ash & Lime** — inbox Table + rule Cards/Drawer; MetricCards for open counts |
| **Depends on** | P5 patterns, P4 alerts when published, Overview activity deep-link |
| **Auth** | Session cookie only |
| **Build order** | **Not in §19** (cut) |

---

## 1. Purpose

**Alerts** covers alert **inbox** (fired notifications) and **rules** (thresholds on failures, lag, workers). Operators triage, acknowledge, and configure rules without building a second PagerDuty. Ash & Lime: MetricCards for open/critical counts; Tables for events; Drawer for rule forms; Cards for rule summaries allowed.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| AL-G1 | Inbox Table of alerts | cursor |
| AL-G2 | Acknowledge / resolve | mutations |
| AL-G3 | Rules list + Drawer create | CRUD |
| AL-G4 | Deep link from Overview | activity |
| AL-G5 | Soft-gate if unshipped | Banner |

---

## 3. Scope

**In:** inbox, rules, filters, channels stub (email/webhook), states.  
**Out:** Full on-call scheduling; SMS provider sprawl; rainbow severity.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| AL-R01 | Tabs: Inbox | Rules | P0 |
| AL-R02 | Inbox columns: severity, title, source, time, status | P0 |
| AL-R03 | MetricCards open/critical | P1 |
| AL-R04 | Rule Drawer FormField | P0 |
| AL-R05 | PageFrame + session auth | P0 |

---

## 5. Architecture

```text
PageFrame
  Title: Alerts
  Primary Actions: Create rule
  Filters: severity, status
  Content: Tabs
    Inbox → Table
    Rules → Card list or Table + Drawer
```

**ADR-P6-10-001** — Inbox Table primary.  
**ADR-P6-10-002** — Rules may use Cards.

---

## 6. Folder Structure

```text
app/(app)/alerts/page.tsx
features/alerts/*
```

---

## 7. Component Hierarchy

```text
AlertsPage
├── PageFrame
│   ├── MetricCard × N
│   ├── Tabs
│   │   ├── Table inbox
│   │   └── RuleCard / Table + Drawer
│   └── ConfirmDialog
```

---

## 8. Data Flow

BFF alerts inbox + rules APIs when published.

---

## 9. Sequence

Create rule → validate → POST → Toast; acknowledge → PATCH.

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  M[MetricCards]
  T[Tabs Inbox / Rules]
  M --> T
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface AlertEventVM {
  id: string;
  severity: "info" | "warn" | "critical";
  title: string;
  status: "open" | "acked" | "resolved";
  createdAt: string;
}
```

---

## 13. API Design

P4 alerts endpoints when SoT exists; soft-gate otherwise.

---

## 14. Events

Optional SSE tip for new critical; Toast.

---

## 15. Security

Session; CSRF; RBAC manage rules.

---

## 16. Performance

Cursor inbox; poll rules.

---

## 17. Testing

Ack flow, empty inbox, gate, a11y tabs.

---

## 18. Future Expansion

Slack channel binding via Integrations.

---

## 19. Implementation Order

Build **#15** after Logs.

---

## 20–21. Layout & States

PageFrame; full state matrix; realtime optional.

---

## 22–25. Checklist

Ash & Lime; MetricCards OK; build #15; SideNav Alerts.

**End of P6-10.**
