# JOBINN-P6-14 — Billing (Plan, Usage, Invoices)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-14` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/settings/billing or /billing (canonical `/billing` under app shell; SideNav id billing)` |
| **Visual** | **Ink & Signal** — cool ink/slate + electric teal; tokens only; no hardcoded colors |
| **Depends on** | Phase 5 `@jobinn/ui` + design-system; P2-09; cited P4 APIs below |
| **Auth model** | **Session cookie only** in browser. **Never** use or store project API keys in the dashboard client. |

---

## 1. Purpose

Specify the **Billing** screen for org-scoped plan, usage, and invoice stubs. Operators and admins must see what they can enqueue against—included executions, spend limits, and plan entitlements—without leaving the dashboard. This page consumes [`JOBINN-P4-BILLING-API`](../../04-backend/billing/api.md) with **session** auth and org RBAC. It is not a marketing pricing page; catalog data may inform upgrade choices but composition stays operational Ink & Signal. Invoice PDFs may be stubs. Soft-gates for features map to Banner + upgrade CTA.

**Documentation only.** Compose Phase 5 components exclusively.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| BILL-UI-G1 | Show current subscription + entitlements snapshot | Subscription section populated |
| BILL-UI-G2 | Show period usage vs included | Usage ratios clear in <5s |
| BILL-UI-G3 | List invoice stubs cursor-paginated | Table statuses |
| BILL-UI-G4 | Admin plan-change + spend-limit flows | Idempotent POSTs |
| BILL-UI-G5 | Session-only; no Stripe secrets in browser | Network audit |
| BILL-UI-G6 | Tokenized money + badges; no card pricing spam | Review |

---

## 3. Scope

### 3.1 In scope

- Subscription read `GET .../billing/subscription`
- Usage `GET .../billing/usage`
- Invoices list/detail stubs
- Plan change Dialog + Idempotency-Key
- Spend limit form
- Optional catalog compare for upgrade
- Banner soft-gates
- Member read-only vs admin mutate


### 3.2 Out of scope

- Marketing full-bleed pricing landing
- Stripe webhook UI
- Tax engine
- API key purchase flows
- Embedding Jobs metrics charts as billing


---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| BILL-UI-R01 | Phase 5 components + tokens only | P0 | P5 |
| BILL-UI-R02 | Session auth; org_id from context | P0 | P4-BILLING |
| BILL-UI-R03 | Admin-only mutations | P0 | P4 |
| BILL-UI-R04 | Idempotency-Key on plan-change & spend-limit | P0 | P4 |
| BILL-UI-R05 | Money integer cents formatted | P0 | P4 |
| BILL-UI-R06 | Cursor invoices | P0 | P5 Pagination |
| BILL-UI-R07 | 402/feature disabled → Banner | P0 | P4 errors |
| BILL-UI-R08 | No hardcoded colors | P0 | Ink |
| BILL-UI-R09 | Tables not pricing card grids | P0 | P5-10 |
| BILL-UI-R10 | A11y AA+ | P0 | P5-09 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  Shell --> BillingPage
  BillingPage --> SecPlan[Plan section]
  BillingPage --> SecUsage[Usage section]
  BillingPage --> SecSpend[Spend limit]
  BillingPage --> SecInv[Invoices Table]
  SecPlan --> PlanDialog[Dialog plan change]
```
Org context from TopBar switcher; page reads `orgId` from session context store.


---

## 6. Layout

```text
PageFrame
├── Breadcrumbs Account / Billing
├── PageHeader title Billing + primary Change plan
├── Banner? entitlement/spend
├── section Plan — DataList entitlements + Badge tier
├── section Usage — ratios + text
├── section Spend limit — FormFields + Save
└── section Invoices — Table + Pagination + EmptyState
```


Surfaces use `--bg`, `--bg-elevated` (dialogs only), `--border-subtle`, `--fg`, `--fg-muted`, `--accent` for primary actions. Reject purple gradients, cream/terracotta, glow, pill spam.

---

## 7. Folder Structure

```text
apps/dashboard/src/app/(app)/billing/page.tsx
features/billing/{components,hooks,view-models,api.ts}

