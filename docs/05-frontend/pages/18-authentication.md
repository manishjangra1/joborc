# JOBINN-P6-18 — Authentication (Login / Signup)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-18` |
| **Phase** | 6 — Frontend UI/UX Screen Specs |
| **Status** | **Revised — Redesign 2026-09-10** |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-10 |
| **Routes** | `/login`, `/signup` (and password reset if productized) under `(auth)` |
| **Shell** | Auth layout — **not** dark SideNav ops shell |
| **Depends on** | P2-09 session ADR, P4 auth API, Ash & Lime forms |
| **Visual** | **Ash & Lime** — light canvas; Card 16px form surface; Primary button black |
| **Build order** | **#2** |
| **Auth model** | **Session cookie** HttpOnly; never store API keys in JS |

---

## 1. Purpose

Specify **login** and **signup** so users obtain a **session cookie** and land on Overview. Authentication is the gate to the PC-01 observation loop. Forms use RHF + Zod, shadcn/Jobinn FormFields, and Problem+JSON error mapping. No API keys in `localStorage`.

---

## 2. Goals

| ID | Goal | Signal |
|----|------|--------|
| A-G1 | Email/password login → session | Redirect Overview |
| A-G2 | Signup creates account + session | TTFV path |
| A-G3 | Clear validation + server errors | FormField |
| A-G4 | Link Landing ↔ Auth | Nav |
| A-G5 | CSRF + secure cookie | P2-09 |

---

## 3. Scope

**In:** login, signup, optional forgot-password stub, OAuth buttons if P4 supports, loading/error states.  
**Out:** Ops AppShell; API key minting (Settings); SSO enterprise deep UI (stub OK).

---

## 4. Requirements

| ID | Req | P |
|----|-----|---|
| A-FR-01 | Login: email, password, submit | P0 |
| A-FR-02 | Signup: name, email, password, accept terms | P0 |
| A-FR-03 | Session via BFF Set-Cookie | P0 |
| A-FR-04 | Redirect `?next=` safe internal paths only | P0 |
| A-FR-05 | Map 401/409/422 to FormField / Banner | P0 |
| A-FR-06 | Password visibility Toggle | P1 |
| A-FR-07 | Link to docs / landing | P1 |

---

## 5. Architecture

```text
AuthLayout (split optional: brand panel + form)
  Card
    Title Login | Sign up
    FormFields
    Primary Button
    Secondary links
```

**ADR-P6-18-001** — Session cookie only (ADR-DASH-004).  
**ADR-P6-18-002** — Auth layout distinct from AppShell.

---

## 6. Folder Structure

```text
app/(auth)/login/page.tsx
app/(auth)/signup/page.tsx
features/auth/components/{LoginForm,SignupForm}.tsx
features/auth/hooks/useAuthMutation.ts
```

---

## 7. Component Hierarchy

```text
LoginPage / SignupPage
├── AuthLayout
│   └── Card
│       ├── Brand mark
│       ├── FormField × N
│       ├── Button primary
│       ├── Button ghost (OAuth optional)
│       └── Links
└── Toast / Banner
```

---

## 8. Data Flow

```mermaid
flowchart LR
  Form --> BFF[POST /api/auth/login]
  BFF --> API[/v1/auth]
  API --> Cookie[Set-Cookie session]
  Cookie --> Redirect[Overview]
```

---

## 9. Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant F as LoginForm
  participant B as BFF
  participant A as /v1/auth
  U->>F: submit
  F->>B: credentials + CSRF
  B->>A: authenticate
  A-->>B: session
  B-->>U: redirect /
```

---

## 10. Layout Mermaid

```mermaid
flowchart LR
  Brand[Optional brand panel ash]
  Form[Form Card 16px]
```

---

## 11. Database

N/A — Identity service.

---

## 12. Interfaces

```ts
export interface LoginInput {
  email: string;
  password: string;
}
export interface SignupInput {
  name: string;
  email: string;
  password: string;
  acceptTerms: boolean;
}
```

---

## 13. API Design

P4 auth: login, signup, logout, `GET /v1/auth/me`. BFF attaches session.

---

## 14. Events

`ui.auth.signed_in` local. No job SSE until app shell.

---

## 15. Security

HttpOnly Secure cookie; CSRF; rate-limit messaging; password never logged; safe `next` redirect allowlist.

---

## 16. Performance

Minimal client JS; no chart libs on auth routes.

---

## 17. Testing

Validation, bad credentials, signup conflict, redirect allowlist, a11y labels.

---

## 18. Future Expansion

Passkeys; SSO SAML; magic link.

---

## 19. Implementation Order

Build **#2**. Required before Overview (#3).

---

## 20. Layout

Centered Card on `#F6F7F4`; optional dark ash brand panel with lime mark — not ops SideNav.

---

## 21. States

| State | Behavior |
|-------|----------|
| Loading | Button loading width-stable |
| Empty | Fresh form |
| Error | Field + Banner |
| Offline | Banner |
| Permission | N/A |
| No results | N/A |
| Realtime | N/A |

---

## 22. Loading / Errors / Empty

Disable double-submit; show server `JOBINN-*` codes via ProblemVM.

---

## 23. Keyboard

Tab order; Enter submit; focus first error.

---

## 24. Mobile

Single column; full-width Card; large tap targets.

---

## 25. Review Checklist

- [ ] Session only; no API keys in JS  
- [ ] Ash & Lime Card form  
- [ ] Safe redirects  
- [ ] Build order #2  
- [ ] States documented  

**End of P6-18.**
