/**
 * @joborc/cli — Schedule Resource Commands (JOBORC-P8-10 / Feature-Flag Aware)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { ArgvError, AuthError, DeferredFeatureError } from '../errors/cli-error.js';
import { JobOrcNotFoundError, JobOrcApiError } from '@joborc/sdk';
import type { Schedule } from '@joborc/sdk';

export const scheduleCommand: CommandModule = {
  name: 'schedule',
  description: 'Manage recurring cron and delayed schedule definitions',
  usage: 'jobs schedule <list|create|get|pause|resume|delete> [args] [options]',
  examples: [
    'jobs schedule list',
    'jobs schedule create --name hourly-report --cron "0 * * * *" --job-type reports.hourly',
    'jobs schedule get sch_01H1234567890',
    'jobs schedule pause sch_01H1234567890 --yes',
    'jobs schedule resume sch_01H1234567890 --yes',
    'jobs schedule delete sch_01H1234567890 --yes',
  ],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals, options } = parseCommandArgs(argv);
    const subAction = positionals[0] || 'list';

    if (!ctx.client) {
      throw new AuthError('Authentication required. Set JOBORC_API_KEY or run "jobs login".');
    }

    const projectId = ctx.config.projectId;
    if (!projectId) {
      throw new ArgvError('Missing project id. Set JOBORC_PROJECT_ID or pass --project-id.');
    }

    try {
      if (subAction === 'list') {
        const page = await ctx.client.schedules.list();
        const items: Schedule[] = page.data ?? [];

        if (ctx.output.mode === 'json') {
          ctx.output.json(page);
        } else if (ctx.output.mode === 'quiet') {
          items.forEach((s) => ctx.output.quiet(s.id));
        } else {
          const headers = ['ID', 'NAME', 'CRON', 'JOB TYPE', 'QUEUE', 'PAUSED', 'NEXT RUN AT'];
          const rows: string[][] = items.map((s) => [
            s.id,
            s.name,
            s.cron || s.cronExpression || '-',
            s.jobType || '-',
            s.queue || 'default',
            s.isPaused ? 'YES' : 'NO',
            s.nextRunAt || '-',
          ]);
          ctx.output.table(headers, rows);
        }
        return;
      }

      if (subAction === 'create') {
        const name = (options.name as string) || positionals[1] || 'default-schedule';
        const cron = (options.cron as string) || (options['cron-expression'] as string) || '0 * * * *';
        const jobType = (options['job-type'] as string) || (options.jobType as string) || 'default.task';

        if (!cron || !jobType) {
          throw new ArgvError('Missing --cron <expr> or --job-type <type> for "jobs schedule create"');
        }

        let payload: unknown = {};
        if (options.payload) {
          try {
            payload = JSON.parse(String(options.payload));
          } catch {
            payload = options.payload;
          }
        }

        const queue = (options.queue as string) || 'default';
        const schedule = await ctx.client.schedules.create({
          name,
          cron,
          jobType,
          payload,
          queue,
        });

        if (ctx.output.mode === 'json') {
          ctx.output.json(schedule);
        } else {
          ctx.output.success(`Created schedule ${schedule.id} (${cron}) for ${jobType}`);
        }
        return;
      }

      if (subAction === 'get') {
        const scheduleId = positionals[1];
        if (!scheduleId) {
          throw new ArgvError('Missing schedule ID for "jobs schedule get <id>"');
        }

        const schedule = await ctx.client.schedules.get(scheduleId);
        if (ctx.output.mode === 'json') {
          ctx.output.json(schedule);
        } else {
          ctx.output.keyValue(schedule as unknown as Record<string, unknown>);
        }
        return;
      }

      if (subAction === 'pause') {
        const scheduleId = positionals[1];
        if (!scheduleId) {
          throw new ArgvError('Missing schedule ID for "jobs schedule pause <id>"');
        }

        const schedule = await ctx.client.schedules.pause(scheduleId);
        if (ctx.output.mode === 'json') {
          ctx.output.json(schedule);
        } else {
          ctx.output.success(`Paused schedule ${schedule.id}`);
        }
        return;
      }

      if (subAction === 'resume') {
        const scheduleId = positionals[1];
        if (!scheduleId) {
          throw new ArgvError('Missing schedule ID for "jobs schedule resume <id>"');
        }

        const schedule = await ctx.client.schedules.resume(scheduleId);
        if (ctx.output.mode === 'json') {
          ctx.output.json(schedule);
        } else {
          ctx.output.success(`Resumed schedule ${schedule.id}`);
        }
        return;
      }

      if (subAction === 'delete') {
        const scheduleId = positionals[1];
        if (!scheduleId) {
          throw new ArgvError('Missing schedule ID for "jobs schedule delete <id>"');
        }

        await ctx.httpClient.delete(`/v1/projects/${projectId}/schedules/${scheduleId}`);
        ctx.output.success(`Deleted schedule ${scheduleId}`);
        return;
      }

      throw new ArgvError(`Unknown schedule subcommand "${subAction}". Valid: list, create, get, pause, resume, delete`);
    } catch (err: unknown) {
      if (err instanceof JobOrcNotFoundError && (err.message.includes('schedule') || err.message.includes('404'))) {
        throw new DeferredFeatureError('Schedule feature is not enabled on this JobOrc deployment.');
      }
      if (err instanceof JobOrcApiError && (err.status === 501 || err.status === 404)) {
        throw new DeferredFeatureError('Schedule feature is not enabled on this JobOrc deployment.');
      }
      throw err;
    }
  },
};
