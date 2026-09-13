# JOBORC-P6-12 — Team & Organization

| Field | Value |
|-------|-------|
| **Document ID** | `JOBORC-P6-12` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/org` |
| **SideNav id** | `org` |
| **Visual** | **Ash & Lime** — members **Table**; settings **Cards**; invite Modal |
| **Depends on** | P4 org/members APIs, Ash & Lime forms |
| **Auth** | Session cookie only |
| **Build order** | **#18** |

---

## 1. Purpose

**Team & Organization** manages org profile, members, roles (Owner/Member MVP), and invites. Ash & Lime PageFrame with section Cards for org profile and a members Table — not a people card mosaic.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| ORG-G1 | View/edit org profile | Card form |
| ORG-G2 | Members Table + roles | PATCH role |
| ORG-G3 | Invite member | Modal |
| ORG-G4 | RBAC-aware | hide for members |
| ORG-G5 | PageFrame template | yes |

---

## 3. Scope

**In:** profile, members, invites, leave/remove confirms.  
**Out:** SCIM enterprise deep UI; directory sync; billing (see Billing).

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| ORG-R01 | Org name/slug Card | P0 |
| ORG-R02 | Members Table: name, email, role, status | P0 |
| ORG-R03 | Invite Modal RHF+Zod | P0 |
| ORG-R04 | Remove ConfirmDialog | P0 |
| ORG-R05 | Session + CSRF | P0 |

---

## 5. Architecture

```text
PageFrame
  Title: Team & organization
  Primary Actions: Invite
  Content: Profile Card | Members Table
Modal invite / ConfirmDialog
```

**ADR-P6-12-001** — Members as Table.  
**ADR-P6-12-002** — Owner-only mutate.

---

## 6. Folder Structure

```text
app/(app)/org/page.tsx
features/org/*
```

---

## 7. Component Hierarchy

```text
OrgPage
├── PageFrame
│   ├── Card profile FormFields
│   └── Table members + Dropdown
└── Modal invite
```

---

## 8. Data Flow

`GET/PATCH` org; `GET/POST` members/invites via BFF.

---

## 9. Sequence

Invite → email → accept (auth) → member row.

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  P[Profile Card]
  M[Members Table]
  P --> M
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface MemberRowVM {
  userId: string;
  name: string;
  email: string;
  role: "owner" | "member";
  status: "active" | "invited";
}
```

---

## 13. API Design

P4 organizations/members.

---

## 14. Events

Toast invite/remove.

---

## 15. Security

Session; CSRF; Owner gates; no privilege escalation in UI.

---

## 16. Performance

Small member lists; cursor if large orgs later.

---

## 17. Testing

Invite validation, 403 member, remove confirm.

---

## 18. Future Expansion

Teams/projects matrix; SSO mapping.

---

## 19. Implementation Order

Build **#18** after Integrations.

---

## 20–21. Layout & States

PageFrame; Cards 16px; full state matrix.

---

## 22–25. Checklist

Ash & Lime; Table members; build #18; SideNav Team.

**End of P6-12.**