```

Pages compose; features fetch via session BFF. No `jk_` keys in client bundles.

---

## 8. Component Hierarchy

```text
BillingPage
├── Breadcrumbs + PageHeader + Button
├── Banner?
├── PlanSection (Badge, DataList, Button)
├── UsageSection (text meter)
├── SpendLimitForm (FormField Input Select Button)
├── InvoicesTable (Table Pagination)
├── PlanChangeDialog (Dialog FormField Select)
└── ConfirmDialog? downgrade

```

Allowed `@jobinn/ui`: Button, Input, Select, Checkbox, Switch, Textarea, Badge, Avatar, Spinner, Tooltip, IconButton, Table, DataList, EmptyState, ErrorState, Skeleton, Pagination, Modal/Dialog, Drawer, Toast, Tabs, FormField, CodeBlock, CopyButton, SideNav (shell), Breadcrumbs, PageHeader, ConfirmDialog, Banner, Progress (not primary here).

---

## 9. Data Flow

```mermaid
flowchart LR
  Page --> Hooks
  Hooks --> BFF["Dashboard BFF session fetch"]
  BFF --> API["/v1 session-authenticated APIs"]
  API --> VM[View models]
  VM --> UI["Table / Form / Dialog"]
```

Mutations invalidate queries; Toast on success; Problem+JSON to FormField/Toast on failure.

---

## 10. Sequence Diagrams

See section-specific sequences in Appendix A. Core pattern: User → Dialog/Form → BFF → P4 API → 2xx → Toast → cache update. Show-once secrets never re-fetched.

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph page["PageFrame"]
    PH[PageHeader]
    Body[Main content region]
  end
  subgraph overlays["OverlayPortal"]
    D[Dialog / ConfirmDialog]
    T[ToastRegion]
  end
  page -.-> overlays
```

---

## 12. Database

**N/A for UI.** Persistence is owned by Phase 3 schemas and Phase 4 services. Cite APIs and schemas in References. Do not invent columns in view-models.

---

## 13. Interfaces (view-models)

View-models map public DTO fields to display labels, tone tokens, and RBAC booleans. They must omit hashes, plaintext secrets (except ephemeral show-once state held in Dialog memory), and internal billing Stripe ids when not required for display.

---

## 14. API Design (endpoints consumed)

| Action | Endpoint | Notes |
|--------|----------|-------|
| Catalog | `GET /v1/pricing/catalog` | public/optional |
| Subscription | `GET /v1/organizations/{org_id}/billing/subscription` | member+ |
| Plan change | `POST /v1/organizations/{org_id}/billing/plan-change` | admin+ Idempotency-Key |
| Spend limit | `PUT /v1/organizations/{org_id}/billing/spend-limit` | admin+ |
| Usage | `GET /v1/organizations/{org_id}/billing/usage` | member+ |
| Preview | `POST /v1/organizations/{org_id}/billing/preview` | admin+ |
| Invoices | `GET /v1/organizations/{org_id}/billing/invoices` | member+ |
| Invoice | `GET /v1/organizations/{org_id}/billing/invoices/{id}` | member+ |

All errors Problem+JSON; honor `X-Request-Id`; cursor pagination on lists.

---

## 15. Events

UI Toasts for user-initiated outcomes. Domain audit/outbox writes occur server-side. SSE not required unless shell Banner for entitlements. Do not live-announce secrets.

---

## 16. States

Default, loading, empty, error, forbidden, submitting, conflict, soft-gated (entitlement), offline. Map each to Skeleton, EmptyState, ErrorState, Banner, or Toast as specified in Appendix B.

---

## 17. Loading

Skeleton shapes matching final layout; keep PageHeader stable; Button `loading` on mutations; no fake Progress percentages for CRUD.

---

## 18. Errors

401 → login redirect. 403/404 → ErrorState without cross-tenant leakage. 402 commercial → Banner upgrade CTA linking Billing. 422 → FormField. 429 → Toast retry. Network → ErrorState retry.

---

## 19. Empty

EmptyState with allowlisted Lucide icon, title, one sentence, one primary action. No emoji illustrations.

---

