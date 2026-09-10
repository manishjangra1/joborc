# JOBINN-P6-15 — API Keys

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-15` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Route** | `/settings/api-keys` |
| **SideNav id** | `api-keys` |
| **Visual** | **Ash & Lime** — keys **Table**; create Modal; show-once secret Card |
| **Depends on** | P4 api-keys, P2-09 ADR-DASH-004, Overview TTFV CTA |
| **Auth** | Session cookie only — **never** put project API keys in JS storage |
| **Build order** | **#16** |

---

## 1. Purpose

**API Keys** lets developers create, list, revoke, and **view once** project keys used by the SDK (`await jobs.enqueue`). This closes TTFV with Overview empty onboarding. Ash & Lime: PageFrame, keys Table, create Modal, reveal Dialog with CopyButton — secrets never persisted in `localStorage`.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| KEY-G1 | List keys Table (prefix, name, created, last used) | no full secret |
| KEY-G2 | Create → show-once secret | Modal |
| KEY-G3 | Revoke ConfirmDialog | DELETE |
| KEY-G4 | Copy affordance | Clipboard |
| KEY-G5 | Session-only browser auth | ADR-DASH-004 |

---

## 3. Scope

**In:** list, create, revoke, reveal-once, empty TTFV copy, states.  
**Out:** Using keys from dashboard fetchers; embedding keys in frontend env for demos.

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| KEY-R01 | Table columns: name, prefix, created, lastUsed, actions | P0 |
| KEY-R02 | Create Modal name + scopes if API | P0 |
| KEY-R03 | Show-once secret Dialog; acknowledge checkbox | P0 |
| KEY-R04 | Revoke ConfirmDialog | P0 |
| KEY-R05 | Never write secret to localStorage/sessionStorage | P0 |
| KEY-R06 | PageFrame template | P0 |
| KEY-R07 | RBAC Owner typically | P0 |

---

## 5. Architecture

```text
PageFrame
  Breadcrumb: Settings / API keys
  Title / Description (SDK auth)
  Primary Actions: Create key
  Content: Table
Modal create → Dialog reveal secret
ConfirmDialog revoke
```

**ADR-P6-15-001** — Show-once only.  
**ADR-P6-15-002** — Dashboard continues using session, not these keys.

---

## 6. Folder Structure

```text
app/(app)/settings/api-keys/page.tsx
features/api-keys/*
```

---

## 7. Component Hierarchy

```text
ApiKeysPage
├── PageFrame
│   ├── Table + Badge
│   ├── Modal create FormFields
│   ├── Dialog reveal CodeViewer + CopyButton
│   └── ConfirmDialog revoke
```

---

## 8. Data Flow

`GET/POST/DELETE .../api-keys` via BFF with session.

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant P as ApiKeys
  participant A as /v1
  U->>P: Create
  P->>A: POST key
  A-->>P: secret once
  P-->>U: Dialog reveal
  Note over U,P: secret not stored in JS persistence
```

---

## 10. Layout Mermaid

```mermaid
flowchart TB
  T[Keys Table]
  M[Create Modal]
  R[Reveal Dialog]
  T --> M --> R
```

---

## 11. Database

N/A.

---

## 12. Interfaces

```ts
export interface ApiKeyRowVM {
  id: string;
  name: string;
  prefix: string; // e.g. jk_live_abcd
  createdAt: string;
  lastUsedAt: string | null;
}
```

---

## 13. API Design

Cite P4 api-keys endpoints.

---

## 14. Events

Toast created/revoked; audit server-side.

---

## 15. Security

Session; CSRF; Owner; show-once; clipboard clear guidance; no keys in JS storage.

---

## 16. Performance

Small lists.

---

## 17. Testing

Reveal once, revoke, 403, empty CTA to docs, storage not written (unit).

---

## 18. Future Expansion

Scoped keys UI; expiry.

---

## 19. Implementation Order

Build **#16** after Alerts (#15).

---

## 20. Layout

PageFrame; optional docs Card CTA; Table primary.

---

## 21. States

Loading; empty (create first key); error; offline; permission; no-results N/A; realtime N/A.

---

## 22–25. Checklist

Ash & Lime; show-once; session only; build #16; SideNav API keys.

**End of P6-15.**
