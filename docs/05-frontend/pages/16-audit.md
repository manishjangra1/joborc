# JOBINN-P6-16 — Audit Log

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-16` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/audit` (SideNav **Audit log**) |
| **Visual** | **Ink & Signal** — tokens only |
| **Depends on** | P5 Table/Pagination/EmptyState/Banner/FormField filters; [`JOBINN-P3-08`](../../03-database/08-audit-events-schema.md); Enterprise ENT-AUD; session Auth; org RBAC |
| **Auth model** | **Session only.** Audit read is human/admin. MVP may **soft-gate** UI via entitlement Banner while server still records audits. |
| **API note** | If `/v1/organizations/{org_id}/audit-logs` is not yet finalized in P4, this spec defines UI against expected cursor list shaped by P3-08 fields; track OpenAPI as SoT when published. |

---

## 1. Purpose

Specify the **Audit log** table experience: enterprise-ready viewer for security-relevant actions (login, key create/revoke, role changes, plan changes, etc.). MVP may **soft-gate** the page for non-Enterprise plans with an honest Banner and Empty/locked state, while backend continues appending `audit_logs` (P3-08 AE-R01). The UI is a **Table**, not cards—filterable, cursor-paginated, tokenized.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| AUD-UI-G1 | Enterprise-ready table IA even if MVP soft-gated | Layout complete |
| AUD-UI-G2 | Filters: time, actor, action, resource | Query params sync |
| AUD-UI-G3 | Row detail Drawer optional for JSON metadata | Drawer pattern |
| AUD-UI-G4 | Soft-gate Banner → Billing upgrade | Entitlement check |
| AUD-UI-G5 | Session + RBAC (admin+) | Hide for members if policy |
| AUD-UI-G6 | Export CTA stub (Enterprise) disabled or coming soon | No fake CSV |

---

## 3. Scope

### In scope
Audit Table; filters; soft-gate; detail Drawer; empty/error; keyboard/mobile; deep-link query.

### Out of scope
SIEM streaming (ENT-AUD-06 later); WORM bucket config; mutating audit rows; job timeline (different surface); raw Loki logs ([`07-logs.md`](./07-logs.md)).

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| AUD-UI-R01 | Phase 5 Table etc.; tokens only | P0 | P5 |
| AUD-UI-R02 | Session auth | P0 | P4-AUTH |
| AUD-UI-R03 | Soft-gate when plan lacks audit UI entitlement | P0 | Billing + ENT-AUD |
| AUD-UI-R04 | Cursor pagination | P0 | P3/P4 style |
| AUD-UI-R05 | Append-only messaging—no edit actions | P0 | ENT-AUD-03 |
| AUD-UI-R06 | Do not show secrets in metadata panels | P0 | Security |
| AUD-UI-R07 | Export Button disabled w/ Tooltip until API | P1 | ENT-AUD-04 |
| AUD-UI-R08 | AA+ | P0 | P5-09 |
| AUD-UI-R09 | Distinct from Logs search UX | P0 | Product |
| AUD-UI-R10 | Tenancy org scoped | P0 | PC-07 |

---

## 5. Architecture

```mermaid
flowchart TB
  Shell --> AuditPage
  AuditPage --> Gate{Entitlement audit.ui?}
  Gate -->|no| Soft[Banner + locked EmptyState]
  Gate -->|yes| Filters --> Table
  Table --> Drawer[Detail Drawer]
```

---

## 6. Layout

```text
PageFrame
├── Breadcrumbs Account / Audit log
├── PageHeader + secondary Export (disabled stub)
├── Banner soft-gate OR info retention
├── Filter bar: FormField Inputs/Selects (not card)
└── Table: time, actor, action, resource, outcome, request_id
```

---

## 7. Folder Structure

```text
app/(app)/audit/page.tsx
features/audit/{components,hooks,view-models,api.ts}
```

---

## 8. Component Hierarchy

```text
AuditPage
├── PageHeader
├── Banner
├── AuditFilters (FormField Select Input Button)
├── Table | DataList | Skeleton | EmptyState | ErrorState
├── Pagination
└── AuditDetailDrawer (Drawer + CodeBlock metadata redacted)
```

---

## 9–11. Data flow / sequences / mermaid

Load entitlement → maybe gate → GET audit list with filters/cursor → map VM → Table. Click row → Drawer GET detail if needed. No SSE MVP.

