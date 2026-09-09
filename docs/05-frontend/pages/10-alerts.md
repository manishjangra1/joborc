# P6-10 — Alerts (Notification Endpoints & Preferences)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-10` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/alerts` (org context from TopBar); optional deep link `/organizations/[orgId]/alerts` alias that redirects to `/alerts` with org locked |
| **Visual** | **Ink & Signal** — cool ink/slate + electric teal; tokens only; no hardcoded colors |
| **Depends on** | Phase 5 `@jobinn/ui` ([`../components/01-primitives.md`](../components/01-primitives.md)–[`03-navigation-feedback.md`](../components/03-navigation-feedback.md), [`../design-system/`](../design-system/)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`JOBINN-P4-NOTIFICATIONS-API`](../../04-backend/notifications/api.md), [`JOBINN-P4-NOTIFICATIONS`](../../04-backend/notifications/README.md), [`JOBINN-P4-AUTH-API`](../../04-backend/auth/api.md), [`JOBINN-P3-08`](../../03-database/08-audit-events-schema.md) |
| **Auth model** | **Session cookie only** for dashboard (`jobinn_session` HttpOnly). **Never** store or send project API keys from the browser. Webhook **signing secrets** appear once in a Modal (same discipline as API keys); lists show `last4` only. |

---

## 1. Purpose

Specify the **Alerts** account/ops surface so an engineer can implement notification endpoint management and email preferences without inventing an alert-rule engine Jobinn does not ship. Product language may say “Alerts”; the **normative capability** is exactly what [`JOBINN-P4-NOTIFICATIONS-API`](../../04-backend/notifications/api.md) supports:

1. **Webhook endpoints** — HTTPS destinations with event-type filters and optional project scope.  
2. **Delivery inspection** — attempt history, status, replay.  
3. **Notification preferences** — email toggles for billing/job alert classes.  
4. **Secret lifecycle** — create and rotate-secret with **show-once** plaintext.

This screen answers: Where do failure and spend signals go? Can I verify delivery? How do I rotate a leaked signing secret safely? It composes **Phase 5 components only**, follows **Ink & Signal**, and consumes **session-authenticated** Notifications APIs. Collections use **Table** / **DataList**, never card grids. Cards/Dialogs are interaction containers only (create, secret reveal, confirm revoke).

**Documentation only.** No React page implementations in this phase.

**Naming stance:** SideNav label **Alerts**. PageHeader title **Alerts**. Subtitle copy clarifies *“Webhook endpoints and email preferences for Jobinn events.”* Do **not** invent threshold editors, PromQL, or metric-to-alert wizards beyond optional deep links from [`06-metrics.md`](./06-metrics.md) that land on endpoint create with pre-selected event types.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ALT-UI-G1 | Operators register HTTPS webhook endpoints with filters without leaving shell | Create Dialog → Table row |
| ALT-UI-G2 | Signing secret shown once with copy + acknowledge; never re-readable | Secret Modal pattern |
| ALT-UI-G3 | Deliveries inspectable in Drawer; admin can replay failed attempts | Drawer + replay Confirm |
| ALT-UI-G4 | Email preferences editable via Switch/Toggle FormFields | Preferences Tab PUT |
| ALT-UI-G5 | No fake alert-rule engine beyond Notifications API | Review rejects PromQL/threshold UI |
| ALT-UI-G6 | Feel target: Stripe Webhooks calm + GitHub delivery logs | Anti-pattern checklist |
| ALT-UI-G7 | Density + theme respect from Settings / shell providers | Comfortable/compact; light/dark/HC |

---

## 3. Scope

### 3.1 In scope

- Org-scoped webhook endpoint list (`GET /v1/organizations/{org_id}/webhook-endpoints`) with cursor Pagination.
- Create endpoint (`POST` + `Idempotency-Key`) with URL, description, `event_types[]`, optional `project_id`.
- Patch enabled/URL/filters; revoke (`DELETE`) with ConfirmDialog.
- Rotate secret (`POST .../rotate-secret`) with dual-sign grace messaging; show-once Modal.
- Deliveries Table inside Drawer (`GET .../deliveries`); replay (`POST .../replay`) for admin.
- Notification preferences Tab (`GET/PUT .../notification-preferences`) email toggles.
- Event-type multi-Select from MVP consumed catalog (jobs failed + billing spend/usage/invoice).
- Optional project filter Select (org-wide vs single project).
- Empty, loading, error, forbidden, SSRF URL validation UX, mobile DataList.
- SideNav item (label **Alerts**, icon `Bell`); CommandPalette-lite entry “Alerts” / “Webhooks”.
- Soft Banner when permanent delivery failures exist (`delivery.failed_permanently` awareness via list badges — not a separate product).

### 3.2 Out of scope

