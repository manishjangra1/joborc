/**
 * Resolve tenant organization id for project-scoped APIs.
 * Never invents a placeholder org — missing context fails closed.
 */
import { Principal } from '@jobinn/contracts-identity';

export function resolveOrganizationId(
  principal: Principal,
  routeOrHeaderOrgId?: string | null,
): string {
  const fromRoute = routeOrHeaderOrgId?.trim();
  if (fromRoute) return fromRoute;

  if (principal.type === 'api_key') {
    const orgId = principal.organizationId?.trim();
    if (orgId) return orgId;
  }

  const err = new Error(
    'Organization id is required. Use /v1/organizations/{orgId}/projects/... or send x-organization-id.',
  );
  (err as { code?: string; statusCode?: number }).code = 'JOBINN-VALIDATION-MISSING_ORGANIZATION_ID';
  (err as { code?: string; statusCode?: number }).statusCode = 400;
  throw err;
}
