import { MembershipRepository } from '../../ports/index.js';
import { ChangeMemberRoleCommand } from './change-member-role.js';

/**
 * Transfer organization ownership atomically: promote target to owner, demote current owner to member (ADR-ORG-003)
 */
export class TransferOwnershipCommand {
  constructor(
    private readonly membershipRepo: MembershipRepository,
    private readonly changeRoleCmd: ChangeMemberRoleCommand,
  ) {}

  async execute(organizationId: string, currentOwnerUserId: string, newOwnerUserId: string): Promise<void> {
    const targetMember = await this.membershipRepo.getActive(organizationId, newOwnerUserId);
    if (!targetMember) {
      const err = new Error(`Target user ${newOwnerUserId} is not a member of organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-MEMBERSHIP-NOT-FOUND';
      throw err;
    }

    await this.changeRoleCmd.execute(organizationId, newOwnerUserId, 'owner', currentOwnerUserId, {
      ownershipTransfer: true,
    });

    await this.changeRoleCmd.execute(organizationId, currentOwnerUserId, 'member', currentOwnerUserId);
  }
}
