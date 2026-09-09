# P6-13 — Settings (Profile, Theme, Density, Sessions)

| Field | Value |
|-------|-------|
| **Document ID** | `JOBINN-P6-13` |
| **Phase** | 6 — Frontend Screens |
| **Status** | **Draft** — Phase 6 authorized 2026-09-09 |
| **Owner** | Principal Frontend / UI/UX Lead |
| **Last updated** | 2026-09-09 |
| **Route** | `/settings` with Tabs: Profile · Appearance · Sessions · Security |
| **Visual** | **Ink & Signal** — tokens only; no hardcoded colors |
| **Depends on** | Phase 5 ([`../components/`](../components/), [`../design-system/07-theme-rules.md`](../design-system/07-theme-rules.md), [`08-responsive-rules.md`](../design-system/08-responsive-rules.md)), [`JOBINN-P4-AUTH-API`](../../04-backend/auth/api.md), [`JOBINN-P2-09`](../../02-architecture/09-dashboard-architecture.md) |
| **Auth model** | **Session cookie** (`jobinn_session`). Dashboard never uses project API keys. |

---

## 1. Purpose

Specify the authenticated **Settings** screen where a user manages **profile identity**, **appearance** (theme + density), and **session security**. Settings is personal preference and account hygiene—not org tenancy ([`12-organizations.md`](./12-organizations.md)), not commercial plan ([`14-billing.md`](./14-billing.md)), and not machine credentials ([`15-api-keys.md`](./15-api-keys.md)).

Jobinn’s DX promise is enqueue-first; Settings exists so the dashboard stays readable (theme/density), trustworthy (sessions revoke), and correctly attributed (profile name/email). Composition uses **Phase 5** FormField, Tabs, Table, Switch/Select, ConfirmDialog, Toast, Banner—Ink & Signal surfaces with electric teal accents only via `--accent`.

**Documentation only.**

---

## 2. Goals

| Goal ID | Goal | Success signal |
|---------|------|----------------|
| SET-G1 | Profile edit persists via Auth APIs without full page reload | PATCH/me or documented profile endpoint + Toast |
| SET-G2 | Theme light/dark/high-contrast applies without FOUC on next load | P5-07 cookie/`data-theme` contract |
| SET-G3 | Density comfortable/compact updates Table/DataList spacing shell-wide | DensityProvider |
| SET-G4 | Sessions list + revoke (+ revoke others) matches P4 Auth | Table of sessions; ConfirmDialog |
| SET-G5 | Password change optional path with clear session policy | Form + Toast |
| SET-G6 | Zero API keys in browser for settings fetches | Session only |

---

## 3. Scope

### 3.1 In scope

- Profile: display name, email (read-mostly), avatar placeholder if API supports.
- Appearance: theme Select (`light` \| `dark` \| `high-contrast` \| `system`), density Switch/Select (`comfortable` \| `compact`).
- Sessions: list from `GET /v1/auth/sessions`; revoke one; revoke all others / revoke-all.
- Security subsection: change password (`POST`/`PATCH` per P4-AUTH); logout current.
- Persistence of theme/density: cookie + optional server preference when API exists; document client-first MVP.
- Keyboard, mobile, empty/error/loading states.

### 3.2 Out of scope

- Org membership management (Organizations).
- Billing, invoices, spend limits.
- API key create/reveal.
- OAuth IdP linking until P4 stubs leave 501 (show Banner “Coming soon” only if product asks).
- Notification channel preferences (Alerts/Notifications pages).
- Enterprise forced theme policies (note as future).

---

## 4. Requirements

