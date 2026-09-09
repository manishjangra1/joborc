# P6-12 — Organizations

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-12` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/organizations` (list + create); `/organizations/[orgId]` (detail: members, projects, invitations) |
| **Visual** | **Ink & Signal** — cool ink/slate + electric teal; tokens only; no hardcoded colors |
| **Depends on** | Phase 5 `@jobinn/ui` ([`../components/01-primitives.md`](../components/01-primitives.md)–[`03-navigation-feedback.md`](../components/03-navigation-feedback.md), [`../design-system/`](../design-system/)), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md), [`JOBINN-P4-ORGS-API`](../../04-backend/organizations/api.md), [`JOBINN-P4-AUTH-API`](../../04-backend/auth/api.md), [`JOBINN-P3-03`](../../03-database/03-identity-organizations-schema.md) |
| **Auth model** | **Session cookie only** for dashboard (`jobinn_session` HttpOnly). **Never** store or send project API keys from the browser. |

---

## 1. Purpose

Specify the **Organizations** account surfaces so an engineer can implement membership, projects, and invitations without inventing layout, RBAC UX, or API shapes. Jobinn’s north star remains `await jobs.enqueue(...)`; organizations are the **tenancy and collaboration boundary** that makes enqueue safe across teams.

This screen family answers: Which org am I in? Who belongs? Which projects exist? How do I invite safely? It composes **Phase 5 components only**, follows **Ink & Signal**, and consumes **session-authenticated** Organizations APIs from Phase 4. Cards are allowed only as **interaction containers** (create/invite forms, confirm bodies)—collections use **Table** / **DataList**, never card grids.

**Documentation only.** No React page implementations in this phase.

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| ORG-UI-G1 | Operators can create/list/switch context for orgs without leaving the shell | Org switcher + `/organizations` parity |
| ORG-UI-G2 | Members, roles, and invitations are operable with clear RBAC affordances | Role Select + invite Modal + Table |
| ORG-UI-G3 | Projects list supports ≥1-project invariant messaging | Last-project delete blocked with Problem+JSON copy |
| ORG-UI-G4 | Zero secret leakage (invite tokens not shown in list; session-only browser auth) | No API key usage; no invite `token_hash` |
| ORG-UI-G5 | Feel target: Stripe team settings calm + GitHub member tables | Review against anti-patterns |
| ORG-UI-G6 | Density + theme respect from Settings / shell providers | Comfortable/compact; light/dark/HC |

---

## 3. Scope

### 3.1 In scope

- Org list for current user (`GET /v1/organizations`).
- Create org (`POST /v1/organizations`) with name + slug FormFields.
- Org detail: overview (name/slug patch), members Table, projects Table, pending invitations Table.
- Invite create/revoke; accept flow deep-link handling when session present.
- Role change, remove member, transfer ownership (owner-only) via ConfirmDialog.
- Soft-delete org (owner) with strong confirmation copy.
- Empty, loading, error, forbidden, and mobile DataList adaptations.
- SideNav item under account cluster (label **Organizations**); CommandPalette-lite entry.

### 3.2 Out of scope