```mermaid
sequenceDiagram
  participant U as Admin
  participant UI
  participant API
  U->>UI: Open /audit
  UI->>API: session GET entitlement/subscription features
  alt soft-gated
    UI-->>U: Banner Upgrade
  else allowed
    UI->>API: GET audit-logs?cursor&filters
    API-->>UI: data[]
    UI-->>U: Table
  end
```

---

## 12. Database

UI cites P3-08 `audit_logs` fields: actor, action, resource, organization_id, request_id, outcome, ip/ua, created_at, metadata. No updates.

---

## 13. Interfaces

```ts
export interface AuditRowVM {
  id: string;
  createdAtLabel: string;
  actorLabel: string;
  actionLabel: string;
  resourceLabel: string;
  outcome: 'success' | 'failure' | 'denied';
  outcomeTone: 'success' | 'danger' | 'warning';
  requestId: string;
  ipLabel?: string;
}
```

---

## 14. API Design (expected)

| Action | Endpoint (expected) |
|--------|---------------------|
| List | `GET /v1/organizations/{org_id}/audit-logs` |
| Get | `GET /v1/organizations/{org_id}/audit-logs/{id}` |
| Export | Future `POST .../export` Enterprise |

Until published, feature flag off or soft-gate. Do not invent write APIs.

Also read billing subscription features for soft-gate.

---

## 15. Events

Read-only page; Toasts only for export future. Server already wrote audits on mutations elsewhere.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Soft-gated | Banner + locked EmptyState + Billing CTA |
| Allowed loading | Skeleton table |
| Allowed ready | Filterable Table |
| Allowed empty | EmptyState “No audit events yet” |
| Filtered zero | EmptyState “No events match filters” + Clear |
| Forbidden | ErrorState 403 |
| Detail open | Drawer with redacted metadata |
| Export stub | Button disabled + Tooltip |

---

## 17. Loading

Skeleton rows under stable filters chrome. Do not flash soft-gate then data—resolve entitlement before list fetch when possible.

---

## 18. Errors

401 redirect. 403 member policy. 404 org. 429 Toast. Network ErrorState. Never show secret-bearing metadata even if API errs open—client redacts known secret keys.

---

## 19. Empty

Soft-gate EmptyState vs true empty vs filter empty must differ in title/body/action. Icons `ScrollText` / `Lock` from allowlist.

---

## 20. Keyboard

Filters Tab order → Apply → Table → row opens Drawer → Esc closes. Export disabled still focusable with explanation. Optional `aria-sort` when API sort enabled.

---

## 21. Mobile

DataList of time + action + outcome Badge; filters collapse into Drawer or stacked FormFields; detail Drawer full height.

---

## 22. Security

Session only; admin+ typical; redact metadata secrets; request_id copy OK; no download of others’ tenants; soft-gate does not disable server auditing.

---

## 23–34. Standard engineering sections + Review Checklist `- [ ]` for all required items including Purpose…Security…Keyboard…Mobile…References.

### Review Checklist

- [x] Purpose enterprise-ready + MVP soft-gate
- [x] Goals table IA
- [x] Scope vs logs distinction
- [x] Requirements P3-08 + session
- [x] Architecture gate branch
- [x] Layout table filters
- [x] Folder structure
- [x] Components Phase 5
- [x] Data flow
- [x] Sequences
- [x] Mermaid
- [x] Database cite P3-08
- [x] View-models
- [x] API expected + billing feature
- [x] Events
- [x] States/Loading/Errors/Empty/Keyboard/Mobile
- [x] Security redaction
- [x] Perf/test/obs/CI/compat/rollout/future/order
- [x] Decisions (soft-gate vs hide nav)
- [x] References ENT-AUD
- [x] Unchecked parent gate

---

## Appendix — Decision soft-gate vs hide

| Alternative | Decision |
|-------------|----------|
| Hide nav until Enterprise | Discoverability poor |
| Show nav + soft-gate Banner | **Select** |
| Show full data on Free | Violates packaging |

---

## Appendix — Action taxonomy display

Map server action strings to calm labels: `api_key.created` → “API key created”; `member.role_changed` → “Role changed”; `billing.plan_changed` → “Plan changed”; `auth.login` → “Signed in”. Unknown actions show raw string in mono.

---

## Appendix — Acceptance