- Custom alert-rule DSL, threshold math, silence windows, PagerDuty-style schedules.
- Customer inbound webhooks *to* Jobinn (Stripe → Billing owns inbound).
- Arbitrary “send test email” marketing tools.
- Prometheus/Grafana alertmanager UI ([`06-metrics.md`](./06-metrics.md) product metrics only).
- Workflow run failure rules beyond filtering `jobinn.jobs.job.failed.v1` when workflows exist later.
- Storing webhook secrets in localStorage or React Query cache plaintext after Modal close.
- Direct Postgres/Redis; all data via `/v1` through BFF/session.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| ALT-UI-R01 | Compose only `@jobinn/ui` primitives/patterns/nav from Phase 5 | P0 | P5-C00 |
| ALT-UI-R02 | All color/spacing/radius/shadow via tokens; no hex/rgb in page CSS | P0 | P5-01/03 |
| ALT-UI-R03 | Session cookie auth; never attach `Authorization: Bearer jk_…` from browser | P0 | P4-AUTH, P2-09 |
| ALT-UI-R04 | Endpoint & delivery lists use cursor Pagination | P0 | P5-C02, P4-NTF |
| ALT-UI-R05 | Endpoints are Tables (md+) / DataLists (narrow); no card grids | P0 | P5-10, P5-08 |
| ALT-UI-R06 | Secret plaintext only in create/rotate Modal; list shows `••••{last4}` | P0 | P4-NOTIFICATIONS-API NA-R03 |
| ALT-UI-R07 | Destructive revoke uses ConfirmDialog; danger Button | P0 | P5-C03 |
| ALT-UI-R08 | `JOBINN-WEBHOOK-URL-INVALID` maps to FormField error on URL | P0 | P4-NTF |
| ALT-UI-R09 | Idempotency-Key on endpoint create | P0 | P1-09 / P4 |
| ALT-UI-R10 | RBAC: mutations admin+; members may read deliveries if API allows — hide mutate | P0 | NA-R04 |
| ALT-UI-R11 | Cross-tenant org id → 404 Empty/ErrorState (no leak) | P0 | PC-07 |
| ALT-UI-R12 | Delivery inspection uses Drawer (not mega Modal) with CodeBlock for body summary | P0 | P5-C02 Drawer |
| ALT-UI-R13 | Live outcomes via Toast; durable entitlement via Banner | P0 | P5-C02 |
| ALT-UI-R14 | Do not invent alert rules, silence APIs, or fake ping if Growth ping not shipped | P0 | this doc |
| ALT-UI-R15 | WCAG 2.2 AA+ keyboard, focus, labels | P0 | P5-09 |
| ALT-UI-R16 | Optional SSE: shell may Banner on entitlement; this page does **not** stream deliveries over SSE MVP | P1 | P2-09 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  subgraph Shell["AppShell — P5-10"]
    Top[TopBar + Org/Project switcher]
    Nav[SideNav — Alerts]
    Main[Main#main]
  end
  Main --> Page["/alerts — AlertsPage"]
  Page --> Tabs[Tabs: Endpoints | Preferences]
  Tabs --> EndpointsTab[Endpoints Table]
  Tabs --> PrefsTab[Email preferences Form]
  EndpointsTab --> CreateDlg[Dialog: Create endpoint]
  EndpointsTab --> SecretModal[Dialog: Show signing secret once]
  EndpointsTab --> RotateDlg[Confirm + Secret Modal rotate]
  EndpointsTab --> DeliveryDrawer[Drawer: Deliveries]
  DeliveryDrawer --> ReplayConfirm[ConfirmDialog: Replay]
```

**IA decisions**

| Concern | Decision |
|---------|----------|
| Route | Org-level `/alerts` using active org from session/TopBar — matches API `/organizations/{org_id}/…` |
| Tabs | **Endpoints** (primary) + **Preferences** (email) — one job per tab |
| Deliveries | **Drawer** per endpoint, not a separate route for MVP (deep-link query `?endpoint=&delivery=` optional Growth) |
| “Alerts” vs “Webhooks” | Product label Alerts; technical copy says endpoints |
| Project switcher | Project context optional filter on endpoints; org remains tenancy root |

---

## 6. Layout

### 6.1 Alerts page (`/alerts`)

```text
PageFrame
├── Breadcrumbs: Account / Alerts
├── PageHeader
│   ├── title: Alerts
│   ├── description: Webhook endpoints and email preferences for Jobinn events
│   └── actions: primary Button “Add endpoint” (admin+)
├── optional Banner (read-only / entitlement / permanent failures hint)
└── Tabs
    ├── Endpoints
    │   ├── FilterBar: event type multi-Select, project Select (All projects | {project}), enabled Select
    │   ├── md+: Table (description, URL host, events, project, status, last4, updated, actions)
    │   └── <md: DataList
    └── Preferences
        └── FormField stack of Switch toggles + Save Button
```

**Spacing:** `--space-page-*`, `--space-section`, table cell tokens. Background `--bg`; no decorative gradient panels. Accent only on primary Button / focus rings (`--accent`). FilterBar is a horizontal FormField row, **not** a card strip of KPI pills.

### 6.2 Delivery Drawer

```text
Drawer (lg, OverlayPortal)
├── header: Endpoint {description} · Deliveries
├── Filter: status Select (all | delivered | pending | dlq)
├── Table | DataList: event_type, event_id (mono), status Badge, http_status, attempts, last_error truncated, occurred
├── Pagination cursor
└── row action: IconButton “Inspect” → nested panel or expand row with CodeBlock (payload summary) + Replay Button
```

**Anti-patterns:** Card grid of “alert rules”; purple/glow CTAs; metric threshold sliders; embedding Grafana; showing full secret in Table; toast-spamming every delivery poll.

---

## 7. Folder Structure

Per `JOBINN-P2-09` + Phase 1 App Router:

```text
apps/dashboard/src/
├── app/(app)/alerts/
│   └── page.tsx                      # composition only
└── features/alerts/
    ├── components/
    │   ├── EndpointListTable.tsx
    │   ├── EndpointFilters.tsx
    │   ├── CreateEndpointDialog.tsx
    │   ├── SecretRevealDialog.tsx     # show-once create/rotate
    │   ├── RotateSecretDialog.tsx
    │   ├── DeliveryDrawer.tsx
    │   ├── DeliveryInspectPanel.tsx
    │   ├── ReplayDeliveryDialog.tsx
    │   └── NotificationPreferencesForm.tsx
    ├── hooks/
    │   ├── useWebhookEndpointsQuery.ts
    │   ├── useCreateWebhookEndpoint.ts
    │   ├── usePatchWebhookEndpoint.ts
    │   ├── useRotateWebhookSecret.ts
    │   ├── useRevokeWebhookEndpoint.ts
    │   ├── useDeliveriesQuery.ts
    │   ├── useReplayDelivery.ts
    │   └── useNotificationPreferences.ts
    ├── view-models/
    │   ├── endpointList.vm.ts
    │   ├── deliveryList.vm.ts
    │   └── preferences.vm.ts
    ├── constants/
    │   └── eventTypes.ts             # MVP catalog labels → event_type strings
    └── api.ts                        # typed /v1 wrappers via session BFF
```

**Rule:** Feature components may fetch via hooks; pages only compose. No API key client. Secret string held in component state only while Modal open; cleared on close. No hardcoded colors.

---

## 8. Component Hierarchy

```text
AlertsPage
├── Breadcrumbs
├── PageHeader + Button (primary Add endpoint)
├── Banner?
├── Tabs
│   ├── EndpointsPanel
│   │   ├── EndpointFilters (Select × N)
│   │   ├── Table | DataList | Skeleton | EmptyState | ErrorState
│   │   ├── Pagination
│   │   ├── CreateEndpointDialog
│   │   │   └── Dialog
│   │   │       ├── FormField → Input (url)
│   │   │       ├── FormField → Input (description)
│   │   │       ├── FormField → Select multi (event_types)
│   │   │       ├── FormField → Select (project_id optional)
│   │   │       └── Button submit
│   │   ├── SecretRevealDialog
│   │   │   └── Dialog
│   │   │       ├── CodeBlock / monospace secret
│   │   │       ├── CopyButton
│   │   │       ├── Checkbox “I stored this secret”
│   │   │       └── Button dismiss (disabled until acknowledge)
│   │   ├── ConfirmDialog (revoke)
│   │   └── DeliveryDrawer
│   │       ├── Table deliveries
│   │       ├── CodeBlock payload summary
│   │       └── ConfirmDialog replay
│   └── PreferencesPanel
│       ├── FormField → Switch (per preference key)
│       └── Button Save (loading)
└── ToastRegion (shell)
```

**Named `@jobinn/ui` only:** Button, Input, Select, Switch, Badge, IconButton, Spinner, Tooltip, Table, DataList, EmptyState, ErrorState, Skeleton, Pagination, Dialog, Drawer, Toast, Tabs, FormField, CodeBlock, CopyButton, SideNav (shell), Breadcrumbs, PageHeader, ConfirmDialog, Banner, Checkbox.

No new atoms for “AlertRuleCard.” Event chips in Table cells use Badge with semantic tones, not purple pills.

---

## 9. Data Flow

```mermaid
flowchart LR
  Page --> Hook
  Hook --> BFF["apps/dashboard BFF / session fetch"]
  BFF --> API["/v1/organizations/{org_id}/webhook-endpoints*"]
  BFF --> Pref["/v1/organizations/{org_id}/notification-preferences"]
  API --> DTO
  DTO --> VM["view-model: host, last4 mask, event labels"]
  VM --> Table
```

- Reads: React Query with `orgId` + cursor + filter keys.  
- Mutations: invalidate endpoints list; Toast on success; open SecretRevealDialog when response includes `secret`.  
- Deliveries: fetched when Drawer opens (`endpointId` key); stale-while-revalidate.  
- **SSE ([`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md)):** Not required for delivery rows MVP. Prefer manual refresh IconButton in Drawer. Shell may still react to `billing.entitlement.changed` for soft Banner if org loses webhook entitlement. Do not open a second EventSource solely for Alerts.

