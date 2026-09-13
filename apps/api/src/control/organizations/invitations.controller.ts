import {
  InviteMemberCommand,
  AcceptInvitationCommand,
  RevokeInvitationCommand,
  ListInvitationsQuery,
  AuthorizePort,
} from '@joborc/application-identity';
import {
  InviteMemberDto,
  InvitationDto,
  AcceptInvitationDto,
  MembershipDto,
  Principal,
} from '@joborc/contracts-identity';

/**
 * InvitationsController — Thin controller for organization invitation management.
 * Cited from /docs/04-backend/organizations/api.md §12.4.
 */
export class InvitationsController {
  constructor(
    private readonly inviteMemberCmd: InviteMemberCommand,
    private readonly acceptInvitationCmd: AcceptInvitationCommand,
    private readonly revokeInvitationCmd: RevokeInvitationCommand,
    private readonly listInvitationsQuery: ListInvitationsQuery,
    private readonly authz: AuthorizePort
  ) { }

  async invite(
    orgId: string,
    body: InviteMemberDto,
    principal: Principal,
    baseUrl?: string
  ): Promise<{ invitation: InvitationDto; inviteUrl: string }> {
    if (principal.type !== 'user') {
      const err = new Error('Human session required to invite members');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    await this.authz.requirePermission(principal, 'members:manage', { organizationId: orgId });
    return this.inviteMemberCmd.execute(orgId, body, principal.userId, baseUrl);
  }

  async list(orgId: string, principal: Principal): Promise<InvitationDto[]> {
    await this.authz.requirePermission(principal, 'members:manage', { organizationId: orgId });
    return this.listInvitationsQuery.execute(orgId);
  }

  async revoke(orgId: string, invitationId: string, principal: Principal): Promise<void> {
    await this.authz.requirePermission(principal, 'members:manage', { organizationId: orgId });
    return this.revokeInvitationCmd.execute(orgId, invitationId);
  }

  async accept(body: AcceptInvitationDto, principal: Principal): Promise<MembershipDto> {
    if (principal.type !== 'user') {
      const err = new Error('Human session required to accept invitation');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    return this.acceptInvitationCmd.execute(body, principal.userId);
  }
}
