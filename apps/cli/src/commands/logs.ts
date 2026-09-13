/**
 * @joborc/cli — Logs Resource Command (JOBORC-P8-09)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { ArgvError, AuthError } from '../errors/cli-error.js';

export const logsCommand: CommandModule = {
  name: 'logs',
  description: 'View execution logs and attempt records for a background job',
  usage: 'jobs logs <job-id> [--attempt <n>] [--follow]',
  examples: ['jobs logs job_01H1234567890', 'jobs logs job_01H1234567890 --attempt 1'],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals, options } = parseCommandArgs(argv);
    const jobId = positionals[0] || (options.job as string);

    if (!jobId) {
      throw new ArgvError('Missing job ID for "jobs logs <job-id>"');
    }

    if (!ctx.config.apiKey && !ctx.config.accessToken) {
      throw new AuthError('Authentication required. Set JOBORC_API_KEY or run "jobs login".');
    }

    const projectId = ctx.config.projectId;
    if (!projectId) {
      throw new ArgvError('Missing project id. Set JOBORC_PROJECT_ID or pass --project-id.');
    }
    const attempt = options.attempt ? `?attempt=${options.attempt}` : '';

    const res = await ctx.httpClient.get<{ logs?: string[]; attempts?: Array<Record<string, unknown>> }>(
      `/v1/projects/${projectId}/jobs/${jobId}/logs${attempt}`
    );

    if (ctx.output.mode === 'json') {
      ctx.output.json(res ?? { logs: [], attempts: [] });
    } else {
      if (res?.logs && res.logs.length > 0) {
        res.logs.forEach((line: string) => ctx.output.log(line));
      } else if (res?.attempts && res.attempts.length > 0) {
        ctx.output.log(`Attempts for job ${jobId}:`);
        ctx.output.json(res.attempts);
      } else {
        ctx.output.log(`No logs available for job ${jobId}.`);
      }
    }
  },
};