---

## 10. Sequence Diagrams

### 10.1 Create endpoint + show secret once

```mermaid
sequenceDiagram
  participant U as Admin
  participant UI as CreateEndpointDialog
  participant Sec as SecretRevealDialog
  participant BFF
  participant API as P4 Notifications
  U->>UI: Submit url + filters
  UI->>BFF: POST .../webhook-endpoints + Idempotency-Key
  Note over UI,BFF: Cookie jobinn_session only
  BFF->>API: forward session
  API-->>BFF: 201 metadata + secret
  BFF-->>UI: 201
  UI-->>Sec: Open with secret
  Sec-->>U: Copy + acknowledge; clear secret from memory
  UI-->>U: Toast “Endpoint created”; Table refresh
```

### 10.2 Rotate secret (dual-sign grace)

```mermaid
sequenceDiagram
  participant U as Admin
  participant UI as Rotate flow
  participant API
  U->>UI: Confirm rotate
  UI->>API: POST .../rotate-secret
  API-->>UI: 200 new secret once + grace_expires_at
  UI-->>U: SecretRevealDialog + Banner “Old secret valid until {grace}”
```

### 10.3 Inspect delivery + replay

```mermaid
sequenceDiagram
  participant U as Admin
  participant Dr as DeliveryDrawer
  participant API
  U->>Dr: Open deliveries
  Dr->>API: GET .../deliveries?cursor=
  API-->>Dr: rows
  U->>Dr: Replay delivery
  Dr->>API: POST .../deliveries/{id}/replay
  alt 202/200
    API-->>Dr: accepted
    Dr-->>U: Toast “Replay queued”
  else 403/409
    API-->>Dr: Problem+JSON
    Dr-->>U: Toast danger title/detail
  end
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph viewport["First content viewport"]
    PH[PageHeader + Add endpoint]
    TB[Tabs Endpoints | Preferences]
    T[Table of endpoints]
  end
  subgraph overlay["OverlayPortal"]
    D[Dialog create / secret]
    DR[Drawer deliveries]
    C[ConfirmDialog]
    TO[Toast stack]
  end
  viewport -.-> overlay
```

