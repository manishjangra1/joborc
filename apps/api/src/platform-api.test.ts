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

describe('apps/api — Platform workflows & alerts', () => {
  let container: ApiContainer;
  let sessionToken: string;
  let userId: string;
  let orgId: string;
  let projectId: string;

  beforeEach(async () => {
    container = createApiContainer({
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_FF_AUDIT: 'true',
      JOBORC_FF_WORKFLOWS: 'true',
      JOBORC_FF_ALERTS: 'true',
    });

    const signup = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: `wf-${Date.now()}@example.com`,
        password: 'Password123!',
        name: 'WF User',
      },
    });
    const body = signup.body as { sessionToken: string; user: { id: string } };
    sessionToken = body.sessionToken;
    userId = body.user.id;

    const org = await container.orgsController.create(
      { name: 'WF Org', slug: `wf-org-${Date.now()}` },
      { type: 'user', userId, sessionId: sessionToken },
    );
    orgId = org.id;

    const project = await container.projectsController.create(
      orgId,
      { name: 'WF Project', slug: `wf-proj-${Date.now()}` },
      { type: 'user', userId, sessionId: sessionToken },
    );
    projectId = project.id;
  });

  it('creates workflow, publishes, triggers, and lists executions', async () => {
    const create = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/workflows`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
        'content-type': 'application/json',
      },
      body: {
        name: 'Echo chain',
        definition: {
          steps: [{ id: 's1', jobType: 'demo.echo', payload: { msg: 'hi' } }],
        },
      },
    });
    assert.equal(create.status, 201);
    const wf = create.body as { id: string; status: string };
    assert.ok(wf.id);

    const publish = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/workflows/${wf.id}/publish`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(publish.status, 200);
    assert.equal((publish.body as { status: string }).status, 'active');

    const trigger = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/workflows/${wf.id}/trigger`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
        'idempotency-key': `wf-trigger-${Date.now()}`,
      },
    });
    assert.equal(trigger.status, 202);
    const execution = trigger.body as { id: string; definitionId: string };
    assert.equal(execution.definitionId, wf.id);

    const executions = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/workflows/${wf.id}/executions`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(executions.status, 200);
    const execBody = executions.body as { data: unknown[] };
    assert.ok(execBody.data.length >= 1);
  });

  it('creates and lists alert rules', async () => {
    const create = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/alerts`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
        'content-type': 'application/json',
      },
      body: {
        name: 'Failure spike',
        conditionType: 'job_failures',
        threshold: 5,
        windowSeconds: 300,
      },
    });
    assert.equal(create.status, 201);

    const list = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/alerts`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(list.status, 200);
    const body = list.body as { data: Array<{ name: string }> };
    assert.ok(body.data.some((r) => r.name === 'Failure spike'));
  });

  it('filters audit events by projectId', async () => {
    await container.platform.auditUseCases.record({
      organizationId: orgId,
      projectId,
      action: 'test.project_scoped',
      actor: { type: 'user', id: userId },
    });
    await container.platform.auditUseCases.record({
      organizationId: orgId,
      projectId: null,
      action: 'test.org_scoped',
      actor: { type: 'user', id: userId },
    });

    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/audit?projectId=${projectId}&limit=50`,
      headers: { authorization: `Bearer ${sessionToken}` },
    });
    assert.equal(res.status, 200);
    const payload = res.body as { events: Array<{ action: string; projectId?: string | null }> };
    assert.ok(payload.events.every((e) => e.projectId === projectId));
    assert.ok(payload.events.some((e) => e.action === 'test.project_scoped'));
    assert.equal(payload.events.some((e) => e.action === 'test.org_scoped'), false);
  });

  it('returns 404 for missing job log access ref', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/jobs/job-missing/logs/log-ref-missing/access`,
      headers: {
        authorization: `Bearer ${sessionToken}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(res.status, 404);
    const problem = res.body as { code?: string };
    assert.equal(problem.code, 'JOBORC-LOGS-NOT-FOUND');
  });
});

describe('apps/api — production ship (realtime)', () => {
  it('refuses production boot with JOBORC_FF_REALTIME=true without REDIS_URL', () => {
    assert.throws(
      () =>
        createApiContainer({
          NODE_ENV: 'production',
          DATABASE_URL: 'postgresql://joborc:joborc@localhost:5432/joborc',
          JOBORC_FF_REALTIME: 'true',
          JOBORC_PEPPER_SECRET: 'prod_pepper_secret_at_least_32_chars_ok',
          JOBORC_LEASE_SECRET: 'prod_lease_secret_at_least_32_chars_ok',
          JOBORC_SECRETS_KEK: 'prod_secrets_kek_at_least_32_chars_okxx',
          JOBORC_OPERATOR_TOKEN: 'prod_operator_token_16+',
          SMTP_HOST: 'smtp.example.com',
          SMTP_FROM: 'noreply@example.com',
          PADDLE_API_KEY: 'pdl_live_prod_test_key_not_mock',
          PADDLE_WEBHOOK_SECRET: 'pdl_ntfset_prod_test_secret',
          PADDLE_ENV: 'production',
        }),
      /REDIS_URL is required in production/,
    );
  });
});
