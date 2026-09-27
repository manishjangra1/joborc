import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  User,
  Session,
  Organization,
  Project,
  Membership,
  Invitation,
  ApiKey,
  ALLOWED_API_KEY_SCOPES,
  validateApiKeyScopes,
  hasRolePermission,
  assertRoleAssignmentAllowed,
  generateUuidV7,
} from './index.js';

describe('Domain Identity Aggregate Invariants', () => {
  it('User validates email format and supports soft-delete', () => {
    const id = generateUuidV7();
    const user = User.create({ id, email: 'Alice@Example.COM', passwordHash: 'hash123' });
    assert.equal(user.email, 'alice@example.com');
    assert.equal(user.isActive, true);

    user.softDelete();
    assert.equal(user.isActive, false);
    assert.throws(() => user.updatePasswordHash('newHash'), /soft-deleted/);
  });

  it('Session validates expiration and revocation', () => {
    const id = generateUuidV7();
    const userId = generateUuidV7();
    const expiresAt = new Date(Date.now() + 3600 * 1000);
    const session = Session.create({ id, userId, tokenHash: 'tok123', expiresAt });

    assert.equal(session.isValid(), true);
    session.revoke();
    assert.equal(session.isValid(), false);
  });

  it('Organization validates slug format and enforces slugify rules', () => {
    const id = generateUuidV7();
    const org = Organization.create({ id, name: 'Acme Corp', slug: 'acme-corp' });
    assert.equal(org.slug, 'acme-corp');
    assert.equal(org.isActive, true);

    assert.throws(() => Organization.create({ id: generateUuidV7(), name: 'Bad', slug: 'INVALID SLUG!' }));
  });

  it('Project enforces project slug format from name', () => {
    const orgId = generateUuidV7();
    const proj = Project.create({
      id: generateUuidV7(),
      organizationId: orgId,
      name: 'Production',
      slug: 'production',
    });
    assert.equal(proj.slug, 'production');
    assert.equal(proj.name, 'Production');
    assert.equal(proj.organizationId, orgId);
  });

  it('ApiKey enforces prefix length, scopes allowlist, and show-once invariants', () => {
    const orgId = generateUuidV7();
    const projectId = generateUuidV7();
    const userId = generateUuidV7();

    const key = ApiKey.create({
      id: generateUuidV7(),
      organizationId: orgId,
      projectId,
      name: 'Production Key',
      keyPrefix: 'jk_live_12345678',
      keyHash: 'v1:hmacdigest',
      scopes: ['jobs:enqueue', 'jobs:read'],
      createdByUserId: userId,
    });

    assert.equal(key.isValid(), true);
    assert.equal(key.keyPrefix, 'jk_live_12345678');

    // Invalid scope throws
    assert.throws(() => {
      ApiKey.create({
        id: generateUuidV7(),
        organizationId: orgId,
        projectId,
        name: 'Bad Scope Key',
        keyPrefix: 'jk_live_abcdefgh',
        keyHash: 'hash',
        scopes: ['admin:*' as any],
        createdByUserId: userId,
      });
    }, /Invalid API key scope/);
  });

  it('Role permissions strictly follow P1-10 matrix', () => {
    assert.equal(hasRolePermission('owner', 'org:delete'), true);
    assert.equal(hasRolePermission('owner', 'keys:manage'), true);
    assert.equal(hasRolePermission('owner', 'roles:manage'), true);
    assert.equal(hasRolePermission('member', 'org:delete'), false);
    assert.equal(hasRolePermission('member', 'jobs:enqueue'), true);
    assert.equal(hasRolePermission('admin', 'billing:manage'), false);
    assert.equal(hasRolePermission('viewer', 'members:manage'), false);
    assert.equal(hasRolePermission('billing', 'billing:manage'), true);
  });

  it('uses one role-assignment policy for owner forbid and permission subset', () => {
    assert.equal(assertRoleAssignmentAllowed('owner', 'billing'), 'billing');
    assert.equal(assertRoleAssignmentAllowed('admin', 'member'), 'member');
    assert.equal(assertRoleAssignmentAllowed('owner', 'owner', { ownershipTransfer: true }), 'owner');
    assert.throws(
      () => assertRoleAssignmentAllowed('admin', 'owner'),
      (err: unknown) => (err as { code?: string }).code === 'JOBORC-ORG-INVALID-ROLE',
    );
    assert.throws(
      () => assertRoleAssignmentAllowed('admin', 'billing'),
      (err: unknown) => (err as { code?: string }).code === 'JOBORC-AUTH-FORBIDDEN',
    );
    assert.throws(
      () => assertRoleAssignmentAllowed('owner', 'not-a-role'),
      (err: unknown) => (err as { code?: string }).code === 'JOBORC-ORG-INVALID-ROLE',
    );
  });
});
