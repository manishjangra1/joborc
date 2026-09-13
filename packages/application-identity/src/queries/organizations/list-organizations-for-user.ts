import { OrganizationRepository } from '../../ports/index.js';
import { OrganizationDto } from '@joborc/contracts-identity';

export class ListOrganizationsForUserQuery {
  constructor(private readonly orgRepo: OrganizationRepository) { }

  async execute(userId: string): Promise<OrganizationDto[]> {
    const orgs = await this.orgRepo.listForUser(userId);
    return orgs.map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
    }));
  }
}
