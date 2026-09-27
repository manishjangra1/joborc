/**
 * Shared project/org AuthZ for control-plane controllers.
 * Uses AuthorizePort for both user sessions and API keys (scopes + tenant match).
 * Fails closed when organization context is missing.
 */
import type { AuthorizePort } from '@joborc/application-identity';
import type { Principal } from '@joborc/contracts-identity';
import { resolveOrganizationId } from './resolve-organization-id.js';

export async function requireProjectPermission(
  authz: AuthorizePort,
  principal: Principal,
  permission: string,
  projectId: string,
  organizationId?: string | null,
): Promise<string> {
  const orgId = resolveOrganizationId(principal, organizationId);
  if (!projectId?.trim()) {
    const err = new Error('Project id is required');
    (err as { code?: string }).code = 'JOBORC-VALIDATION-MISSING_PROJECT_ID';
    throw err;
  }
  await authz.requirePermission(principal, permission, {
    organizationId: orgId,
    projectId: projectId.trim(),
  });
  return orgId;
}

export async function requireOrgPermission(
  authz: AuthorizePort,
  principal: Principal,
  permission: string,
  organizationId: string,
): Promise<void> {
  const orgId = organizationId?.trim();
  if (!orgId) {
    const err = new Error('Organization id is required');
    (err as { code?: string }).code = 'JOBORC-VALIDATION-MISSING_ORGANIZATION_ID';
    throw err;
  }
  await authz.requirePermission(principal, permission, { organizationId: orgId });
}
