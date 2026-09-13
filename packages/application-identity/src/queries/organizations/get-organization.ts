import { OrganizationRepository } from '../../ports/index.js';
import { OrganizationDto } from '@joborc/contracts-identity';

export class GetOrganizationQuery {
  constructor(private readonly orgRepo: OrganizationRepository) { }

  async execute(organizationId: string): Promise<OrganizationDto> {
    const org = await this.orgRepo.getActive(organizationId);
    if (!org) {
      const err = new Error(`Organization not found: ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-NOT-FOUND';
      throw err;
    }

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      createdAt: org.createdAt.toISOString(),
      updatedAt: org.updatedAt.toISOString(),
    };
  }
}