Ink surfaces: `--bg`, `--bg-elevated` for Dialog/Drawer only as interaction containers, `--border-subtle` row rules, `--accent` primary. No purple, no glow, no cream/terracotta.

---

## 12. Database

**N/A at UI.** Persist via Notifications service entities (`WebhookEndpoint`, `WebhookDelivery`, `EmailPreference`) per [`JOBINN-P4-NOTIFICATIONS`](../../04-backend/notifications/README.md) §11. UI maps only public DTO fields: endpoint `id,url,description,event_types,project_id,status,secret_last4,created_at,updated_at,grace_expires_at?`; delivery without raw signing secrets; preferences as typed toggle keys. Never invent columns such as `threshold` or `severity`.

---

## 13. Interfaces (view-models)

```ts
export type EndpointStatus = 'enabled' | 'disabled'; // align OpenAPI

export interface EndpointRowVM {
  id: string;
  description: string;
  urlDisplay: string;          // https host + path truncated
  eventTypeLabels: string[];   // human labels; tooltips show raw event_type
  eventTypes: string[];        // wire values
  projectId: string | null;
  projectLabel: string;        // “All projects” | project name
  status: EndpointStatus;
  statusLabel: string;
  secretLast4: string;         // display ••••abcd
  updatedAtLabel: string;
  canMutate: boolean;
  canInspectDeliveries: boolean;
}

export interface DeliveryRowVM {
  id: string;
  eventId: string;
  eventType: string;
  eventTypeLabel: string;
  status: 'pending' | 'in_flight' | 'delivered' | 'dlq' | string;
  statusLabel: string;
  httpStatus: number | null;
  attemptCount: number;
  lastErrorSummary: string | null;
  occurredAtLabel: string;
  canReplay: boolean;
  payloadPreview: string | null; // size-capped JSON string for CodeBlock
}

export interface NotificationPreferencesVM {
  emailJobFailed: boolean;
  emailSpendApproaching: boolean;
  emailSpendHit: boolean;
  emailUsageThreshold: boolean;
  emailInvoiceFinalized: boolean;
  // extend only with OpenAPI keys — no invented toggles
  dirty: boolean;
  canEdit: boolean;
}

export interface SecretRevealVM {
  secret: string;              // ephemeral UI state only
  last4: string;
  graceExpiresAtLabel?: string;
  mode: 'create' | 'rotate';
}
```

View-models format timestamps with IBM Plex Mono tabular nums where shown as ids/`event_id`; never persist `secret` beyond Modal lifetime.

---

## 14. API Design (endpoints consumed)

| Action | Method / path | AuthZ UX |
|--------|---------------|----------|
| List endpoints | `GET /v1/organizations/{org_id}/webhook-endpoints` | member+ read |
| Create endpoint | `POST /v1/organizations/{org_id}/webhook-endpoints` | admin+; Idempotency-Key |
| Get endpoint | `GET .../webhook-endpoints/{id}` | member+; secret last4 only |
| Patch endpoint | `PATCH .../webhook-endpoints/{id}` | admin+ |
| Rotate secret | `POST .../webhook-endpoints/{id}/rotate-secret` | admin+ |
| Revoke | `DELETE .../webhook-endpoints/{id}` | admin+ |
| List deliveries | `GET .../webhook-endpoints/{id}/deliveries` | member+ optional |
| Replay delivery | `POST .../deliveries/{delivery_id}/replay` | admin+ |
| Get preferences | `GET /v1/organizations/{org_id}/notification-preferences` | member+ |
| Put preferences | `PUT /v1/organizations/{org_id}/notification-preferences` | admin+ |
| Me / org role | `GET /v1/auth/me` | session |

**Create body** (align P4 sketch): `url`, `description`, `event_types[]`, `project_id` null|uuid.

