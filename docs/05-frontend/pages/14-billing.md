# JOBINN-P6-14 — Billing

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-14` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/settings/billing` |
| **SideNav id** | `billing` |
| **Visual** | **Ash & Lime** — plan **Cards**; invoices **Table**; MetricCards for usage vs quota |
| **Depends on** | Stripe later, entitlement Banner, P4 billing when published |
| **Auth** | Session cookie only |
| **Build order** | **#19** |

---

## 1. Purpose

**Billing** shows plan, entitlements, usage vs limits (MetricCards), manage payment (Stripe Customer Portal link), and invoices Table. Soft-gate beta with honest Banner. Ash & Lime plan Cards allowed; never fake spend charts with hardcoded numbers.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| BIL-G1 | Current plan Card | API |
| BIL-G2 | Usage MetricCards | quotas |
| BIL-G3 | Invoices Table | cursor |
| BIL-G4 | Portal CTA | external Stripe |
| BIL-G5 | Entitlement Banner | upgrade |

---

## 3. Scope

**In:** plan, usage, invoices, portal, states.  
**Out:** Building full payment element in-app MVP; inventing prices client-side.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| BIL-R01 | Plan Card + features list | P0 |
| BIL-R02 | MetricCards usage/quota | P0 |
| BIL-R03 | Invoices Table | P1 |
| BIL-R04 | Manage billing Button → portal | P0 |
| BIL-R05 | No hardcoded $ in production | P0 |
| BIL-R06 | Session Owner typically | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb Settings / Billing
  Title / Description
  Primary Actions: Manage billing
  Content: Plan Card | MetricCards | Invoices Table
Banner entitlement
```

**ADR-P6-14-001** — Stripe Portal over custom card form MVP.  
**ADR-P6-14-002** — Plan Cards allowed.

---

## 6. Folder Structure

```text
app/(app)/settings/billing/page.tsx
features/billing/*
```

---

## 7. Component Hierarchy

```text
BillingPage
├── Banner?
├── PageFrame
│   ├── Card plan
│   ├── MetricCard × N
│   └── Table invoices
```

---

## 8. Data Flow

BFF billing/entitlement/invoices; portal session create.

---

## 9. Sequence

Manage → POST portal session → redirect Stripe → return URL.

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  P[Plan Card]
  M[Usage MetricCards]
  I[Invoices Table]
  P --> M --> I
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface BillingVM {
  planName: string;
  status: string;
  renewsAt?: string;
  usage: MetricCardVM[];
  invoices: { id: string; amountFormatted: string; status: string; at: string }[];
}
```

---

## 13. API Design

P4 billing/entitlements when published.

---

## 14. Events

`billing.entitlement.changed` → Banner.

---

## 15. Security

Owner-only; session; no raw Stripe secrets in JS.

---

## 16. Performance

Light page.

---

## 17. Testing

Soft-gate, portal mock, empty invoices, 403 member.

---

## 18. Future Expansion

In-app plan compare matrix.

---

## 19. Implementation Order

Build **#19** after Org (#18).

---

## 20–21. Layout & States

PageFrame; full state matrix including entitlement locked.

---

## 22–25. Checklist

Ash & Lime; MetricCards OK; no fake metrics; build #19.

**End of P6-14.**
