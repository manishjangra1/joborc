---
name: Admin Panel P0 Audit
overview: Read-only P0 audit of JobOrc Admin Panel against ADMIN_PANEL_MASTER_BRIEFING.md and ADMIN_PANEL_MASTER_PLAN.md. Surfaces are largely implemented; the critical gap is missing user-session AuthZ (IDOR) on jobs/billing/notifications/metrics controllers, plus config/query-key standardization and E2E gaps.
todos:
  - id: wp-p0-authz-idor
    content: "WP-P0-AuthZ-IDOR: requirePermission on jobs/queues/DLQ/workers/schedules/billing/notifications/metrics + ROLE_PERMISSIONS + negative tests"
    status: pending
  - id: wp-p0-billing-idem
    content: "WP-P0-Billing-Idempotency: persist plan-change Idempotency-Key"
    status: pending
  - id: wp-p0-config
    content: "WP-P0-Config-Foundation: routes/permissions/flags/table + query-key factories"
    status: pending
  - id: wp-p0-error
    content: "WP-P0-Error-Model: shared ErrorState + status mapping"
    status: pending
  - id: wp-p0-secrets-ui
    content: "WP-P0-Secrets-UI: unify SecretRevealBanner + discard guarantees"
    status: pending
  - id: wp-p0-shared-chrome
    content: "WP-P0-Shared-Chrome: PageHeader + FilterBar standardization"
    status: pending
  - id: wp-p0-feature-harden
    content: "WP-P0-Feature-Harden: jobs→settings operate surfaces"
    status: pending
  - id: wp-p0-e2e
    content: "WP-P0-E2E: real Playwright critical journeys"
    status: pending
  - id: wp-p0-bff-tests
    content: "WP-P0-BFF-Regression: block internal/webhooks paths"
    status: pending
isProject: false
---

# ADMIN PANEL IMPLEMENTATION AUDIT

**Sources:** [`docs/ADMIN_PANEL_MASTER_BRIEFING.md`](docs/ADMIN_PANEL_MASTER_BRIEFING.md) (note: no `ADMIN_PANEL_BRIEFING.md`; this is the briefing), [`docs/ADMIN_PANEL_MASTER_PLAN.md`](docs/ADMIN_PANEL_MASTER_PLAN.md)  
**Mode:** Read-only — no code modified  
**Verdict:** Admin Panel **feature surface is largely built**. P0 work is **harden / standardize / secure**, not greenfield rebuild. Highest risk: **user-session IDOR** on most data-plane and org-manage controllers.

```mermaid
flowchart TB
  subgraph ok [Sound today]
    Shell[AppShell_Tenant_BFF]
    Client[lib_api_ts]
    IdentityAuthZ[Orgs_Members_ApiKeys_requirePermission]
    EnqueueIdem[Enqueue_Idempotency]
  end
  subgraph gaps [P0 gaps]
    IDOR[Jobs_Billing_Notif_Metrics_no_user_AuthZ]
    Config[Missing_routes_permissions_flags_table_config]
    Keys[No_query_key_factories]
    E2E[dashboard_e2e_is_skeleton]
    UIDup[PageHeader_Filter_Error_SecretReveal_dup]
  end
  Shell --> Client
  Client --> IDOR
  Config --> UIDup
  Keys --> Client
```

---

## 1. Architecture findings

| ID | File | Location | Current behavior | Problem | Recommended change | Priority | Dependencies |
|----|------|----------|------------------|---------|-------------------|----------|--------------|
| A1 | `apps/dashboard` package imports | Grep: no `@joborc/domain-*` / `apps/api` | Dashboard does not import domain or API packages | None — compliant | Keep; gate with boundary lint in CI | — | — |
| A2 | [`apps/dashboard/src/app/api/proxy/[...path]/route.ts`](apps/dashboard/src/app/api/proxy/[...path]/route.ts) | `BLOCKED_PROXY_PREFIXES` ~L14–20; block ~L130–140 | BFF blocks `internal/` and `webhooks/` | None for operator exposure | Keep; add regression test that `/api/proxy/internal/storage/...` → 403 | P0 | — |
| A3 | [`apps/dashboard/src/lib/api.ts`](apps/dashboard/src/lib/api.ts) | Entire file | Single browser API client via `/api/proxy` | None as transport layer | Extend only; no second client | — | — |
| A4 | [`apps/dashboard/src/app/(marketing)/pricing/page.tsx`](apps/dashboard/src/app/(marketing)/pricing/page.tsx) | SSR `fetch(.../v1/pricing/catalog)` | Marketing bypasses BFF | Path/version drift vs `billingApi.getCatalog()` | Shared path constant / helper; document intentional SSR public read | P1 | Config routes |
| A5 | [`packages/ui`](packages/ui/src) vs [`apps/dashboard/src/components/ui`](apps/dashboard/src/components/ui) | Parallel Button/Card/Table/PageHeader/EmptyState | Dual primitive stacks; features mostly use local `components/ui`; `@joborc/ui` used mainly for `Dialog` | Duplicated design surface | Prefer one consumption path: either migrate pages to `@joborc/ui` or treat local as SoT and thin `@joborc/ui` — do not add a third | P1 | Design system |
| A6 | Dependency law | Monorepo packages | Hexagonal layout exists | None structural | Continue domain→application→infra→api→BFF→feature | — | — |

