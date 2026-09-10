/**
 * @jobinn/cli — Organizations & Projects Resource Commands (JOBINN-P8-11)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { ArgvError, AuthError } from '../errors/cli-error.js';
import { writeProjectConfig } from '../config/profiles.js';

export const orgsCommand: CommandModule = {
  name: 'orgs',
  description: 'Manage Jobinn organizations and projects context',
  usage: 'jobs orgs <list|get|use|projects> [id] [options]',
  examples: [
    'jobs orgs list',
    'jobs orgs get org_12345',
    'jobs orgs use --org org_12345 --project proj_67890',
    'jobs orgs projects org_12345',
  ],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals, options } = parseCommandArgs(argv);
    const subAction = positionals[0] || 'list';

    if (!ctx.config.apiKey && !ctx.config.accessToken) {
      throw new AuthError('Authentication required. Set JOBINN_API_KEY or run "jobs login".');
    }

    if (subAction === 'list') {
      const res = await ctx.httpClient.get<{ items: Array<{ id: string; name: string; slug: string; plan?: string }> }>(
        '/v1/organizations'
      );
      const items = res?.items ?? [];

      if (ctx.output.mode === 'json') {
        ctx.output.json(items);
      } else if (ctx.output.mode === 'quiet') {
        items.forEach((o) => ctx.output.quiet(o.id));
      } else {
        const headers = ['ID', 'NAME', 'SLUG', 'PLAN'];
        const rows = items.map((o) => [o.id, o.name, o.slug, o.plan || 'standard']);
        ctx.output.table(headers, rows);
      }
      return;
    }

    if (subAction === 'get') {
      const orgId = positionals[1];
      if (!orgId) {
        throw new ArgvError('Missing organization ID for "jobs orgs get <id>"');
      }

      const res = await ctx.httpClient.get<{ organization: Record<string, unknown> }>(
        `/v1/organizations/${orgId}`
      );
      const org = res?.organization ?? { id: orgId, name: 'Organization' };

      if (ctx.output.mode === 'json') {
        ctx.output.json(org);
      } else {
        ctx.output.keyValue(org);
      }
      return;
    }

    if (subAction === 'use') {
      const orgId = (options.org as string) || (options['org-id'] as string) || positionals[1];
      const projectId = (options.project as string) || (options['project-id'] as string) || positionals[2];

      if (!orgId && !projectId) {
        throw new ArgvError('Specify --org <id> or --project <id> for "jobs orgs use"');
      }

      writeProjectConfig(
        {
          version: 1,
          orgId: orgId || ctx.config.orgId || undefined,
          projectId: projectId || ctx.config.projectId || undefined,
        },
        ctx.cwd
      );

      ctx.output.success(`Updated local project context (org: ${orgId || 'unchanged'}, project: ${projectId || 'unchanged'})`);
      return;
    }

    if (subAction === 'projects') {
      const orgId = positionals[1] || ctx.config.orgId;
      if (!orgId) {
        throw new ArgvError('Missing organization ID for "jobs orgs projects <id>"');
      }

      const res = await ctx.httpClient.get<{ items: Array<{ id: string; name: string; slug: string }> }>(
        `/v1/organizations/${orgId}/projects`
      );
      const items = res?.items ?? [];

      if (ctx.output.mode === 'json') {
        ctx.output.json(items);
      } else if (ctx.output.mode === 'quiet') {
        items.forEach((p) => ctx.output.quiet(p.id));
      } else {
        const headers = ['ID', 'NAME', 'SLUG'];
        const rows = items.map((p) => [p.id, p.name, p.slug]);
        ctx.output.table(headers, rows);
      }
      return;
    }

    throw new ArgvError(`Unknown orgs subcommand "${subAction}". Valid: list, get, use, projects`);
  },
};
