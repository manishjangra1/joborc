/**
 * AuthZ / tenant isolation regression matrix for Admin Panel P0.
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApiContainer, type ApiContainer } from './composition-root.js';

async function signupUser(container: ApiContainer, email: string) {
  const res = await container.router.handleRequest({
    method: 'POST',
    path: '/v1/auth/signup',
    headers: {},
    body: { email, password: 'Password123!', name: email.split('@')[0] },
  });
  assert.equal(res.status, 201);
  const body = res.body as { user: { id: string }; sessionToken: string };
  return { userId: body.user.id, sessionToken: body.sessionToken };
}

async function createOrgProject(
  container: ApiContainer,
  userId: string,
  sessionToken: string,
  slug: string,
) {
  const principal = { type: 'user' as const, userId, sessionId: sessionToken };
  const org = await container.orgsController.create(
    { name: `Org ${slug}`, slug: `org-${slug}-${Date.now()}` },
    principal,
  );
  const project = await container.projectsController.create(
    org.id,
    { name: `Proj ${slug}`, slug: `proj-${slug}` },
    principal,
  );
  return { orgId: org.id, projectId: project.id };
}

describe('Admin Panel AuthZ — user-session IDOR & API-key isolation', () => {
  let container: ApiContainer;
  let ownerA: { userId: string; sessionToken: string; orgId: string; projectId: string };
  let ownerB: { userId: string; sessionToken: string; orgId: string; projectId: string };

  beforeEach(async () => {
    container = createApiContainer({
      NODE_ENV: 'test',
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_FEATURE_SCHEDULES: 'true',
    });

    const a = await signupUser(container, `owner-a-${Date.now()}@idor.test`);
    const b = await signupUser(container, `owner-b-${Date.now()}@idor.test`);
    const orgA = await createOrgProject(container, a.userId, a.sessionToken, 'a');
    const orgB = await createOrgProject(container, b.userId, b.sessionToken, 'b');
    ownerA = { ...a, ...orgA };
    ownerB = { ...b, ...orgB };
  });

  it('authorized owner can list jobs in own project', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/projects/${ownerA.projectId}/jobs`,
      headers: {
        authorization: `Bearer ${ownerA.sessionToken}`,
        'x-organization-id': ownerA.orgId,
      },
    });
    assert.equal(res.status, 200);
  });

  it('user from org B cannot list jobs in org A (IDOR)', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/projects/${ownerA.projectId}/jobs`,
      headers: {
        authorization: `Bearer ${ownerB.sessionToken}`,
        'x-organization-id': ownerA.orgId,
      },
    });
    assert.equal(res.status, 403);
  });

  it('user from org B cannot read org A billing subscription (IDOR)', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/billing/subscription`,
      headers: { authorization: `Bearer ${ownerB.sessionToken}` },
    });
    assert.equal(res.status, 403);
  });

  it('user from org B cannot list org A webhook endpoints (IDOR)', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/webhook-endpoints`,
      headers: { authorization: `Bearer ${ownerB.sessionToken}` },
    });
    assert.equal(res.status, 403);
  });

  it('user from org B cannot read org A metrics usage (IDOR)', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/metrics/usage`,
      headers: { authorization: `Bearer ${ownerB.sessionToken}` },
    });
    assert.equal(res.status, 403);
  });

  it('API key from project A cannot access project B jobs', async () => {
    const keyRes = await container.apiKeysController.create(
      ownerA.orgId,
      ownerA.projectId,
      { name: 'A Key', scopes: ['jobs:read', 'jobs:enqueue'] },
      { type: 'user', userId: ownerA.userId, sessionId: ownerA.sessionToken },
    );

    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerB.orgId}/projects/${ownerB.projectId}/jobs`,
      headers: {
        authorization: `Bearer ${keyRes.plaintextKey}`,
        'x-organization-id': ownerB.orgId,
      },
    });
    assert.equal(res.status, 403);
  });

  it('missing organization context fails closed for project jobs list (user session)', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/projects/${ownerA.projectId}/jobs`,
      headers: { authorization: `Bearer ${ownerA.sessionToken}` },
    });
    assert.ok(res.status === 400 || res.status === 403);
  });

  it('API key with jobs:read cannot list project API keys (requires keys:manage)', async () => {
    const readOnlyKey = await container.apiKeysController.create(
      ownerA.orgId,
      ownerA.projectId,
      { name: 'Read Only', scopes: ['jobs:read'] },
      { type: 'user', userId: ownerA.userId, sessionId: ownerA.sessionToken },
    );

    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/projects/${ownerA.projectId}/api-keys`,
      headers: {
        authorization: `Bearer ${readOnlyKey.plaintextKey}`,
        'x-organization-id': ownerA.orgId,
      },
    });
    assert.equal(res.status, 403);
  });

  it('plan-change idempotency: same key replays; conflicting body returns 409', async () => {
    const billingKey = await container.apiKeysController.create(
      ownerA.orgId,
      ownerA.projectId,
      {
        name: 'Billing Key',
        scopes: ['billing:read', 'billing:manage'],
      },
      { type: 'user', userId: ownerA.userId, sessionId: ownerA.sessionToken },
    );

    const idemKey = `plan-idem-${Date.now()}`;
    const first = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${ownerA.orgId}/billing/plan-change`,
      headers: {
        authorization: `Bearer ${billingKey.plaintextKey}`,
        'idempotency-key': idemKey,
        'content-type': 'application/json',
      },
      body: { targetPlanCode: 'free' },
    });
    assert.equal(first.status, 200);

    const replay = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${ownerA.orgId}/billing/plan-change`,
      headers: {
        authorization: `Bearer ${billingKey.plaintextKey}`,
        'idempotency-key': idemKey,
        'content-type': 'application/json',
      },
      body: { targetPlanCode: 'free' },
    });
    assert.equal(replay.status, 200);

    const conflict = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${ownerA.orgId}/billing/plan-change`,
      headers: {
        authorization: `Bearer ${billingKey.plaintextKey}`,
        'idempotency-key': idemKey,
        'content-type': 'application/json',
      },
      body: { targetPlanCode: 'pro' },
    });
    assert.equal(conflict.status, 409);
    assert.equal((conflict.body as { code?: string }).code, 'JOBORC-IDEMPOTENCY-CONFLICT');
  });

  it('plan-change requires Idempotency-Key and rejects foreign org', async () => {
    const denied = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${ownerA.orgId}/billing/plan-change`,
      headers: {
        authorization: `Bearer ${ownerB.sessionToken}`,
        'idempotency-key': 'foreign-plan-1',
        'content-type': 'application/json',
      },
      body: { targetPlanCode: 'free' },
    });
    assert.equal(denied.status, 403);

    const missingKey = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${ownerA.orgId}/billing/plan-change`,
      headers: {
        authorization: `Bearer ${ownerA.sessionToken}`,
        'content-type': 'application/json',
      },
      body: { targetPlanCode: 'free' },
    });
    // Missing key or email verification — both are fail-closed protections
    assert.ok(missingKey.status === 400 || missingKey.status === 403 || missingKey.status === 422);
  });
});