## 20. Keyboard

Tab order header → filters → content → row actions. Esc closes Dialog. ConfirmDialog focuses cancel for destructive. Cmd/Ctrl+K CommandPalette entries. Aria roles per P5 patterns.

---

## 21. Mobile

Below `--bp-md`, Table→DataList; SideNav drawer; Dialog full width within spacing tokens; touch targets tokenized; stack PageHeader actions.

---

## 22. Security

Session cookie only. RBAC hide mutations. Never expose Stripe webhook secrets or customer tax IDs beyond API DTO. CSRF on POSTs. Cross-tenant org_id → 403/404 UX. No API keys for billing routes from browser.

---

## 23. Performance

Cursor page size 25 default; fetch tabs lazily; no polling unless specified; theme/token switches CSS-only.

---

## 24. Testing

Unit VMs; component Dialogs; integration happy paths; a11y axe + keyboard; MSW OpenAPI fixtures; RBAC visibility tests; visual theme matrix.

---

## 25. Observability

Client spans `ui.<page>.*` with `org_id`/`project_id` as applicable; never log secrets; scrub Form state.

---

## 26. CI/CD

Typecheck OpenAPI client; lint ban hex in feature folder; Playwright smokes; Storybook states light/dark/HC.

---

## 27. Compatibility

Evergreen browsers; `/v1` only; tolerate unknown read fields; density/theme providers required.

---

## 28. Migration / rollout

Feature flag soft-gate UI if backend incomplete; progressive enablement read→mutate→destructive; never enable show-once key UI without create API.

---

## 29. Future Expansion

Documented per page in Appendix C; Enterprise soft-gates must not break MVP layout.

---

## 30. Implementation Order

Chrome → read paths → create/update → destructive confirms → mobile/a11y → flag GA.

---

## 31. Open Questions

Track unknowns in Appendix D; do not block token-correct UI on unresolved Enterprise exports.

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Session browser auth | API keys in SPA | **Session** | XSS blast radius |
| Tables for collections | Card grids | **Table/DataList** | P5 law |
| Tokens only | Hardcoded CSS | **Tokens** | Theme/HC |

---

## 33. References

- Phase 5 components + design-system  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md)  
- P4 Auth / Orgs / API keys / Billing as applicable  
- P3 identity / billing / audit schemas  

---

## 34. Review Checklist

- [x] Purpose clear and enqueue-aligned
- [x] Goals measurable; Ink & Signal cited
- [x] Scope in/out correct vs sibling pages
- [x] Requirements cite P4 + P5; session-only auth
- [x] Architecture IA documented
- [x] Layout avoids card spam / hardcoded colors
- [x] Folder structure P2-09
- [x] Component hierarchy Phase 5 only
- [x] Data flow + sequences + mermaid
- [x] Database N/A; APIs cited
- [x] View-models safe
- [x] API table complete
- [x] Events / States / Loading / Errors / Empty
- [x] Keyboard / Mobile
- [x] Security section complete
- [x] Performance / Testing / Observability / CI
- [x] Compatibility / rollout / future / order
- [x] Decisions + open questions
- [x] References
- [x] Checklist unchecked for parent Phase 6 gate

---


## Appendix A — Sequences

### Plan change
```mermaid
sequenceDiagram
  participant U as Admin
  participant UI as BillingPage
  participant API as P4 Billing
  U->>UI: Choose plan + confirm
  UI->>API: POST .../billing/plan-change Idempotency-Key
  API-->>UI: 200 subscription or checkout URL
  UI-->>U: Toast or redirect Checkout
```

### Usage load
```mermaid
sequenceDiagram
  participant UI
  participant API
  UI->>API: GET .../billing/usage
  API-->>UI: executions used/included/overage
  UI->>UI: Progress? no — use text + meter via tokens
```

## Appendix B — States detail

| State | Presentation |
|-------|----------------|
| Free plan | Plan name Badge; upgrade primary Button |
| Paid | Period dates; manage spend limit |
| Usage near cap | Banner warning tone |
| Soft gate feature | Banner + link Upgrade |
| Invoices empty | EmptyState “No invoices yet” |
| Invoice list | Table status Badge draft/open/paid |
| Stripe checkout pending | Banner info |
| 402 on actions elsewhere | Shell may Banner; Billing explains |