| ID | Requirement | Priority | Cite |
|----|-------------|----------|------|
| SET-R01 | Phase 5 components only; tokens only | P0 | P5 |
| SET-R02 | Session cookie auth on all settings fetches | P0 | P4-AUTH |
| SET-R03 | Theme IDs match P5-07 exactly | P0 | P5-07 |
| SET-R04 | Density values match P5-08 DensityProvider | P0 | P5-08 |
| SET-R05 | Sessions Table never shows session secret/hash | P0 | P4-AUTH |
| SET-R06 | Revoke uses ConfirmDialog; current session revoke = logout UX | P0 | P5-C03 |
| SET-R07 | FormField error linkage for profile/password | P0 | P5 FormField |
| SET-R08 | Flash prevention script remains authoritative; Settings must not fight it | P0 | P5-07, P2-09 |
| SET-R09 | Prefer `system` theme option that clears override | P0 | P5-07 |
| SET-R10 | Toast on save; Banner for “sessions revoked elsewhere” if detected | P0 | P5 |
| SET-R11 | WCAG 2.2 AA+; theme control keyboard accessible | P0 | P5-09 |
| SET-R12 | No hardcoded hex; no purple/glow theme previews | P0 | Ink & Signal |

---

## 5. Architecture (page IA)

```mermaid
flowchart TB
  Shell[AppShell]
  Shell --> Page["/settings"]
  Page --> Tabs
  Tabs --> Profile[Profile panel]
  Tabs --> Appearance[Appearance panel]
  Tabs --> Sessions[Sessions panel]
  Tabs --> Security[Security panel]
  Appearance --> ThemeProvider
  Appearance --> DensityProvider
  Sessions --> AuthAPI["/v1/auth/sessions*"]
  Profile --> Me["GET/PATCH /v1/auth/me"]
```

**Decision — single route with Tabs** vs nested `/settings/theme`: Select Tabs for fewer routes and Stripe-like settings calm. Deep-link via `?tab=sessions` query synced to Tabs value.

---

## 6. Layout

```text
PageFrame
├── Breadcrumbs: Account / Settings
├── PageHeader
│   ├── title: Settings
│   └── description: Profile, appearance, and signed-in devices
└── Tabs
    ├── Profile — FormField stack in non-card section (border-t optional token)
    ├── Appearance — theme Select + density Select + live preview note
    ├── Sessions — Table + bulk Button
    └── Security — password FormFields + logout Button
```

**Layout rules:** No card grid of “setting tiles.” Prefer stacked FormFields with `--space-stack-*`. Dialogs only for confirms. Preview of theme is the real shell—not a fake purple mock.

Ink: `--bg`, `--fg`, `--border-subtle`, `--accent` on primary Save.

---

## 7. Folder Structure

```text
apps/dashboard/src/
├── app/(app)/settings/page.tsx
└── features/settings/
    ├── components/
    │   ├── ProfileForm.tsx
    │   ├── AppearanceForm.tsx
    │   ├── SessionsTable.tsx
    │   ├── PasswordForm.tsx
    │   └── RevokeSessionDialog.tsx
    ├── hooks/
    │   ├── useMeQuery.ts
    │   ├── useUpdateProfile.ts
    │   ├── useSessionsQuery.ts
    │   ├── useRevokeSession.ts
    │   └── useChangePassword.ts
    ├── view-models/settings.vm.ts
    ├── theme-preference.ts      # cookie read/write aligning P5-07
    ├── density-preference.ts
    └── api.ts
```

---

## 8. Component Hierarchy

```text
SettingsPage
├── Breadcrumbs + PageHeader
├── Tabs
│   ├── ProfileForm
│   │   ├── FormField → Input name
│   │   ├── FormField → Input email (readOnly if unverified policy)
│   │   ├── Avatar? 
│   │   └── Button Save
│   ├── AppearanceForm
│   │   ├── FormField → Select theme
│   │   ├── FormField → Select density
│   │   └── helper text (tokens)
│   ├── SessionsTable
│   │   ├── Table | DataList
│   │   ├── Badge current
│   │   ├── IconButton revoke
│   │   ├── Button revoke others
│   │   └── ConfirmDialog
│   └── PasswordForm
│       ├── FormField current / new / confirm
│       ├── Checkbox? revoke other sessions
│       └── Button + Button logout
└── ToastRegion (shell)
```

