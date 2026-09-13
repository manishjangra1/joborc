# JOBORC-P6-21 — Webhooks

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-21` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — MVP IA 2026-09-10** (Integrations → Webhooks) |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/app/webhooks` |
| **SideNav id** | `webhooks` |
| **Nav group** | Manage |
| **Depends on** | P5 Card policy (webhook endpoint surfaces **allowed**), [`../../04-backend/notifications/api.md`](../../04-backend/notifications/api.md), Ash & Lime |
| **Visual** | **Ash & Lime** — border-first cards **none/sm**; opaque surfaces; **no glass** |
| **Build order** | **#14** |
| **Supersedes** | Former Integrations catalog at `/integrations` |

---

## 1. Purpose

**Webhooks** is the Manage screen for outbound webhook endpoints and org notification preferences. Operators list endpoints, create/rotate secrets, inspect deliveries, and toggle email notification preferences — bound only to published `/v1` notifications APIs. This **replaces** the former Integrations catalog (Slack/GitHub/Datadog tiles); do not invent marketplace features without backend.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| W-G1 | List webhook endpoints (cursor) | Table or bordered list |
| W-G2 | Create / patch / delete endpoint | Drawer + ConfirmDialog |
| W-G3 | Show secret once on create/rotate | Modal; never re-fetch full secret |
| W-G4 | Delivery history + replay when API allows | Nested table / Drawer |
| W-G5 | Notification preferences (email toggles) | Form → PUT preferences |

---

## 3. Scope

**In:** webhook-endpoints CRUD + rotate-secret + deliveries (+ replay); notification-preferences GET/PUT; states.  
**Out:** Slack/GitHub/Datadog OAuth “integration catalog”; Zapier clones; inventing providers without P4.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| W-FR-01 | List endpoints with URL, enabled, last4 secret | P0 |
| W-FR-02 | Create endpoint Drawer (URL, filters, enabled) | P0 |
| W-FR-03 | Rotate secret → show-once Modal | P0 |
| W-FR-04 | Delete ConfirmDialog | P0 |
| W-FR-05 | Deliveries list + optional replay | P1 |
| W-FR-06 | Notification preferences section | P0 |
| W-FR-07 | Secrets never in JS storage / localStorage | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb / Title / Description
  Primary Actions: Create endpoint
  Content:
    - Webhook endpoints Table (or bordered cards none/sm)
    - Notification preferences Form
Drawer create/edit
Modal secret reveal (once)
ConfirmDialog delete
Drawer deliveries (optional)
```

**ADR-P6-21-001** — Webhooks replaces Integrations; route `/app/webhooks`.  
**ADR-P6-21-002** — Surfaces use Card/panel at radius none/sm; no vendor glow; no glass.

---

## 6. Folder Structure

```text
app/(app)/webhooks/page.tsx
features/webhooks/components/{EndpointTable,EndpointDrawer,SecretRevealModal,PreferencesForm}.tsx
```

---

## 7. Component Hierarchy

```text
WebhooksPage
├── PageFrame
│   ├── Primary Actions → Create
│   ├── EndpointTable | EndpointCard × N (none/sm)
│   └── PreferencesForm
├── Drawer + FormField
├── SecretRevealModal
└── ConfirmDialog
```

---

## 8. Data Flow

BFF → `/v1/organizations/{orgId}/webhook-endpoints` (+ nested deliveries/replay) and `/v1/organizations/{orgId}/notification-preferences`.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as Webhooks
  participant A as /v1
  U->>P: Create endpoint
  P->>A: POST .../webhook-endpoints
  A-->>P: endpoint + secret (once)
  P-->>U: SecretReveal Modal + Toast
  U->>P: Edit notification prefs
  P->>A: PUT .../notification-preferences
  A-->>P: 200
  P-->>U: Toast
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  A[Primary: Create endpoint]
  T[Endpoints table]
  Pref[Notification preferences]
  A --> T
  T --> Pref
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface WebhookEndpointVM {
  id: string;
  url: string;
  enabled: boolean;
  secretLast4: string;
  filtersSummary?: string;
}

export interface NotificationPreferencesVM {
  // fields per P4 notification-preferences DTO
  [key: string]: boolean | string | undefined;
}
```

---

## 13. API Design

| Need | Endpoint (P4 notifications) |
|------|------------------------------|
| List / create | `GET/POST /v1/organizations/{orgId}/webhook-endpoints` |
| Get / patch / delete | `GET/PATCH/DELETE .../webhook-endpoints/{id}` |
| Rotate secret | `POST .../webhook-endpoints/{id}/rotate-secret` |
| Deliveries | `GET .../webhook-endpoints/{id}/deliveries` |
| Replay delivery | `POST .../deliveries/{deliveryId}/replay` |
| Preferences | `GET/PUT /v1/organizations/{orgId}/notification-preferences` |

Cite [`../../04-backend/notifications/api.md`](../../04-backend/notifications/api.md). Do not invent extra providers.

---

## 14. Events

Toast on create/rotate/delete/prefs save; entitlement Banner if soft-gated.

---

## 15. Security

Session; CSRF on mutations; secret show-once only; never persist webhook secrets in JS storage; audit server-side.

---

## 16. Performance

Cursor list; lazy-load deliveries Drawer.

---

## 17. Testing

Create validation, secret once, rotate, delete, prefs PUT, empty list, permission denied.

---

## 18. Future Expansion

Optional ping/test event when P4 publishes; marketplace integrations only with real backends.

---

## 19. Implementation Order

Build **#14** after Metrics (#13), before API Keys (#15).

---

## 20. Layout

PageFrame; cards/panels radius **none/sm**; border-first; no glass.

---

## 21. States

Loading skeletons; empty endpoints; error; offline; permission; no-results filter; realtime N/A.

---

## 22–25. Checklist

- [ ] Route `/app/webhooks`; SideNav `webhooks` under Manage  
- [ ] Bound only to webhook-endpoints + notification-preferences  
- [ ] No Integrations catalog / OAuth provider tiles  
- [ ] Secrets show-once; session auth  
- [ ] Low-radius; no glass  
- [ ] Build #14  

**End of P6-21.**
