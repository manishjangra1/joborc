import {
  UserRepository,
  UserRecord,
  CreateUserInput,
  SessionRepository,
  SessionRecord,
  CreateSessionInput,
  SessionMeta,
  MagicLinkRepository,
  CreateMagicLinkInput,
  OrganizationRepository,
  OrganizationRecord,
  CreateOrganizationInput,
  ProjectRepository,
  ProjectRecord,
  CreateProjectInput,
  MembershipRepository,
  MembershipRecord,
  AddMembershipInput,
  OrganizationRole,
  InvitationRepository,
  InvitationRecord,
  CreateInvitationInput,
  ApiKeyRepository,
  ApiKeyRecord,
  ApiKeyMetaRecord,
  CreateApiKeyInput,
  PasswordHasher,
  ApiKeyHasher,
  ApiKeyCache,
  EmailSender,
  Clock,
  OutboxPort,
} from './ports/index.js';
import { IntegrationEventEnvelope, Principal } from '@joborc/contracts-identity';
import { createHmac, timingSafeEqual } from 'node:crypto';

export class FakePasswordHasher implements PasswordHasher {
  async hash(plaintext: string): Promise<string> {
    return `hashed_${plaintext}`;
  }
  async verify(plaintext: string, passwordHash: string): Promise<boolean> {
    return passwordHash === `hashed_${plaintext}`;
  }
}

export class FakeApiKeyHasher implements ApiKeyHasher {
  constructor(private readonly pepper = 'test-pepper') { }
  async hash(secret: string): Promise<string> {
    const hmac = createHmac('sha256', this.pepper).update(secret).digest('hex');
    return `v1:${hmac}`;
  }
  async verify(secret: string, keyHash: string): Promise<boolean> {
    const parts = keyHash.split(':');
    if (parts.length !== 2) return false;
    const computed = createHmac('sha256', this.pepper).update(secret).digest('hex');
    return timingSafeEqual(Buffer.from(parts[1], 'hex'), Buffer.from(computed, 'hex'));
  }
}

export class FakeClock implements Clock {
  constructor(public currentTime = new Date()) { }
  now(): Date {
    return this.currentTime;
  }
}

export class FakeEmailSender implements EmailSender {
  public sentMagicLinks: Array<{ email: string; magicLinkUrl: string }> = [];
  public sentInvitations: Array<{ email: string; orgName: string; inviteUrl: string }> = [];
  public sentEmailVerifications: Array<{ email: string; verifyUrl: string }> = [];
  public sentPasswordResets: Array<{ email: string; resetUrl: string }> = [];
  async sendMagicLink(email: string, magicLinkUrl: string): Promise<void> {
    this.sentMagicLinks.push({ email, magicLinkUrl });
  }
  async sendInvitation(email: string, orgName: string, inviteUrl: string): Promise<void> {
    this.sentInvitations.push({ email, orgName, inviteUrl });
  }
  async sendEmailVerification(email: string, verifyUrl: string): Promise<void> {
    this.sentEmailVerifications.push({ email, verifyUrl });
  }
  async sendPasswordReset(email: string, resetUrl: string): Promise<void> {
    this.sentPasswordResets.push({ email, resetUrl });
  }
}

export class FakeOutbox implements OutboxPort {
  public events: IntegrationEventEnvelope[] = [];
  async append(event: IntegrationEventEnvelope): Promise<void> {
    this.events.push(event);
  }
}

export class FakeApiKeyCache implements ApiKeyCache {
  public cache = new Map<string, Principal & { type: 'api_key' }>();
  async get(key: string) {
    return this.cache.get(key) ?? null;
  }
  async set(key: string, val: Principal & { type: 'api_key' }) {
    this.cache.set(key, val);
  }
  async delete(key: string) {
    this.cache.delete(key);
  }
}

export class FakeUserRepository implements UserRepository {
  public users = new Map<string, UserRecord>();
  async create(input: CreateUserInput): Promise<UserRecord> {
    const emailLower = input.email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.deletedAt === null && u.email.toLowerCase() === emailLower) {
        const err = new Error(`User with email ${input.email} already exists`);
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-EMAIL-TAKEN';
        throw err;
      }
    }
    const now = new Date();
    const user: UserRecord = {
      id: input.id,
      email: emailLower,
      passwordHash: input.passwordHash,
      name: input.name ?? null,
      emailVerifiedAt: input.emailVerifiedAt ?? null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.users.set(user.id, user);
    return { ...user };
  }
  async findActiveByEmail(email: string): Promise<UserRecord | null> {
    const emailLower = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.deletedAt === null && u.email.toLowerCase() === emailLower) return { ...u };
    }
    return null;
  }
  async findActiveById(id: string): Promise<UserRecord | null> {
    const u = this.users.get(id);
    return u && u.deletedAt === null ? { ...u } : null;
  }
  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    const u = this.users.get(userId);
    if (u) {
      u.passwordHash = passwordHash;
      u.updatedAt = new Date();
    }
  }
  async markEmailVerified(userId: string, at: Date): Promise<void> {
    const u = this.users.get(userId);
    if (u && u.deletedAt === null) {
      u.emailVerifiedAt = at;
      u.updatedAt = at;
    }
  }
  async softDelete(userId: string): Promise<void> {
    const u = this.users.get(userId);
    if (u) u.deletedAt = new Date();
  }
}