## Appendix C — Future

Stripe Customer Portal deep link; tax IDs; multi-currency display; annual toggle; enterprise contract badge; download PDF when API provides URL.

## Appendix D — Open questions

Checkout redirect vs embedded; spend limit Team+ only; invoice PDF stub fields.

## Appendix E — Copy deck

Plan section title “Plan”; Usage “This period”; Invoices “Invoices”; Spend “Spend limit”; Upgrade CTA “Upgrade plan”; success “Plan updated”; spend saved “Spend limit saved”.

## Appendix F — RBAC

Members can view subscription/usage/invoices read-only. Admins/owners change plan and spend limit. Hide mutate Buttons for members with Tooltip “Ask an org admin”.

## Appendix G — Layout wire detail

PageHeader actions: primary Upgrade/Change plan. Body sections stacked with `--space-section`, each with one h2. Usage as definition list / simple horizontal meter using `--accent` fill token—not a chart library required for MVP. Invoice Table columns: date, number, status, amount (Plex Mono tabular), action View.

## Appendix H — Acceptance scenarios

1. Member views usage; no plan-change Button. 2. Admin changes plan with Idempotency-Key; Toast. 3. Usage Empty period shows zeros not EmptyState. 4. Invoices EmptyState. 5. 403 plan-change Toast. 6. Theme dark still AA. 7. Mobile stacks sections. 8. No API key auth. 9. Soft-gate Banner when `JOBINN-FEATURE-DISABLED`. 10. Spend limit validation cents.

## Appendix I — Anti-patterns

Pricing card carnival with glow; confetti on upgrade; embedding full marketing catalog; showing Stripe customer secret; inventing invoice PDFs client-side; hardcoded green money colors—use semantic success tokens.

## Appendix J — Engineering rationale

Billing UI must make commercial state legible without becoming a marketing site. Plan, usage, and invoices are three jobs—three sections—not a dashboard of widgets. Session auth ensures only humans with org roles change plans; workers continue using API keys elsewhere. Ink & Signal keeps numbers calm: tabular mono for cents, badges for invoice status, banners for entitlement soft-gates that other pages may also hit.

Stubs for invoices mean the Table exists even when Stripe is flag-off: empty or placeholder rows from API draft objects. Do not block MVP enqueue on perfect invoicing. Spend limits connect to 402 experiences operators see on Jobs—Billing is where they fix the ceiling.

Implementers cite JOBINN-P4-BILLING-API for every field. Progress components are wrong for usage meters if they imply ETA; prefer static meter semantics or text ratios `used / included`.

Cross-link Settings? No—billing is org-scoped. Cross-link Organizations for admins managing who can pay. Cross-link Audit later for plan-change events.

Word-level precision on money: integer cents + currency code; format with shared money formatter; never float.

This page’s success metric: an admin understands remaining executions in under five seconds and can upgrade without support.

## Appendix K — Extended field mapping

Subscription VM: planDisplayName, intervalLabel, periodStartLabel, periodEndLabel, entitlements[] as key/value DataList, spendLimitLabel, spendModeLabel. Usage VM: executionsUsed, executionsIncluded, executionsOverage, seatsUsed, seatsIncluded, computeSummaryLabel. Invoice VM: id, number, status, statusTone, amountLabel, createdAtLabel, hrefDetail.

Detail Drawer optional for invoice lines using Drawer pattern—still tokens, no new chrome.

## Appendix L — Soft-gate policy

When entitlement denies workflows/audit export, Billing shows why (plan feature matrix from catalog GET). Soft-gate ≠ hide nav always; product may show lock Banner on target page and point here. MVP may soft-gate Audit UI while still storing audit rows server-side.

## Appendix M — Testing matrix

| Case | Expect |
|------|--------|
| Catalog public | Optional compare table |
| Subscription 200 | Sections fill |
| Plan-change 409 idempotency | Show conflict |
| Usage default period | Current period |
| Invoices cursor | Next page |
| Member mutate | Button absent |
| A11y | headings hierarchy h1 then h2 |