`@jobinn/ui`: Button, Input, Select, Switch (optional density), Checkbox, Badge, Avatar, Spinner, Tooltip, IconButton, Table, DataList, EmptyState, ErrorState, Skeleton, Dialog/ConfirmDialog, Toast, Tabs, FormField, PageHeader, Breadcrumbs, Banner.

---

## 9. Data Flow

```mermaid
flowchart LR
  UI --> ThemeCookie["data-theme + cookie"]
  UI --> Density["data-density"]
  UI --> BFF
  BFF --> Auth["/v1/auth/me|sessions|password|logout"]
```

Theme/density may be **client-persisted first** (cookie) for FOUC-safe boot; when account preference API lands, sync on login without blocking paint. Sessions always from network.

---

## 10. Sequence Diagrams

### 10.1 Theme change

```mermaid
sequenceDiagram
  participant U as User
  participant UI as AppearanceForm
  participant Doc as documentElement
  participant Cookie
  U->>UI: Select dark
  UI->>Doc: data-theme=dark
  UI->>Cookie: persist preference
  Note over UI: Tokens swap; no hex rewrite
  UI-->>U: Optional Toast “Theme updated”
```

### 10.2 Revoke other session

```mermaid
sequenceDiagram
  participant U as User
  participant UI as SessionsTable
  participant API as P4 Auth
  U->>UI: Revoke row
  UI->>UI: ConfirmDialog
  U->>UI: Confirm
  UI->>API: POST /v1/auth/sessions/{id}/revoke
  API-->>UI: 204
  UI-->>U: Toast; row removed
```

### 10.3 Revoke current

```mermaid
sequenceDiagram
  participant U as User
  participant UI
  participant API
  U->>UI: Revoke current / Logout
  UI->>API: POST /v1/auth/logout OR revoke current
  API-->>UI: 204 clear cookie
  UI-->>U: Redirect login
```

---

## 11. Mermaid — layout wire

```mermaid
flowchart TB
  subgraph settings["Settings main"]
    H[PageHeader]
    T[Tabs list]
    P[Active panel FormFields or Table]
  end
  subgraph chrome["Shell effects"]
    TH[Theme tokens on html]
    DEN[Density vars on html]
  end
  P -->|Appearance save| chrome
```

---

## 12. Database

**N/A.** Profile/sessions map to `identity.users` / `identity.sessions` via [`JOBINN-P4-AUTH-API`](../../04-backend/auth/api.md) and P3-03. UI never reads hashes. Theme cookie is not a DB row in MVP unless product adds `user_preferences`.

---

## 13. Interfaces (view-models)

```ts
export type ThemePreference = 'light' | 'dark' | 'high-contrast' | 'system';
export type DensityPreference = 'comfortable' | 'compact';

export interface ProfileVM {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export interface SessionRowVM {
  id: string;
  createdAtLabel: string;
  lastSeenAtLabel: string;
  userAgentLabel: string; // parsed browser/OS calm string
  ipLabel: string;        // may be “—” if null
  isCurrent: boolean;
}
```

---

## 14. API Design (endpoints consumed)

| Action | Endpoint | Notes |
|--------|----------|-------|
| Load profile | `GET /v1/auth/me` | memberships ignored on this page except display |
| Update profile | Prefer documented PATCH on me/profile when present; else track OpenAPI | Map 422 to FormField |
| List sessions | `GET /v1/auth/sessions` | cursor |
| Revoke session | `POST /v1/auth/sessions/{id}/revoke` | 204 |
| Revoke all | `POST /v1/auth/sessions/revoke-all` | forces re-login |
| Password | `POST /v1/auth/password` (per P4) | may revoke others |
| Logout | `POST /v1/auth/logout` | clear cookie |

If profile PATCH is not yet in OpenAPI, document UI behind flag and keep name local-only forbidden—**do not fake persistence**. Align implementation to Auth API as source of truth.

---

## 15. Events

| Event | UI |
|-------|-----|
| `user.password_changed` | Toast success; optional sessions refresh |
| Session revoke | Toast |
| Theme/density | Local only; no SSE |
| Entitlement Banner | Shell-level, not Settings-owned |

---

## 16. States

