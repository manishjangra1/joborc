import { InvitationRepository } from '../../ports/index.js';
import { InvitationDto } from '@joborc/contracts-identity';

export class ListInvitationsQuery {
  constructor(private readonly invitationRepo: InvitationRepository) { }

  async execute(organizationId: string): Promise<InvitationDto[]> {
    const invitations = await this.invitationRepo.listPending(organizationId);
    return invitations.map((i) => ({
      id: i.id,
      organizationId: i.organizationId,
      email: i.email,
      role: i.role,
      invitedByUserId: i.invitedByUserId,
      expiresAt: i.expiresAt.toISOString(),
      createdAt: i.createdAt.toISOString(),
    }));
  }
}