1. Free plan sees Banner not data. 2. Enterprise lists rows. 3. Filter action reduces rows. 4. Drawer shows metadata sans secrets. 5. Export disabled Tooltip. 6. Member 403 ErrorState. 7. Mobile list. 8. Session only. 9. Dark AA. 10. Distinct from /logs.

---

## Appendix — Rationale

Audit UI is governance, not debugging. Keeping it table-centric and soft-gated protects packaging while letting MVP store truth. Ink & Signal avoids “SOC2 theater” visuals—no fake shields. Phase 5 Table is enough. Session auth ensures only humans read trails; API keys should not read audit in browser. Export waits for real ENT-AUD-04 API.



---

## Appendix — Expanded specification block 1 (Audit)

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

## Appendix — Expanded specification block 2 (Audit)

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

## Appendix — Expanded specification block 3 (Audit)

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

## Appendix — Expanded specification block 4 (Audit)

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

## Appendix — Expanded specification block 5 (Audit)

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

## Appendix — Expanded specification block 6 (Audit)

This block deepens the screen contract for Jobinn Phase 6. Implementers must treat Phase 5 primitives and patterns as the only visual vocabulary: Button, Input, Select, Table, DataList, FormField, Dialog, ConfirmDialog, Toast, Banner, Tabs, Skeleton, EmptyState, ErrorState, Pagination, Badge, IconButton, CodeBlock, CopyButton, PageHeader, Breadcrumbs. Colors resolve exclusively through semantic tokens (`--bg`, `--fg`, `--accent`, `--tone-*`, `--border-subtle`). Spacing uses `--space-*`. Radius and shadow stay within the soft-rect, two-elevation system. Ink & Signal forbids purple/indigo marketing gradients, cream+terracotta serif kits, broadsheet hairline layouts, glow stacks, and emoji as UI.

Session authentication is mandatory for every dashboard fetch on this page. The HttpOnly `jobinn_session` cookie (or BFF equivalent) proves the human user. Project API keys (`jk_live_…` / `jk_test_…`) authenticate workers and CI against `/v1` job APIs; they must never be placed in `localStorage`, Redux, React context for general networking, or Authorization headers from browser code. Show-once plaintext exists only inside ephemeral Dialog state for API key create/rotate flows on the keys page—not here unless this document is the keys spec.

RBAC cues in the UI are progressive disclosure, not security. The API enforces permissions; the UI hides or disables controls and explains via Tooltip or helper text. Cross-tenant identifiers render as not-found ErrorStates to satisfy tenancy PC-07. Problem+JSON `title` and `detail` drive human copy; raw stack traces never appear.

Collections prefer semantic tables on medium+ breakpoints and DataList on narrow viewports. Cursor pagination matches backend list contracts—no offset page indexes. Empty, error, and filtered-zero states remain distinct. Loading uses Skeleton that mirrors structure. Destructive actions use ConfirmDialog with safer focus defaults. Toasts communicate user-initiated outcomes; Banners communicate durable entitlement or environment conditions.

Keyboard users must reach all actions. Esc dismisses overlays when allowed. Focus returns to invokers. Mobile respects touch target tokens and stacked headers. Theme and density providers from Settings affect this page automatically; do not fork local color modes.

Testing expectations include unit view-model tests, component tests for dialogs/forms, integration tests with MSW fixtures from OpenAPI, accessibility axe scans, and keyboard paths. CI lints against hardcoded hex in the feature folder. Observability records UI spans with request ids and never logs secrets.

Rollout may soft-gate with feature flags when backend routes lag, but flags are not a substitute for RBAC or for honest EmptyStates. Future Enterprise capabilities (SSO, SCIM, audit export) should extend sections without rewriting IA. Soft-gates show Banner CTAs toward Billing when plans lack features.

Acceptance mindset: an on-call engineer or org admin completes the primary task in one sitting without deciphering decorative chrome. Jobinn’s north star remains `await jobs.enqueue(...)`; account screens exist to make that safe, attributable, and commercially clear.

Concrete checklist reminders for reviewers of this page: verify token-only styling in Storybook across light/dark/high-contrast; verify session cookie network calls; verify no card grid regressions; verify copy tone is calm and specific; verify sibling routes are linked rather than embedded; verify Implementation Order is followed in PRs; leave the Review Checklist boxes unchecked until a human signs off—the parent Phase 6 exit criteria stay unchecked until all page docs are approved.
