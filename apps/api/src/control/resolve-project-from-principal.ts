/**
 * Resolve project context for key-scoped /v1/{resource} aliases.
 * Project comes only from the API-key principal — never from the request body/path.
 */
import { Principal, isApiKeyPrincipal } from '@joborc/contracts-identity';

export interface KeyScopedProjectContext {
  projectId: string;
  organizationId: string;
}

/**
 * Requires an api_key principal with bound projectId + organizationId.
 * Session/user principals must use nested /v1/projects/{projectId}/... routes.
 */
export function resolveProjectFromPrincipal(principal: Principal): KeyScopedProjectContext {
  if (!isApiKeyPrincipal(principal)) {
    const err = new Error(
      'Key-scoped routes require an API key. Use /v1/projects/{projectId}/... with a session, or authenticate with a project API key.',
    );
    (err as { code?: string; statusCode?: number }).code = 'JOBORC-AUTH-PROJECT_CONTEXT_REQUIRED';
    (err as { code?: string; statusCode?: number }).statusCode = 403;
    throw err;
  }

  const projectId = principal.projectId?.trim();
  const organizationId = principal.organizationId?.trim();

  if (!projectId || !organizationId) {
    const err = new Error('API key is missing project or organization binding');
    (err as { code?: string; statusCode?: number }).code = 'JOBORC-AUTH-PROJECT_CONTEXT_REQUIRED';
    (err as { code?: string; statusCode?: number }).statusCode = 403;
    throw err;
  }

  return { projectId, organizationId };
}
