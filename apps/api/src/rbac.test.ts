/**
 * Enterprise RBAC regression tests.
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

describe('Enterprise RBAC', () => {
  let container: ApiContainer;
  let ownerA: { userId: string; sessionToken: string; orgId: string; projectId: string };
  let memberB: { userId: string; sessionToken: string; orgId: string; projectId: string };

  beforeEach(async () => {
    container = createApiContainer({
      NODE_ENV: 'test',
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
    });

    const ownerEmail = `rbac-owner-${Date.now()}@test.local`;
    const inviteeEmail = `rbac-viewer-${Date.now()}@test.local`;
    const owner = await signupUser(container, ownerEmail);
    const invitee = await signupUser(container, inviteeEmail);
    const orgA = await createOrgProject(container, owner.userId, owner.sessionToken, 'rbac-a');

    const inviteRes = await container.router.handleRequest({
      method: 'POST',
      path: `/v1/organizations/${orgA.orgId}/invitations`,
      headers: {
        authorization: `Bearer ${owner.sessionToken}`,
        'content-type': 'application/json',
      },
      body: { email: inviteeEmail, role: 'member' },
    });
    assert.equal(inviteRes.status, 201);
    const inviteUrl = (inviteRes.body as { inviteUrl: string }).inviteUrl;
    const token = new URL(inviteUrl, 'https://app.joborc.test').searchParams.get('token');
    assert.ok(token);

    const acceptRes = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/invitations/accept',
      headers: {
        authorization: `Bearer ${invitee.sessionToken}`,
        'content-type': 'application/json',
      },
      body: { token },
    });
    assert.equal(acceptRes.status, 200);

    const demoteRes = await container.router.handleRequest({
      method: 'PATCH',
      path: `/v1/organizations/${orgA.orgId}/members/${invitee.userId}`,
      headers: {
        authorization: `Bearer ${owner.sessionToken}`,
        'content-type': 'application/json',
      },
      body: { role: 'viewer' },
    });
    assert.equal(demoteRes.status, 204);

    ownerA = { ...owner, ...orgA };
    memberB = { ...invitee, orgId: orgA.orgId, projectId: orgA.projectId };
  });

  it('viewer cannot manage members (change role)', async () => {
    const res = await container.router.handleRequest({
      method: 'PATCH',
      path: `/v1/organizations/${ownerA.orgId}/members/${ownerA.userId}`,
      headers: {
        authorization: `Bearer ${memberB.sessionToken}`,
        'content-type': 'application/json',
      },
      body: { role: 'member' },
    });
    assert.equal(res.status, 403);
  });

  it('cannot self-escalate to owner via changeRole', async () => {
    const res = await container.router.handleRequest({
      method: 'PATCH',
      path: `/v1/organizations/${ownerA.orgId}/members/${memberB.userId}`,
      headers: {
        authorization: `Bearer ${memberB.sessionToken}`,
        'content-type': 'application/json',
      },
      body: { role: 'owner' },
    });
    assert.ok(res.status === 403 || res.status === 422);
  });

  it('foreign org denied for role catalog', async () => {
    const outsider = await signupUser(container, `rbac-outsider-${Date.now()}@test.local`);
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/roles`,
      headers: { authorization: `Bearer ${outsider.sessionToken}` },
    });
    assert.equal(res.status, 403);
  });

  it('owner can read role catalog', async () => {
    const res = await container.router.handleRequest({
      method: 'GET',
      path: `/v1/organizations/${ownerA.orgId}/roles`,
      headers: { authorization: `Bearer ${ownerA.sessionToken}` },
    });
    assert.equal(res.status, 200);
    const body = res.body as Array<{ name: string; permissions: string[] }>;
    assert.ok(body.some((r) => r.name === 'admin'));
    assert.ok(body.find((r) => r.name === 'owner')?.permissions.includes('roles:manage'));
  });
});