**Errors:** Problem+JSON `JOBINN-WEBHOOK-URL-INVALID`, `JOBINN-VALIDATION-*`, `JOBINN-FORBIDDEN`, `JOBINN-NOT-FOUND`, `JOBINN-CONFLICT-IDEMPOTENCY`, 422 field maps, 429. Map `title`/`detail` to Toast or FormField; never invent user-facing codes.

**Growth optional (do not hard-require MVP):** `POST .../webhook-endpoints/{id}/ping` — if absent, hide “Send test event” Button.

---

## 15. Events

| Kind | Handling |
|------|----------|
| UI | `endpoint.created`, `secret.rotated`, `endpoint.revoked`, `delivery.replayed`, `prefs.saved` → Toast |
| Domain outbox consumed (server) | `jobinn.jobs.job.failed.v1`, billing spend/usage/invoice — drive deliveries; UI lists results |
| Emitted (server) | `jobinn.notifications.webhook_endpoint.*`, `delivery.failed_permanently.v1` — UI may Badge endpoints with recent permanent failure if API exposes hint field; else Drawer status filter |
| SSE | Not owned by this page for MVP; shell entitlement Banner per P2-09 |

Audit writes happen server-side on create/rotate/revoke/replay (P3-08); UI does not POST audit rows.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Default | Endpoints Table populated; Add enabled per RBAC |
| Loading initial | Skeleton rows matching column count |
| Refreshing | Keep previous rows; Spinner in PageHeader trailing optional |
| Empty endpoints | EmptyState “No webhook endpoints yet” + Add CTA if admin |
| Empty deliveries | EmptyState inside Drawer “No deliveries yet” |
| Forbidden | ErrorState 403; hide mutation controls |
| Not found org | ErrorState “Organization not found” (404) |
| Validation URL | Inline FormField `JOBINN-WEBHOOK-URL-INVALID` |
| Secret Modal open | Focus trap; dismiss gated on acknowledge Checkbox |
| Submitting | Button `loading`; Dialog dismiss blocked |
| Preferences dirty | Save enabled; navigate-away Confirm if dirty |
| Offline | ErrorState + retry Button |
| Grace window | Banner on endpoint detail/row Tooltip: dual-sign until grace |

Role/status Badge tones use semantic tokens (`--tone-danger` for DLQ, `--tone-success` for delivered), not hardcoded colors.

---

## 17. Loading

- First paint: PageHeader + Tabs chrome immediate; Endpoints table region Skeleton (P5 Skeleton tokens).  
- Preferences Tab: Skeleton form if uncached; else show cached toggles.  
- Drawer open: Skeleton delivery rows until first page.  
- Prefer stale-while-revalidate after replay.  
- No fake progress bars for CRUD (Progress reserved for long jobs — P5-C03).  
- No aggressive polling of deliveries; refresh Button + optional 30s quiet interval only while Drawer focused (document if enabled).

---

## 18. Errors

| HTTP / code | UI |
|-------------|-----|
| 401 | Shell redirect to login (middleware) |
| 403 | ErrorState + Toast if mutation |
| 404 | ErrorState; do not reveal other tenants |
| 400 `JOBINN-WEBHOOK-URL-INVALID` | FormField on URL; keep Dialog open |
| 409 idempotency | Toast with Problem detail; do not double-create |
| 422 | Field-level map from Problem extensions |
| 429 | Toast with retry-after if present |
| Network | ErrorState retry |

Never render stack traces or raw signing secrets in error telemetry. Log `X-Request-Id` to client telemetry only.

---

## 19. Empty

EmptyState props (P5): icon `Bell` / `Webhook` (Lucide allowlist — use `Webhook` or `Radio` if Webhook absent) / `Mail`; title + one sentence; single primary action. No illustration packs, no emoji.

Preferences with all toggles off is **not** EmptyState — show form with helper text “You will not receive Jobinn alert emails.”

---

## 20. Keyboard

| Shortcut / behavior | Spec |
|---------------------|------|
| Tab order | Header actions → tabs → filters → table → row actions |
| Enter on Add endpoint | Opens Dialog; focus URL FormField |
| Esc | Closes Dialog/Drawer/Confirm if allowed; Secret Modal requires acknowledge path (Esc may Confirm “secret will be unrecoverable”) |
| ConfirmDialog | Focus cancel by default for revoke/replay (P5-C03) |
| Drawer | Focus trap; restore to row “Deliveries” IconButton on close |
| CopyButton | Announces “Copied” via live region |
| Cmd/Ctrl+K | CommandPalette “Alerts” / “Webhooks” |

No custom single-key deletes.

---

## 21. Mobile

Per [`08-responsive-rules.md`](../design-system/08-responsive-rules.md):

- SideNav drawer; PageHeader stacks actions.  
- Tables → DataList below `--bp-md`.  
- Dialogs/Drawers full-width within safe padding tokens; Drawer may become bottom sheet if P5 Drawer supports — otherwise full-screen Dialog equivalent.  
- Touch targets ≥ tokenized min.  
- Secret reveal: large mono text + CopyButton; warn about screenshots in help text (one sentence).  
- Replay/revoke still ConfirmDialog; avoid accidental swipe dismiss without confirm.

---

## 22. Security

