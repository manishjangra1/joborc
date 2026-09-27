/**
 * Resolve project/org for CLI commands that still need an explicit project id
 * (e.g. api-keys nested routes, init). Prefers config, then GET /v1/me from the API key.
 */
import { CliContext } from '../types/index.js';
import { ArgvError } from '../errors/cli-error.js';

export interface ProjectContext {
  projectId: string;
  organizationId?: string;
}

export async function resolveProjectContext(ctx: CliContext): Promise<ProjectContext> {
  if (ctx.config.projectId) {
    return {
      projectId: ctx.config.projectId,
      organizationId: ctx.config.orgId ?? undefined,
    };
  }

  try {
    const me = await ctx.httpClient.get<{
      currentProject?: { id?: string };
      projectId?: string;
      currentOrganization?: { id?: string };
      organizationId?: string;
    }>('/v1/me');

    const projectId = me?.currentProject?.id ?? me?.projectId;
    const organizationId = me?.currentOrganization?.id ?? me?.organizationId ?? undefined;

    if (projectId) {
      return { projectId, organizationId };
    }
  } catch {
    // Fall through to clear error
  }

  throw new ArgvError(
    'Missing project context. Use a project API key (JOBORC_API_KEY), or set JOBORC_PROJECT_ID / --project.',
  );
}
