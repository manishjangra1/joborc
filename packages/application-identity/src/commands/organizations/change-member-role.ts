import { generateUuidV7, isRole, assertActorCanAssignRole, type Role } from '@joborc/domain-identity';
import { MembershipRepository, OutboxPort, Clock, OrganizationRole } from '../../ports/index.js';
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
    newRole: OrganizationRole,
    actorUserId: string,
    opts?: ChangeMemberRoleOptions,
  ): Promise<void> {
    if (!isRole(newRole)) {
      const err = new Error(`Unknown organization role '${String(newRole)}'`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-INVALID-ROLE';
      throw err;
    }

    if (newRole === 'owner' && !opts?.ownershipTransfer) {
      const err = new Error('Cannot assign owner role except via transfer-ownership');
      (err as unknown as { code: string }).code = 'JOBORC-ORG-INVALID-ROLE';
      throw err;
    }

    const actorMembership = await this.membershipRepo.getActive(organizationId, actorUserId);
    if (!actorMembership) {
      const err = new Error(`Actor is not a member of organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }

    if (!opts?.ownershipTransfer) {
      assertActorCanAssignRole(actorMembership.role as Role, newRole);
    }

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
