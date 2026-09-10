/**
 * @jobinn/cli — Config Commands (`get`, `set`, `list` per JOBINN-P8-04)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { ArgvError } from '../errors/cli-error.js';
import {
  readProjectConfig,
  readUserConfig,
  writeProjectConfig,
  writeUserConfig,
} from '../config/profiles.js';

export const configCommand: CommandModule = {
  name: 'config',
  description: 'Inspect and modify Jobinn CLI configuration and profiles',
  usage: 'jobs config <get|set|list> [key] [value] [--global] [--local] [--profile <name>]',
  examples: [
    'jobs config list',
    'jobs config list --effective',
    'jobs config get projectId',
    'jobs config set projectId proj_12345 --local',
    'jobs config set currentProfile staging --global',
  ],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals, options } = parseCommandArgs(argv);
    const subAction = positionals[0] || 'list';

    if (subAction === 'list') {
      const isEffective = Boolean(options.effective);
      if (isEffective) {
        const effectiveConfig = {
          profile: ctx.config.profile,
          baseUrl: ctx.config.baseUrl,
          projectId: ctx.config.projectId,
          orgId: ctx.config.orgId,
          dashboardUrl: ctx.config.dashboardUrl,
          output: ctx.config.output,
          sources: ctx.config.sources,
        };
        if (ctx.output.mode === 'json') {
          ctx.output.json(effectiveConfig);
        } else {
          ctx.output.keyValue(effectiveConfig);
        }
        return;
      }

      const userConfig = readUserConfig();
      const projectConfig = readProjectConfig(ctx.cwd);
      const combined = {
        user: userConfig,
        project: projectConfig,
      };

      if (ctx.output.mode === 'json') {
        ctx.output.json(combined);
      } else {
        ctx.output.log(`Current Profile: ${userConfig.currentProfile || 'default'}`);
        if (projectConfig) {
          ctx.output.log('\nProject Config (./.jobinn/config.json):');
          ctx.output.keyValue(projectConfig as unknown as Record<string, unknown>);
        }
        if (userConfig.profiles && Object.keys(userConfig.profiles).length > 0) {
          ctx.output.log('\nUser Profiles (~/.config/jobinn/config.json):');
          ctx.output.json(userConfig.profiles);
        }
      }
      return;
    }

    if (subAction === 'get') {
      const key = positionals[1];
      if (!key) {
        throw new ArgvError('Missing config key for "config get <key>"');
      }

      const isLocal = Boolean(options.local);
      const isGlobal = Boolean(options.global);

      if (isLocal) {
        const proj = readProjectConfig(ctx.cwd);
        const val = (proj as any)?.[key];
        ctx.output.log(String(val ?? ''));
        return;
      }

      if (isGlobal) {
        const user = readUserConfig();
        const profile = (options.profile as string) || user.currentProfile || 'default';
        const val = key === 'currentProfile' ? user.currentProfile : (user.profiles?.[profile] as any)?.[key];
        ctx.output.log(String(val ?? ''));
        return;
      }

      // Default: check effective resolved config
      const effectiveVal = (ctx.config as any)[key];
      if (ctx.output.mode === 'json') {
        ctx.output.json({ key, value: effectiveVal ?? null });
      } else {
        ctx.output.log(String(effectiveVal ?? ''));
      }
      return;
    }

    if (subAction === 'set') {
      const key = positionals[1];
      const value = positionals[2];
      if (!key || value === undefined) {
        throw new ArgvError('Missing arguments for "config set <key> <value>"');
      }

      if (['apiKey', 'accessToken', 'refreshToken', 'password'].includes(key)) {
        throw new ArgvError(
          `Security violation: "${key}" cannot be stored in config.json. Use "jobs login" instead.`
        );
      }

      const isLocal = Boolean(options.local);
      const isGlobal = Boolean(options.global) || !isLocal;

      if (isLocal) {
        const proj = readProjectConfig(ctx.cwd) ?? { version: 1 };
        (proj as any)[key] = value;
        writeProjectConfig(proj, ctx.cwd);
        ctx.output.success(`Set local project config ${key} = ${value}`);
        return;
      }

      if (isGlobal) {
        const user = readUserConfig();
        if (key === 'currentProfile') {
          user.currentProfile = value;
        } else {
          const profile = (options.profile as string) || user.currentProfile || 'default';
          user.profiles = user.profiles ?? {};
          user.profiles[profile] = user.profiles[profile] ?? {};
          (user.profiles[profile] as any)[key] = value;
        }
        writeUserConfig(user);
        ctx.output.success(`Set global user config ${key} = ${value}`);
        return;
      }
    }

    throw new ArgvError(`Unknown config subcommand "${subAction}". Valid: get, set, list`);
  },
};
