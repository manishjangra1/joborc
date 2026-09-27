import { AuthorizePort } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import { listRoleCatalog } from '@joborc/domain-identity';

/**
 * Organization role catalog — permissions matrix for enterprise RBAC UI.
 */
export class RolesController {
  constructor(private readonly authz: AuthorizePort) {}

  async catalog(orgId: string, principal: Principal) {
    const canManage = await this.authz.authorize(principal, 'members:manage', { organizationId: orgId });
    const canRead = await this.authz.authorize(principal, 'jobs:read', { organizationId: orgId });
    if (!canManage && !canRead) {
      await this.authz.requirePermission(principal, 'jobs:read', { organizationId: orgId });
    }
    return listRoleCatalog();
  }
}
