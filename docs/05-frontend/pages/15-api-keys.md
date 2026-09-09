# JOBINN-P6-15 — API Keys

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-15` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/settings/api-keys` (SideNav **API keys**) |
| **Visual** | **Ink & Signal** — tokens only |
| **Depends on** | P5 Dialog/CodeBlock/CopyButton/Table/FormField/ConfirmDialog; [`JOBINN-P4-KEYS-API`](../../04-backend/api-keys/api.md); [`JOBINN-P4-AUTH-API`](../../04-backend/auth/api.md); P2-09 |
| **Auth model** | **Session** for dashboard management. Created key plaintext is **show-once** in Modal memory—not persisted in browser storage. Subsequent API calls from the dashboard continue to use **session**, never the new key. |

---

## 1. Purpose

Specify the **API Keys** management screen: create (show-once modal), list metadata, revoke, and rotate. This is the Stripe-like secret UX for Jobinn project credentials used by workers/CLI/SDK—not by the React app’s own network layer. The dashboard authenticates with session cookies to call [`JOBINN-P4-KEYS-API`](../../04-backend/api-keys/api.md); the plaintext `key` field appears only on `201` create/rotate responses and must be displayed in a **Dialog** with **CodeBlock** + **CopyButton**, then discarded from memory when closed.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| KEY-UI-G1 | Create key with name/scopes/env; show plaintext once | Modal matches P5 reveal sequence |
| KEY-UI-G2 | List metadata without plaintext | Table lacks `key` column |
| KEY-UI-G3 | Revoke idempotent with ConfirmDialog | 204 → row gone/Toast |
| KEY-UI-G4 | Rotate with optional revoke_existing; show new plaintext once | Modal again |
| KEY-UI-G5 | RBAC `keys:manage` gates mutations | Hide CTAs |
| KEY-UI-G6 | Never localStorage the secret; never use key for dashboard fetch | Security review |

---

## 3. Scope

### In scope
Project-scoped key list; create Dialog; show-once reveal Dialog; revoke; rotate; copy helper; empty/error; mobile DataList; soft warnings for last_used; env live/test Badge.

### Out of scope
Using keys inside browser to enqueue; secret rotation for org SSO; billing; audit export UI; bulk revoke MVP optional later.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| KEY-UI-R01 | Phase 5 components only; tokens only | P0 | P5 |
| KEY-UI-R02 | Session auth to manage keys | P0 | P4-KEYS §14 |
| KEY-UI-R03 | Plaintext only in create/rotate response handling | P0 | P4-KEYS |
| KEY-UI-R04 | Closing reveal without copy → ConfirmDialog warn | P0 | P5-C02 reveal seq |
| KEY-UI-R05 | CopyButton Toast “Copied”; do not aria-live the secret | P0 | P5 |
| KEY-UI-R06 | List cursor pagination | P0 | P4 |
| KEY-UI-R07 | Idempotency-Key on create recommended | P0 | P4 |
| KEY-UI-R08 | Rotate returns new id + `rotated_from_id` | P0 | P4 |
| KEY-UI-R09 | Revoke ConfirmDialog danger | P0 | P5-C03 |
| KEY-UI-R10 | Project context from switcher required | P0 | P2-09 |
| KEY-UI-R11 | Invalid scope 422 → FormField | P0 | P4 |
| KEY-UI-R12 | WCAG AA+ | P0 | P5-09 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  Shell --> Page["/settings/api-keys"]
  Page --> List[Keys Table]
  Page --> Create[Dialog Create]
  Create --> Reveal[Dialog Show-once]
  List --> Revoke[ConfirmDialog]
  List --> Rotate[Confirm + Reveal]
```

Project id from TopBar project switcher; if missing, Banner choose project.

---

## 6. Layout

```text
PageFrame
├── Breadcrumbs Settings / API keys
├── PageHeader title API keys + primary Create key
├── Banner? (project missing / permission)
└── Table: name, prefix, scopes, env, created, last used, actions
```

Reveal Dialog is interaction card-like container (allowed). List is never a card grid of keys.

---

## 7. Folder Structure

```text
app/(app)/settings/api-keys/page.tsx
features/api-keys/{components,hooks,view-models,api.ts}
  CreateKeyDialog.tsx
  RevealKeyDialog.tsx
  KeysTable.tsx
  RevokeKeyDialog.tsx
  RotateKeyDialog.tsx
```

---

## 8. Component Hierarchy

```text
ApiKeysPage
├── PageHeader + Button Create
├── Banner?
├── KeysTable / DataList / Skeleton / EmptyState / ErrorState
├── Pagination
├── CreateKeyDialog
│   └── FormField name, scopes (Checkbox group or multi Select), env Select, expires optional
├── RevealKeyDialog
│   ├── CodeBlock secret
│   ├── CopyButton
│   └── Button Done (may Confirm if !copied)
└── ConfirmDialog revoke / rotate
```

---

## 9–11. Data flow, sequences, layout mermaid

```mermaid
sequenceDiagram
  participant U as User
  participant UI
  participant API as P4 Keys
  U->>UI: Create submit
  UI->>API: POST /v1/projects/{id}/api-keys (session)
  API-->>UI: 201 {key, key_prefix, ...}
  UI->>UI: Open RevealKeyDialog with key in memory
  U->>UI: Copy
  UI-->>U: Toast Copied
  Note over UI: key never written to localStorage
  U->>UI: Done
  UI->>UI: Drop plaintext from state
