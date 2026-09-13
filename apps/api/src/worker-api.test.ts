import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApiContainer, ApiContainer } from './composition-root.js';

describe('apps/api — Worker Runtime API Routes', () => {
  let container: ApiContainer;
  let userSession: string;
  let orgId: string;
  let projectId: string;
  let projectApiKey: string;
  let otherProjectId: string;

  beforeEach(async () => {
    container = createApiContainer({
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_LEASE_SECRET: 'test-worker-lease-secret-key-1234567890',
    });

    // 1. Sign up user
    const signupRes = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: 'worker-dev@example.com',
        password: 'Password123!',
        name: 'Worker Developer',
      },
    });
    assert.equal(signupRes.status, 201);
    const signupBody = signupRes.body as any;
    userSession = signupBody.sessionToken;

    // 2. Create organization
    const orgRes = await container.orgsController.create(
      { name: 'Worker Corp', slug: 'worker-corp' },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    orgId = orgRes.id;

    // 3. Create project
    const projRes = await container.projectsController.create(
      orgId,
      { name: 'Production', slug: 'prod' },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    projectId = projRes.id;

    // Other project for tenancy isolation tests
    const otherProjRes = await container.projectsController.create(
      orgId,
      { name: 'Staging', slug: 'staging' },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    otherProjectId = otherProjRes.id;

    // 4. Create API Key
    const keyRes = await container.apiKeysController.create(
      orgId,
      projectId,
      { name: 'Prod Worker Key', scopes: ['jobs:enqueue', 'jobs:read', 'workers:run', 'queues:read'] },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    projectApiKey = keyRes.plaintextKey;
  });

  it('executes full worker claim -> heartbeat -> complete flow via HTTP REST API', async () => {
    // 1. Enqueue job
    const enqueueRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'worker-test-job-1',
      },
      body: {
        queue: 'default',
        jobType: 'image.resize',
        payload: { imageId: 'img-123', width: 800 },
        priority: 5,
      },
    });
    assert.equal(enqueueRes.status, 201);
    const enqueuedJob = enqueueRes.body as any;

    await container.jobs.queuePort.projectReady({
      organizationId: orgId,
      projectId,
      queueId: enqueuedJob.queueId,
      jobId: enqueuedJob.id,
      priority: enqueuedJob.priority,
      runAt: new Date(enqueuedJob.runAt),
    });

    // 2. Worker Claim
    const claimRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/claim`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        workerId: 'worker-host-1:pid-100',
        queues: ['default'],
        limit: 1,
      },
    });
    assert.equal(claimRes.status, 200);
    const claimBody = claimRes.body as any;
    assert.equal(claimBody.jobs.length, 1);
    const claimed = claimBody.jobs[0];
    assert.equal(claimed.id, enqueuedJob.id);
    assert.equal(claimed.jobType, 'image.resize');
    assert.equal(claimed.attemptNumber, 1);
    assert.ok(claimed.leaseToken);

    // 3. Worker Heartbeat
    const heartbeatRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/heartbeat`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        leaseToken: claimed.leaseToken,
      },
    });
    assert.equal(heartbeatRes.status, 200);
    const heartbeatBody = heartbeatRes.body as any;
    assert.equal(heartbeatBody.ok, true);
    assert.ok(heartbeatBody.expiresAt);

    // 4. Worker Complete
    const completeRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/complete`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        leaseToken: claimed.leaseToken,
        result: { resizedUrl: 'https://cdn.example.com/img-800.jpg' },
      },
    });
    assert.equal(completeRes.status, 200);
    const completeBody = completeRes.body as any;
    assert.equal(completeBody.id, enqueuedJob.id);
    assert.equal(completeBody.status, 'succeeded');

    // 5. Idempotent complete
    const replayCompleteRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/complete`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        leaseToken: claimed.leaseToken,
      },
    });
    assert.equal(replayCompleteRes.status, 200);
    assert.equal((replayCompleteRes.body as any).status, 'succeeded');

    // 6. Verify GET /v1/projects/:projectId/jobs/:jobId returns succeeded
    const getJobRes = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/jobs/${enqueuedJob.id}`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(getJobRes.status, 200);
    assert.equal((getJobRes.body as any).status, 'succeeded');
  });

  it('executes worker fail with retry transition via HTTP REST API', async () => {
    // 1. Enqueue job
    const enqueueRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'worker-test-job-fail',
      },
      body: {
        queue: 'default',
        jobType: 'webhook.send',
        payload: { target: 'https://external.com' },
        maxAttempts: 3,
      },
    });
    assert.equal(enqueueRes.status, 201);
    const enqueuedJob = enqueueRes.body as any;

    await container.jobs.queuePort.projectReady({
      organizationId: orgId,
      projectId,
      queueId: enqueuedJob.queueId,
      jobId: enqueuedJob.id,
      priority: enqueuedJob.priority,
      runAt: new Date(enqueuedJob.runAt),
    });

    // 2. Claim
    const claimRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/claim`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        workerId: 'worker-fail-test',
        limit: 1,
      },
    });
    assert.equal(claimRes.status, 200);
    const claimed = (claimRes.body as any).jobs[0];

    // 3. Fail retryable
    const failRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/fail`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        leaseToken: claimed.leaseToken,
        errorCode: 'ERR_HTTP_503',
        errorMessage: 'Remote server unavailable',
        retryable: true,
      },
    });
    assert.equal(failRes.status, 200);
    const failBody = failRes.body as any;
    assert.equal(failBody.id, enqueuedJob.id);
    assert.equal(failBody.status, 'retrying');
  });

  it('lists active workers via GET /v1/projects/:projectId/workers', async () => {
    // Claim a job to register presence
    const enqueueRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'worker-presence-job',
      },
      body: {
        queue: 'default',
        jobType: 'presence.test',
        payload: {},
      },
    });
    const enqueuedJob = enqueueRes.body as any;

    await container.jobs.queuePort.projectReady({
      organizationId: orgId,
      projectId,
      queueId: enqueuedJob.queueId,
      jobId: enqueuedJob.id,
      priority: enqueuedJob.priority,
      runAt: new Date(enqueuedJob.runAt),
    });

    await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/claim`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        workerId: 'worker-agent-alpha',
        queues: ['default'],
        limit: 1,
      },
    });

    const listRes = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/workers`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });

    assert.equal(listRes.status, 200);
    const body = listRes.body as any;
    assert.ok(Array.isArray(body.workers));
    assert.equal(body.workers.length, 1);
    assert.equal(body.workers[0].workerId, 'worker-agent-alpha');
    assert.equal(body.workers[0].activeJobCount, 1);
  });

  it('enforces multi-tenancy and authentication on worker endpoints', async () => {
    // 1. Missing auth header returns 401
    const unauthRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/claim`,
      headers: {},
      body: { workerId: 'w1' },
    });
    assert.equal(unauthRes.status, 401);

    // 2. Cross-project access with API key of another project returns 403
    const crossProjRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${otherProjectId}/worker/claim`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: { workerId: 'w1' },
    });
    assert.equal(crossProjRes.status, 403);

    // 3. Invalid lease token returns 409 Conflict Problem+JSON
    const invalidTokenRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/worker/complete`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        leaseToken: 'invalid.tampered.token',
      },
    });
    assert.equal(invalidTokenRes.status, 409);
    assert.equal((invalidTokenRes.body as any).type, 'https://joborc.dev/errors/conflict');
  });
});