| State | UI |
|-------|-----|
| Loading | Skeleton for active tab |
| Ready | Forms enabled |
| Saving | Button loading; disable inputs |
| Sessions empty | Should not happen if current exists; EmptyState “No sessions” + logout CTA edge case |
| Error load | ErrorState retry |
| Password mismatch | FormField client validation before POST |
| Unverified email | Banner info + disable email edit |

---

## 17. Loading

Skeleton FormField blocks (label+input shapes) for Profile/Appearance; Skeleton rows for Sessions. Do not blank the whole AppShell.

---

## 18. Errors

Map Problem+JSON: invalid credentials on password, 429 rate limit, 401 redirect. Never display hash compare internals. Network ErrorState with Retry.

---

## 19. Empty

Sessions EmptyState unlikely; if API returns empty after revoke-all race, show EmptyState + link Login. Appearance has no empty. Profile always has me payload or error.

---

## 20. Keyboard

- Tabs arrow keys.  
- Select theme opens listbox pattern per Select a11y.  
- ConfirmDialog Esc + focus cancel.  
- Save on profile: Button in tab order after fields.  
- Do not trap focus outside Dialog.

---

## 21. Mobile

Stacked Tabs may become Select tab switcher if Tabs overflow—prefer scrollable Tabs per P5 before inventing components. Sessions as DataList. Density still available. Theme changes immediate.

---

## 22. Security

Session-only. Password fields `autocomplete` appropriate. Revoke-all requires ConfirmDialog. No API keys. Do not echo password in Toast. CSRF on cookie POSTs. Ip/UA shown for user awareness—not for admins of other users.

---

## 23. Performance

Sessions page size 25. Theme switch must be CSS-variable instant—no full remount of AppShell tree beyond attribute change. Debounce nothing critical on theme.

---

## 24. Testing

- Theme FOUC test: cookie dark → first paint dark.  
- Density affects `--space-table-cell-*`.  
- Revoke current redirects.  
- Axe Settings tabs.  
- MSW auth fixtures.  
- Keyboard Select + Dialog.

---

## 25. Observability

Metrics: `ui.settings.theme_change`, `ui.settings.session_revoke`. No password values in logs. Attach `request_id`.

---

## 26. CI/CD

Visual snapshots light/dark/HC for Appearance tab. Lint token-only. Playwright revoke flow with test user.

---

## 27. Compatibility

Browsers evergreen. `system` theme listens `prefers-color-scheme`. HC uses `data-theme`/`data-contrast` per P5-07 ADR.

---

## 28. Migration / rollout

1. Appearance cookie-only.  
2. Sessions table.  
3. Profile save when API ready.  
4. Password.  
Feature flag `ff_settings_sessions` optional.

---

## 29. Future Expansion

- Server-synced preferences.  
- Passkeys / WebAuthn.  
- Org-forced HC (Enterprise).  
- Active devices map.  
- Notification prefs relocation.

---

## 30. Implementation Order

1. Route + Tabs chrome.  
2. Appearance wired to providers.  
3. Profile read-only from me.  
4. Sessions list/revoke.  
5. Password + logout.  
6. Profile mutate.  
7. Mobile + a11y.

---

## 31. Open Questions

| ID | Question | Tentative |
|----|----------|-----------|
| OQ-1 | Is profile PATCH specified? | Follow Auth OpenAPI; block UI if absent |
| OQ-2 | High-contrast as theme vs contrast dimension | P5-07 Select matrix B |
| OQ-3 | Persist density server-side | Cookie MVP |

---

## 32. Decisions & Tradeoffs

| Decision | Alternatives | Select | Why |
|----------|--------------|--------|-----|
| Tabs vs sub-routes | Nested pages | **Tabs + query** | Fewer layouts |
| Theme preview cards | Illustrated previews | **Live shell** | Honest tokens |
| API keys in settings | Combined security | **Separate page** | Show-once modal complexity |

---

## 33. References