export class FakeSessionRepository implements SessionRepository {
  public sessions = new Map<string, SessionRecord>();
  async create(input: CreateSessionInput): Promise<SessionRecord> {
    const now = new Date();
    const s: SessionRecord = {
      id: input.id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      createdAt: now,
      lastSeenAt: now,
      revokedAt: null,
      userAgent: input.userAgent ?? null,
      ipInet: input.ipInet ?? null,
    };
    this.sessions.set(s.id, s);
    return { ...s };
  }
  async getValidByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const now = new Date();
    for (const s of this.sessions.values()) {
      if (s.tokenHash === tokenHash && s.revokedAt === null && s.expiresAt.getTime() > now.getTime()) {
        return { ...s };
      }
    }
    return null;
  }
  async touchLastSeen(sessionId: string, at: Date): Promise<void> {
    const s = this.sessions.get(sessionId);
    if (s) s.lastSeenAt = at;
  }
  async revoke(sessionId: string, userId: string): Promise<void> {
    const s = this.sessions.get(sessionId);
    if (s && s.userId === userId) s.revokedAt = new Date();
  }
  async revokeAllForUser(userId: string): Promise<number> {
    let count = 0;
    for (const s of this.sessions.values()) {
      if (s.userId === userId && s.revokedAt === null) {
        s.revokedAt = new Date();
        count++;
      }
    }
    return count;
  }
  async listActiveForUser(userId: string): Promise<SessionMeta[]> {
    const res: SessionMeta[] = [];
    const now = new Date();
    for (const s of this.sessions.values()) {
      if (s.userId === userId && s.revokedAt === null && s.expiresAt.getTime() > now.getTime()) {
        res.push({ id: s.id, userId: s.userId, createdAt: s.createdAt, expiresAt: s.expiresAt, lastSeenAt: s.lastSeenAt, userAgent: s.userAgent, ipInet: s.ipInet });
      }
    }
    return res;
  }
}

export class FakeMagicLinkRepository implements MagicLinkRepository {
  public tokens = new Map<string, { id: string; email: string; tokenHash: string; expiresAt: Date; consumedAt: Date | null }>();
  async create(input: CreateMagicLinkInput): Promise<void> {
    this.tokens.set(input.tokenHash, { ...input, consumedAt: null });
  }
  async consumeValid(tokenHash: string): Promise<{ id: string; email: string } | null> {
    const t = this.tokens.get(tokenHash);
    if (!t || t.consumedAt !== null || t.expiresAt.getTime() <= Date.now()) return null;
    t.consumedAt = new Date();
    return { id: t.id, email: t.email };
  }
}

