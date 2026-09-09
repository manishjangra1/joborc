import { generateUuidV7 } from '@jobinn/domain-identity';
import {
  OrganizationRepository,
  ProjectRepository,
  MembershipRepository,
  OutboxPort,
  Clock,
} from '../../ports/index.js';
import {
  CreateOrganizationDto,
  OrganizationDto,
  IDENTITY_EVENT_TYPES,
} from '@jobinn/contracts-identity';

export class CreateOrganizationCommand {
  constructor(
    private readonly orgRepo: OrganizationRepository,
    private readonly projectRepo: ProjectRepository,
    private readonly membershipRepo: MembershipRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) {}

  async execute(dto: CreateOrganizationDto, userId: string): Promise<OrganizationDto> {
    const orgId = generateUuidV7();
    const org = await this.orgRepo.create({
      id: orgId,
      name: dto.name,
      slug: dto.slug ?? dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    });

    const membershipId = generateUuidV7();
    await this.membershipRepo.add({
      id: membershipId,
      organizationId: org.id,
      userId,
      role: 'owner',
    });

    const projectId = generateUuidV7();
    const project = await this.projectRepo.create({
      id: projectId,
      organizationId: org.id,
      name: 'Default Project',
      slug: 'default',
    });

    // Transactional outbox events
    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.ORGANIZATION_CREATED,
      specversion: '1.0',
      source: 'jobinn/identity',
      time: this.clock.now().toISOString(),
      subject: org.id,
      datacontenttype: 'application/json',
      data: { organizationId: org.id, name: org.name, slug: org.slug, createdById: userId },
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
      subject: membershipId,
      datacontenttype: 'application/json',
      data: { membershipId, organizationId: org.id, userId, role: 'owner' },
      jobinn: { organizationId: org.id },
    });

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      createdAt: org.createdAt.toISOString(),
      updatedAt: org.updatedAt.toISOString(),
    };
  }
}
