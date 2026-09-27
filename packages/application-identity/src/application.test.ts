import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  FakePasswordHasher,
  FakeApiKeyHasher,
  FakeApiKeyCache,
  FakeEmailSender,
  FakeOutbox,
  FakeUserRepository,
  FakeSessionRepository,
  FakeMagicLinkRepository,
  FakeOrganizationRepository,
  FakeProjectRepository,
  FakeMembershipRepository,
  FakeInvitationRepository,
  FakeApiKeyRepository,
  FakeClock,
} from './test-fakes.js';
import {
  SignupUserCommand,
  LoginWithPasswordCommand,
  RequestMagicLinkCommand,
  RedeemMagicLinkCommand,
  RevokeSessionCommand,
  ChangePasswordCommand,
  GetCurrentUserQuery,
  CreateOrganizationCommand,
  CreateProjectCommand,
  InviteMemberCommand,
  AcceptInvitationCommand,
  ChangeMemberRoleCommand,
  RemoveMemberCommand,
  CreateApiKeyCommand,
  RevokeApiKeyCommand,
  RotateApiKeyCommand,
  AuthenticateApiKeyService,
  AuthzPolicyEngine,
} from './index.js';

const TEST_APP_URL = 'https://app.test';

describe('Application Identity Flow & Tenant Isolation Tests', () => {
  let clock: FakeClock;
  let passwordHasher: FakePasswordHasher;
  let apiKeyHasher: FakeApiKeyHasher;
  let apiKeyCache: FakeApiKeyCache;
  let emailSender: FakeEmailSender;
  let outbox: FakeOutbox;
  let userRepo: FakeUserRepository;
  let sessionRepo: FakeSessionRepository;
  let magicLinkRepo: FakeMagicLinkRepository;
  let membershipRepo: FakeMembershipRepository;
  let orgRepo: FakeOrganizationRepository;
  let projectRepo: FakeProjectRepository;
  let invitationRepo: FakeInvitationRepository;
  let apiKeyRepo: FakeApiKeyRepository;
  let authz: AuthzPolicyEngine;
  let verifyService: AuthenticateApiKeyService;

  beforeEach(() => {
    clock = new FakeClock();
    passwordHasher = new FakePasswordHasher();
    apiKeyHasher = new FakeApiKeyHasher('test-pepper');
    apiKeyCache = new FakeApiKeyCache();
    emailSender = new FakeEmailSender();
    outbox = new FakeOutbox();

    userRepo = new FakeUserRepository();
    sessionRepo = new FakeSessionRepository();
    magicLinkRepo = new FakeMagicLinkRepository();
    membershipRepo = new FakeMembershipRepository();
    orgRepo = new FakeOrganizationRepository(membershipRepo);
    projectRepo = new FakeProjectRepository();
    invitationRepo = new FakeInvitationRepository();
    apiKeyRepo = new FakeApiKeyRepository();

    authz = new AuthzPolicyEngine(membershipRepo);
    verifyService = new AuthenticateApiKeyService(apiKeyRepo, apiKeyHasher, apiKeyCache, clock);
  });

  describe('1. Auth Flows (Signup, Login, Sessions, Magic Links)', () => {
    it('Sign up user, log in with password, check me query, and revoke session', async () => {
      const signupCmd = new SignupUserCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
      const signupRes = await signupCmd.execute({
        email: 'developer@joborc.io',
        password: 'secure-long-password-123',
        name: 'Lead Developer',
      });

      assert.ok(signupRes.user.id);
      assert.equal(signupRes.user.email, 'developer@joborc.io');

      // Login
      const loginCmd = new LoginWithPasswordCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
      const loginRes = await loginCmd.execute({
        email: 'developer@joborc.io',
        password: 'secure-long-password-123',
      });

      assert.ok(loginRes.sessionToken);
      assert.ok(loginRes.sessionToken);
      assert.ok(loginRes.sessionToken.startsWith('jsess_'));

      // Me query
      const meQuery = new GetCurrentUserQuery(userRepo);
      const me = await meQuery.execute(signupRes.user.id);
      assert.equal(me.email, 'developer@joborc.io');

      // Password change
      const changePassCmd = new ChangePasswordCommand(userRepo, passwordHasher);
      await changePassCmd.execute(signupRes.user.id, 'secure-long-password-123', 'brand-new-password-456');

      // Old password fails
      await assert.rejects(
        () => loginCmd.execute({ email: 'developer@joborc.io', password: 'secure-long-password-123' }),
        /Invalid email or password/
      );

      // New password succeeds
      const loginRes2 = await loginCmd.execute({ email: 'developer@joborc.io', password: 'brand-new-password-456' });
      assert.ok(loginRes2.sessionToken);
    });

    it('Magic link request, email delivery, and redemption yields valid session', async () => {
      const reqCmd = new RequestMagicLinkCommand(userRepo, magicLinkRepo, emailSender, clock, TEST_APP_URL);
      await reqCmd.execute({ email: 'magic@joborc.io' });

      assert.equal(emailSender.sentMagicLinks.length, 1);
      const sentLink = emailSender.sentMagicLinks[0];
      assert.equal(sentLink.email, 'magic@joborc.io');

      const url = new URL(sentLink.magicLinkUrl);
      const token = url.searchParams.get('token');
      assert.ok(token);

      const redeemCmd = new RedeemMagicLinkCommand(userRepo, sessionRepo, magicLinkRepo, outbox, clock);
      const session = await redeemCmd.execute({ token });
      assert.ok(session.sessionToken);
      assert.ok(session.sessionToken.startsWith('jsess_'));

      // Re-using the same magic link fails (single-use)
      await assert.rejects(() => redeemCmd.execute({ token }), /Invalid or expired magic link/);
    });
  });

  describe('2. Organizations & RBAC Flows', () => {
    it('Create organization creates owner membership without a default project', async () => {
      const signupCmd = new SignupUserCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
      const user = await signupCmd.execute({ email: 'owner@acme.com', password: 'password-123' });

      const createOrgCmd = new CreateOrganizationCommand(orgRepo, membershipRepo, outbox, clock);
      const org = await createOrgCmd.execute({ name: 'Acme International', slug: 'acme-intl' }, user.user.id);

      assert.equal(org.slug, 'acme-intl');

      const projects = await projectRepo.listByOrg(org.id);
      assert.equal(projects.length, 0);

      // Verify owner membership
      const membership = await membershipRepo.getActive(org.id, user.user.id);
      assert.ok(membership);
      assert.equal(membership.role, 'owner');

      // Verify outbox has events
      const messages = outbox.events;
      assert.ok(messages.some((m) => m.type === 'joborc.identity.organization.created.v1'));
      assert.ok(!messages.some((m) => m.type === 'joborc.identity.project.created.v1'));
      assert.ok(messages.some((m) => m.type === 'joborc.identity.membership.created.v1'));
    });

    it('Enforces last-owner guard on member role change and member removal', async () => {
      const signupCmd = new SignupUserCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
      const owner = await signupCmd.execute({ email: 'sole-owner@acme.com', password: 'password-123' });

      const createOrgCmd = new CreateOrganizationCommand(orgRepo, membershipRepo, outbox, clock);
      const org = await createOrgCmd.execute({ name: 'Solo Org', slug: 'solo-org' }, owner.user.id);

      // Attempt to demote sole owner -> fails
      const changeRoleCmd = new ChangeMemberRoleCommand(membershipRepo, outbox, clock);
      await assert.rejects(
        () => changeRoleCmd.execute(org.id, owner.user.id, 'member', owner.user.id),
        /Cannot demote the last remaining owner/
      );

      // Attempt to remove sole owner -> fails
      const removeMemberCmd = new RemoveMemberCommand(membershipRepo, outbox, clock);
      await assert.rejects(
        () => removeMemberCmd.execute(org.id, owner.user.id),
        /Cannot remove the last remaining owner/
      );
    });

    it('Member invitation, accept, and role change', async () => {
      const signupCmd = new SignupUserCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
      const owner = await signupCmd.execute({ email: 'admin@acme.com', password: 'password-123' });
      const invitee = await signupCmd.execute({ email: 'newdev@acme.com', password: 'password-123' });

      const createOrgCmd = new CreateOrganizationCommand(orgRepo, membershipRepo, outbox, clock);
      const org = await createOrgCmd.execute({ name: 'Acme Corp', slug: 'acme-corp' }, owner.user.id);

      const inviteCmd = new InviteMemberCommand(invitationRepo, membershipRepo, orgRepo, emailSender, outbox, clock, TEST_APP_URL);
      const { inviteUrl } = await inviteCmd.execute(org.id, { email: 'newdev@acme.com', role: 'member' }, owner.user.id);

      const token = new URL(inviteUrl).searchParams.get('token')!;
      assert.ok(token);

      const acceptCmd = new AcceptInvitationCommand(invitationRepo, membershipRepo, userRepo, outbox, clock);
      const membership = await acceptCmd.execute({ token }, invitee.user.id);
      assert.equal(membership.role, 'member');
      assert.equal(membership.organizationId, org.id);
    });
  });

  describe('3. API Keys Lifecycle & Gateway Verification', () => {
    it('Create API key (show once), authenticate on gateway, and verify scoped permissions', async () => {
      const signupCmd = new SignupUserCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
      const user = await signupCmd.execute({ email: 'eng@acme.com', password: 'password-123' });

      const createOrgCmd = new CreateOrganizationCommand(orgRepo, membershipRepo, outbox, clock);
      const org = await createOrgCmd.execute({ name: 'Key Org', slug: 'key-org' }, user.user.id);
      const createProjectCmd = new CreateProjectCommand(projectRepo, outbox, clock);
      const project = await createProjectCmd.execute(org.id, { name: 'Key Project', slug: 'key-project' });
      const projectId = project.id;

      // 1. Create API key
      const createKeyCmd = new CreateApiKeyCommand(apiKeyRepo, projectRepo, apiKeyHasher, outbox, clock);
      const { meta, plaintextKey } = await createKeyCmd.execute(
        org.id,
        projectId,
        {
          name: 'Server Ingestion Key',
          scopes: ['jobs:enqueue', 'jobs:read'],
          env: 'live',
        },
        user.user.id
      );

      assert.ok(plaintextKey.startsWith('jk_live_'));
      assert.equal(meta.name, 'Server Ingestion Key');
      assert.deepEqual(meta.scopes, ['jobs:enqueue', 'jobs:read']);

      // 2. Authenticate on gateway / middleware
      const principal = await verifyService.authenticate(plaintextKey);
      assert.equal(principal.type, 'api_key');
      assert.equal(principal.organizationId, org.id);
      assert.equal(principal.projectId, projectId);

      // 3. Permission checks
      const canEnqueue = await authz.authorize(principal, 'jobs:enqueue', { organizationId: org.id, projectId });
      assert.equal(canEnqueue, true);

      const canAdmin = await authz.authorize(principal, 'org:admin', { organizationId: org.id, projectId });
      assert.equal(canAdmin, false); // Scopes allowlist blocks ungranted permission

      // 4. Rotate key
      const revokeKeyCmd = new RevokeApiKeyCommand(apiKeyRepo, apiKeyCache, outbox, clock);
      const rotateKeyCmd = new RotateApiKeyCommand(apiKeyRepo, createKeyCmd, revokeKeyCmd);
      const rotated = await rotateKeyCmd.execute(org.id, projectId, meta.id, { revokeExisting: true }, user.user.id);

      assert.ok(rotated.plaintextKey.startsWith('jk_live_'));
      assert.notEqual(rotated.plaintextKey, plaintextKey);

      // Old key is revoked -> verify fails closed
      await assert.rejects(() => verifyService.authenticate(plaintextKey), /JOBORC-AUTH-INVALID-API-KEY|Invalid API key/);

      // New key verifies successfully
      const newPrincipal = await verifyService.authenticate(rotated.plaintextKey);
      assert.equal(newPrincipal.apiKeyId, rotated.meta.id);
    });
  });

  describe('4. Tenant Isolation Negatives (PC-07)', () => {
    it('User in Org A cannot access or mutate resources in Org B', async () => {
      const signupCmd = new SignupUserCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
      const userA = await signupCmd.execute({ email: 'userA@orgA.com', password: 'password-123' });
      const userB = await signupCmd.execute({ email: 'userB@orgB.com', password: 'password-123' });

      const createOrgCmd = new CreateOrganizationCommand(orgRepo, membershipRepo, outbox, clock);
      const orgA = await createOrgCmd.execute({ name: 'Org A', slug: 'org-a' }, userA.user.id);
      const orgB = await createOrgCmd.execute({ name: 'Org B', slug: 'org-b' }, userB.user.id);

      // User A principal trying to access Org B
      const principalA = { type: 'user' as const, userId: userA.user.id, sessionId: 's1' };

      const canManageOrgB = await authz.authorize(principalA, 'projects:manage', { organizationId: orgB.id });
      assert.equal(canManageOrgB, false);

      await assert.rejects(
        () => authz.requirePermission(principalA, 'org:admin', { organizationId: orgB.id }),
        /does not have required permission/
      );
    });
  });
});
