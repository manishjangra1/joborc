import { generateUuidV7, assertRoleAssignmentAllowed, type Role } from '@joborc/domain-identity';
import {
  InvitationRepository,
  MembershipRepository,
  UserRepository,
  OutboxPort,
  Clock,
} from '../../ports/index.js';
import { AcceptInvitationDto, MembershipDto, IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';
import { createHash } from 'node:crypto';

export class AcceptInvitationCommand {
  constructor(
    private readonly invitationRepo: InvitationRepository,
    private readonly membershipRepo: MembershipRepository,
    private readonly userRepo: UserRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(dto: AcceptInvitationDto, currentUserId: string): Promise<MembershipDto> {
    const user = await this.userRepo.findActiveById(currentUserId);
    if (!user) {
      const err = new Error('User not authenticated');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    const invitation = await this.invitationRepo.findValidByTokenHash(tokenHash);
    if (!invitation) {
      const err = new Error('Invalid or expired invitation token');
      (err as unknown as { code: string }).code = 'JOBORC-ORG-INVITATION-INVALID';
      throw err;
    }

    // Per ADR-ORG-002: session email must match invitation email
    if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      const err = new Error(`Invitation is intended for ${invitation.email}, not ${user.email}`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }

    const inviter = await this.membershipRepo.getActive(
      invitation.organizationId,
      invitation.invitedByUserId,
    );
    if (!inviter) {
      const err = new Error('Invitation role can no longer be assigned by the inviting member');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    const role = assertRoleAssignmentAllowed(inviter.role as Role, invitation.role);

    // Mark invitation accepted only after the role policy passes.
    await this.invitationRepo.markAccepted(invitation.id, currentUserId);

    // Create or activate membership
    const membershipId = generateUuidV7();
    const membership = await this.membershipRepo.add({
      id: membershipId,
      organizationId: invitation.organizationId,
      userId: currentUserId,
      role,
    });

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.INVITATION_ACCEPTED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: invitation.id,
      datacontenttype: 'application/json',
      data: {
        invitationId: invitation.id,
        organizationId: invitation.organizationId,
        userId: currentUserId,
        role,
      },
      joborc: { organizationId: invitation.organizationId },
    });

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.MEMBERSHIP_CREATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: membershipId,
      datacontenttype: 'application/json',
      data: {
        membershipId,
        organizationId: invitation.organizationId,
        userId: currentUserId,
        role,
      },
      joborc: { organizationId: invitation.organizationId },
    });

    return {
      id: membership.id,
      organizationId: membership.organizationId,
      userId: membership.userId,
      role: membership.role,
      createdAt: membership.createdAt.toISOString(),
      updatedAt: membership.updatedAt.toISOString(),
      user: {
        email: user.email,
        name: user.name ?? undefined,
      },
    };
  }
}