export class FakeOrganizationRepository implements OrganizationRepository {
  public orgs = new Map<string, OrganizationRecord>();
  constructor(public membershipRepo?: MembershipRepository) { }
  async create(input: CreateOrganizationInput): Promise<OrganizationRecord> {
    const slugLower = input.slug.trim().toLowerCase();
    for (const o of this.orgs.values()) {
      if (o.deletedAt === null && o.slug.toLowerCase() === slugLower) {
        const err = new Error(`Organization slug '${input.slug}' already in use`);
        (err as unknown as { code: string }).code = 'JOBORC-ORG-SLUG-TAKEN';
        throw err;
      }
    }
    const now = new Date();
    const org: OrganizationRecord = {
      id: input.id,
      name: input.name,
      slug: slugLower,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.orgs.set(org.id, org);
    return { ...org };
  }
  async getActive(id: string): Promise<OrganizationRecord | null> {
    const o = this.orgs.get(id);
    return o && o.deletedAt === null ? { ...o } : null;
  }
  async getActiveBySlug(slug: string): Promise<OrganizationRecord | null> {
    for (const o of this.orgs.values()) {
      if (o.deletedAt === null && o.slug.toLowerCase() === slug.toLowerCase()) return { ...o };
    }
    return null;
  }
  async update(input: { id: string; name?: string; slug?: string }): Promise<OrganizationRecord> {
    const o = this.orgs.get(input.id);
    if (!o || o.deletedAt !== null) {
      const err = new Error('Organization not found');
      (err as unknown as { code: string }).code = 'JOBORC-ORG-NOT-FOUND';
      throw err;
    }
    if (input.name) o.name = input.name;
    if (input.slug) o.slug = input.slug.toLowerCase();
    o.updatedAt = new Date();
    return { ...o };
  }
  async softDelete(id: string): Promise<void> {
    const o = this.orgs.get(id);
    if (o) o.deletedAt = new Date();
  }
  async listForUser(userId: string): Promise<OrganizationRecord[]> {
    if (!this.membershipRepo) return [];
    const memberships = await this.membershipRepo.listByUser(userId);
    const result: OrganizationRecord[] = [];
    for (const m of memberships) {
      const org = await this.getActive(m.organizationId);
      if (org) result.push(org);
    }
    return result;
  }
}

export class FakeProjectRepository implements ProjectRepository {
  public projects = new Map<string, ProjectRecord>();
  async create(input: CreateProjectInput): Promise<ProjectRecord> {
    const now = new Date();
    const p: ProjectRecord = {
      id: input.id,
      organizationId: input.organizationId,
      name: input.name,
      slug: input.slug.toLowerCase(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.projects.set(p.id, p);
    return { ...p };
  }
  async getActive(organizationId: string, projectId: string): Promise<ProjectRecord | null> {
    const p = this.projects.get(projectId);
    return p && p.organizationId === organizationId && p.deletedAt === null ? { ...p } : null;
  }
  async getActiveById(projectId: string): Promise<ProjectRecord | null> {
    const p = this.projects.get(projectId);
    return p && p.deletedAt === null ? { ...p } : null;
  }
  async listByOrg(organizationId: string): Promise<ProjectRecord[]> {
    const res: ProjectRecord[] = [];
    for (const p of this.projects.values()) {
      if (p.organizationId === organizationId && p.deletedAt === null) res.push({ ...p });
    }
    return res;
  }
  async update(organizationId: string, projectId: string, input: { name?: string; slug?: string }): Promise<ProjectRecord> {
    const p = await this.getActive(organizationId, projectId);
    if (!p) {
      const err = new Error('Project not found');
      (err as unknown as { code: string }).code = 'JOBORC-ORG-PROJECT-NOT-FOUND';
      throw err;
    }
    if (input.name) p.name = input.name;
    if (input.slug) p.slug = input.slug.toLowerCase();
    p.updatedAt = new Date();
    return { ...p };
  }
  async softDelete(organizationId: string, projectId: string): Promise<void> {
    const p = await this.getActive(organizationId, projectId);
    if (p) p.deletedAt = new Date();
  }
  async countActive(organizationId: string): Promise<number> {
    return (await this.listByOrg(organizationId)).length;
  }
  async softDeleteAllForOrg(organizationId: string): Promise<number> {
    let count = 0;
    for (const p of this.projects.values()) {
      if (p.organizationId === organizationId && p.deletedAt === null) {
        p.deletedAt = new Date();
        count++;
      }
    }
    return count;
  }
}

export class FakeMembershipRepository implements MembershipRepository {
  public memberships = new Map<string, MembershipRecord>();
  async add(input: AddMembershipInput): Promise<MembershipRecord> {
    const now = new Date();
    const m: MembershipRecord = {
      id: input.id,
      organizationId: input.organizationId,
      userId: input.userId,
      role: input.role,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.memberships.set(m.id, m);
    return { ...m };
  }
  async getActive(organizationId: string, userId: string): Promise<MembershipRecord | null> {
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.userId === userId && m.deletedAt === null) return { ...m };
    }
    return null;
  }
  async listByOrg(organizationId: string): Promise<MembershipRecord[]> {
    const res: MembershipRecord[] = [];
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.deletedAt === null) res.push({ ...m });
    }
    return res;
  }
  async listByUser(userId: string): Promise<MembershipRecord[]> {
    const res: MembershipRecord[] = [];
    for (const m of this.memberships.values()) {
      if (m.userId === userId && m.deletedAt === null) res.push({ ...m });
    }
    return res;
  }
  async changeRole(organizationId: string, userId: string, newRole: OrganizationRole): Promise<void> {
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.userId === userId && m.deletedAt === null) {
        m.role = newRole;
        return;
      }
    }
    const err = new Error('Membership not found');
    (err as unknown as { code: string }).code = 'JOBORC-ORG-MEMBERSHIP-NOT-FOUND';
    throw err;
  }
  async softDelete(organizationId: string, userId: string): Promise<void> {
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.userId === userId && m.deletedAt === null) {
        m.deletedAt = new Date();
        return;
      }
    }
  }
  async countActiveOwners(organizationId: string): Promise<number> {
    let count = 0;
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.role === 'owner' && m.deletedAt === null) count++;
    }
    return count;
  }
  async softDeleteAllForOrg(organizationId: string): Promise<number> {
    let count = 0;
    for (const m of this.memberships.values()) {
      if (m.organizationId === organizationId && m.deletedAt === null) {
        m.deletedAt = new Date();
        count++;
      }
    }
    return count;
  }
}

