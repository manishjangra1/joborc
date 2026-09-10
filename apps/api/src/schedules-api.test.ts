import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApiContainer, ApiContainer } from './composition-root.js';

describe('apps/api — Schedules API (Feature Flagged & Contract)', () => {
  let containerDisabled: ApiContainer;
  let containerEnabled: ApiContainer;
  let userSession: string;
  let orgId: string;
  let projectId: string;
  let projectApiKey: string;

  beforeEach(async () => {
    containerDisabled = createApiContainer({
      JOBINN_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBINN_FF_SCHEDULES: 'false',
    });

    containerEnabled = createApiContainer({
      JOBINN_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBINN_FF_SCHEDULES: 'true',
    });

    // Sign up user on containerEnabled
    const signupRes = await containerEnabled.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: 'developer@example.com',
        password: 'Password123!',
        name: 'Developer One',
      },
    });
    assert.equal(signupRes.status, 201);
    const signupBody = signupRes.body as any;
    userSession = signupBody.sessionToken;

    // Create org
    const orgRes = await containerEnabled.orgsController.create(
      { name: 'Acme Corp', slug: 'acme-corp' },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    orgId = orgRes.id;

    // Create project
    const projRes = await containerEnabled.projectsController.create(
      orgId,
      { name: 'Production', slug: 'prod' },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    projectId = projRes.id;

    // Create API Key with schedules:write & schedules:read
    const keyRes = await containerEnabled.apiKeysController.create(
      orgId,
      projectId,
      { name: 'Sched API Key', scopes: ['schedules:write', 'schedules:read'] },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    projectApiKey = keyRes.plaintextKey;

    // Set up user & key on containerDisabled too
    const signupDisRes = await containerDisabled.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: 'developer@example.com',
        password: 'Password123!',
        name: 'Developer One',
      },
    });
    const signupDisBody = signupDisRes.body as any;
    const orgDisRes = await containerDisabled.orgsController.create(
      { name: 'Acme Corp', slug: 'acme-corp' },
      { type: 'user', userId: signupDisBody.user.id, sessionId: signupDisBody.sessionToken }
    );
    const projDisRes = await containerDisabled.projectsController.create(
      orgDisRes.id,
      { name: 'Production', slug: 'prod' },
      { type: 'user', userId: signupDisBody.user.id, sessionId: signupDisBody.sessionToken }
    );
    const keyDisRes = await containerDisabled.apiKeysController.create(
      orgDisRes.id,
      projDisRes.id,
      { name: 'Sched API Key', scopes: ['schedules:write', 'schedules:read'] },
      { type: 'user', userId: signupDisBody.user.id, sessionId: signupDisBody.sessionToken }
    );
    disabledKey = keyDisRes.plaintextKey;
    disabledProjectId = projDisRes.id;
  });

  let disabledKey: string;
  let disabledProjectId: string;

  it('returns 404 for all schedule endpoints when JOBINN_FF_SCHEDULES is false (fail-closed)', async () => {
    const res = await containerDisabled.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${disabledProjectId}/schedules`,
      headers: {
        authorization: `Bearer ${disabledKey}`,
        'content-type': 'application/json',
      },
      body: {
        name: 'nightly-run',
        kind: 'cron',
        cronExpression: '0 0 * * *',
        timezone: 'UTC',
        jobType: 'nightly.task',
      },
    });

    assert.equal(res.status, 404);
  });

  it('creates a cron schedule with 201 when JOBINN_FF_SCHEDULES is true', async () => {
    const res = await containerEnabled.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/schedules`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'content-type': 'application/json',
      },
      body: {
        name: 'nightly-report',
        kind: 'cron',
        cronExpression: '0 0 * * *',
        timezone: 'America/New_York',
        queue: 'default',
        jobType: 'report.generate',
        payload: { type: 'daily' },
        overlapPolicy: 'forbid',
        catchUpPolicy: 'skip',
      },
    });

    assert.equal(res.status, 201);
    const body = res.body as any;
    assert.equal(body.name, 'nightly-report');
    assert.equal(body.timezone, 'America/New_York');
    assert.equal(body.status, 'active');
    assert.ok(body.nextRunAt);

    // Get schedule
    const getRes = await containerEnabled.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/schedules/${body.id}`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(getRes.status, 200);
    assert.equal((getRes.body as any).id, body.id);

    // List schedules
    const listRes = await containerEnabled.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/schedules`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(listRes.status, 200);
    assert.equal((listRes.body as any).items.length, 1);

    // Pause schedule
    const pauseRes = await containerEnabled.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/schedules/${body.id}/pause`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(pauseRes.status, 200);
    assert.equal((pauseRes.body as any).status, 'paused');

    // Resume schedule
    const resumeRes = await containerEnabled.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/schedules/${body.id}/resume`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(resumeRes.status, 200);
    assert.equal((resumeRes.body as any).status, 'active');

    // List runs
    const runsRes = await containerEnabled.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/schedules/${body.id}/runs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(runsRes.status, 200);
    assert.equal((runsRes.body as any).items.length, 0);
  });

  it('returns 400 with validation problem for invalid cron expression or timezone', async () => {
    const res = await containerEnabled.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/schedules`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'content-type': 'application/json',
      },
      body: {
        name: 'bad-cron-schedule',
        kind: 'cron',
        cronExpression: 'invalid-cron',
        timezone: 'UTC',
        jobType: 'test.job',
      },
    });

    assert.equal(res.status, 400);
    const body = res.body as any;
    assert.equal(body.code, 'JOBINN-VALIDATION-CRON');
  });
});
