/**
 * Postgres persistence integration: enqueue lands in jobs.* and survives a new container.
 * Skips when DATABASE_URL is unset (CI without Postgres).
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { createApiContainer, type ApiContainer } from './composition-root.js';

const databaseUrl = process.env.DATABASE_URL;

describe('apps/api — Postgres jobs/queues persistence', { skip: !databaseUrl }, () => {
  let pool: pg.Pool;
  let container: ApiContainer;
  let orgId: string;
  let projectId: string;
  let apiKey: string;
  let userId: string;
  let sessionToken: string;

  before(async () => {
    pool = new pg.Pool({ connectionString: databaseUrl });
    container = createApiContainer({
      NODE_ENV: 'test',
      DATABASE_URL: databaseUrl,
      JOBINN_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
    });

    const signupRes = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: {
        email: `pg-persist-${Date.now()}@example.com`,
        password: 'Password123!',
        name: 'PG Persist',
      },
    });
    assert.equal(signupRes.status, 201);
    const signupBody = signupRes.body as { sessionToken: string; user: { id: string } };
    sessionToken = signupBody.sessionToken;
    userId = signupBody.user.id;

    const org = await container.orgsController.create(
      { name: `PG Org ${Date.now()}`, slug: `pg-org-${Date.now()}` },
      { type: 'user', userId, sessionId: sessionToken },
    );
    orgId = org.id;

    const project = await container.projectsController.create(
      orgId,
      { name: 'PG Project', slug: `pg-proj-${Date.now()}` },
      { type: 'user', userId, sessionId: sessionToken },
    );
    projectId = project.id;

    const key = await container.apiKeysController.create(
      orgId,
      projectId,
      {
        name: 'PG Key',
        scopes: ['jobs:enqueue', 'jobs:read', 'queues:read'],
      },
      { type: 'user', userId, sessionId: sessionToken },
    );
    apiKey = key.plaintextKey;
  });

  after(async () => {
    await pool.end();
  });

  it('enqueue persists queue + job rows in Postgres', async () => {
    const idemKey = `pg-persist-${Date.now()}`;
    const res = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${orgId}/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${apiKey}`,
        'idempotency-key': idemKey,
        'x-organization-id': orgId,
      },
      body: {
        queue: 'default',
        jobType: 'pg.persist.check',
        payload: { ok: true },
      },
    });

    assert.equal(res.status, 201, JSON.stringify(res.body));
    const job = res.body as { id: string; queueId: string };

    const queueRows = await pool.query(
      `SELECT id, name, organization_id, project_id FROM jobs.queues
       WHERE project_id = $1 AND name = 'default' AND deleted_at IS NULL`,
      [projectId],
    );
    assert.equal(queueRows.rowCount, 1);
    assert.equal(queueRows.rows[0].organization_id, orgId);

    const jobRows = await pool.query(
      `SELECT id, organization_id, project_id, status, job_type FROM jobs.jobs WHERE id = $1`,
      [job.id],
    );
    assert.equal(jobRows.rowCount, 1);
    assert.equal(jobRows.rows[0].organization_id, orgId);
    assert.equal(jobRows.rows[0].project_id, projectId);
    assert.equal(jobRows.rows[0].status, 'queued');
    assert.equal(jobRows.rows[0].job_type, 'pg.persist.check');

    // New container (simulates API restart) still lists the job from Postgres
    const restarted = createApiContainer({
      NODE_ENV: 'test',
      DATABASE_URL: databaseUrl,
      JOBINN_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
    });
    const list = await restarted.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/projects/${projectId}/jobs`,
      headers: {
        authorization: `Bearer ${apiKey}`,
        'x-organization-id': orgId,
      },
      query: { limit: '50' },
    });
    assert.equal(list.status, 200);
    const body = list.body as { data: Array<{ id: string }> };
    assert.ok(body.data.some((j) => j.id === job.id));

    const queuesList = await restarted.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/projects/${projectId}/queues`,
      headers: {
        authorization: `Bearer ${apiKey}`,
        'x-organization-id': orgId,
      },
    });
    assert.equal(queuesList.status, 200);
    const qBody = queuesList.body as { data: Array<{ name: string }> };
    assert.ok(qBody.data.some((q) => q.name === 'default'));
  });

  it('refuses production boot without DATABASE_URL', () => {
    assert.throws(
      () =>
        createApiContainer({
          NODE_ENV: 'production',
          JOBINN_PEPPER_SECRET: 'x',
        }),
      /DATABASE_URL is required in production/,
    );
  });
});
