import { MembershipRepository } from '../../ports/index.js';
import { MembershipDto } from '@jobinn/contracts-identity';

export class ListMembersQuery {
  constructor(private readonly membershipRepo: MembershipRepository) {}

  async execute(organizationId: string): Promise<MembershipDto[]> {
    const members = await this.membershipRepo.listByOrg(organizationId);
    return members.map((m) => ({
      id: m.id,
      organizationId: m.organizationId,
      userId: m.userId,
      role: m.role,
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
      user: m.userEmail
        ? {
            email: m.userEmail,
            name: m.userName ?? undefined,
          }
        : undefined,
    }));
  }
}