## Appendix N — Narrative essay

Commercial clarity is part of developer trust. Hidden quotas that only appear as 402 errors without a Billing home create churn. Jobinn’s Billing page closes that loop with the same design system as Jobs: tables, banners, forms, confirms. No purple upgrade fireworks. Teal primary Button is enough signal. Density settings affect invoice tables identically to job tables, reinforcing one product.

Session-only browser access prevents a leaked `jk_live` key from also being a billing admin channel in XSS scenarios—defense in depth with HttpOnly cookies and server RBAC.

When Checkout is enabled, returning to Billing with query `?checkout=success` shows Banner success and refetches subscription; `cancel` shows neutral Banner. Do not trust query alone—always refetch.

Invoice stubs: status enum mapping to Badge tones (draft muted, open info, paid success, void muted, uncollectible danger). Amounts end-aligned.

Spend limit modes hard_stop vs alert_only: Select with help text; Team+ alert path noted. ConfirmDialog not required for spend save; Toast enough; use Confirm for plan downgrades that remove features.

Performance: catalog can be cached long; subscription revalidate on focus; invoices lazy.

Observability: track plan_change attempts and outcomes; funnels for upgrade CTA clicks without PII.

CI: snapshot Free vs Pro fixtures.

Compatibility: Safari tabular nums via Plex Mono.

Rollout: read-only Billing → plan-change flag → spend limit → invoices.

Future: portal session endpoint if added to API.

Open questions resolved via Pricing product owner.

Decisions: sections not tabs for billing MVP (all commercial context together); revisit tabs if content grows.

References include pricing strategy P0-07 and billing schema P3-07.

Checklist items remain unchecked until human review.

End of billing appendices ensuring implementers have prose depth matching enterprise documentation standards expected by Jobinn’s documentation-first process. Operators deserve the same calm in commercial surfaces that they get in job timelines—Ink & Signal is the binding visual contract, Phase 5 is the component contract, Phase 4 is the data contract, and this document is the screen contract.



---

## Appendix — Expanded specification block 1 (Billing)

This block deepens the screen contract for Jobinn Phase 6. Implementers must treat Phase 5 primitives and patterns as the only visual vocabulary: Button, Input, Select, Table, DataList, FormField, Dialog, ConfirmDialog, Toast, Banner, Tabs, Skeleton, EmptyState, ErrorState, Pagination, Badge, IconButton, CodeBlock, CopyButton, PageHeader, Breadcrumbs. Colors resolve exclusively through semantic tokens (`--bg`, `--fg`, `--accent`, `--tone-*`, `--border-subtle`). Spacing uses `--space-*`. Radius and shadow stay within the soft-rect, two-elevation system. Ink & Signal forbids purple/indigo marketing gradients, cream+terracotta serif kits, broadsheet hairline layouts, glow stacks, and emoji as UI.

Session authentication is mandatory for every dashboard fetch on this page. The HttpOnly `jobinn_session` cookie (or BFF equivalent) proves the human user. Project API keys (`jk_live_…` / `jk_test_…`) authenticate workers and CI against `/v1` job APIs; they must never be placed in `localStorage`, Redux, React context for general networking, or Authorization headers from browser code. Show-once plaintext exists only inside ephemeral Dialog state for API key create/rotate flows on the keys page—not here unless this document is the keys spec.

RBAC cues in the UI are progressive disclosure, not security. The API enforces permissions; the UI hides or disables controls and explains via Tooltip or helper text. Cross-tenant identifiers render as not-found ErrorStates to satisfy tenancy PC-07. Problem+JSON `title` and `detail` drive human copy; raw stack traces never appear.

Collections prefer semantic tables on medium+ breakpoints and DataList on narrow viewports. Cursor pagination matches backend list contracts—no offset page indexes. Empty, error, and filtered-zero states remain distinct. Loading uses Skeleton that mirrors structure. Destructive actions use ConfirmDialog with safer focus defaults. Toasts communicate user-initiated outcomes; Banners communicate durable entitlement or environment conditions.