- [`../../04-backend/auth/api.md`](../../04-backend/auth/api.md)  
- [`../design-system/07-theme-rules.md`](../design-system/07-theme-rules.md)  
- [`../design-system/08-responsive-rules.md`](../design-system/08-responsive-rules.md)  
- [`../components/02-patterns.md`](../components/02-patterns.md)  
- [`../components/03-navigation-feedback.md`](../components/03-navigation-feedback.md)  
- [`../../02-architecture/09-dashboard-architecture.md`](../../02-architecture/09-dashboard-architecture.md)

---

## 34. Review Checklist

- [x] Purpose limited to profile/theme/density/sessions
- [x] Goals cite P5-07/08 and P4 Auth
- [x] Scope excludes orgs/billing/api-keys
- [x] Requirements enforce session-only and tokens-only
- [x] Architecture Tabs + query documented
- [x] Layout avoids setting card grids
- [x] Folder structure P2-09 compliant
- [x] Component tree Phase 5 only
- [x] Data flow theme cookie + Auth API
- [x] Sequences for theme, revoke, logout
- [x] Mermaid layout present
- [x] Database N/A cited
- [x] View-models omit secrets
- [x] API endpoints table accurate
- [x] Events documented
- [x] States/Loading/Errors/Empty/Keyboard/Mobile
- [x] Security password + session rules
- [x] Performance/Testing/Observability/CI
- [x] Compatibility/rollout/future/order
- [x] Open questions + decisions
- [x] References linked
- [x] Checklist unchecked for parent gate

---

## 35. Appendix — Appearance UX contract (binding)

Theme Select labels: Light, Dark, High contrast, System. On System, remove explicit override cookie and follow OS; boot script still resolves before paint. High contrast must not be marketed as “darker dark”—it is accessibility. Density Select: Comfortable (default), Compact (ops). Changing density updates CSS variables consumed by Table/DataList/SideNav spacing; no remount required. Reject custom hex pickers, purple accent overrides, and glow toggles—Ink & Signal is closed.

When user switches theme, focus remains on the Select; announce via polite live region “Theme set to Dark” without stealing focus. Do not animate large background fades if `prefers-reduced-motion`.

---

## 36. Appendix — Sessions table columns

| Column | Source | Notes |
|--------|--------|-------|
| Device | UA parse | Fallback “Browser session” |
| IP | `ip_inet` | Masking policy optional later |
| Signed in | `created_at` | Absolute + relative Tooltip |
| Last active | `last_seen_at` | |
| Status | `current` | Badge tone info |
| Actions | revoke | IconButton label “Revoke session” |

Sorting: default last_seen desc if API supports; else stable API order. Pagination cursor.

---

## 37. Appendix — Copy deck

| Key | Copy |
|-----|------|
| Page description | Manage your profile, theme, and signed-in sessions. |
| Theme help | High contrast increases separation for readability. |
| Density help | Compact reduces padding in tables across Jobinn. |
| Revoke confirm | Revoke this session? That device will need to sign in again. |
| Revoke all confirm | Revoke all sessions including this one? You will be signed out. |
| Password success | Password updated |
| Logout | Sign out |

---

## 38. Appendix — Acceptance scenarios

1. Change theme to dark; reload; remains dark without flash.  
2. System theme follows OS toggle.  
3. Compact density tightens jobs table when navigating away.  
4. Sessions shows current Badge; revoking other leaves you signed in.  
5. Revoking current lands on login.  
6. Password mismatch client error before network.  
7. 401 mid-save redirects.  
8. Keyboard-only complete Appearance + Save profile.  
9. Mobile DataList sessions revoke works.  
10. No `jk_` key material in network panel for settings calls.

---

## 39. Appendix — Anti-patterns

- Settings home as dashboard of six glossy cards.  
- Embedding API key create modal here.  
- localStorage JWT for “convenience.”  
- Hardcoded `#111827` backgrounds.  
- Using `alert()` for revoke.  
- Theme toggle that only works after useEffect (FOUC).  
- Showing session secret for “debug.”  
- Pill cluster of “security score” gamification.

---

## 40. Appendix — Engineering rationale