export class FakeInvitationRepository implements InvitationRepository {
  public invitations = new Map<string, InvitationRecord>();
  async create(input: CreateInvitationInput): Promise<InvitationRecord> {
    const now = new Date();
    const inv: InvitationRecord = {
      id: input.id,
      organizationId: input.organizationId,
      email: input.email.toLowerCase(),
      role: input.role,
      tokenHash: input.tokenHash,
      invitedByUserId: input.invitedByUserId,
      expiresAt: input.expiresAt,
      acceptedAt: null,
      acceptedByUserId: null,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.invitations.set(inv.id, inv);
    return { ...inv };
  }
  async findValidByTokenHash(tokenHash: string): Promise<InvitationRecord | null> {
    const now = new Date();
    for (const inv of this.invitations.values()) {
      if (inv.tokenHash === tokenHash && inv.acceptedAt === null && inv.revokedAt === null && inv.expiresAt.getTime() > now.getTime()) {
        return { ...inv };
      }
    }
    return null;
  }
  async markAccepted(id: string, acceptedByUserId: string): Promise<void> {
    const inv = this.invitations.get(id);
    if (inv) {
      inv.acceptedAt = new Date();
      inv.acceptedByUserId = acceptedByUserId;
    }
  }
  async revoke(organizationId: string, id: string): Promise<void> {
    const inv = this.invitations.get(id);
    if (inv && inv.organizationId === organizationId) inv.revokedAt = new Date();
  }
  async listPending(organizationId: string): Promise<InvitationRecord[]> {
    const res: InvitationRecord[] = [];
    const now = new Date();
    for (const inv of this.invitations.values()) {
      if (inv.organizationId === organizationId && inv.acceptedAt === null && inv.revokedAt === null && inv.expiresAt.getTime() > now.getTime()) {
        res.push({ ...inv });
      }
    }
    return res;
  }
}

export class FakeApiKeyRepository implements ApiKeyRepository {
  public keys = new Map<string, ApiKeyRecord>();
  async create(input: CreateApiKeyInput): Promise<ApiKeyMetaRecord> {
    const now = new Date();
    const record: ApiKeyRecord = {
      id: input.id,
      organizationId: input.organizationId,
      projectId: input.projectId,
      name: input.name,
      keyPrefix: input.keyPrefix,
      keyHash: input.keyHash,
      scopes: input.scopes ?? null,
      createdAt: now,
      expiresAt: input.expiresAt ?? null,
      lastUsedAt: null,
      revokedAt: null,
      createdByUserId: input.createdByUserId,
    };
    this.keys.set(record.id, record);
    const { keyHash: _h, ...meta } = record;
    return meta;
  }
  async getMeta(organizationId: string, projectId: string, keyId: string): Promise<ApiKeyMetaRecord | null> {
    const k = this.keys.get(keyId);
    if (k && k.organizationId === organizationId && k.projectId === projectId) {
      const { keyHash: _h, ...meta } = k;
      return meta;
    }
    return null;
  }
  async list(organizationId: string, projectId: string): Promise<ApiKeyMetaRecord[]> {
    const res: ApiKeyMetaRecord[] = [];
    for (const k of this.keys.values()) {
      if (k.organizationId === organizationId && k.projectId === projectId) {
        const { keyHash: _h, ...meta } = k;
        res.push(meta);
      }
    }
    return res;
  }
  async findActiveByPrefix(keyPrefix: string): Promise<ApiKeyRecord | null> {
    for (const k of this.keys.values()) {
      if (k.keyPrefix === keyPrefix && k.revokedAt === null) return { ...k };
    }
    return null;
  }
  async revoke(organizationId: string, projectId: string, keyId: string, at: Date): Promise<void> {
    const k = this.keys.get(keyId);
    if (k && k.organizationId === organizationId && k.projectId === projectId) k.revokedAt = at;
  }
  async touchLastUsed(keyId: string, at: Date): Promise<void> {
    const k = this.keys.get(keyId);
    if (k) k.lastUsedAt = at;
  }
  async revokeAllForProject(organizationId: string, projectId: string, at: Date): Promise<number> {
    let count = 0;
    for (const k of this.keys.values()) {
      if (k.organizationId === organizationId && k.projectId === projectId && k.revokedAt === null) {
        k.revokedAt = at;
        count++;
      }
    }
    return count;
  }
  async revokeAllForOrg(organizationId: string, at: Date): Promise<number> {
    let count = 0;
    for (const k of this.keys.values()) {
      if (k.organizationId === organizationId && k.revokedAt === null) {
        k.revokedAt = at;
        count++;
      }
    }
    return count;
  }
}
