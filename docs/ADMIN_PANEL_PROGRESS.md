# Admin Panel Implementation Progress

**Started:** 2026-09-27  
**Last updated:** 2026-09-27 (deferred capability expansion)  
**Audit source:** `.cursor/plans/admin_panel_p0_audit_9b20e3fe.plan.md`  
**Briefing:** `docs/ADMIN_PANEL_MASTER_BRIEFING.md`  
**Master plan:** `docs/ADMIN_PANEL_MASTER_PLAN.md`  
**Deferred architecture:** `docs/PLATFORM_DEFERRED_CAPABILITIES.md`  
**Status snapshot:** `docs/ADMIN_PANEL_STATUS.md`

---

## Completed

### P0 Admin Panel (unchanged — do not redo)
- AuthZ / IDOR remediation, tenant isolation, permission enforcement
- Billing plan-change idempotency (PG-backed when pool present)
- BFF hardening, config/query-key foundations, error/UI standardization, secrets UI
- Operator token timing-safe comparison
- API/dashboard/migration/boundary verification for P0

### Deferred capability foundations (this expansion)

| Capability | What shipped |
|------------|--------------|
| **Event / realtime foundation** | `@joborc/contracts-platform`, `@joborc/application-platform`, Redis hub, jobs outbox → platform fan-out |
| **SSE** | `GET /v1/realtime/events`, BFF streaming proxy, dashboard `RealtimeProvider` |
| **Enterprise RBAC** | Roles `owner/admin/developer/member/viewer/billing`, assignment guards, `GET …/roles`, Team/roles UI |
| **Audit** | `audit.audit_events`, PG repository, `GET …/audit`, billing audit persistence, `/app/audit` |
| **Command palette** | Cmd/Ctrl+K registry from `ROUTES`/`getAppNav`, mounted in app shell |
| **Workflows** | Schema + list API + `/app/workflows` (FF-gated) |
| **Alerts** | Schema + list API + `/app/alerts` (FF-gated) |
| **Logs explorer** | `/app/logs` job-scoped via existing logs API (FF-gated) |
| **Operator console** | `/operator` + `/api/operator/*` separate from tenant BFF; storage orphans |

### Verification (deferred expansion run)

| Check | Result |
|-------|--------|
| `@joborc/api` build + test | **67 pass**, 0 fail |
| `@joborc/dashboard` typecheck | **pass** |
| `@joborc/dashboard` test | **20 pass** |
| `@joborc/dashboard` lint | **pass** (2 pre-existing a11y warnings) |
| `@joborc/dashboard` production build | **pass** (`NODE_ENV=production`) |
| `@joborc/db-migrations` test | **9 pass** |
| `@joborc/contracts-platform` test | **1 pass** |
| `@joborc/domain-identity` test | **6 pass** |
| `pnpm test:boundary` | **pass** |

---

## In Progress

None — deferred MVP foundations are landed. Product depth (workflow executor, alert evaluator) tracked under Known Limitations.

---

## Intentionally deferred (still out of scope)

- Browser E2E / Playwright
- Full workflow DAG/step execution engine
- Continuous alert evaluation + multi-channel notification loop
- Global full-text logs index / S3 log body browser
- Automated audit retention/archival jobs
- Custom role *creation* UI (predefined enterprise roles only in MVP)

---

## Known Limitations

- Workflows/alerts APIs are **list + durable storage** MVPs, not full orchestration/evaluation engines.
- Logs explorer is **job-id scoped** against existing metrics log refs.
- SSE invalidates queries; it is not a second state store.
- Audit append-only; no UI delete/edit (by design).
- Operator console is minimal (session + storage orphans); not a full SRE console.
- Features default **off** except command palette; must enable server + dashboard flags explicitly.

---

## Deployment Requirements

1. `pnpm --filter @joborc/db-migrations migrate:up`  
   - Includes `1736450010000_billing_plan_change_idempotency` (P0)  
   - Includes `1736450011000_platform_audit_realtime_rbac_workflows_alerts` (deferred)  
2. Production **must** have `DATABASE_URL` (ship gate) → PG audit/workflows/alerts + PG billing idempotency.  
3. Multi-instance realtime: set `REDIS_URL` + `JOBORC_FF_REALTIME=true`.  
4. Enable only intended flags:

```bash
# Server
JOBORC_FF_AUDIT=true
JOBORC_FF_REALTIME=true
JOBORC_FF_WORKFLOWS=true
JOBORC_FF_ALERTS=true

# Dashboard
NEXT_PUBLIC_FEATURE_AUDIT=true
NEXT_PUBLIC_FEATURE_SSE=true
NEXT_PUBLIC_FEATURE_ENTERPRISE_RBAC=true
NEXT_PUBLIC_FEATURE_WORKFLOWS=true
NEXT_PUBLIC_FEATURE_ALERTS=true
NEXT_PUBLIC_FEATURE_LOGS_EXPLORER=true
NEXT_PUBLIC_FEATURE_OPERATOR_CONSOLE=true
# COMMAND_PALETTE defaults true
```

5. Local migrate status: both `1736450010000` and `1736450011000` applied against local `joborc-postgres` (2026-09-27). Staging/production still need `migrate:up`.

---

## Fixed during final P0 review (historical)

| Issue | Fix |
|-------|-----|
| API keys list/get used `jobs:read` | Require `keys:manage` |
| Storage object routes blank tenant headers | Reject 400 |
| Plan-change idempotency conflict → 500 | Map to 409 |
| Checkout before idempotency | Reordered |
| Billing migration CommonJS in ESM package | ESM exports |

---

## Phase ledger

| Phase | Status |
|-------|--------|
| P0 AuthZ → verification | COMPLETE |
| Deferred: events/SSE | COMPLETE (MVP + FF) |
| Deferred: enterprise RBAC | COMPLETE (MVP + FF) |
| Deferred: audit + UI | COMPLETE (MVP + FF) |
| Deferred: command palette | COMPLETE |
| Deferred: workflows | COMPLETE (list MVP + FF) |
| Deferred: alerts | COMPLETE (list MVP + FF) |
| Deferred: logs explorer | COMPLETE (job-scoped MVP + FF) |
| Deferred: operator console | COMPLETE (minimal + separate auth) |
| Playwright | INTENTIONALLY DEFERRED |