Settings is where trust and readability meet. Theme and density are not cosmetics—they determine whether an on-call engineer can parse failure tables at 2 a.m. Binding to P5-07/08 keeps one component tree honest across modes. Sessions management is the human counterpart to API key revoke: both remove access, but sessions protect the browser identity that must never hold `jk_live` secrets.

FormField patterns from Phase 5 guarantee accessible errors. ConfirmDialog stops panic clicks from locking a user out unintentionally—default focus on cancel for revoke-all. By isolating billing and keys to sibling routes, Settings stays scannable and morally calm: Ink surfaces, teal only on primary, Geist/Plex per type rules.

Implementers should refuse feature requests that turn Settings into a junk drawer. If notification prefs need a home, add a tab only with a product ADR—not a third-party widget. Session auth remains the sole browser credential path; that single decision prevents an entire class of XSS-driven fleet abuse.



---

## Appendix — Settings narrative 1

Settings is the personal control surface for Jobinn’s dashboard identity. Unlike Organizations, which answers who shares a tenant, Settings answers who I am on this device and how the shell should present information. The profile tab is deliberately thin: name and email attribution for audit rows and member lists elsewhere. We do not turn profile into a social presence product. Avatars, if shown, use Avatar primitive with tokenized fallback initials—never third-party tracking pixels.

Appearance is where Ink & Signal becomes experiential. Light remains the default product theme; dark is a first-class peer; high-contrast is an accessibility mode. The Select must call these out honestly. Density couples to the same CSS variable system Tables use on Jobs and Audit, so a preference here ripples product-wide without per-page forks. Engineers implementing AppearanceForm must write to `data-theme` / density attributes exactly as P5-07 and P5-08 specify, and must not introduce component-level color branches.

Sessions are security UX with a human face. Each row is a reminder that dashboard access is cookie-backed and revocable. Showing IP and user agent builds trust; showing secrets would destroy it. Revoking the current session is logout—do not invent a softer path that leaves a zombie cookie. Revoke-all is the break-glass control when a laptop is lost; ConfirmDialog default focus on cancel reduces accidents while still making the action obvious.

Password change sits under Security to keep cognitive load clear. Optional revoke-other-sessions checkbox should default thoughtfully (often true on password change for safety). Map API errors with FormField, not generic red banners. Rate limits on password endpoints must surface calmly with retry guidance.

The browser must never present an API key input “for convenience.” Session auth is the only credential on this origin. That rule is repeated because settings pages historically become dump sites for every secret. Jobinn separates machine keys onto `/settings/api-keys` (see P6-15) with show-once modal discipline.

Mobile layout stacks Tabs and converts sessions to DataList. Touch targets follow responsive rules. Theme changes remain instant so users confirming contrast can flip modes without a save round-trip—persistence still writes cookie immediately.

Testing must include FOUC: the worst Settings bug is a white flash for dark-mode users. Playwright should load with cookie preset and assert computed token backgrounds, not hardcoded hex equals. A11y tests verify Select labels and ConfirmDialog focus restores to the revoke IconButton.

Rollout can ship Appearance before Sessions if Auth list endpoint lags, but do not fake session rows. Empty honesty beats theater. Feature flags gate incomplete tabs; SideNav Settings item always routes here.

In review, reject purple theme packs, cream terracotta previews, glow toggles, and security score rings. Ink & Signal is enough. Cite Phase 5 components by name in PRs. When Auth OpenAPI adds profile PATCH, wire it without inventing parallel BFF schemas. Keep wordless icons from replacing text on destructive actions.

Finally, Settings success is invisible: operators forget the page exists because theme feels right, density matches their ops style, and sessions are rarely concerning. That calm is the design goal—Stripe discipline without Stripe chrome, Linear quiet without copying Linear.


---

## Appendix — Settings narrative 2

Detailed field behaviors for Profile: name Input max length aligned with Auth validation; trim on blur; reject empty with FormField error. Email read-only when verification required; if editable, confirm via email challenge flows documented in Auth—do not silently change login identity. Save Button disabled until dirty. Optimistic UI optional; prefer wait for 200 to avoid flicker on 422.

