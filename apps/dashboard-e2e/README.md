# Dashboard E2E (`@joborc/dashboard-e2e`)

## Status

Browser Playwright journeys are **environment-gated**.

Critical Admin Panel coverage that does **not** require a live UI stack:

| Suite | Location |
|-------|----------|
| AuthZ / IDOR matrix | `apps/api/src/admin-panel-authz.test.ts` |
| Operate journeys | `apps/api/src/admin-panel-journeys.test.ts` |
| BFF blocklist | `apps/dashboard/src/lib/bff-blocklist.test.ts` |

## Required to run real Playwright

1. `@playwright/test` installed and Chromium browsers available
2. API + dashboard running with migrations applied
3. Environment:

```bash
export BASE_URL=http://127.0.0.1:3000
export E2E_USER_EMAIL=owner@example.com
export E2E_USER_PASSWORD='…'
# optional for cross-tenant checks:
export E2E_FOREIGN_USER_EMAIL=other@example.com
export E2E_FOREIGN_USER_PASSWORD='…'
```

4. `pnpm --filter @joborc/dashboard-e2e test:e2e`

Without those, CI must **not** treat browser E2E as green coverage — only the gate tests in `tests/critical-path.test.js` run.
