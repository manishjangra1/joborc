import { generateUuidV7 } from '@joborc/domain-identity';
import { MembershipRepository, OutboxPort, Clock, OrganizationRole } from '../../ports/index.js';
import { IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

/**
 * Change member role with last-owner protection (ADR-ORG-003, ORG-R10)
 */
export class ChangeMemberRoleCommand {
  constructor(
    private readonly membershipRepo: MembershipRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(organizationId: string, targetUserId: string, newRole: OrganizationRole): Promise<void> {
    const membership = await this.membershipRepo.getActive(organizationId, targetUserId);
    if (!membership) {
      const err = new Error(`Membership not found for user ${targetUserId} in organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-MEMBERSHIP-NOT-FOUND';
      throw err;
    }

    if (membership.role === 'owner' && newRole !== 'owner') {
      const activeOwners = await this.membershipRepo.countActiveOwners(organizationId);
      if (activeOwners <= 1) {
        const err = new Error('Cannot demote the last remaining owner of the organization');
        (err as unknown as { code: string }).code = 'JOBORC-ORG-LAST-OWNER';
        throw err;
      }
    }

    await this.membershipRepo.changeRole(organizationId, targetUserId, newRole);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.MEMBERSHIP_UPDATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: membership.id,
      datacontenttype: 'application/json',
      data: { membershipId: membership.id, organizationId, userId: targetUserId, newRole },
      joborc: { organizationId },
    });
  }
}
