import { User, CredentialPolicy, generateUuidV7 } from '@jobinn/domain-identity';
import {
  UserRepository,
  SessionRepository,
  PasswordHasher,
  OutboxPort,
  Clock,
  OrganizationRepository,
  ProjectRepository,
  MembershipRepository,
} from '../../ports/index.js';
import {
  SignupRequestDto,
  SignupResponseDto,
  IDENTITY_EVENT_TYPES,
  IntegrationEventEnvelope,
} from '@jobinn/contracts-identity';
import { createHash, randomBytes } from 'node:crypto';

export class SignupUserCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
    private readonly orgRepo?: OrganizationRepository,
    private readonly projectRepo?: ProjectRepository,
    private readonly membershipRepo?: MembershipRepository,
    private readonly sessionTtlSeconds = 30 * 24 * 60 * 60 // 30 days
  ) {}

  async execute(dto: SignupRequestDto, options?: { createSession?: boolean }): Promise<SignupResponseDto> {
    const existing = await this.userRepo.findActiveByEmail(dto.email);
    if (existing) {
      const err = new Error(`User with email ${dto.email} already exists`);
      (err as unknown as { code: string }).code = 'JOBINN-AUTH-EMAIL-TAKEN';
      throw err;
    }

    let passwordHash: string | null = null;
    if (dto.password) {
      const val = CredentialPolicy.validatePassword(dto.password);
      if (!val.valid) {
        const err = new Error(val.errors.join(', '));
        (err as unknown as { code: string }).code = 'JOBINN-AUTH-PASSWORD-POLICY-VIOLATION';
        throw err;
      }
      passwordHash = await this.passwordHasher.hash(dto.password);
    }

    const userId = generateUuidV7();
    const user = User.create({
      id: userId,
      email: dto.email,
      passwordHash,
      name: dto.name,
      now: this.clock.now(),
    });

    const createdUser = await this.userRepo.create({
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      name: user.name,
    });

    // Outbox event for user registered
    const userEvent: IntegrationEventEnvelope = {
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.USER_CREATED,
      specversion: '1.0',
      source: 'jobinn/identity',
      time: this.clock.now().toISOString(),
      subject: createdUser.id,
      datacontenttype: 'application/json',
      data: {
        userId: createdUser.id,
        email: createdUser.email,
        name: createdUser.name,
      },
      jobinn: {},
    };
    await this.outbox.append(userEvent);

    let orgResult: { id: string; name: string; slug: string } | undefined;
    let projResult: { id: string; name: string; slug: string } | undefined;

    // Bootstrap organization & default project
    if (this.orgRepo && this.projectRepo && this.membershipRepo) {
      const resolvedOrgName = dto.orgName || (dto.name ? `${dto.name}'s Organization` : `${dto.email.split('@')[0]}'s Organization`);
      const baseSlug = (dto.orgSlug ?? resolvedOrgName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'workspace';
      // Keep slug within domain/DB max (64); reserve 5 chars for uniqueness suffix "-xxxx"
      const orgSlug = `${baseSlug.slice(0, 59)}-${Math.random().toString(36).slice(2, 6)}`.slice(0, 64);

      const orgId = generateUuidV7();
      const org = await this.orgRepo.create({
        id: orgId,
        name: resolvedOrgName,
        slug: orgSlug,
      });

      const memberId = generateUuidV7();
      await this.membershipRepo.add({
        id: memberId,
        organizationId: org.id,
        userId: createdUser.id,
        role: 'owner',
      });

      const projId = generateUuidV7();
      const project = await this.projectRepo.create({
        id: projId,
        organizationId: org.id,
        name: 'Default Project',
        slug: 'default',
      });

      orgResult = { id: org.id, name: org.name, slug: org.slug };
      projResult = { id: project.id, name: project.name, slug: project.slug };

      // Append outbox events for org bootstrap
      await this.outbox.append({
        id: generateUuidV7(),
        type: IDENTITY_EVENT_TYPES.ORGANIZATION_CREATED,
        specversion: '1.0',
        source: 'jobinn/identity',
        time: this.clock.now().toISOString(),
        subject: org.id,
        datacontenttype: 'application/json',
        data: { organizationId: org.id, name: org.name, slug: org.slug, createdById: createdUser.id },
        jobinn: { organizationId: org.id },
      });

      await this.outbox.append({
        id: generateUuidV7(),
        type: IDENTITY_EVENT_TYPES.PROJECT_CREATED,
        specversion: '1.0',
        source: 'jobinn/identity',
        time: this.clock.now().toISOString(),
        subject: project.id,
        datacontenttype: 'application/json',
        data: { projectId: project.id, organizationId: org.id, name: project.name, slug: project.slug },
        jobinn: { organizationId: org.id, projectId: project.id },
      });

      await this.outbox.append({
        id: generateUuidV7(),
        type: IDENTITY_EVENT_TYPES.MEMBERSHIP_CREATED,
        specversion: '1.0',
        source: 'jobinn/identity',
        time: this.clock.now().toISOString(),
        subject: memberId,
        datacontenttype: 'application/json',
        data: { membershipId: memberId, organizationId: org.id, userId: createdUser.id, role: 'owner' },
        jobinn: { organizationId: org.id },
      });
    }

    // Create session for immediate authentication
    const rawSecret = `jsess_${randomBytes(32).toString('base64url')}`;
    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const sessionId = generateUuidV7();
    const expiresAt = new Date(this.clock.now().getTime() + this.sessionTtlSeconds * 1000);

    await this.sessionRepo.create({
      id: sessionId,
      userId: createdUser.id,
      tokenHash,
      expiresAt,
    });

    return {
      user: {
        id: createdUser.id,
        email: createdUser.email,
        name: createdUser.name ?? undefined,
        createdAt: createdUser.createdAt.toISOString(),
      },
      organization: orgResult,
      project: projResult,
      sessionToken: rawSecret,
    };
  }
}