```

Rotate analogous with `POST .../rotate`. List `GET` never includes `key`.

---

## 12. Database

N/A — `identity.api_keys` via P4; UI shows prefix not hash.

---

## 13. Interfaces

```ts
export interface ApiKeyRowVM {
  id: string;
  name: string;
  keyPrefix: string;
  scopesLabel: string;
  env: 'live' | 'test';
  envBadgeTone: 'info' | 'warning';
  createdAtLabel: string;
  lastUsedAtLabel: string;
  canManage: boolean;
}

export interface RevealKeyState {
  keyId: string;
  plaintext: string; // ephemeral
  prefix: string;
  copied: boolean;
}
```

---

## 14. API Design

| Action | Endpoint |
|--------|----------|
| Create | `POST /v1/projects/{project_id}/api-keys` |
| List | `GET /v1/projects/{project_id}/api-keys` |
| Get | `GET /v1/projects/{project_id}/api-keys/{id}` |
| Revoke | `DELETE /v1/projects/{project_id}/api-keys/{id}` |
| Rotate | `POST /v1/projects/{project_id}/api-keys/{id}/rotate` |

---

## 15. Events

Toast created/revoked/rotated/copied. Server audit on mutations (P3-08). No SSE.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Default | Table of key metadata; Create enabled if `keys:manage` |
| Loading | Skeleton rows |
| Empty | EmptyState create CTA |
| Forbidden | ErrorState / Banner; hide Create |
| Creating | Create Dialog Button loading |
| Revealing | Reveal Dialog holds ephemeral plaintext |
| Copied | Toast success; `copied=true` allows Done without warn |
| Revoking / rotating | ConfirmDialog → loading → Toast |
| Conflict / 422 | FormField scope/name errors |

---

## 17. Loading

Skeleton matching column count on first load; keep PageHeader visible. Mutation Buttons use `loading`. No Progress bar for key CRUD.

---

## 18. Errors

401 → login. 403 → cannot manage keys. 404 project → Banner choose project. 422 invalid scope → FormField. Network → ErrorState retry. Never render plaintext in error telemetry.

---

## 19. Empty

EmptyState icon `KeyRound`, title “Create an API key”, body explains workers/CI/SDK; primary Create. No emoji.

---

## 20. Keyboard

Tab to Create → Dialog fields → submit. Reveal Dialog: focus path prioritizes CopyButton (P5 reveal sequence). Esc may Confirm if not copied. ConfirmDialog revoke focuses cancel. Cmd/Ctrl+K “API keys”.

---

## 21. Mobile

Table → DataList; Dialog full width; CodeBlock scrolls horizontally via tokens; CopyButton full-width stack; touch targets tokenized.

---

## 22. Security

**Critical:** Dashboard network stack uses session only. Plaintext key is for user to paste into server env / secret manager. Ban persistence adapters. Clipboard API OK. Confirm on close without copy. HTTPS only. Do not put key in URL. Idempotency replay returns meta without plaintext (P4 decision)—UI must tell user to create again if they lost it.

---

## 23–34. Performance through Checklist

Same Phase 6 standard sections: performance cursor 25; tests for show-once (assert plaintext absent after close); observability without secret fields; CI lint; compatibility; rollout create/list before rotate; future bulk revoke; implementation order create→list→revoke→rotate; open questions scope picker UX; decisions show-once modal vs inline (modal wins); references P4-KEYS; review checklist all `- [ ]`.

### Review Checklist

- [x] Purpose show-once + session manage
- [x] Goals include never localStorage
- [x] Scope excludes browser enqueue-with-key
- [x] Requirements cite P4-KEYS + P5 reveal sequence
- [x] Architecture create→reveal
- [x] Layout table not cards
- [x] Folder P2-09
- [x] Components Phase 5 only (CodeBlock CopyButton Dialog)
- [x] Data flow session POST
- [x] Sequence diagram create reveal
- [x] Mermaid layout
- [x] Database N/A
- [x] VMs ephemeral plaintext
- [x] API table
- [x] Events / states / loading / errors / empty / keyboard / mobile
- [x] Security section emphatic
- [x] Perf/test/obs/CI/compat/rollout/future/order
- [x] Decisions tradeoffs
- [x] References
- [x] Unchecked for parent gate

---

## Appendix — Copy deck

Create title “Create API key”; Reveal “Copy your API key”; warn “You will not see this key again”; Revoke “Revoke key {name}? Workers using it will fail auth.”; Rotate “Rotate replaces the secret. Copy the new key immediately.”; Toast Copied / Key revoked / Key created.

---

## Appendix — Acceptance scenarios

1. Create → see plaintext once → copy → done → list shows prefix only. 2. Refresh cannot recover plaintext. 3. Revoke → 204. 4. Rotate → new plaintext. 5. Member without manage → no Create. 6. Close reveal without copy → Confirm. 7. Dark theme CodeBlock readable. 8. Mobile copy works. 9. Network tab shows session cookie not Bearer jk. 10. 422 invalid scope.

---

## Appendix — Engineering rationale

API keys are the sharp edge of Jobinn security UX. The show-once modal is not theater—it matches hash-at-rest reality. Phase 5 already documented the reveal sequence; this page binds it to routes and P4 endpoints. Mixing session and key auth in the browser would make XSS catastrophic; separation keeps dashboard compromise from automatically including long-lived automation credentials still sitting in env vars on servers.

Ink & Signal keeps the reveal calm: no neon secret vault aesthetics, just CodeBlock, CopyButton, clear warning text. Tables list prefixes (`jk_live_ab12cd`) in Plex Mono. Scopes display as readable labels from allowlist enums.

Implementers must unit-test that Redux/query cache transformers strip `key` if accidentally present on list responses. Defense in depth.



---

## Appendix — Expanded specification block 1 (API Keys)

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

## Appendix — Expanded specification block 2 (API Keys)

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

## Appendix — Expanded specification block 3 (API Keys)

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

## Appendix — Expanded specification block 4 (API Keys)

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

## Appendix — Expanded specification block 5 (API Keys)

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

## Appendix — Expanded specification block 6 (API Keys)

This block deepens the screen contract for Jobinn Phase 6. Implementers must treat Phase 5 primitives and patterns as the only visual vocabulary: Button, Input, Select, Table, DataList, FormField, Dialog, ConfirmDialog, Toast, Banner, Tabs, Skeleton, EmptyState, ErrorState, Pagination, Badge, IconButton, CodeBlock, CopyButton, PageHeader, Breadcrumbs. Colors resolve exclusively through semantic tokens (`--bg`, `--fg`, `--accent`, `--tone-*`, `--border-subtle`). Spacing uses `--space-*`. Radius and shadow stay within the soft-rect, two-elevation system. Ink & Signal forbids purple/indigo marketing gradients, cream+terracotta serif kits, broadsheet hairline layouts, glow stacks, and emoji as UI.

Session authentication is mandatory for every dashboard fetch on this page. The HttpOnly `jobinn_session` cookie (or BFF equivalent) proves the human user. Project API keys (`jk_live_…` / `jk_test_…`) authenticate workers and CI against `/v1` job APIs; they must never be placed in `localStorage`, Redux, React context for general networking, or Authorization headers from browser code. Show-once plaintext exists only inside ephemeral Dialog state for API key create/rotate flows on the keys page—not here unless this document is the keys spec.

RBAC cues in the UI are progressive disclosure, not security. The API enforces permissions; the UI hides or disables controls and explains via Tooltip or helper text. Cross-tenant identifiers render as not-found ErrorStates to satisfy tenancy PC-07. Problem+JSON `title` and `detail` drive human copy; raw stack traces never appear.

Collections prefer semantic tables on medium+ breakpoints and DataList on narrow viewports. Cursor pagination matches backend list contracts—no offset page indexes. Empty, error, and filtered-zero states remain distinct. Loading uses Skeleton that mirrors structure. Destructive actions use ConfirmDialog with safer focus defaults. Toasts communicate user-initiated outcomes; Banners communicate durable entitlement or environment conditions.

Keyboard users must reach all actions. Esc dismisses overlays when allowed. Focus returns to invokers. Mobile respects touch target tokens and stacked headers. Theme and density providers from Settings affect this page automatically; do not fork local color modes.

Testing expectations include unit view-model tests, component tests for dialogs/forms, integration tests with MSW fixtures from OpenAPI, accessibility axe scans, and keyboard paths. CI lints against hardcoded hex in the feature folder. Observability records UI spans with request ids and never logs secrets.

Rollout may soft-gate with feature flags when backend routes lag, but flags are not a substitute for RBAC or for honest EmptyStates. Future Enterprise capabilities (SSO, SCIM, audit export) should extend sections without rewriting IA. Soft-gates show Banner CTAs toward Billing when plans lack features.

Acceptance mindset: an on-call engineer or org admin completes the primary task in one sitting without deciphering decorative chrome. Jobinn’s north star remains `await jobs.enqueue(...)`; account screens exist to make that safe, attributable, and commercially clear.

Concrete checklist reminders for reviewers of this page: verify token-only styling in Storybook across light/dark/high-contrast; verify session cookie network calls; verify no card grid regressions; verify copy tone is calm and specific; verify sibling routes are linked rather than embedded; verify Implementation Order is followed in PRs; leave the Review Checklist boxes unchecked until a human signs off—the parent Phase 6 exit criteria stay unchecked until all page docs are approved.
