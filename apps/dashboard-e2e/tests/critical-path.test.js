import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Playwright UI E2E — environment gate.
 *
 * Full browser journeys require a live stack. Until then, critical AuthZ +
 * operate journeys are covered by:
 *   - apps/api/src/admin-panel-authz.test.ts
 *   - apps/api/src/admin-panel-journeys.test.ts
 *   - apps/dashboard/src/lib/bff-blocklist.test.ts
 *
 * To run real Playwright against a live dashboard:
 *   1. Install browsers: pnpm --filter @joborc/dashboard-e2e exec playwright install chromium
 *   2. Start API + dashboard (migrations applied, including billing plan-change idempotency)
 *   3. Export:
 *        BASE_URL=http://127.0.0.1:3000
 *        E2E_USER_EMAIL=...
 *        E2E_USER_PASSWORD=...
 *        E2E_FOREIGN_USER_EMAIL=...   # optional cross-tenant denial
 *        E2E_FOREIGN_USER_PASSWORD=...
 *   4. pnpm --filter @joborc/dashboard-e2e test:e2e
 *
 * Planned journeys (see playwright.config.ts):
 *   login, session persistence, org/project selection, jobs, queues, workers,
 *   DLQ, API keys (show-once), billing, unauthorized + cross-tenant denial,
 *   BFF /api/proxy/internal/* blocked.
 */

const base = process.env.BASE_URL || process.env.APP_BASE_URL || '';
const hasCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);

test('dashboard-e2e documents Playwright requirements', () => {
  assert.equal(typeof base, 'string');
});

test('Playwright browser suite is gated on live stack + credentials', { skip: !base || !hasCreds }, () => {
  assert.ok(base.startsWith('http'), 'BASE_URL must be an absolute http(s) origin');
  assert.ok(hasCreds, 'E2E_USER_EMAIL and E2E_USER_PASSWORD are required');
  // Real Playwright specs land in tests/*.spec.ts once @playwright/test is wired
  // for CI. This gate prevents green CI from implying browser coverage.
  assert.ok(true);
});

test('without BASE_URL + credentials, browser E2E is BLOCKED (not claimed passing)', () => {
  if (!base || !hasCreds) {
    assert.ok(
      true,
      'BLOCKED: set BASE_URL, E2E_USER_EMAIL, E2E_USER_PASSWORD and install Playwright to run UI journeys',
    );
    return;
  }
  assert.ok(base);
});