Appearance Select options ordering: Light, Dark, High contrast, System. Helper text under density explains impact on tables and nav. Do not add a third “font size” control in MVP; typography tokens already scale with density where specified. Live announcement on change uses polite aria-live region owned by shell or form.

Sessions refresh on tab focus. If revoke returns 404 (already gone), treat as success idempotent and remove row. Concurrent revoke-all while viewing: handle 401 by redirect. Badge “This device” uses tone info tokens.

Security logout Button is secondary outline; danger reserved for revoke-all. Password fields never autocomplete new-password incorrectly across browsers—test Safari and Chrome. Clipboard paste into password allowed.

Deep links: `/settings?tab=sessions` opens Sessions; invalid tab falls back to Profile. CommandPalette entries: “Settings”, “Theme”, “Sessions”.

Internationalization ready: copy keys listed in appendix; dates via shared formatter. No emoji in labels.

Performance: code-split PasswordForm if bundle matters; Appearance should be eager because FOUC-related code already in root. Avoid fetching sessions until tab selected.

Observability: counter for theme changes helps understand dark adoption; do not include email in event props. Error tracking scrubbing must redact password fields from form state snapshots.

CI visual diffs: three themes × two densities for Appearance snapshot; Sessions table with current row fixture. Lint rule `no-restricted-syntax` for hex in features/settings.

Compatibility: older Safari cookie SameSite behaviors covered in Auth deployment docs; UI assumes Secure cookies on HTTPS.

Open question resolution process: file RFC under docs/05-frontend/rfcs if profile PATCH missing; do not block Appearance on that RFC.

This narrative block exists to give implementers prose context equal to checklist rigor—Settings fails when teams treat it as trivial forms. It is the root of shell trust.


---

## Appendix — Settings narrative 3

Interaction matrix for Settings versus sibling account pages: Organizations owns members; Billing owns plan; API Keys owns secrets; Audit owns enterprise trail; Settings owns me/device/prefs. Cross-links appear as quiet text Buttons in PageHeader description or Banner (“Manage organization” → `/organizations`) without nesting those UIs.

RBAC: Settings is always about the signed-in user; org role does not hide Sessions. Org-admin features never appear here.

Error copy examples: “Incorrect current password”, “Too many attempts—try again in a few minutes”, “Session already revoked”. Prefer API title/detail.

Skeleton patterns: two FormField skeletons for profile; five session row skeletons. Spinner alone is insufficient for layout stability.

Keyboard advanced: after successful Save, move focus to Toast close or keep on Save—pick one and document in implementation; recommend keep focus on Save with polite Toast to avoid disorientation.

Reduced data mode: if UA parse library heavy, show raw UA truncated with Tooltip full string—still no new primitive.

Enterprise future: admin can force theme; Settings would show Banner “Theme managed by your organization” and disable Select—design Select disabled styles via tokens now.

Migration from local-only name drafts: clear any prototype localStorage keys on first Auth me load.

Document end state: when all checklist items green in review, mark JOBINN-P6-13 Approved; parent Phase 6 exit remains separate.


---

## Appendix — QA script (condensed)

Run as session user: open Settings; verify h1; cycle themes documenting contrast; set compact; open Jobs confirm density; return; open Sessions; revoke non-current; confirm Toast; attempt password wrong current; expect FormField; sign out from Security; sign in; confirm theme cookie survived. Capture `X-Request-Id` on failing password for support. Verify no API key headers. Check dark HC combination if matrix B. Escape Dialog cancel. VoiceOver/TalkBack skim Tabs. Ship only after script pass.

Additional rationale: Jobinn Settings must feel like infrastructure, not a consumer app account center. That means fewer marketing upsells, more precise session controls, and absolute fidelity to design tokens. Every deviation toward generic AI-dashboard aesthetics undermines Ink & Signal. Reviewers should quote this document when rejecting such drifts. Word budget intentionally includes procedural QA so Phase 12 implementers inherit an executable mindset, not only abstract IA.