- SCIM / SSO IdP configuration (Enterprise — cite product; stub Banner only if route reserved).
- Billing plan changes (see [`14-billing.md`](./14-billing.md)).
- API key management (see [`15-api-keys.md`](./15-api-keys.md)).
- Audit log viewer (see [`16-audit.md`](./16-audit.md)).
- Marketing org onboarding wizards beyond create Modal.
- Direct Postgres access or Redis; all data via `/v1` through BFF/session.

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| ORG-UI-R01 | Compose only `@jobinn/ui` primitives/patterns/nav from Phase 5 | P0 | P5-C00 |
| ORG-UI-R02 | All color/spacing/radius/shadow via tokens; no hex/rgb in page CSS | P0 | P5-01/03 |
| ORG-UI-R03 | Session cookie auth; never attach `Authorization: Bearer jk_…` from browser | P0 | P4-AUTH, P4-KEYS |
| ORG-UI-R04 | Lists use cursor Pagination; no invented page numbers | P0 | P5-C02, P4-ORGS |
| ORG-UI-R05 | Members/projects/invitations are Tables (md+) / DataLists (narrow) | P0 | P5-10, P5-08 |
| ORG-UI-R06 | Destructive actions use ConfirmDialog; primary danger Button | P0 | P5-C03 |
| ORG-UI-R07 | Cross-tenant or missing org → treat as 404 Empty/ErrorState (no leak) | P0 | P4-ORGS PC-07 |
| ORG-UI-R08 | Slug validation UX matches API CHECK; inline FormField errors | P0 | P4-ORGS, P5 FormField |
| ORG-UI-R09 | Invite list never shows raw invite token | P0 | P4-ORGS |
| ORG-UI-R10 | Last active project delete surfaces `JOBINN-ORG-LAST-PROJECT` | P0 | P4-ORGS |
| ORG-UI-R11 | RBAC: hide/disable mutations user cannot perform; still announce why | P0 | P4-ORGS, a11y |
| ORG-UI-R12 | Idempotency-Key on org create and invite create | P0 | P1-09 / P4 |
| ORG-UI-R13 | Live outcomes via Toast; durable entitlement/env via Banner | P0 | P5-C02 |
| ORG-UI-R14 | WCAG 2.2 AA+ keyboard, focus, labels | P0 | P5-09 |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  subgraph Shell["AppShell — P5-10"]
    Top[TopBar + Org/Project switcher]
    Nav[SideNav]
    Main[Main#main]
  end
  Main --> List["/organizations — OrgListPage"]
  Main --> Detail["/organizations/[orgId] — OrgDetailPage"]
  Detail --> Tabs[Tabs: Overview | Members | Projects | Invitations]
  List --> CreateModal[Dialog: Create organization]
  Detail --> InviteModal[Dialog: Invite member]
  Detail --> Confirm[ConfirmDialog: remove / transfer / delete]
```

**IA decisions**

| Concern | Decision |
|---------|----------|
| List vs detail | Separate routes so deep-links and breadcrumbs work |
| Detail sections | **Tabs** (P5 Tabs) — one job per tab; avoid mega-scroll of four tables |
| Org switcher | TopBar slot remains canonical for day-to-day context; this page is admin IA |
| Settings adjacency | Settings is user prefs; Organizations is tenancy — keep separate routes |

---

## 6. Layout

### 6.1 Org list (`/organizations`)

```text
PageFrame
├── Breadcrumbs: Account / Organizations
├── PageHeader
│   ├── title: Organizations
│   ├── description: Manage workspaces you belong to
│   └── actions: primary Button “Create organization”
├── optional Banner (read-only / entitlement)
└── content
    ├── md+: Table (name, slug, role, created, actions)
    └── <md: DataList
```

**Spacing:** `--space-page-*`, `--space-section`, table cell tokens. Background `--bg`; no decorative gradient panels. Accent only on primary Button / focus rings (`--accent`).

### 6.2 Org detail

```text
PageFrame
├── Breadcrumbs: Organizations / {org.name}
├── PageHeader
│   ├── title: {org.name}
│   ├── description: slug + your role Badge
│   └── actions: overflow IconButtons (settings patch, danger delete if owner)
├── Tabs
│   ├── Overview — FormField stack (name, slug) + Save
│   ├── Members — Table + role Select + remove
│   ├── Projects — Table + Create project Dialog
│   └── Invitations — Table + Invite Dialog
└── OverlayPortal: Dialogs / ConfirmDialog / ToastRegion (shell)
```

**Anti-patterns:** Metric pill strips in PageHeader; card grid of orgs; purple/glow CTAs; embedding billing widgets here.

---

## 7. Folder Structure

Per `JOBINN-P2-09` + Phase 1 App Router:

```text
apps/dashboard/src/
├── app/(app)/organizations/
│   ├── page.tsx                 # list composition only
│   └── [orgId]/page.tsx         # detail composition only
└── features/organizations/
    ├── components/
    │   ├── OrgListTable.tsx
    │   ├── OrgMembersTable.tsx
    │   ├── OrgProjectsTable.tsx
    │   ├── OrgInvitationsTable.tsx
    │   ├── CreateOrgDialog.tsx
    │   ├── InviteMemberDialog.tsx
    │   └── TransferOwnershipDialog.tsx
    ├── hooks/
    │   ├── useOrganizationsQuery.ts
    │   ├── useOrgDetailQuery.ts
    │   ├── useCreateOrganization.ts
    │   ├── useInviteMember.ts
    │   └── useUpdateMemberRole.ts
    ├── view-models/
    │   ├── orgList.vm.ts
    │   └── orgDetail.vm.ts
    └── api.ts                   # typed /v1 wrappers via session BFF
```

**Rule:** Feature components may fetch via hooks; pages only compose. No import of API key client. No hardcoded colors.

---

## 8. Component Hierarchy

```text
OrgListPage
├── Breadcrumbs
├── PageHeader + Button (primary)
├── Banner? 
├── Table | DataList | Skeleton | EmptyState | ErrorState
├── Pagination (cursor)
└── CreateOrgDialog
    └── Dialog
        ├── FormField → Input (name)
        ├── FormField → Input (slug)
        └── Button (submit, loading)

OrgDetailPage
├── Breadcrumbs + PageHeader + Badge (role)
├── Tabs
│   ├── Overview: FormField×2 + Button
│   ├── Members: Table + Select + IconButton + ConfirmDialog
│   ├── Projects: Table + Dialog create + ConfirmDialog delete
│   └── Invitations: Table + Dialog invite + IconButton revoke
└── ToastRegion (shell)
```

**Named `@jobinn/ui` only:** Button, Input, Select, Badge, IconButton, Spinner, Tooltip, Table, DataList, EmptyState, ErrorState, Skeleton, Pagination, Dialog, Toast, Tabs, FormField, SideNav (shell), Breadcrumbs, PageHeader, ConfirmDialog, Banner, Avatar (optional member cell).

---

## 9. Data Flow

```mermaid
flowchart LR
  Page --> Hook
  Hook --> BFF["apps/dashboard BFF / session fetch"]
  BFF --> API["GET/POST/PATCH/DELETE /v1/organizations*"]
  API --> DTO
  DTO --> VM["view-model: display strings, role labels"]
  VM --> Table
```

- Reads: React Query (or equivalent) with `orgId` + cursor keys.  
- Mutations: invalidate list + detail queries; Toast on success.  
- No SSE required for org admin MVP (membership changes are low frequency). Optional future: soft Banner if entitlements change mid-session (`billing.entitlement.changed` from P2-09) — not owned by this page.

---

## 10. Sequence Diagrams

### 10.1 Create organization

```mermaid
sequenceDiagram
  participant U as User
  participant UI as CreateOrgDialog
  participant BFF
  participant API as P4 Organizations
  U->>UI: Submit name+slug
  UI->>BFF: POST /v1/organizations + Idempotency-Key
  Note over UI,BFF: Cookie jobinn_session only
  BFF->>API: forward session
  API-->>BFF: 201 org + default_project
  BFF-->>UI: 201
  UI-->>U: Toast success; navigate to detail; close Dialog
```

### 10.2 Invite member

```mermaid
sequenceDiagram
  participant U as Admin
  participant UI as InviteMemberDialog
  participant API as P4 Organizations
  U->>UI: email + role
  UI->>API: POST .../invitations + Idempotency-Key
  API-->>UI: 201 metadata (no token in body unless flagged)
  UI-->>U: Toast “Invitation sent”
  Note over API: Token delivered via email only
```

### 10.3 Role change with last-owner guard

```mermaid
sequenceDiagram
  participant U as Owner
  participant UI as MembersTable
  participant API
  U->>UI: Select role → member on self
  UI->>API: PATCH .../members/{user_id}
  API-->>UI: 409 JOBINN-ORG-LAST-OWNER (example)
  UI-->>U: FormField/Toast danger with Problem title/detail
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph viewport["First content viewport — list"]
    PH[PageHeader + Create CTA]
    T[Table rows of orgs]
  end
  subgraph overlay["OverlayPortal"]
    D[Dialog create]
    C[ConfirmDialog]
    TO[Toast stack]
  end
  viewport -.-> overlay
```

Ink surfaces: `--bg`, `--bg-elevated` for Dialog only as interaction container, `--border-subtle` row rules, `--accent` primary. No purple, no glow, no cream/terracotta.

---

## 12. Database

**N/A at UI.** Persist via Organizations service → `identity` schema [`JOBINN-P3-03`](../../03-database/03-identity-organizations-schema.md). UI must not invent columns; map only public DTO fields from [`JOBINN-P4-ORGS-API`](../../04-backend/organizations/api.md) §20 field dictionary: org `id,name,slug,created_at,updated_at`; member `user_id,email,name,role,created_at`; invitation without token hashes.

---

## 13. Interfaces (view-models)

```ts
export type OrgRole = 'owner' | 'admin' | 'member'; // align OpenAPI

export interface OrgListItemVM {
  id: string;
  name: string;
  slug: string;
  role: OrgRole;
  roleLabel: string;          // localized display
  createdAtLabel: string;     // relative or absolute per density
  canManage: boolean;         // derived from role
}

export interface MemberRowVM {
  userId: string;
  displayName: string;
  email: string;
  role: OrgRole;
  joinedAtLabel: string;
  isCurrentUser: boolean;
  canChangeRole: boolean;
  canRemove: boolean;
}

export interface ProjectRowVM {
  id: string;
  name: string;
  slug: string;
  createdAtLabel: string;
  canDelete: boolean;
}

export interface InvitationRowVM {
  id: string;
  email: string;
  role: OrgRole;
  expiresAtLabel: string;
  invitedByLabel: string;
  canRevoke: boolean;
}
```

View-models format dates with IBM Plex Mono tabular nums where shown as timestamps; never include secrets.

---

## 14. API Design (endpoints consumed)

| Action | Method / path | AuthZ UX |
|--------|---------------|----------|
| List orgs | `GET /v1/organizations` | session member |
| Create org | `POST /v1/organizations` | session |
| Get org | `GET /v1/organizations/{org_id}` | member+ |
| Patch org | `PATCH /v1/organizations/{org_id}` | owner/admin |
| Delete org | `DELETE /v1/organizations/{org_id}` | owner |
| List projects | `GET /v1/organizations/{org_id}/projects` | member+ |
| Create project | `POST /v1/organizations/{org_id}/projects` | admin+ |
| Patch/delete project | `PATCH/DELETE /v1/projects/{project_id}` | admin+ |
| List members | `GET /v1/organizations/{org_id}/members` | member+ |
| Patch/delete member | `PATCH/DELETE .../members/{user_id}` | admin+ / owner rules |
| Transfer | `POST .../transfer-ownership` | owner |
| Invitations CRUD | per P4-ORGS-API §12.4 | admin+ |
| Accept invite | `POST /v1/invitations/accept` | session + email match |
| Me (role context) | `GET /v1/auth/me` | session |

Errors: Problem+JSON (`JOBINN-ORG-SLUG-TAKEN`, `JOBINN-ORG-LAST-PROJECT`, `JOBINN-ORG-ALREADY-MEMBER`, validation 422, 429 invite rate limit). Map `title`/`detail` to Toast or FormField; never invent user-facing codes.

---

## 15. Events

| Kind | Handling |
|------|----------|
| UI | `org.created`, `invite.sent`, `member.removed` → Toast |
| Domain outbox | Not subscribed on this page for MVP |
| SSE | Not required; entitlement Banner may come from shell |

Audit writes happen server-side on mutations (P3-08); UI does not POST audit rows.

---

## 16. States

| State | Presentation |
|-------|----------------|
| Default | Table populated; primary CTA enabled per RBAC |
| Loading initial | Skeleton rows matching column count |
| Refreshing | Keep previous rows; Spinner in PageHeader trailing optional |
| Empty list | EmptyState “No organizations yet” + Create CTA |
| Empty members | EmptyState “Only you so far” + Invite CTA if allowed |
| Empty invitations | EmptyState “No pending invitations” |
| Forbidden | ErrorState 403 copy; hide mutation controls |
| Not found | ErrorState “Organization not found” (404) |
| Validation | Inline FormField errors; aria-invalid |
| Conflict | Toast/Banner with Problem detail |
| Submitting | Button `loading`; Dialog dismiss blocked |
| Offline | ErrorState + retry Button |

Role Badge tones use semantic tokens (`--tone-info` etc.), not hardcoded colors.

---

## 17. Loading

- First paint: PageHeader chrome immediate; table region Skeleton (P5 Skeleton tokens).  
- Tab switch: show Skeleton only if no cached data for that tab.  
- Prefer stale-while-revalidate for members after invite.  
- No fake progress bars for CRUD (Progress pattern reserved for long jobs — P5-C03).

---

## 18. Errors

| HTTP / code | UI |
|-------------|-----|
| 401 | Shell redirect to login (middleware) |
| 403 | ErrorState + Toast if mutation |
| 404 | ErrorState; do not reveal other tenants |
| 409 slug | FormField error on slug |
| 409 last project / last owner | Toast danger + keep dialog open |
| 422 | Field-level map from Problem extensions |
| 429 | Toast with retry-after if present |
| Network | ErrorState retry |

Never render stack traces. Log `X-Request-Id` to client telemetry only.

---

## 19. Empty

EmptyState props (P5): icon `Building2` / `Users` / `FolderKanban` / `Mail` from Lucide allowlist; title + one sentence; single primary action. No illustration packs, no emoji.

---

## 20. Keyboard

| Shortcut / behavior | Spec |
|---------------------|------|
| Tab order | Header actions → tabs → table → row actions |
| Enter on Create | Opens Dialog; focus first FormField |
| Esc | Closes Dialog/Confirm if allowed |
| ConfirmDialog | Focus cancel by default for destructive (P5-C03) |
| Table sort | Header buttons; `aria-sort` |
| Cmd/Ctrl+K | CommandPalette “Organizations” navigation |

No custom single-key deletes.

---

## 21. Mobile

Per [`08-responsive-rules.md`](../design-system/08-responsive-rules.md):

- SideNav drawer; PageHeader stacks actions.  
- Tables → DataList below `--bp-md`.  
- Dialogs full-width within safe padding tokens.  
- Touch targets ≥ tokenized min.  
- Transfer ownership and delete org: still ConfirmDialog; avoid accidental swipe dismiss without confirm.

---

## 22. Security

- **Session only** in browser: cookie `jobinn_session` / BFF; CSRF per P4-AUTH.  
- **No API keys** in localStorage, memory caches for enqueue, or Organization pages.  
- Invite tokens never listed; accept page posts token once.  
- RBAC enforced server-side; UI hide is convenience only.  
- Soft-delete org requires typing slug in ConfirmDialog secondary field (recommended) to reduce mishits.  
- Cross-tenant IDs → 404 UX.  
- Clipboard not used for secrets on this page.

---

## 23. Performance

- Cursor pages default limit 25.  
- Avoid N+1: members list includes user display fields from API.  
- Defer invitation tab fetch until selected.  
- No polling; manual refresh or focus revalidate.

---

## 24. Testing

| Layer | Cases |
|-------|-------|
| Unit | VM role labels; slug helper |
| Component | CreateOrgDialog validation; ConfirmDialog focus |
| Integration | List → create → detail; invite revoke |
| A11y | axe on list/detail; keyboard Dialog trap |
| Contract | MSW fixtures from OpenAPI orgs paths |
| RBAC | Member cannot see Invite Button |

Cite P1 testing standards; no flaky timing on Toast.

---

## 25. Observability

Client spans: `ui.org.list`, `ui.org.create`, `ui.org.invite` with `org_id` (non-PII beyond id), `request_id`. Error rate on 409 slug. Do not log emails in client breadcrumbs beyond hashed analytics if policy requires.

---

## 26. CI/CD

- Storybook/visual: OrgListTable light/dark/HC.  
- Typecheck against OpenAPI client.  
- Lint ban on hex colors in `features/organizations`.  
- Playwright smoke behind session fixture.

---

## 27. Compatibility

- Browsers: last two Chrome/Firefox/Safari/Edge.  
- API: `/v1` only; tolerate unknown JSON fields on read.  
- Density + theme from providers (P5-07/08).

---

## 28. Migration / rollout

1. Ship read-only list behind flag `ff_orgs_ui`.  
2. Enable create + detail tabs.  
3. Enable invite + transfer.  
4. Soft-delete last.  
Feature flag soft-gate does not replace RBAC.

---

## 29. Future Expansion

- SCIM user provisioning panel (Enterprise).  
- Org avatar / branding (still tokens; no arbitrary CSS injection).  
- Audit deep-link filters from member row (“view events for user”).  
- Multi-project environments UI.

---

## 30. Implementation Order

1. Routes + PageHeader + list Table wired to GET.  
2. Create Dialog + navigation to detail.  
3. Overview patch.  
4. Members Table + role/remove.  
5. Projects Table + create/delete guards.  
6. Invitations + accept landing.  
7. Transfer ownership + org delete.  
8. Mobile DataList + a11y pass.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Exact role enum beyond owner/admin/member? | Follow OpenAPI; UI maps labels |
| OQ-2 | Show `invite_url` once when email provider down? | Feature flag only; default email |
| OQ-3 | Org list in switcher vs page duplication | Switcher = context; page = admin |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Tabs vs accordion sections | Long single page | **Tabs** | One job per section; faster scan |
| Cards for orgs | Card grid | **Table/DataList** | P5 layout law |
| Browser API keys for org admin | Dual auth | **Session only** | XSS blast radius |
| Soft-gate SCIM | Hide nav | **Hide until Enterprise** | Avoid fake settings |

---

## 33. References

- [`../../04-backend/organizations/api.md`](../../04-backend/organizations/api.md)  
- [`../../04-backend/auth/api.md`](../../04-backend/auth/api.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md) — Table, Dialog, FormField, EmptyState  
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md) — PageHeader, ConfirmDialog  
- [`../design-system/07-theme-rules.md`](../design-system/07-theme-rules.md), [`10-layout-system.md`](../design-system/10-layout-system.md)  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md)

---

## 34. Review Checklist

- [x] Purpose ties orgs to tenancy for `jobs.enqueue`, not vanity admin
- [x] Goals measurable; Ink & Signal called out
- [x] Scope excludes billing/keys/audit appropriately
- [x] Requirements cite P4 orgs/auth and P5 components; session-only auth
- [x] Architecture IA + Tabs justified
- [x] Layout wire avoids card grids and hardcoded colors
- [x] Folder structure matches P2-09 features vs pages
- [x] Component hierarchy names only Phase 5 `@jobinn/ui` pieces
- [x] Data flow session/BFF → `/v1` clear
- [x] Sequence diagrams for create + invite + conflict
- [x] Mermaid layout present
- [x] Database N/A; P3/P4 cited
- [x] View-models exclude secrets
- [x] API table complete vs P4-ORGS-API
- [x] Events / SSE stance documented
- [x] States / Loading / Errors / Empty specified
- [x] Keyboard + Mobile covered
- [x] Security: no API keys in browser; invite token rules
- [x] Performance / Testing / Observability / CI
- [x] Compatibility / rollout / future / order
- [x] Open questions + decisions with tradeoffs
- [x] References linked
- [x] Checklist left unchecked for parent Phase 6 gate

---

**End of JOBINN-P6-12**


---

## 35. Appendix — RBAC matrix (UI)

| Action | owner | admin | member | UI treatment if denied |
|--------|-------|-------|--------|------------------------|
| View org detail | ✓ | ✓ | ✓ | 404/403 ErrorState |
| Patch name/slug | ✓ | ✓ | — | Hide Save; FormFields read-only |
| Delete org | ✓ | — | — | Hide danger action |
| Create project | ✓ | ✓ | — | Hide Create project |
| Delete project | ✓ | ✓ | — | Hide row delete |
| Invite member | ✓ | ✓ | — | Hide Invite CTA |
| Revoke invite | ✓ | ✓ | — | Hide revoke IconButton |
| Change roles | ✓ | ✓* | — | Select disabled; Tooltip |
| Remove member | ✓ | ✓* | — | ConfirmDialog gated |
| Transfer ownership | ✓ | — | — | Hide |

\* Admins cannot demote/remove the sole owner; API enforces; UI should disable those row actions when `role===owner` and count owners === 1.

Server authorization remains authoritative. UI matrix prevents frustration, not attacks.

---

## 36. Appendix — Copy deck (Ink & Signal tone)

| Surface | Copy |
|---------|------|
| List EmptyState title | Create your first organization |
| List EmptyState body | Organizations group projects, members, and billing. You can enqueue jobs once a project exists. |
| Create Dialog title | Create organization |
| Slug help | Lowercase letters, numbers, and hyphens. Used in URLs and CLI context. |
| Invite Dialog title | Invite teammate |
| Invite success Toast | Invitation sent |
| Revoke invite Confirm | Revoke invitation for {email}? They will not be able to join with the existing link. |
| Remove member Confirm | Remove {name} from {org}? They lose access to all projects in this organization. |
| Transfer Confirm | Transfer ownership to {name}? You will become an admin. |
| Delete org Confirm | This soft-deletes {org}. Projects and keys become inaccessible. Type the slug to confirm. |
| Last project Toast | Organizations must keep at least one project. |
| Forbidden | You do not have permission to manage this organization. |

Tone: calm, specific verbs (revoke, transfer, remove). No emoji. No hype.

---

## 37. Appendix — Acceptance scenarios

1. **Happy create:** User with session opens `/organizations`, creates org “Acme” / `acme`, lands on detail Overview; default project visible under Projects tab; TopBar switcher eventually lists new org after cache invalidate.
2. **Slug taken:** Submit duplicate slug → FormField error from `JOBINN-ORG-SLUG-TAKEN`; Dialog stays open; focus moves to slug field.
3. **Invite + revoke:** Admin invites `dev@acme.com` as member; row appears; revoke → ConfirmDialog → row disappears; Toast.
4. **Member readonly:** Member opens detail; Invite/Create project absent; Overview fields read-only.
5. **Last project:** Admin attempts delete sole project → Toast/Error from `JOBINN-ORG-LAST-PROJECT`; row remains.
6. **Keyboard:** Tab to Create, Enter opens Dialog, Esc closes without submit if clean; dirty close may Confirm per Dialog policy.
7. **Theme:** Toggle dark/HC in Settings; org tables still AA contrast via tokens.
8. **Session expiry:** Mid-edit 401 → shell login redirect; no API key fallback attempted.
9. **Mobile:** Members render as DataList; invite Dialog usable with on-screen keyboard without obscured primary Button.
10. **Accept invite:** Logged-in user opens accept deep link; email match → membership; mismatch → ErrorState EMAIL-MISMATCH copy.

---

## 38. Appendix — Anti-patterns (reject in review)

- Org “cards” with gradients and hover glow.
- Showing API key create on Organizations page.
- Storing invite tokens in `sessionStorage`.
- Hardcoding `#0d9488` instead of `--accent`.
- Offset pagination (`?page=2`) against cursor APIs.
- Purple “Upgrade” badges borrowed from generic AI UI kits.
- Pill soup of seat counts in PageHeader (billing owns usage).
- Silent failure when role patch fails.
- Using `window.confirm` instead of ConfirmDialog.
- Fetching with raw API keys from env exposed to client bundle.

---

## 39. Appendix — Accessibility deep dive

- Page `h1` exactly one via PageHeader.
- Tabs: arrow key navigation per Tabs pattern; `aria-controls` panels.
- Member Avatar decorative if name text present; otherwise meaningful alt.
- Role Select: label “Role for {name}” not just “Role”.
- Destructive Button `tone="danger"` with visible text, not icon-only without Tooltip+accessible name.
- Live region: Toast polite for success; assertive only for destructive failures if pattern allows — prefer polite + focus move to error.
- Focus return: after Dialog close, return to invoking Button.
- Reduced motion: Dialog opacity transitions respect `prefers-reduced-motion` (P5-05).

---

## 40. Appendix — Engineering rationale

Organizations UI is where tenancy becomes tangible. If this screen is chaotic, operators will misuse projects and leak access through confused invitations. By binding tightly to Phase 4 Organizations API and Phase 5 forms/tables, we keep Stripe-like clarity: lists for people and projects, dialogs for creates, confirms for irreversible paths.

Session-only browser auth is non-negotiable. API keys exist for workers and CI (`jk_live_…`), not for React trees. Mixing those models invites XSS to become a fleet-wide incident. Invite tokens follow the same show-once/email philosophy as API key plaintext—lists are metadata-safe.

Ink & Signal keeps the page operational: ink surfaces, teal accent on primary actions, Geist for UI, Plex Mono for slugs and ids. Density settings from the shell flow into Table padding so a 40-person member list remains scannable. Enterprise SCIM can later extend the Members tab without rewriting IA—soft-hide until entitlement says otherwise.

Implementers should treat this document as law for composition. If a designer proposes org card mosaics or a second nav paradigm, cite P5 layout rules and this checklist. The product promise stays enqueue-first; org admin is necessary scaffolding, not the hero.

When conflict codes arrive, surface Problem+JSON human text. When the API adds fields, extend view-models—do not read undeclared secrets. Ship behind `ff_orgs_ui` if needed, but do not ship a partial invite flow that displays tokens in the clear.