- **Session only** in browser: cookie `jobinn_session` / BFF; CSRF per P4-AUTH.  
- **No API keys** in localStorage or Alerts feature caches.  
- **Webhook secret:** show once on create/rotate; CopyButton allowed; clear React state on unmount; never write to `sessionStorage`; never log. List/get show `last4` only.  
- Dual-sign grace: educate that old secret still verifies until `grace_expires_at` — reduces outage during customer rotation.  
- SSRF: trust API rejection; do not client-side “fix” private IPs as substitute for server guard.  
- RBAC enforced server-side; UI hide is convenience.  
- Cross-tenant IDs → 404 UX.  
- Payload previews may contain customer job metadata — respect project RBAC; redact if API marks sensitive.

---

## 23. Performance

- Cursor pages default limit 25 endpoints / 25 deliveries.  
- Defer deliveries fetch until Drawer open.  
- Event-type filter client-side only if full list small; prefer server query params when OpenAPI supports.  
- Avoid N+1 get-per-row; list DTO must include last4 + status.  
- No SSE fan-in of all deliveries into browser.

---

## 24. Testing

| Layer | Cases |
|-------|-------|
| Unit | VM host truncation; last4 mask; event label map |
| Component | CreateDialog validation; SecretReveal acknowledge gate; CopyButton |
| Integration | Create → secret modal → table; rotate; revoke; prefs PUT |
| A11y | axe on list/Drawer; keyboard Dialog trap; Switch labels |
| Contract | MSW fixtures from OpenAPI notifications paths |
| RBAC | Member cannot see Add/Rotate/Revoke/Replay |
| Security | Assert secret not present in React Query cache after close |

Cite P1 testing standards; no flaky timing on Toast.

---

## 25. Observability

Client spans: `ui.alerts.endpoints.list`, `ui.alerts.endpoint.create`, `ui.alerts.secret.rotate`, `ui.alerts.delivery.replay`, `ui.alerts.prefs.save` with `org_id`, `endpoint_id`, `request_id`. Error rate on URL invalid. **Never** attribute secret values to spans.

---

## 26. CI/CD

- Storybook/visual: EndpointListTable light/dark/HC; SecretRevealDialog.  
- Typecheck against OpenAPI notifications client.  
- Lint ban on hex colors in `features/alerts`.  
- ESLint custom rule optional: forbid `localStorage.setItem` near `secret`.  
- Playwright smoke behind session fixture: create + acknowledge flow with MSW secret.

---

## 27. Compatibility

- Browsers: last two Chrome/Firefox/Safari/Edge.  
- API: `/v1` only; tolerate unknown JSON fields on read.  
- Density + theme from providers (P5-07/08).  
- Clipboard API for CopyButton with fallback select-text if denied.

---

## 28. Migration / rollout

1. Ship read-only endpoints Table behind flag `ff_alerts_ui`.  
2. Enable create + secret Modal.  
3. Enable patch/revoke + deliveries Drawer.  
4. Enable rotate-secret + replay.  
5. Preferences Tab last (email may lag webhook MVP).  
Feature flag soft-gate does not replace RBAC.

---

## 29. Future Expansion

- Authenticated signed `ping` test event Button when P4 Growth ships.  
- Deep-link route `/alerts/endpoints/[id]` for shareable delivery views.  
- SSE soft badge when `delivery.failed_permanently` fires (shell multiplex).  
- Per-user email preferences if API expands beyond org-level.  
- Metrics page “Notify on failure spike” deep link pre-filling `event_types`.

---

## 30. Implementation Order

1. Route + PageHeader + Endpoints Table wired to GET.  
2. Create Dialog + SecretRevealDialog.  
3. Patch enabled + revoke Confirm.  
4. Filters (event types, project).  
5. Delivery Drawer + inspect CodeBlock.  
6. Replay Confirm.  
7. Rotate-secret flow + grace Banner.  
8. Preferences Tab GET/PUT.  
9. Mobile DataList + a11y pass.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Exact preference key names in OpenAPI? | Follow PUT schema; UI maps labels |
| OQ-2 | Member read deliveries always on? | Follow NA-R04; hide Replay for non-admin |
| OQ-3 | Alias route under `/organizations/[orgId]/alerts`? | Optional redirect; canonical `/alerts` |
| OQ-4 | Show signing docs snippet in create Dialog? | Link to docs SDK verify sample; don’t paste long HMAC tutorial in Modal |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Name page “Alerts” while API is webhooks | Rename nav to Webhooks | **Alerts** + clarifying subtitle | Matches product IA in P6 index; honesty in description |
| Invent threshold alert rules UI | Ship fake engine | **Reject** | API has no rule store; would lie to operators |
| Deliveries as full page vs Drawer | Separate route | **Drawer MVP** | Faster inspect without losing list context |
| Secret in Toast | Toast plaintext | **Dialog + acknowledge** | Same as API keys pattern; accidental dismiss risk |
| Poll deliveries via SSE | EventSource per endpoint | **Manual/refresh** | P2-09 SSE budget for jobs; deliveries are ops-audit frequency |
| Cards for endpoints | Card grid | **Table/DataList** | P5 layout law |
| Browser API keys for management | Dual auth | **Session only** | XSS blast radius |

---

## 33. References