**Already correct:** Next App Router shell, TenantProvider, session cookie middleware, thin BFF, feature folders under `/app/*`, Ash & Lime token classes for most operate surfaces.

---

## 2. Existing reusable patterns (extend these)

| Pattern | Canonical reference | Status |
|---------|---------------------|--------|
| Page composition | [`apps/dashboard/src/app/app/jobs/page.tsx`](apps/dashboard/src/app/app/jobs/page.tsx) | Canonical master-detail |
| Overview aggregation | [`apps/dashboard/src/app/app/page.tsx`](apps/dashboard/src/app/app/page.tsx) | Multi-query + MetricStrip |
| Tenant gate | `NoOrganizationState` / `SelectProjectState` + `useTenant()` | Consistent on operate pages |
| API client | `jobsApi` / `orgsApi` / … in `lib/api.ts` | Strong |
| Mappers/models | `lib/mappers.ts`, `types/models.ts` | Present |
| Nav config | [`config/navigation.ts`](apps/dashboard/src/config/navigation.ts) | Side nav only |
| Copy config | `operate.ts`, `observe-manage.ts`, `team.ts`, `settings.ts`, `copy.ts` | Partial |
| AuthZ (good) | Orgs / projects / members / invitations / api-keys controllers use `authz.requirePermission` | Template for fixing IDOR |
| Enqueue idempotency | Jobs controller requires `Idempotency-Key`; use-case stores fingerprint | Template for billing |
| Show-once secrets | API keys: `setRevealedSecret(null)` on dismiss | Mostly OK; banner duplicated |

---

## 3. Hardcoding findings

| ID | File | Location | Current | Problem | Recommended | Priority | Dependencies |
|----|------|----------|---------|---------|-------------|----------|--------------|
| H1 | [`apps/dashboard/src/config/`](apps/dashboard/src/config/) | Directory | Missing `routes.ts`, `permissions.ts`, `feature-flags.ts`, `table.ts`/`table-config.ts`, `filters.ts`, barrel `index.ts` | Violates Master Plan §P0.2 | Add modules; migrate consumers | **P0** | — |
| H2 | [`features/overview/overview-dashboard.tsx`](apps/dashboard/src/features/overview/overview-dashboard.tsx) | ~120–380 | Hardcoded `/app/jobs`, `/app/queues`, etc. | Drift from `APP_NAV` | `ROUTES.*` from `config/routes.ts` | P1 | H1 |
| H3 | Jobs/queues/DLQ/workers pages | e.g. jobs `limit: 50`, overview `30`, DLQ `100`, `refetchInterval: 5000` | Magic numbers | Inconsistent pagination/polling | `config/table.ts` defaults | P1 | H1 |
| H4 | [`features/metrics/metrics-trend-chart.tsx`](apps/dashboard/src/features/metrics/metrics-trend-chart.tsx) | ~235–267 | Hex series colors `#3b82f6`, `#10b981`, … | Breaks Ash & Lime / tokens-only | Chart tokens from `@joborc/tokens` | P1 | Tokens |
| H5 | Auth UI / `components/ui/card.tsx` / logo | Various `#0A0A0A`, `#FAFAF8` | Hardcoded hex | Same | Semantic CSS vars / Tailwind | P1 | Tokens |
| H6 | Feature pages | ~12 pages | Inline `<header>` instead of `PageHeader` | `page-header.tsx` unused | Standardize on shared PageHeader | P1 | Shared UI |
| H7 | Jobs/DLQ/workers | Filter toolbars | Duplicated search/select chrome | No FilterBar | Shared FilterBar + `filters` config | P1 | H1 |
| H8 | Operate pages | Error blocks | Repeated danger + Retry | No ErrorState | Shared QueryErrorState with status mapping | **P0** (with P0.4) | ApiError |

---

## 4. API contract findings

