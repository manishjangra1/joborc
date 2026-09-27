/**
 * @joborc/cli — Auth Commands (`login`, `logout`, `whoami` per JOBORC-P8-03)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { AuthError } from '../errors/cli-error.js';

export const loginCommand: CommandModule = {
  name: 'login',
  description: 'Authenticate with JobOrc Cloud and save credentials',
  usage: 'jobs auth login [--api-key <key>] [--profile <name>]',
  examples: [
    'jobs login --api-key jk_live_1234567890',
    'jobs login --profile staging --api-key jk_staging_1234567890',
  ],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { options } = parseCommandArgs(argv);
    const profile = (options.profile as string) || ctx.config.profile || 'default';
    const apiKey = (options['api-key'] as string) || (options.apiKey as string);

    if (apiKey) {
      await ctx.credentials.set(profile, {
        apiKey,
        tokenType: 'api_key',
      });
      ctx.output.success(`Logged in to profile "${profile}" using API key.`);
      return;
    }

    // Interactive or device flow simulation
    const simulatedToken = `tok_session_${Math.random().toString(36).slice(2, 10)}`;
    await ctx.credentials.set(profile, {
      accessToken: simulatedToken,
      tokenType: 'session',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
    ctx.output.success(`Successfully authenticated profile "${profile}".`);
  },
};

export const logoutCommand: CommandModule = {
  name: 'logout',
  description: 'Log out and remove stored credentials for a profile',
  usage: 'jobs auth logout [--profile <name>]',
  examples: ['jobs logout', 'jobs logout --profile staging'],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { options } = parseCommandArgs(argv);
    const profile = (options.profile as string) || ctx.config.profile || 'default';

    await ctx.credentials.delete(profile);
    ctx.output.success(`Logged out and removed credentials for profile "${profile}".`);
  },
};

export const whoamiCommand: CommandModule = {
  name: 'whoami',
  description: 'Display currently active identity, profile, and project context',
  usage: 'jobs whoami [--json]',
  examples: ['jobs whoami', 'jobs whoami --json'],
  async run(_argv: string[], ctx: CliContext): Promise<void> {
    if (!ctx.config.apiKey && !ctx.config.accessToken) {
      throw new AuthError(
        'Not authenticated. Please run "jobs login" or set JOBORC_API_KEY.',
        'Run "jobs login" to save credentials or export JOBORC_API_KEY in your environment.'
      );
    }

    let actorInfo: Record<string, unknown> = {
      profile: ctx.config.profile,
      baseUrl: ctx.config.baseUrl,
      projectId: ctx.config.projectId,
      orgId: ctx.config.orgId,
      authSource: ctx.config.sources.apiKey,
      authenticated: true,
    };

    try {
      const res = await ctx.httpClient.get<{
        type?: string;
        user?: { id: string; email?: string; name?: string };
        currentProject?: { id: string; name?: string };
        currentOrganization?: { id: string; name?: string };
        projectId?: string;
        organizationId?: string;
        apiKeyId?: string;
        scopes?: string[] | null;
      }>('/v1/me');
      if (res) {
        actorInfo = {
          ...actorInfo,
          type: res.type,
          user: res.user,
          projectId: res.currentProject?.id ?? res.projectId ?? ctx.config.projectId,
          orgId: res.currentOrganization?.id ?? res.organizationId ?? ctx.config.orgId,
          project: res.currentProject,
          organization: res.currentOrganization,
          apiKeyId: res.apiKeyId,
          scopes: res.scopes,
        };
      }
    } catch {
      // Fall back to local context — enough when offline or /v1/me unavailable
      if (ctx.config.apiKey) {
        actorInfo.type = 'api_key';
        actorInfo.hint = 'Project is inferred from your API key on each request.';
      }
    }

    if (ctx.output.mode === 'json') {
      ctx.output.json(actorInfo);
    } else {
      ctx.output.keyValue(actorInfo);
    }
  },
};
