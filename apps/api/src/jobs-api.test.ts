import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApiContainer, ApiContainer } from './composition-root.js';
import { InMemoryUnitOfWorkFactory } from '@joborc/infra-jobs-postgres';

describe('apps/api — Jobs & Queues API (PC-01 Critical Path)', () => {
  let container: ApiContainer;
  let userSession: string;
  let orgId: string;
  let projectId: string;
  let projectApiKey: string;

  beforeEach(async () => {
    container = createApiContainer({
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
    });

    // 1. Sign up user
    const signupRes = await container.router.handleRequest({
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

    // 2. Create organization
    const orgRes = await container.orgsController.create(
      { name: 'Acme Corp', slug: 'acme-corp' },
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

    // 4. Create API Key
    const keyRes = await container.apiKeysController.create(
      orgId,
      projectId,
      { name: 'Prod API Key', scopes: ['jobs:enqueue', 'jobs:read', 'jobs:cancel', 'jobs:retry', 'queues:read', 'queues:write'] },
      { type: 'user', userId: signupBody.user.id, sessionId: userSession }
    );
    projectApiKey = keyRes.plaintextKey;
  });

  it('PC-01: Enqueue with project API key returns 201, persists job and outbox row', async () => {
    const res = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'pc01-test-key-1',
      },
      body: {
        queue: 'default',
        jobType: 'email.welcome',
        payload: { userId: '123', email: 'user@example.com' },
        priority: 10,
        maxAttempts: 5,
      },
    });

    assert.equal(res.status, 201);
    const job = res.body as any;
    assert.ok(job.id);
    assert.equal(job.jobType, 'email.welcome');
    assert.equal(job.status, 'queued');
    assert.equal(job.priority, 10);
    assert.equal(job.payloadStorage, 'inline');

    // Verify outbox row in container
    const outbox = (container.jobs.uowFactory as InMemoryUnitOfWorkFactory).globalOutbox.messages;
    assert.equal(outbox.length, 1);
    assert.equal(outbox[0]?.eventType, 'joborc.jobs.job.enqueued.v1');
    assert.equal(outbox[0]?.aggregateId, job.id);
  });

  it('PC-01: Replay same Idempotency-Key + body returns 201 with Idempotency-Replayed header', async () => {
    const first = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'idem-replay-key',
      },
      body: {
        jobType: 'email.welcome',
        payload: { userId: '123' },
      },
    });
    assert.equal(first.status, 201);
    assert.equal(first.headers['Idempotency-Replayed'], undefined);

    const second = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'idem-replay-key',
      },
      body: {
        jobType: 'email.welcome',
        payload: { userId: '123' },
      },
    });
    assert.equal(second.status, 201);
    assert.equal(second.headers['Idempotency-Replayed'], 'true');
    assert.equal((second.body as any).id, (first.body as any).id);
  });

  it('PC-01: Same Idempotency-Key with different body returns 409 JOBORC-CONFLICT-IDEMPOTENCY', async () => {
    await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'conflict-idem-key',
      },
      body: {
        jobType: 'email.welcome',
        payload: { userId: '123' },
      },
    });

    const conflict = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'conflict-idem-key',
      },
      body: {
        jobType: 'email.welcome',
        payload: { userId: '456' }, // different body
      },
    });

    assert.equal(conflict.status, 409);
    assert.equal((conflict.body as any).code, 'JOBORC-CONFLICT-IDEMPOTENCY');
  });

  it('Missing Idempotency-Key returns 400 JOBORC-VALIDATION-IDEMPOTENCY_KEY', async () => {
    const res = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        jobType: 'email.welcome',
        payload: {},
      },
    });

    assert.equal(res.status, 400);
    assert.equal((res.body as any).code, 'JOBORC-VALIDATION-IDEMPOTENCY_KEY');
  });

  it('Externalizes payload > 32 KiB via BlobStore and hydrates transparently on GET', async () => {
    // Large payload: 40 KiB
    const largeData = 'x'.repeat(40 * 1024);
    const res = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'large-payload-key',
      },
      body: {
        jobType: 'data.process',
        payload: { data: largeData },
      },
    });

    assert.equal(res.status, 201);
    const enqueued = res.body as any;
    assert.equal(enqueued.payloadStorage, 'object');

    // GET /v1/projects/{projectId}/jobs/{jobId} hydrates payload transparently
    const getRes = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/jobs/${enqueued.id}`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });

    assert.equal(getRes.status, 200);
    const hydrated = getRes.body as any;
    assert.equal(hydrated.id, enqueued.id);
    assert.equal(hydrated.payload.data, largeData);
  });

  it('Cross-tenant lookup returns 404 (not 403)', async () => {
    // Create second org and second project
    const org2 = await container.orgsController.create(
      { name: 'Beta Org', slug: 'beta-org' },
      { type: 'user', userId: 'user-beta', sessionId: 's-beta' }
    );
    const proj2 = await container.projectsController.create(
      org2.id,
      { name: 'Beta Project', slug: 'beta-proj' },
      { type: 'user', userId: 'user-beta', sessionId: 's-beta' }
    );
    const key2 = await container.apiKeysController.create(
      org2.id,
      proj2.id,
      { name: 'Beta Key', scopes: ['jobs:read', 'jobs:enqueue'] },
      { type: 'user', userId: 'user-beta', sessionId: 's-beta' }
    );

    // Enqueue job in Project 1
    const enq = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'org1-job-key',
      },
      body: {
        jobType: 'test.job',
        payload: {},
      },
    });
    const jobId = (enq.body as any).id;

    // Try accessing Project 1's job using Project 2 credentials
    const crossTenantGet = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${proj2.id}/jobs/${jobId}`,
      headers: {
        authorization: `Bearer ${key2.plaintextKey}`,
      },
    });

    assert.equal(crossTenantGet.status, 404);
    assert.equal((crossTenantGet.body as any).code, 'JOBORC-NOT_FOUND-JOB');
  });

  it('Queues CRUD and Cancel / Replay flows work end-to-end via REST API', async () => {
    // 1. Create Queue
    const createQ = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/queues`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        name: 'webhooks',
        concurrencyLimit: 20,
        visibilityTimeoutSeconds: 45,
      },
    });
    assert.equal(createQ.status, 201);
    assert.equal((createQ.body as any).name, 'webhooks');

    // 2. Get Queue
    const getQ = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/queues/webhooks`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(getQ.status, 200);
    assert.equal((getQ.body as any).concurrencyLimit, 20);

    // 3. Patch Queue
    const patchQ = await container.router.handleRequest({
      method: 'PATCH',
      path: `/v1/projects/${projectId}/queues/webhooks`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
      body: {
        concurrencyLimit: 30,
        isPaused: true,
      },
    });
    assert.equal(patchQ.status, 200);
    assert.equal((patchQ.body as any).concurrencyLimit, 30);
    assert.equal((patchQ.body as any).isPaused, true);

    // 4. Enqueue into new queue
    const enq = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
        'idempotency-key': 'webhook-1',
      },
      body: {
        queue: 'webhooks',
        jobType: 'webhook.send',
        payload: { target: 'https://api.example.com/hook' },
      },
    });
    assert.equal(enq.status, 201);
    const jobId = (enq.body as any).id;

    // 5. Cancel job
    const cancelRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/projects/${projectId}/jobs/${jobId}/cancel`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal((cancelRes.body as any).status, 'cancelled');

    // 6. List jobs
    const listRes = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${projectId}/jobs?queue=webhooks`,
      headers: {
        authorization: `Bearer ${projectApiKey}`,
      },
    });
    assert.equal(listRes.status, 200);
    assert.equal((listRes.body as any).data.length, 1);
  });
});
