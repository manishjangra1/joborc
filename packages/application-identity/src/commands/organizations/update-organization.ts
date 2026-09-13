import { generateUuidV7 } from '@joborc/domain-identity';
import { OrganizationRepository, OutboxPort, Clock } from '../../ports/index.js';
import { UpdateOrganizationDto, OrganizationDto, IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

export class UpdateOrganizationCommand {
  constructor(
    private readonly orgRepo: OrganizationRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(organizationId: string, dto: UpdateOrganizationDto): Promise<OrganizationDto> {
    const updated = await this.orgRepo.update({
      id: organizationId,
      name: dto.name,
      slug: dto.slug,
    });

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.ORGANIZATION_UPDATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: organizationId,
      datacontenttype: 'application/json',
      data: { organizationId, name: updated.name, slug: updated.slug },
      joborc: { organizationId },
    });

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }
}
