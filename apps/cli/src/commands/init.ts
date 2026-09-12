/**
 * @jobinn/cli — Init Command (`init` per JOBINN-P8-05)
 */
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import * as path from 'node:path';
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { writeProjectConfig } from '../config/profiles.js';
import { ArgvError } from '../errors/cli-error.js';

export const initCommand: CommandModule = {
  name: 'init',
  description: 'Initialize a new Jobinn project configuration in the current directory',
  usage: 'jobs init [--project <id>] [--org <id>] [--yes]',
  examples: ['jobs init', 'jobs init --project proj_12345 --yes'],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { options } = parseCommandArgs(argv);
    const projectId = (options.project as string) || (options['project-id'] as string) || ctx.config.projectId;
    if (!projectId) {
      throw new ArgvError('Missing project id. Pass --project-id or set JOBINN_PROJECT_ID.');
    }
    const orgId = (options.org as string) || (options['org-id'] as string) || ctx.config.orgId || undefined;

    // 1. Create .jobinn/config.json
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
    const ignoreEntry = '\n# Jobinn CLI local credentials\n.jobinn/credentials*\n';
    try {
      if (existsSync(gitignorePath)) {
        const content = readFileSync(gitignorePath, 'utf-8');
        if (!content.includes('.jobinn/credentials')) {
          appendFileSync(gitignorePath, ignoreEntry, 'utf-8');
        }
      } else {
        writeFileSync(gitignorePath, ignoreEntry.trimStart(), 'utf-8');
      }
    } catch {
      // Ignore gitignore file access issues
    }

    // 3. Create sample handler file if not exists
    const samplePath = path.join(ctx.cwd, 'jobinn.config.ts');
    if (!existsSync(samplePath)) {
      const sampleCode = `/**
 * Jobinn Worker Handlers Configuration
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

    ctx.output.success(`Initialized Jobinn project in ${ctx.cwd}`);
    ctx.output.teaching('Run "jobs dev" to start processing background jobs locally.');
  },
};