- [`../../04-backend/notifications/api.md`](../../04-backend/notifications/api.md) — `JOBINN-P4-NOTIFICATIONS-API`  
- [`../../04-backend/notifications/README.md`](../../04-backend/notifications/README.md)  
- [`../../04-backend/notifications/events.md`](../../04-backend/notifications/events.md)  
- [`../../04-backend/auth/api.md`](../../04-backend/auth/api.md)  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md) — SSE ADR  
- [`../components/02-patterns.md`](../components/02-patterns.md) — Table, Dialog, Drawer, FormField, EmptyState, CopyButton  
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md) — PageHeader, ConfirmDialog  
- [`../design-system/07-theme-rules.md`](../design-system/07-theme-rules.md), [`10-layout-system.md`](../design-system/10-layout-system.md)  
- [`./06-metrics.md`](./06-metrics.md) — deep-link owner, not threshold UI  
- [`./15-api-keys.md`](./15-api-keys.md) — show-once Modal precedent (when present)

---

## 34. Review Checklist

- [ ] Purpose frames Alerts as endpoints + preferences, not a fake rule engine
- [ ] Goals measurable; Ink & Signal called out
- [ ] Scope excludes PromQL/threshold/silence appropriately
- [ ] Requirements cite P4 Notifications and P5; session-only auth
- [ ] Architecture IA + Tabs + Drawer justified
- [ ] Layout wire avoids card grids and hardcoded colors
- [ ] Folder structure matches P2-09 features vs pages
- [ ] Component hierarchy names only Phase 5 `@jobinn/ui` pieces
- [ ] Data flow session/BFF → `/v1` clear; SSE stance documented
- [ ] Sequence diagrams for create+secret, rotate, replay
- [ ] Mermaid layout present
- [ ] Database N/A; P4 entities cited
- [ ] View-models exclude durable secrets
- [ ] API table complete vs P4-NOTIFICATIONS-API
- [ ] Events / SSE stance documented
- [ ] States / Loading / Errors / Empty specified
- [ ] Keyboard + Mobile covered
- [ ] Security: show-once secret; no API keys in browser
- [ ] Performance / Testing / Observability / CI
- [ ] Compatibility / rollout / future / order
- [ ] Open questions + decisions with tradeoffs
- [ ] References linked
- [ ] Checklist left unchecked for parent Phase 6 gate

---

**End of JOBINN-P6-10**


---

## 35. Appendix — RBAC matrix (UI)

| Action | owner | admin | member | UI treatment if denied |
|--------|-------|-------|--------|------------------------|
| View endpoints list | ✓ | ✓ | ✓ | 404/403 ErrorState |
| Create endpoint | ✓ | ✓ | — | Hide Add Button |
| Patch / enable-disable | ✓ | ✓ | — | Hide row edit / Switch |
| Rotate secret | ✓ | ✓ | — | Hide rotate |
| Revoke endpoint | ✓ | ✓ | — | Hide revoke |
| View deliveries | ✓ | ✓ | ✓* | Hide Deliveries action if API forbids |
| Replay delivery | ✓ | ✓ | — | Hide Replay |
| Edit preferences | ✓ | ✓ | — | Switches read-only; hide Save |

\* Member delivery read is optional per NA-R04 — if API returns 403, show Empty/Error inside Drawer with calm copy.

Server authorization remains authoritative.

---

## 36. Appendix — Copy deck (Ink & Signal tone)

| Surface | Copy |
|---------|------|
| Page description | Webhook endpoints and email preferences for Jobinn events. |
| Empty endpoints title | Add your first webhook endpoint |
| Empty endpoints body | Receive signed HTTPS callbacks when jobs fail or spend limits hit. Verify with the Jobinn-Signature header. |
| Create Dialog title | Add webhook endpoint |
| URL help | HTTPS only. Jobinn rejects private/link-local targets (SSRF guard). |
| Event types help | Select which integration events this endpoint receives. |
| Project help | Optional. Leave as all projects to receive org-wide matching events. |
| Secret Modal title | Copy your signing secret |
| Secret Modal body | This secret is shown once. Store it in your secrets manager. Jobinn will not display it again. |
| Secret acknowledge | I have stored this signing secret |
| Rotate Confirm | Rotate signing secret for {description}? During a short grace window, deliveries may be signed with both secrets. |
| Revoke Confirm | Revoke endpoint {description}? Jobinn will stop delivering events to this URL. |
| Replay Confirm | Replay delivery {event_id}? A new attempt will be queued. |
| Prefs Save Toast | Email preferences saved |
| URL invalid | Enter a public HTTPS URL Jobinn can reach. |
| Forbidden | You do not have permission to manage alerts for this organization. |

Tone: calm, specific verbs (revoke, rotate, replay). No emoji. No hype.

---

## 37. Appendix — MVP event type catalog (UI labels)

| Label | Wire `event_type` |
|-------|-------------------|
| Job failed | `jobinn.jobs.job.failed.v1` |
| Spend limit approaching | `jobinn.billing.spend_limit.approaching.v1` |
| Spend limit hit | `jobinn.billing.spend_limit.hit.v1` |
| Usage threshold | `jobinn.billing.usage.threshold.v1` |
| Invoice finalized | `jobinn.billing.invoice.finalized.v1` |

