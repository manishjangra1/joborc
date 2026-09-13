import {
  CreateOrganizationCommand,
  UpdateOrganizationCommand,
  SoftDeleteOrganizationCommand,
  GetOrganizationQuery,
  ListOrganizationsForUserQuery,
  AuthorizePort,
} from '@joborc/application-identity';
import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
  OrganizationDto,
  Principal,
} from '@joborc/contracts-identity';

/**
 * OrganizationsController — Thin controller for organization CRUD.
 * Zero business logic in controllers (INV-04); AuthZ enforced via AuthorizePort.
 * Cited from /docs/04-backend/organizations/api.md §12.1.
 */
export class OrganizationsController {
  constructor(
    private readonly createOrgCmd: CreateOrganizationCommand,
    private readonly updateOrgCmd: UpdateOrganizationCommand,
    private readonly deleteOrgCmd: SoftDeleteOrganizationCommand,
    private readonly getOrgQuery: GetOrganizationQuery,
    private readonly listOrgsQuery: ListOrganizationsForUserQuery,
    private readonly authz: AuthorizePort
  ) { }

  async create(body: CreateOrganizationDto, principal: Principal): Promise<OrganizationDto> {
    if (principal.type !== 'user') {
      const err = new Error('Human session required for organization creation');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    return this.createOrgCmd.execute(body, principal.userId);
  }

  async list(principal: Principal): Promise<OrganizationDto[]> {
    if (principal.type !== 'user') {
      const err = new Error('Human session required for organization list');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    return this.listOrgsQuery.execute(principal.userId);
  }

  async get(orgId: string, principal: Principal): Promise<OrganizationDto> {
    await this.authz.requirePermission(principal, 'jobs:read', { organizationId: orgId });
    return this.getOrgQuery.execute(orgId);
  }

  async update(orgId: string, body: UpdateOrganizationDto, principal: Principal): Promise<OrganizationDto> {
    await this.authz.requirePermission(principal, 'org:admin', { organizationId: orgId });
    return this.updateOrgCmd.execute(orgId, body);
  }

  async delete(orgId: string, principal: Principal): Promise<void> {
    await this.authz.requirePermission(principal, 'org:delete', { organizationId: orgId });
    return this.deleteOrgCmd.execute(orgId);
  }
}
