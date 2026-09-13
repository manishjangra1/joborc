import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApiContainer, ApiContainer } from './composition-root.js';

describe('Apps/API HTTP Routing & Controller Integration', () => {
  let container: ApiContainer;

  beforeEach(() => {
    container = createApiContainer({
      NODE_ENV: 'test',
      JOBORC_PEPPER_SECRET: 'test-pepper-12345',
    });
  });

  it('POST /v1/auth/signup creates user and session without organization or project', async () => {
    const res = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: { 'content-type': 'application/json' },
      body: {
        email: 'founder@startup.io',
        password: 'secure-password-123',
        name: 'Founder',
      },
    });

    assert.equal(res.status, 201);
    const body = res.body as any;
    assert.equal(body.user.email, 'founder@startup.io');
    assert.ok(body.sessionToken);
    assert.equal(body.organization, undefined);
    assert.equal(body.project, undefined);
  });

  it('POST /v1/auth/login returns session token and Set-Cookie header', async () => {
    // Signup first
    await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: { 'content-type': 'application/json' },
      body: {
        email: 'developer@startup.io',
        password: 'secure-password-123',
      },
    });

    // Login
    const loginRes = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/login',
      headers: { 'content-type': 'application/json' },
      body: {
        email: 'developer@startup.io',
        password: 'secure-password-123',
      },
    });

    assert.equal(loginRes.status, 200);
    const loginBody = loginRes.body as any;
    assert.ok(loginBody.sessionToken.startsWith('jsess_'));
    assert.ok(loginRes.headers['Set-Cookie']?.includes('joborc_session='));

    // Authenticated GET /v1/auth/me
    const meRes = await container.router.handleRequest({
      method: 'GET',
      path: '/v1/auth/me',
      headers: {
        authorization: `Bearer ${loginBody.sessionToken}`,
      },
    });

    assert.equal(meRes.status, 200);
    const meBody = meRes.body as any;
    assert.equal(meBody.email, 'developer@startup.io');
  });

  it('OAuth endpoints return 501 Problem+JSON per MVP spec', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: '/v1/auth/oauth/google/start',
      headers: {},
    });

    assert.equal(res.status, 501);
    const body = res.body as any;
    assert.equal(body.code, 'JOBORC-AUTH-NOT-IMPLEMENTED');
  });

  it('Gateway API Key verification with Bearer token authentication', async () => {
    // 1. Signup & create org + project
    const signupRes = await container.authController.signup({
      email: 'admin@keys.io',
      password: 'password-123',
    });
    const org = await container.orgsController.create(
      { name: 'Keys Org', slug: 'keys-org' },
      { type: 'user', userId: signupRes.user.id, sessionId: 's1' }
    );
    const project = await container.projectsController.create(
      org.id,
      { name: 'Keys Project', slug: 'keys-project' },
      { type: 'user', userId: signupRes.user.id, sessionId: 's1' }
    );
    const projectId = project.id;

    // 2. Create API key
    const keyResult = await container.apiKeysController.create(
      org.id,
      projectId,
      {
        name: 'Worker Machine Key',
        scopes: ['jobs:enqueue', 'queues:read'],
      },
      { type: 'user', userId: signupRes.user.id, sessionId: 's1' }
    );

    assert.ok(keyResult.plaintextKey.startsWith('jk_live_'));

    // 3. Resolve principal via Gateway router
    const resolvedPrincipal = await container.router.resolvePrincipal({
      method: 'POST',
      path: '/v1/jobs',
      headers: {
        authorization: `Bearer ${keyResult.plaintextKey}`,
      },
    });

    assert.ok(resolvedPrincipal);
    assert.equal(resolvedPrincipal.type, 'api_key');
    if (resolvedPrincipal.type === 'api_key') {
      assert.equal(resolvedPrincipal.organizationId, org.id);
      assert.equal(resolvedPrincipal.projectId, projectId);
      assert.deepEqual(resolvedPrincipal.scopes, ['jobs:enqueue', 'queues:read']);
    }
  });

  it('sessions list/revoke and members list are routed', async () => {
    const signup = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: { 'content-type': 'application/json' },
      body: {
        email: 'owner@acme.test',
        password: 'secure-password-123',
        name: 'Owner',
      },
    });
    assert.equal(signup.status, 201);
    const token = (signup.body as { sessionToken: string }).sessionToken;
    const userId = (signup.body as { user: { id: string } }).user.id;
    const auth = { authorization: `Bearer ${token}` };

    const org = await container.orgsController.create(
      { name: 'Acme', slug: 'acme' },
      { type: 'user', userId, sessionId: 's1' },
    );
    const orgId = org.id;

    const sessions = await container.router.handleRequest({
      method: 'GET',
      path: '/v1/auth/sessions',
      headers: auth,
    });
    assert.equal(sessions.status, 200);
    assert.ok(Array.isArray(sessions.body));

    const members = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/members`,
      headers: auth,
    });
    assert.equal(members.status, 200);
    assert.ok(Array.isArray(members.body));
    assert.ok((members.body as unknown[]).length >= 1);

    const invitations = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${orgId}/invitations`,
      headers: auth,
    });
    assert.equal(invitations.status, 200);
    assert.ok(Array.isArray(invitations.body));
  });
});