Do not add UI options for types Notifications does not consume. If OpenAPI adds types, extend this table — do not invent aliases that remap vocabulary (P4 events ADR: pass-through).

---

## 38. Appendix — Acceptance scenarios

1. **Happy create:** Admin opens `/alerts`, adds HTTPS URL + Job failed, receives Secret Modal, acknowledges, sees Table row with `••••last4`.  
2. **SSRF/invalid URL:** `http://` or blocked host → FormField error; Dialog stays open.  
3. **Rotate:** Admin rotates; new secret shown once; Banner mentions grace.  
4. **Deliveries:** Admin opens Drawer; sees cursor list; inspects payload CodeBlock; replays DLQ row → Toast.  
5. **Member readonly:** Member sees Table; no Add/Rotate/Revoke; Preferences read-only.  
6. **Preferences:** Admin toggles spend email off → Save → Toast; refresh shows persistence.  
7. **Keyboard:** Tab to Add, Enter opens Dialog, Esc on clean create closes; Secret Modal blocks casual Esc without confirm.  
8. **Theme:** Dark/HC; tables remain AA via tokens.  
9. **Session expiry:** Mid-create 401 → login redirect; no API key fallback.  
10. **Mobile:** Endpoints as DataList; secret CopyButton usable; Drawer usable without obscured primary actions.  
11. **No fake rules:** Reviewer confirms absence of threshold editors.  
12. **Idempotent create:** Retry same Idempotency-Key does not duplicate rows (Toast conflict or same resource).

---

## 39. Appendix — Anti-patterns (reject in review)

- Alert “cards” with glow borders and severity rainbow soup.  
- Inventing silence windows / escalation policies UI without API.  
- Showing full webhook secret in Table or Toast.  
- Storing secret in `sessionStorage` “for convenience.”  
- Hardcoding `#0d9488` instead of `--accent`.  
- Offset pagination against cursor APIs.  
- Purple “Alerts Pro” upgrade badges.  
- KPI pill strip (delivery success %) as primary viewport content — optional later in Metrics.  
- Using `window.confirm` instead of ConfirmDialog.  
- Fetching Notifications APIs with project API keys from the browser.  
- Polling every delivery via SSE job multiplex (noise + cost).  
- Card grid of “channels” (Slack/Email/Pager) as fake integrations.

---

## 40. Appendix — Accessibility deep dive

- Page `h1` exactly one via PageHeader.  
- Tabs: arrow key navigation; `aria-controls` panels.  
- Switch preferences: label text must name the alert class (“Email when spend limit is hit”), not “Toggle 3.”  
- Secret field: `aria-describedby` warning; CopyButton accessible name “Copy signing secret.”  
- Delivery status: not color-only — Badge text + optional icon.  
- Drawer: focus trap; `aria-modal`; restore focus.  
- Live region: Toast polite for success; FormField errors associated with inputs.  
- Reduced motion: Dialog/Drawer transitions respect `prefers-reduced-motion` (P5-05).  
- Mono `event_id`: ensure contrast on `--bg-elevated`.

---

## 41. Appendix — Engineering rationale

Alerts UI is where reliability storytelling becomes customer-visible. If Jobinn promises signed webhooks but the dashboard invents a parallel “alert rules” product, operators will mistrust both docs and delivery logs. Binding tightly to [`JOBINN-P4-NOTIFICATIONS-API`](../../04-backend/notifications/api.md) keeps Stripe-like clarity: endpoints Table, deliveries Drawer, preferences Switches, secrets show-once.

Session-only browser auth is non-negotiable. Webhook signing secrets are as sensitive as `jk_live` keys for the customer’s receivers; the Modal acknowledge gate exists to prevent casual dismiss-and-lose. Dual-sign grace messaging prevents rotation from becoming an incident.

Ink & Signal keeps the page operational: ink surfaces, teal accent on primary actions, Geist for UI, Plex Mono for URLs, secrets, and event ids. Density settings flow into Table padding so a long delivery history remains scannable. Metrics may deep-link here with event types preselected; Metrics must not grow PromQL alert editors that pretend to be this page.

SSE from P2-09 remains the live path for **jobs** observation. Delivery inspection is forensic and lower frequency—refresh beats a second realtime channel. Implementers should treat this document as composition law: if a designer proposes alert card mosaics or a threshold canvas, cite P5 layout rules and this checklist. The product promise stays enqueue-first; notifications are the trustworthy echo of failure and spend—not a second control plane.

When Problem+JSON arrives, surface human `title`/`detail`. When OpenAPI adds preference keys or ping, extend view-models—do not read undeclared secrets. Ship behind `ff_alerts_ui` if needed, but never ship create without the show-once secret Modal.

---

## 42. Appendix — Relationship to Metrics & Jobs

| From | To Alerts | Behavior |
|------|-----------|----------|
| Metrics (`06-metrics.md`) | “Configure notifications” link | Navigate `/alerts` with query `?events=jobinn.jobs.job.failed.v1` preselect in Create Dialog |
| Job Details failure | “Webhook deliveries” | Optional Growth deep link filtered by `event_id` if API supports |
| Billing spend Banner | Preferences Tab | Anchor `#preferences` |
| Organizations | Not duplicated | Org switcher context only |

Never embed the full Alerts Table inside Metrics first viewport.

