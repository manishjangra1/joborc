import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApiContainer, ApiContainer } from './composition-root.js';

describe('apps/api — Platform audit & realtime (feature flags)', () => {
  let disabled: ApiContainer;
  let enabled: ApiContainer;
  let sessionToken: string;
  let userId: string;
  let orgId: string;

  beforeEach(async () => {
    disabled = createApiContainer({
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_FF_AUDIT: 'false',
      JOBORC_FF_REALTIME: 'false',
    });
    enabled = createApiContainer({
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_FF_AUDIT: 'true',
      JOBORC_FF_REALTIME: 'true',
    });

    const signup = await enabled.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: 'audit-user@example.com',
        password: 'Password123!',
        name: 'Audit User',
      },
    });
    assert.equal(signup.status, 201);
    const body = signup.body as { sessionToken: string; user: { id: string } };
    sessionToken = body.sessionToken;
    userId = body.user.id;

    const org = await enabled.orgsController.create(
      { name: 'Audit Org', slug: 'audit-org' },
      { type: 'user', userId: body.user.id, sessionId: sessionToken },
    );
    orgId = org.id;
  });

  it('returns 404 for audit list when JOBORC_FF_AUDIT is false', async () => {
    const signupDisabled = await disabled.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: 'audit-disabled@example.com',
        password: 'Password123!',
        name: 'Audit Disabled',
      },
    });
    const disabledBody = signupDisabled.body as { sessionToken: string; user: { id: string } };
    const disabledOrg = await disabled.orgsController.create(
      { name: 'Disabled Audit Org', slug: 'disabled-audit-org' },
      { type: 'user', userId: disabledBody.user.id, sessionId: disabledBody.sessionToken },
    );

    const res = await disabled.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${disabledOrg.id}/audit`,
      headers: {
        authorization: `Bearer ${disabledBody.sessionToken}`,
      },
    });
    assert.equal(res.status, 404);
    const problem = res.body as { code?: string };
    assert.equal(problem.code, 'JOBORC-FEATURE-DISABLED');
  });

  it('returns 404 for realtime SSE route when JOBORC_FF_REALTIME is false', async () => {
    const res = await disabled.router.handleRequest({
      method: 'GET',
      path: '/v1/realtime/events',
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(res.status, 404);
    const problem = res.body as { code?: string };
    assert.equal(problem.code, 'JOBORC-FEATURE-DISABLED');
  });

  it('returns audit list payload when JOBORC_FF_AUDIT is true', async () => {
    const res = await enabled.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/audit?limit=10`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
      },
    });
    assert.equal(res.status, 200);
    const payload = res.body as { events: unknown[]; nextCursor?: string | null };
    assert.ok(Array.isArray(payload.events));
    assert.ok(payload.events.some((event) => (event as { action?: string }).action === 'member.joined'));
  });

  it('treats non-boolean audit flag values as disabled', async () => {
    const skewed = createApiContainer({
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_FF_AUDIT: 'yes',
    });
    const signup = await skewed.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: { email: `audit-yes-${Date.now()}@example.com`, password: 'Password123!', name: 'Yes' },
    });
    const signed = signup.body as { sessionToken: string; user: { id: string } };
    const org = await skewed.orgsController.create(
      { name: 'Yes Org', slug: `yes-org-${Date.now()}` },
      { type: 'user', userId: signed.user.id, sessionId: signed.sessionToken },
    );
    const res = await skewed.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${org.id}/audit`,
      headers: { authorization: `Bearer ${signed.sessionToken}` },
    });
    assert.equal(res.status, 404);
  });

  it('returns job log refs for the owning project and rejects other tenants', async () => {
    const project = await enabled.projectsController.create(
      orgId,
      { name: 'Logs', slug: `logs-${Date.now()}` },
      { type: 'user', userId, sessionId: sessionToken },
    );

    const logs = await enabled.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${project.id}/jobs/job-missing/logs`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(logs.status, 200);
    const body = logs.body as { object: string; logRefs: unknown[] };
    assert.equal(body.object, 'job_logs');
    assert.deepEqual(body.logRefs, []);

    const outsiderSignup = await enabled.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: { email: `logs-out-${Date.now()}@example.com`, password: 'Password123!', name: 'Out' },
    });
    const outsider = outsiderSignup.body as { sessionToken: string };
    const denied = await enabled.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${project.id}/jobs/job-missing/logs`,
      headers: {
        authorization: `Bearer ${outsider.sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(denied.status, 403);

    const anon = await enabled.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${project.id}/jobs/job-missing/logs`,
      headers: { 'x-organization-id': orgId },
    });
    assert.equal(anon.status, 401);
  });
});