| ID | File | Location | Current | Problem | Recommended | Priority | Dependencies |
|----|------|----------|---------|---------|-------------|----------|--------------|
| C1 | Dashboard client vs `v1-router` | Most nested org/project paths | Largely aligned | Minor: no `apiKeys.get` while router has GET by id | Add client method if UI needs it | P2 | — |
| C2 | [`billing.controller.ts`](apps/api/src/control/billing/billing.controller.ts) `changePlan` | L39–54 | Accepts `idempotencyKey` but **never passes** to use-case | P0.7 fail | Persist plan-change idempotency like jobs | **P0** | Jobs idempotency pattern |
| C3 | [`lib/api.ts`](apps/dashboard/src/lib/api.ts) `asList` | L41–49 | Sniffs multiple list keys | Brittle contract | Prefer typed response shapes from contracts | P1 | Contracts |
| C4 | Auth password bodies | `api.ts` ~159–188 | Sends snake_case **and** camelCase | Dual-shape debt | One contract (prefer contracts-identity) | P2 | — |
| C5 | Problem+JSON | `ApiError` + middleware | Present | UI does not systematically map 401/403/429 | Central ErrorState mapping per Master Plan §P0.4 | **P0** | H8 |
| C6 | SSE | Architecture ADR-DASH-003 | No EventSource / `/events` proxy in dashboard | Live UX = polling only | P1 workstream (not block P0 harden) | P1 | — |

---

## 5. Tenant / auth findings

| ID | File | Location | Current | Problem | Recommended | Priority | Dependencies |
|----|------|----------|---------|---------|-------------|----------|--------------|
| T1 | [`jobs.controller.ts`](apps/api/src/control/jobs/jobs.controller.ts) `authorizeProjectAccess` | L37–50 | **Only** checks `api_key` project/scopes; **user principals pass with no membership check** | **IDOR:** any logged-in user with known org/project IDs can enqueue/list/cancel/replay | Inject `AuthorizePort`; `requirePermission` with org+project for every method | **P0 Critical** | AuthzPolicyEngine |
| T2 | Same pattern | `queues.controller.ts`, `dead-letter.controller.ts`, `schedules.controller.ts`, `worker.controller.ts` | Same API-key-only gate | Same IDOR class | Same fix; queues create currently uses `queues:read` for writes | **P0 Critical** | Role matrix |
| T3 | [`billing.controller.ts`](apps/api/src/control/billing/billing.controller.ts) `assertTenantAccess` | L189–195 | API-key org match only | User can read/mutate any org billing | `requirePermission` (`org:admin` or billing perms) | **P0 Critical** | ROLE_PERMISSIONS |
| T4 | [`notifications.controller.ts`](apps/api/src/control/notifications/notifications.controller.ts) | `assertTenantAccess` ~141 | Same | Cross-tenant webhook secrets / replay | Same | **P0 Critical** | ROLE_PERMISSIONS |
| T5 | [`metrics.controller.ts`](apps/api/src/control/metrics/metrics.controller.ts) | Org methods use assert; project usage weaker | User IDOR + weak API-key project binding | Full AuthZ + project match | **P0 High** | T1 pattern |
| T6 | [`role.ts`](packages/domain-identity/src/role.ts) | Full file | `owner`/`member` only; no billing/notifications/metrics/`queues:write` | Even after wiring AuthZ, permission names incomplete | Extend permissions carefully (MVP, not full enterprise RBAC) | **P0** | T1–T5 |
| T7 | Identity controllers | orgs/members/projects/api-keys | Correct `requirePermission` | Template | Reuse | — | — |
| T8 | Query keys | `sessions-panel.tsx` `['auth-sessions']` | No user id in key | Cross-account cache risk on session switch | Include userId in factory | P1 | Query factories |
| T9 | Project-scoped queries | jobs/queues/workers/etc. | Include orgId+projectId | Mostly good | Formalize factories | **P0** | — |
| T10 | Authz engine | `authz-policy-engine.ts` ~40–42 | User without org context → allow | Fail-open footgun | Fail closed for org-scoped permission names | P1 | T1 |

**Billing tests** today only assert API-key cross-tenant forbid — **no user-session IDOR tests** ([`billing-notifications-metrics.test.ts`](apps/api/src/billing-notifications-metrics.test.ts) ~536).

---

## 6. UI consistency findings

| ID | Finding | Evidence | Recommended | Priority |
|----|---------|----------|-------------|----------|
| U1 | `PageHeader` unused; pages reimplement headers | `components/ui/page-header.tsx` vs jobs/queues/… | Adopt one PageHeader | P1 |
| U2 | No shared FilterBar / ErrorState / ConfirmDialog / CopyButton / Pagination | Absent or ad-hoc | Add under `components/ui` (or `@joborc/ui`) once | P1 |
| U3 | Duplicate `SecretRevealBanner` | `features/api-keys/` and `features/webhooks/` | Single shared component | P1 |
| U4 | Jobs/DLQ/workers stay tables | Correct per plan | Keep | — |
| U5 | Master-detail panels | Jobs, queues, schedules, DLQ, keys, webhooks | Keep as standard | — |
| U6 | `@joborc/ui` Dialog widely used; other primitives local | Mixed | Document SoT; don’t fork further | P1 |
| U7 | Accessibility / responsive | Partial; no systematic axe | P1 after P0 security | P1 |

