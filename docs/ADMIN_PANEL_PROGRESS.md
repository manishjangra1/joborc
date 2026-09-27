# Admin Panel Implementation Progress

**Started:** 2026-09-27  
**Last updated:** 2026-09-27 (Playwright marked intentionally deferred)  
**Audit source:** `.cursor/plans/admin_panel_p0_audit_9b20e3fe.plan.md`  
**Briefing:** `docs/ADMIN_PANEL_MASTER_BRIEFING.md`  
**Master plan:** `docs/ADMIN_PANEL_MASTER_PLAN.md`

---

## Completed

Actually verified. Current verification relies on API integration/authz journey tests, dashboard tests, typecheck, lint, production build, database migration tests, and architecture boundary tests.

### AuthZ / IDOR remediation
- User-session IDOR closed on jobs, queues, DLQ, workers, schedules, billing, notifications, metrics
- Fail-closed `AuthzPolicyEngine` when organization context is missing

### Tenant isolation
- Cross-tenant and cross-project access denied for user sessions and API keys
- Resource access resolved through authorized org/project context
- Storage admin object routes reject empty/missing tenant headers

### Permission enforcement
- Shared `requireOrgPermission` / `requireProjectPermission` on affected controllers
- Permission model extended (`queues:write`, `billing:*`, `notifications:*`, `metrics:read`)
- API key list/get requires `keys:manage` (not `jobs:read`)

### Billing idempotency
- End-to-end: Dashboard → BFF (`Idempotency-Key`) → API → `BillingController` → `BillingUseCases` → `PlanChangeIdempotencyPort`
- Same-key replay and conflicting-body conflict behavior covered by tests
- Idempotency evaluated before Paddle checkout gate
- `JOBORC-IDEMPOTENCY-CONFLICT` mapped to HTTP 409

### BFF hardening
- Internal routes and webhook ingress blocked from the dashboard proxy
- `Idempotency-Key` and auth/tenant context forwarded
- BFF blocklist regression tests

### Configuration / query-key foundations
- Scoped config modules: routes, permissions, feature flags, table defaults, API paths
- TanStack Query key factories include org/project (and user identity for sessions)

### Error handling foundation
- Shared Problem+JSON-aware `ErrorState` / error classification for dashboard operate pages

### Shared UI standardization
- Collection pages use shared `PageHeader` / `FilterBar` / `ErrorState` / `EmptyState` / `TABLE_CONFIG` where appropriate
- Jobs, Queues, Workers, Dead Letter, Schedules, Webhooks, Metrics, Settings, Organizations, Overview

### Secret UI hardening
- Shared show-once `SecretRevealBanner` for API keys and webhooks

### Operator token timing-safe comparison
- Operator token for `/v1/internal/storage` compared with `timingSafeEqual`

### API / dashboard tests
- AuthZ matrix, admin-panel journeys, storage empty-tenant, plan-change idempotency, BFF blocklist, existing API/dashboard suites

### Migration verification
- `1736450010000_billing_plan_change_idempotency` present, ESM-compatible, additive, covered by `@joborc/db-migrations` contract tests

### Typecheck / lint / production build / boundary tests
- Dashboard typecheck, lint, and production build verified
- API build + tests verified
- `pnpm test:boundary` verified (no dashboard → domain/application/infra/`apps/api` imports)

### Verification results (last run)

| Check | Result |
|-------|--------|
| `@joborc/api` build + test | **56 pass**, 0 fail |
| `@joborc/dashboard` typecheck | **pass** |
| `@joborc/dashboard` test | **20 pass** |
| `@joborc/dashboard` lint | **pass** (2 pre-existing a11y warnings in select/date-field) |
| `@joborc/dashboard` production build | **pass** |
| `@joborc/db-migrations` test | **8 pass** |
| `pnpm test:boundary` | **pass** |

---

## Intentionally deferred

Not part of the current Admin Panel scope:

- **Browser E2E / Playwright:** intentionally deferred. Current verification relies on API integration/authz journey tests, dashboard tests, typecheck, lint, production build, database migration tests, and architecture boundary tests.
- SSE / realtime
- Enterprise RBAC beyond owner/member
- Audit UI
- Command palette
- Workflows
- Alerts
- Logs explorer
- Operator console (must remain BFF-blocked)

---

## Deployment requirements

1. Run migration `1736450010000_billing_plan_change_idempotency` through the normal migration process (`pnpm --filter @joborc/db-migrations migrate:up` or the deployment equivalent) before relying on PostgreSQL-backed billing plan-change idempotency.
2. The migration is additive only — it creates `billing.plan_change_idempotency` and does not destroy existing data.
3. Production billing idempotency must use the PostgreSQL store (`PgPlanChangeIdempotencyStore` when a Postgres pool is present). The in-memory implementation is only appropriate for tests / local development without a pool.

### Local migrate status (2026-09-27)

- Applied via `pnpm --filter @joborc/db-migrations migrate:up` against `DATABASE_URL` (local `joborc-postgres`).
- Result: **1 migration applied** — `1736450010000_billing_plan_change_idempotency`.
- Verified: table `billing.plan_change_idempotency` exists; row recorded in `pgmigrations`.
- With `DATABASE_URL` set, API composition root wires `PgPlanChangeIdempotencyStore` (not in-memory).
- Staging/production still need the same `migrate:up` on each environment before relying on PG-backed plan-change idempotency there.

---

## Fixed during final review (historical)

| Issue | Fix |
|-------|-----|
| API keys list/get authorized with `jobs:read` | Require `keys:manage` |
| Storage object routes accepted blank tenant headers | Reject with `JOBORC-VALIDATION-MISSING_TENANT_HEADERS` (400) |
| Plan-change idempotency conflict returned 500 | Map `JOBORC-IDEMPOTENCY-CONFLICT` → 409 |
| Checkout gate ran before idempotency conflict check | Idempotency first, then checkout gate |
| Billing migration used CommonJS in an ESM package | ESM `export async function up/down` |
| Migration contract test missing new file | Expected list + additive DDL assertion |

---

## Phase ledger (historical)

| Phase | Status |
|-------|--------|
| 0 Baseline | COMPLETE |
| 1 AuthZ / IDOR | COMPLETE |
| 2 Billing idempotency | COMPLETE |
| 3 Config + query keys | COMPLETE |
| 4–6 Error + shared UI + chrome | COMPLETE |
| 7 Filter/table standardization | COMPLETE (applicable pages) |
| 8 Secrets UI | COMPLETE |
| 9 Feature harden | COMPLETE (security + patterns; no product expansion) |
| 10–12 BFF / security | COMPLETE |
| 13–14 A11y / hardcoding | COMPLETE for audit scope |
| 15–16 Testing / matrix | COMPLETE (API/dashboard); browser E2E intentionally deferred |
| 17 Typecheck / lint / builds | COMPLETE |
| 18 Final review | COMPLETE |
