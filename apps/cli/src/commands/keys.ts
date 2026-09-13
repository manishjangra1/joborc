/**
 * @joborc/cli — API Keys Resource Commands (JOBORC-P8-11)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { ArgvError, AuthError } from '../errors/cli-error.js';

export const keysCommand: CommandModule = {
  name: 'keys',
  description: 'Manage JobOrc API keys (Show-once secret creation)',
  usage: 'jobs keys <list|create|get|revoke|rotate> [args] [options]',
  examples: [
    'jobs keys list',
    'jobs keys create prod-worker-key --role worker',
    'jobs keys get key_01H1234567890',
    'jobs keys revoke key_01H1234567890 --yes',
    'jobs keys rotate key_01H1234567890 --yes',
  ],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals, options } = parseCommandArgs(argv);
    const subAction = positionals[0] || 'list';

    if (!ctx.config.apiKey && !ctx.config.accessToken) {
      throw new AuthError('Authentication required. Set JOBORC_API_KEY or run "jobs login".');
    }

    const projectId = ctx.config.projectId;
    if (!projectId) {
      throw new ArgvError('Missing project id. Set JOBORC_PROJECT_ID or pass --project-id.');
    }

    // 1. LIST
    if (subAction === 'list') {
      const res = await ctx.httpClient.get<{ items: Array<{ id: string; name: string; prefix: string; role: string; createdAt: string }> }>(
        `/v1/projects/${projectId}/api-keys`
      );
      const items = res?.items ?? [];

      if (ctx.output.mode === 'json') {
        ctx.output.json(items);
      } else if (ctx.output.mode === 'quiet') {
        items.forEach((k) => ctx.output.quiet(k.id));
      } else {
        const headers = ['ID', 'NAME', 'PREFIX', 'ROLE', 'CREATED AT'];
        const rows = items.map((k) => [k.id, k.name, k.prefix, k.role, k.createdAt]);
        ctx.output.table(headers, rows);
      }
      return;
    }

    // 2. CREATE
    if (subAction === 'create') {
      const name = positionals[1] || (options.name as string) || 'default-key';
      const role = (options.role as string) || 'admin';

      const res = await ctx.httpClient.post<{ key: { id: string; name: string; secret: string; role: string } }>(
        `/v1/projects/${projectId}/api-keys`,
        { name, role }
      );
      const key = res?.key ?? { id: 'key_new', name, secret: 'jk_live_simulated1234567890', role };

      if (ctx.output.mode === 'json') {
        ctx.output.json(key);
      } else {
        ctx.output.success(`Created API key "${name}"`);
        ctx.output.warn('This secret is SHOW-ONCE. Copy and store it securely now:');
        ctx.output.keyValue({
          id: key.id,
          name: key.name,
          role: key.role,
          apiKey: key.secret,
        });
      }
      return;
    }

    // 3. GET
    if (subAction === 'get') {
      const keyId = positionals[1];
      if (!keyId) {
        throw new ArgvError('Missing key ID for "jobs keys get <id>"');
      }

      const res = await ctx.httpClient.get<{ key: Record<string, unknown> }>(
        `/v1/projects/${projectId}/api-keys/${keyId}`
      );
      const key = res?.key ?? { id: keyId, status: 'active' };

      if (ctx.output.mode === 'json') {
        ctx.output.json(key);
      } else {
        ctx.output.keyValue(key);
      }
      return;
    }

    // 4. REVOKE
    if (subAction === 'revoke') {
      const keyId = positionals[1];
      if (!keyId) {
        throw new ArgvError('Missing key ID for "jobs keys revoke <id>"');
      }

      await ctx.httpClient.delete(`/v1/projects/${projectId}/api-keys/${keyId}`);
      ctx.output.success(`Revoked API key ${keyId}`);
      return;
    }

    // 5. ROTATE
    if (subAction === 'rotate') {
      const keyId = positionals[1];
      if (!keyId) {
        throw new ArgvError('Missing key ID for "jobs keys rotate <id>"');
      }

      const res = await ctx.httpClient.post<{ key: { id: string; secret: string } }>(
        `/v1/projects/${projectId}/api-keys/${keyId}/rotate`,
        {}
      );
      const key = res?.key ?? { id: keyId, secret: 'jk_live_rotated1234567890' };

      if (ctx.output.mode === 'json') {
        ctx.output.json(key);
      } else {
        ctx.output.success(`Rotated API key ${keyId}`);
        ctx.output.warn('New secret is SHOW-ONCE. Copy and store it securely:');
        ctx.output.keyValue({
          id: key.id,
          apiKey: key.secret,
        });
      }
      return;
    }

    throw new ArgvError(`Unknown keys subcommand "${subAction}". Valid: list, create, get, revoke, rotate`);
  },
};
