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

export class SignupUserCommand {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
    private readonly orgRepo?: OrganizationRepository,
    private readonly projectRepo?: ProjectRepository,
    private readonly membershipRepo?: MembershipRepository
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

    // Optional bootstrap organization & default project
    if (this.orgRepo && this.projectRepo && this.membershipRepo && dto.orgName) {
      const orgId = generateUuidV7();
      const org = await this.orgRepo.create({
        id: orgId,
        name: dto.orgName,
        slug: dto.orgSlug ?? dto.orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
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

    return {
      user: {
        id: createdUser.id,
        email: createdUser.email,
        name: createdUser.name ?? undefined,
        createdAt: createdUser.createdAt.toISOString(),
      },
      organization: orgResult,
      project: projResult,
    };
  }
}
