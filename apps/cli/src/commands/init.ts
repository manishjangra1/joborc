/**
 * @joborc/cli — Init Command (`init` per JOBORC-P8-05)
 */
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import * as path from 'node:path';
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { writeProjectConfig } from '../config/profiles.js';
import { AuthError } from '../errors/cli-error.js';
import { resolveProjectContext } from '../http/project-context.js';

export const initCommand: CommandModule = {
  name: 'init',
  description: 'Initialize a new JobOrc project configuration in the current directory',
  usage: 'jobs init [--project <id>] [--org <id>] [--yes]',
  examples: ['jobs init', 'jobs init --project proj_12345 --yes'],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { options } = parseCommandArgs(argv);
    let projectId = (options.project as string) || (options['project-id'] as string) || ctx.config.projectId;
    let orgId = (options.org as string) || (options['org-id'] as string) || ctx.config.orgId || undefined;

    if (!projectId) {
      if (!ctx.config.apiKey && !ctx.config.accessToken) {
        throw new AuthError(
          'Missing project context. Pass --project, set JOBORC_API_KEY, or run "jobs login --api-key ...".',
        );
      }
      const resolved = await resolveProjectContext(ctx);
      projectId = resolved.projectId;
      orgId = orgId ?? resolved.organizationId;
    }

    // 1. Create .joborc/config.json
    writeProjectConfig(
      {
        version: 1,
        projectId,
        orgId,
        defaultQueue: 'default',
      },
      ctx.cwd
    );

    // 2. Ensure .gitignore excludes local credentials
    const gitignorePath = path.join(ctx.cwd, '.gitignore');
    const ignoreEntry = '\n# JobOrc CLI local credentials\n.joborc/credentials*\n';
    try {
      if (existsSync(gitignorePath)) {
        const content = readFileSync(gitignorePath, 'utf-8');
        if (!content.includes('.joborc/credentials')) {
          appendFileSync(gitignorePath, ignoreEntry, 'utf-8');
        }
      } else {
        writeFileSync(gitignorePath, ignoreEntry.trimStart(), 'utf-8');
      }
    } catch {
      // Ignore gitignore file access issues
    }

    // 3. Create sample handler file if not exists
    const samplePath = path.join(ctx.cwd, 'joborc.config.ts');
    if (!existsSync(samplePath)) {
      const sampleCode = `/**
 * JobOrc Worker Handlers Configuration
 */
export default {
  handlers: {
    'email.send': async (payload: { to: string; subject?: string }, ctx: any) => {
      console.log(\`Sending email to \${payload.to} (job \${ctx.jobId})\`);
    },
  },
};
`;
      try {
        writeFileSync(samplePath, sampleCode, 'utf-8');
      } catch {
        // Ignore
      }
    }

    ctx.output.success(`Initialized JobOrc project in ${ctx.cwd}`);
    ctx.output.teaching('Run "jobs dev" to start processing background jobs locally.');
  },
};
