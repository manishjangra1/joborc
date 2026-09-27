import { generateUuidV7, assertRoleAssignmentAllowed, type Role } from '@joborc/domain-identity';
import { MembershipRepository, OutboxPort, Clock } from '../../ports/index.js';
import { IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

export interface ChangeMemberRoleOptions {
  /** Set when promoting via TransferOwnershipCommand (owner assignment bypass). */
  ownershipTransfer?: boolean;
}

/**
 * Change member role with last-owner protection (ADR-ORG-003, ORG-R10)
 */
export class ChangeMemberRoleCommand {
  constructor(
    private readonly membershipRepo: MembershipRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
  ) {}

  async execute(
    organizationId: string,
    targetUserId: string,
    newRole: string,
    actorUserId: string,
    opts?: ChangeMemberRoleOptions,
  ): Promise<void> {
    const actorMembership = await this.membershipRepo.getActive(organizationId, actorUserId);
    if (!actorMembership) {
      const err = new Error(`Actor is not a member of organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }

    const resolvedRole = assertRoleAssignmentAllowed(
      actorMembership.role as Role,
      newRole,
      opts,
    );

    const membership = await this.membershipRepo.getActive(organizationId, targetUserId);
    if (!membership) {
      const err = new Error(`Membership not found for user ${targetUserId} in organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-MEMBERSHIP-NOT-FOUND';
      throw err;
    }

    if (membership.role === 'owner' && resolvedRole !== 'owner') {
      const activeOwners = await this.membershipRepo.countActiveOwners(organizationId);
      if (activeOwners <= 1) {
        const err = new Error('Cannot demote the last remaining owner of the organization');
        (err as unknown as { code: string }).code = 'JOBORC-ORG-LAST-OWNER';
        throw err;
      }
    }

    await this.membershipRepo.changeRole(organizationId, targetUserId, resolvedRole);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.MEMBERSHIP_UPDATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: membership.id,
      datacontenttype: 'application/json',
      data: {
        membershipId: membership.id,
        organizationId,
        userId: targetUserId,
        newRole: resolvedRole,
        actorUserId,
      },
      joborc: { organizationId },
    });
  }
}