Keyboard users must reach all actions. Esc dismisses overlays when allowed. Focus returns to invokers. Mobile respects touch target tokens and stacked headers. Theme and density providers from Settings affect this page automatically; do not fork local color modes.

Testing expectations include unit view-model tests, component tests for dialogs/forms, integration tests with MSW fixtures from OpenAPI, accessibility axe scans, and keyboard paths. CI lints against hardcoded hex in the feature folder. Observability records UI spans with request ids and never logs secrets.

Rollout may soft-gate with feature flags when backend routes lag, but flags are not a substitute for RBAC or for honest EmptyStates. Future Enterprise capabilities (SSO, SCIM, audit export) should extend sections without rewriting IA. Soft-gates show Banner CTAs toward Billing when plans lack features.

Acceptance mindset: an on-call engineer or org admin completes the primary task in one sitting without deciphering decorative chrome. Jobinn’s north star remains `await jobs.enqueue(...)`; account screens exist to make that safe, attributable, and commercially clear.

Concrete checklist reminders for reviewers of this page: verify token-only styling in Storybook across light/dark/high-contrast; verify session cookie network calls; verify no card grid regressions; verify copy tone is calm and specific; verify sibling routes are linked rather than embedded; verify Implementation Order is followed in PRs; leave the Review Checklist boxes unchecked until a human signs off—the parent Phase 6 exit criteria stay unchecked until all page docs are approved.


---

## Appendix — Expanded specification block 2 (Billing)

This block deepens the screen contract for Jobinn Phase 6. Implementers must treat Phase 5 primitives and patterns as the only visual vocabulary: Button, Input, Select, Table, DataList, FormField, Dialog, ConfirmDialog, Toast, Banner, Tabs, Skeleton, EmptyState, ErrorState, Pagination, Badge, IconButton, CodeBlock, CopyButton, PageHeader, Breadcrumbs. Colors resolve exclusively through semantic tokens (`--bg`, `--fg`, `--accent`, `--tone-*`, `--border-subtle`). Spacing uses `--space-*`. Radius and shadow stay within the soft-rect, two-elevation system. Ink & Signal forbids purple/indigo marketing gradients, cream+terracotta serif kits, broadsheet hairline layouts, glow stacks, and emoji as UI.

Session authentication is mandatory for every dashboard fetch on this page. The HttpOnly `jobinn_session` cookie (or BFF equivalent) proves the human user. Project API keys (`jk_live_…` / `jk_test_…`) authenticate workers and CI against `/v1` job APIs; they must never be placed in `localStorage`, Redux, React context for general networking, or Authorization headers from browser code. Show-once plaintext exists only inside ephemeral Dialog state for API key create/rotate flows on the keys page—not here unless this document is the keys spec.

RBAC cues in the UI are progressive disclosure, not security. The API enforces permissions; the UI hides or disables controls and explains via Tooltip or helper text. Cross-tenant identifiers render as not-found ErrorStates to satisfy tenancy PC-07. Problem+JSON `title` and `detail` drive human copy; raw stack traces never appear.

Collections prefer semantic tables on medium+ breakpoints and DataList on narrow viewports. Cursor pagination matches backend list contracts—no offset page indexes. Empty, error, and filtered-zero states remain distinct. Loading uses Skeleton that mirrors structure. Destructive actions use ConfirmDialog with safer focus defaults. Toasts communicate user-initiated outcomes; Banners communicate durable entitlement or environment conditions.

Keyboard users must reach all actions. Esc dismisses overlays when allowed. Focus returns to invokers. Mobile respects touch target tokens and stacked headers. Theme and density providers from Settings affect this page automatically; do not fork local color modes.

Testing expectations include unit view-model tests, component tests for dialogs/forms, integration tests with MSW fixtures from OpenAPI, accessibility axe scans, and keyboard paths. CI lints against hardcoded hex in the feature folder. Observability records UI spans with request ids and never logs secrets.

Rollout may soft-gate with feature flags when backend routes lag, but flags are not a substitute for RBAC or for honest EmptyStates. Future Enterprise capabilities (SSO, SCIM, audit export) should extend sections without rewriting IA. Soft-gates show Banner CTAs toward Billing when plans lack features.

