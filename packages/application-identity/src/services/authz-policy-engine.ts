import { AuthorizePort, AuthzContext, MembershipRepository } from '../ports/index.js';
import { Principal, isUserPrincipal, isApiKeyPrincipal, isSystemPrincipal } from '@joborc/contracts-identity';
import { hasRolePermission, DEFAULT_API_KEY_SCOPES, ORG_SCOPED_PERMISSIONS } from '@joborc/domain-identity';

/**
 * Shared AuthZ policy engine evaluating Principal roles and scopes.
 * Implements normative permission checks without putting RBAC logic into controllers (INV-04, INV-05).
 * Cited from /docs/01-engineering/10-security-standards.md §5 and /docs/04-backend/auth/README.md §21.
 *
 * Fail-closed: org-scoped permissions require a non-empty organizationId.
 */
export class AuthzPolicyEngine implements AuthorizePort {
  constructor(private readonly membershipRepo: MembershipRepository) { }

  async authorize(principal: Principal, permission: string, context?: AuthzContext): Promise<boolean> {
    // 1. System principal has full access
    if (isSystemPrincipal(principal)) {
      return true;
    }

    const orgScoped = ORG_SCOPED_PERMISSIONS.has(permission);
    const orgId = context?.organizationId?.trim();

    // Fail closed: org-scoped permission without organization context
    if (orgScoped && !orgId) {
      return false;
    }

    // Explicit empty organizationId is invalid for org-scoped checks
    if (context && 'organizationId' in context && context.organizationId !== undefined && !orgId && orgScoped) {
      return false;
    }

    // 2. Machine API key principal
    if (isApiKeyPrincipal(principal)) {
      if (orgId && principal.organizationId !== orgId) {
        return false;
      }
      if (context?.projectId && principal.projectId !== context.projectId) {
        return false;
      }

      const effectiveScopes = principal.scopes ?? DEFAULT_API_KEY_SCOPES;
      return effectiveScopes.includes(permission as (typeof DEFAULT_API_KEY_SCOPES)[number]);
    }

    // 3. Human user session principal
    if (isUserPrincipal(principal)) {
      if (!orgId) {
        // Non-org-scoped user operations (none today) — fail closed for safety
        return !orgScoped;
      }

      const membership = await this.membershipRepo.getActive(orgId, principal.userId);
      if (!membership) {
        return false;
      }

      return hasRolePermission(membership.role, permission);
    }

    return false;
  }

  async requirePermission(principal: Principal, permission: string, context?: AuthzContext): Promise<void> {
    const allowed = await this.authorize(principal, permission, context);
    if (!allowed) {
      const err = new Error(`Principal does not have required permission '${permission}'`);
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
  }
}
