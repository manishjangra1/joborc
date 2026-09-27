import { generateUuidV7, assertRoleAssignmentAllowed, type Role } from '@joborc/domain-identity';
import {
  InvitationRepository,
  MembershipRepository,
  OrganizationRepository,
  EmailSender,
  OutboxPort,
  Clock,
} from '../../ports/index.js';
import { InviteMemberDto, InvitationDto, IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';
import { randomBytes, createHash } from 'node:crypto';

export class InviteMemberCommand {
  constructor(
    private readonly invitationRepo: InvitationRepository,
    private readonly membershipRepo: MembershipRepository,
    private readonly orgRepo: OrganizationRepository,
    private readonly emailSender: EmailSender,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock,
    private readonly appBaseUrl = '',
    private readonly inviteTtlSeconds = 7 * 24 * 60 * 60 // 7 days
  ) { }

  async execute(
    organizationId: string,
    dto: InviteMemberDto,
    invitedByUserId: string,
    baseUrl?: string
  ): Promise<{ invitation: InvitationDto; inviteUrl: string }> {
    const org = await this.orgRepo.getActive(organizationId);
    if (!org) {
      const err = new Error(`Organization not found: ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-NOT-FOUND';
      throw err;
    }

    const actorMembership = await this.membershipRepo.getActive(organizationId, invitedByUserId);
    if (!actorMembership) {
      const err = new Error(`Actor is not a member of organization ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    const role = assertRoleAssignmentAllowed(actorMembership.role as Role, dto.role);

    const emailLower = dto.email.trim().toLowerCase();
    const rawSecret = `jinv_${randomBytes(32).toString('base64url')}`;
    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const invitationId = generateUuidV7();
    const expiresAt = new Date(this.clock.now().getTime() + this.inviteTtlSeconds * 1000);

    const record = await this.invitationRepo.create({
      id: invitationId,
      organizationId,
      email: emailLower,
      role,
      tokenHash,
      invitedByUserId,
      expiresAt,
    });

    const inviteUrl = `${(baseUrl ?? this.appBaseUrl).replace(/\/$/, '')}/invitations/accept?token=${rawSecret}`;
    await this.emailSender.sendInvitation(emailLower, org.name, inviteUrl);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.INVITATION_CREATED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: invitationId,
      datacontenttype: 'application/json',
      data: { invitationId, organizationId, email: emailLower, role, invitedByUserId },
      joborc: { organizationId },
    });

    return {
      invitation: {
        id: record.id,
        organizationId: record.organizationId,
        email: record.email,
        role: record.role,
        invitedByUserId: record.invitedByUserId,
        expiresAt: record.expiresAt.toISOString(),
        createdAt: record.createdAt.toISOString(),
      },
      inviteUrl,
    };
  }
}
