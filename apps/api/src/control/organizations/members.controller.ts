import {
  ListMembersQuery,
  ChangeMemberRoleCommand,
  RemoveMemberCommand,
  TransferOwnershipCommand,
  AuthorizePort,
} from '@joborc/application-identity';
import { MembershipDto, Principal } from '@joborc/contracts-identity';

/**
 * MembersController — Thin controller for organization member management.
 * Cited from /docs/04-backend/organizations/api.md §12.3.
 */
export class MembersController {
  constructor(
    private readonly listMembersQuery: ListMembersQuery,
    private readonly changeRoleCmd: ChangeMemberRoleCommand,
    private readonly removeMemberCmd: RemoveMemberCommand,
    private readonly transferOwnershipCmd: TransferOwnershipCommand,
    private readonly authz: AuthorizePort
  ) { }

  async list(orgId: string, principal: Principal): Promise<MembershipDto[]> {
    await this.authz.requirePermission(principal, 'jobs:read', { organizationId: orgId });
    return this.listMembersQuery.execute(orgId);
  }

  async changeRole(
    orgId: string,
    targetUserId: string,
    role: 'owner' | 'member',
    principal: Principal
  ): Promise<void> {
    await this.authz.requirePermission(principal, 'members:manage', { organizationId: orgId });
    return this.changeRoleCmd.execute(orgId, targetUserId, role);
  }

  async remove(orgId: string, targetUserId: string, principal: Principal): Promise<void> {
    await this.authz.requirePermission(principal, 'members:manage', { organizationId: orgId });
    return this.removeMemberCmd.execute(orgId, targetUserId);
  }

  async transferOwnership(
    orgId: string,
    newOwnerUserId: string,
    principal: Principal
  ): Promise<void> {
    if (principal.type !== 'user') {
      const err = new Error('Human session required for ownership transfer');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    await this.authz.requirePermission(principal, 'org:admin', { organizationId: orgId });
    return this.transferOwnershipCmd.execute(orgId, principal.userId, newOwnerUserId);
  }
}
