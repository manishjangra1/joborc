import { generateUuidV7 } from '@joborc/domain-identity';
import { MembershipRepository, OutboxPort, Clock } from '../../ports/index.js';
import { IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

/**
 * Remove member with last-owner protection (ADR-ORG-003, ORG-R10)
 */
export class RemoveMemberCommand {
  constructor(
    private readonly membershipRepo: MembershipRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(organizationId: string, targetUserId: string, actorUserId?: string): Promise<void> {
    const membership = await this.membershipRepo.getActive(organizationId, targetUserId);
    if (!membership) {
      const err = new Error(`Membership not found for user ${targetUserId} in organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-MEMBERSHIP-NOT-FOUND';
      throw err;
    }

    if (membership.role === 'owner') {
      const activeOwners = await this.membershipRepo.countActiveOwners(organizationId);
      if (activeOwners <= 1) {
        const err = new Error('Cannot remove the last remaining owner of the organization');
        (err as unknown as { code: string }).code = 'JOBORC-ORG-LAST-OWNER';
        throw err;
      }
    }

    await this.membershipRepo.softDelete(organizationId, targetUserId);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.MEMBERSHIP_DELETED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: membership.id,
      datacontenttype: 'application/json',
      data: {
        membershipId: membership.id,
        organizationId,
        userId: targetUserId,
        ...(actorUserId ? { actorUserId } : {}),
      },
      joborc: { organizationId },
    });
  }
}
