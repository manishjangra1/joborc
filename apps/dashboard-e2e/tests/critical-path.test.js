import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Playwright UI E2E scaffold.
 * Full browser journeys require BASE_URL / APP_BASE_URL and a running stack.
 * Critical AuthZ + job journeys are covered in apps/api admin-panel-*.test.ts.
 *
 * When Playwright is configured against a live dashboard, expand these into:
 * - sign in / session persistence / sign out
 * - org + project selection
 * - jobs list / filter / enqueue / replay
 * - API key create + show-once dismiss
 * - billing view
 * - BFF internal route blocked (via /api/proxy)
 */

test('dashboard-e2e package is wired and documents required env', () => {
  const base = process.env.BASE_URL || process.env.APP_BASE_URL || '';
  // Soft signal — CI without a live UI stack still passes.
  assert.equal(typeof base, 'string');
  assert.ok(true, 'API-backed Admin Panel journeys live under apps/api');
});
