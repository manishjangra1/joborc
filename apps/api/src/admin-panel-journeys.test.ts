/**
 * Critical Admin Panel journeys (API-backed) — AuthZ, jobs, API keys.
 * Run via apps/api test suite.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApiContainer, type ApiContainer } from './composition-root.js';

describe('Admin Panel critical journeys (API-backed)', () => {
  let container: ApiContainer;
  let sessionToken: string;
  let orgId: string;
  let projectId: string;
  let userId: string;

  before(async () => {
    container = createApiContainer({
      NODE_ENV: 'test',
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_FEATURE_SCHEDULES: 'true',
    });

    const signup = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: `e2e-${Date.now()}@joborc.test`,
        password: 'Password123!',
        name: 'E2E Operator',
      },
    });
    assert.equal(signup.status, 201);
    const body = signup.body as { sessionToken: string; user: { id: string } };
    sessionToken = body.sessionToken;
    userId = body.user.id;

    const org = await container.orgsController.create(
      { name: 'E2E Org', slug: `e2e-org-${Date.now()}` },
      { type: 'user', userId, sessionId: sessionToken },
    );
    orgId = org.id;

    const project = await container.projectsController.create(
      orgId,
      { name: 'E2E Project', slug: 'e2e-proj' },
      { type: 'user', userId, sessionId: sessionToken },
    );
    projectId = project.id;
  });

  it('Journey: session persists via /auth/me', async () => {
    const me = await container.router.handleRequest({
      method: 'GET',
      path: '/v1/auth/me',
      headers: { authorization: `Bearer ${sessionToken}` },
    });
    assert.equal(me.status, 200);
  });

  it('Journey: enqueue + list jobs in tenant', async () => {
    const enq = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${orgId}/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
        'idempotency-key': `e2e-enq-${Date.now()}`,
      },
      body: { jobType: 'e2e.ping', payload: { ok: true }, queue: 'default' },
    });
    assert.equal(enq.status, 201);

    const list = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(list.status, 200);
  });

  it('Journey: foreign session cannot read jobs (IDOR)', async () => {
    const other = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: `e2e-other-${Date.now()}@joborc.test`,
        password: 'Password123!',
        name: 'Other',
      },
    });
    const otherToken = (other.body as { sessionToken: string }).sessionToken;

    const denied = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${otherToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(denied.status, 403);
  });

  it('Journey: API key create returns show-once plaintext then meta-only list', async () => {
    const created = await container.apiKeysController.create(
      orgId,
      projectId,
      { name: 'E2E Key', scopes: ['jobs:read'] },
      { type: 'user', userId, sessionId: sessionToken },
    );
    assert.ok(created.plaintextKey);
    assert.ok(created.plaintextKey.startsWith('jk_'));

    const listed = await container.apiKeysController.list(orgId, projectId, {
      type: 'user',
      userId,
      sessionId: sessionToken,
    });
    const rows = Array.isArray(listed) ? listed : (listed as { keys?: unknown[] }).keys ?? [];
    for (const row of rows as Array<Record<string, unknown>>) {
      assert.equal(row.plaintextKey, undefined);
      assert.equal(row.key, undefined);
    }
  });
});