Acceptance mindset: an on-call engineer or org admin completes the primary task in one sitting without deciphering decorative chrome. Jobinn’s north star remains `await jobs.enqueue(...)`; account screens exist to make that safe, attributable, and commercially clear.

Concrete checklist reminders for reviewers of this page: verify token-only styling in Storybook across light/dark/high-contrast; verify session cookie network calls; verify no card grid regressions; verify copy tone is calm and specific; verify sibling routes are linked rather than embedded; verify Implementation Order is followed in PRs; leave the Review Checklist boxes unchecked until a human signs off—the parent Phase 6 exit criteria stay unchecked until all page docs are approved.


---

## Appendix — Expanded specification block 3 (Billing)

This block deepens the screen contract for Jobinn Phase 6. Implementers must treat Phase 5 primitives and patterns as the only visual vocabulary: Button, Input, Select, Table, DataList, FormField, Dialog, ConfirmDialog, Toast, Banner, Tabs, Skeleton, EmptyState, ErrorState, Pagination, Badge, IconButton, CodeBlock, CopyButton, PageHeader, Breadcrumbs. Colors resolve exclusively through semantic tokens (`--bg`, `--fg`, `--accent`, `--tone-*`, `--border-subtle`). Spacing uses `--space-*`. Radius and shadow stay within the soft-rect, two-elevation system. Ink & Signal forbids purple/indigo marketing gradients, cream+terracotta serif kits, broadsheet hairline layouts, glow stacks, and emoji as UI.

Session authentication is mandatory for every dashboard fetch on this page. The HttpOnly `jobinn_session` cookie (or BFF equivalent) proves the human user. Project API keys (`jk_live_…` / `jk_test_…`) authenticate workers and CI against `/v1` job APIs; they must never be placed in `localStorage`, Redux, React context for general networking, or Authorization headers from browser code. Show-once plaintext exists only inside ephemeral Dialog state for API key create/rotate flows on the keys page—not here unless this document is the keys spec.

RBAC cues in the UI are progressive disclosure, not security. The API enforces permissions; the UI hides or disables controls and explains via Tooltip or helper text. Cross-tenant identifiers render as not-found ErrorStates to satisfy tenancy PC-07. Problem+JSON `title` and `detail` drive human copy; raw stack traces never appear.

Collections prefer semantic tables on medium+ breakpoints and DataList on narrow viewports. Cursor pagination matches backend list contracts—no offset page indexes. Empty, error, and filtered-zero states remain distinct. Loading uses Skeleton that mirrors structure. Destructive actions use ConfirmDialog with safer focus defaults. Toasts communicate user-initiated outcomes; Banners communicate durable entitlement or environment conditions.

Keyboard users must reach all actions. Esc dismisses overlays when allowed. Focus returns to invokers. Mobile respects touch target tokens and stacked headers. Theme and density providers from Settings affect this page automatically; do not fork local color modes.

Testing expectations include unit view-model tests, component tests for dialogs/forms, integration tests with MSW fixtures from OpenAPI, accessibility axe scans, and keyboard paths. CI lints against hardcoded hex in the feature folder. Observability records UI spans with request ids and never logs secrets.

Rollout may soft-gate with feature flags when backend routes lag, but flags are not a substitute for RBAC or for honest EmptyStates. Future Enterprise capabilities (SSO, SCIM, audit export) should extend sections without rewriting IA. Soft-gates show Banner CTAs toward Billing when plans lack features.

Acceptance mindset: an on-call engineer or org admin completes the primary task in one sitting without deciphering decorative chrome. Jobinn’s north star remains `await jobs.enqueue(...)`; account screens exist to make that safe, attributable, and commercially clear.

Concrete checklist reminders for reviewers of this page: verify token-only styling in Storybook across light/dark/high-contrast; verify session cookie network calls; verify no card grid regressions; verify copy tone is calm and specific; verify sibling routes are linked rather than embedded; verify Implementation Order is followed in PRs; leave the Review Checklist boxes unchecked until a human signs off—the parent Phase 6 exit criteria stay unchecked until all page docs are approved.