---

## 7. Testing gaps

| ID | Area | Current | Gap | Priority |
|----|------|---------|-----|----------|
| X1 | [`apps/dashboard-e2e/tests/critical-path.test.js`](apps/dashboard-e2e/tests/critical-path.test.js) | In-memory mock assertions only | **No real Playwright journeys** (auth→jobs→DLQ→keys→team→webhooks→billing) | **P0** |
| X2 | Dashboard unit tests | Essentially `public-origin.test.ts` only | No feature/hook tests | P1 |
| X3 | API AuthZ IDOR | Missing user-principal negative tests on jobs/billing/notifications | Add with T1–T5 | **P0** |
| X4 | Billing idempotency | Header ignored | Tests must cover replay/conflict after C2 | **P0** |
| X5 | BFF blocklist | No dedicated test found | Proxy forbidden paths | P0 |
| X6 | Package/domain tests | Many exist (jobs, identity, schedules, …) | Keep; extend for new perms | — |
| X7 | `scripts/e2e-north-star-smoke.mjs` | API/SDK smoke | Does not replace dashboard E2E | — |

---

## 8. Security gaps

| ID | Finding | Severity | Notes |
|----|---------|----------|-------|
| S1 | User-session IDOR on jobs/queues/DLQ/workers/schedules/billing/notifications/metrics | **Critical** | T1–T5 |
| S2 | Billing Idempotency-Key discarded | High | C2 |
| S3 | Session token also returned in JSON body | Medium | Prefer cookie-only for browser/BFF |
| S4 | Operator token string compare (not timing-safe); empty tenant headers on storage admin | Medium | Internal only; BFF blocked |
| S5 | CSRF: SameSite=Lax via BFF | Medium | Document; Origin checks if API cookie-reachable |
| S6 | Demo OAuth path | Low/ops | Guarded by env; keep off staging/prod |
| S7 | API key / webhook show-once | Mostly OK | Dismiss clears React state (`setRevealedSecret(null)`); unify banners; ensure rotate flows same |
| S8 | Internal routes not exposed via BFF | OK | Preserve |

---

## 9. P0 implementation backlog (ordered)

Work **one package at a time** after audit approval. Suggested order matches Master Plan §85 with security first:

1. **WP-P0-AuthZ-IDOR** — Wire `AuthorizePort.requirePermission` into jobs, queues, DLQ, workers, schedules, billing, notifications, metrics; extend `ROLE_PERMISSIONS` (+ API key scopes) for billing/notifications/`queues:write`/`workers:run`; add negative API tests for user cross-tenant.  
2. **WP-P0-Billing-Idempotency** — Persist plan-change idempotency; wire controller → use-case; tests.  
3. **WP-P0-Config-Foundation** — Add `routes.ts`, `permissions.ts`, `feature-flags.ts`, `table.ts`, query-key factories; migrate nav/overview/hrefs and query keys without behavior change.  
4. **WP-P0-Error-Model** — Shared ErrorState + status handling (401→reauth, 403→forbidden, 429, 5xx retry); replace duplicated page error blocks.  
5. **WP-P0-Secrets-UI** — Unify SecretRevealBanner; verify create/rotate discard; no storage of secrets.  
6. **WP-P0-Shared-Chrome** — PageHeader + FilterBar adoption on operate pages; remove unused duplicates carefully.  
7. **WP-P0-Feature-Harden** — Jobs → Queues → Workers → DLQ → Webhooks → API keys → Orgs → Billing → Settings (contract, mutation invalidation, empty/loading) per plan §§19–27.  
8. **WP-P0-E2E** — Real Playwright critical journeys replacing skeleton in `apps/dashboard-e2e`.  
9. **WP-P0-BFF-Regression** — Tests proving internal/webhook ingress blocked.

**Explicitly defer to P1+:** SSE, enterprise RBAC beyond MVP permission names, audit UI, command palette, workflows/alerts/logs explorer, platform operator console.

---

## Quality gate reminder (for later implementation)

Each WP must satisfy Master Plan gates: no hardcoding, no boundary violations, tenant on queries, server AuthZ, Problem+JSON, loading/empty/error, mutation reconcile, tests, typecheck/lint.

---

**Next step after you approve:** Start **WP-P0-AuthZ-IDOR** only (highest severity). No other packages until that lands and tests pass.
