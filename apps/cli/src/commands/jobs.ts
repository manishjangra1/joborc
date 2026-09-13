/**
 * @joborc/cli — Jobs Resource Commands (`jobs enqueue|list|get|cancel|replay` per JOBORC-P8-07 & PC-01)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { ArgvError, AuthError } from '../errors/cli-error.js';
import type { JobSummary } from '@joborc/sdk';

export const jobsCommand: CommandModule = {
  name: 'jobs',
  description: 'Manage and enqueue JobOrc background jobs (North-star PC-01)',
  usage: 'jobs jobs <enqueue|list|get|cancel|replay> [args] [options]',
  examples: [
    'jobs jobs enqueue email.send --payload \'{"to":"user@example.com"}\'',
    'jobs jobs list --status queued --limit 10',
    'jobs jobs get job_01H1234567890',
    'jobs jobs cancel job_01H1234567890 --yes',
    'jobs jobs replay job_01H1234567890 --yes',
  ],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals, options } = parseCommandArgs(argv);
    const subAction = positionals[0];

    if (!subAction) {
      throw new ArgvError('Missing subcommand for "jobs jobs". Valid: enqueue, list, get, cancel, replay');
    }

    if (!ctx.client) {
      throw new AuthError('Authentication required. Set JOBORC_API_KEY or run "jobs login".');
    }

    // 1. ENQUEUE (PC-01)
    if (subAction === 'enqueue') {
      const jobType = positionals[1];
      if (!jobType) {
        throw new ArgvError('Missing job type for "jobs jobs enqueue <type>"');
      }

      let payload: unknown = {};
      const payloadOpt = options.payload;
      if (payloadOpt) {
        if (typeof payloadOpt === 'string') {
          try {
            payload = JSON.parse(payloadOpt);
          } catch {
            payload = payloadOpt;
          }
        } else {
          payload = payloadOpt;
        }
      }

      const queue = (options.queue as string) || 'default';
      const idempotencyKey = (options['idempotency-key'] as string) || (options.idempotencyKey as string);
      const delaySeconds = options['delay-seconds'] ? parseInt(String(options['delay-seconds']), 10) : undefined;
      const priority = options.priority ? parseInt(String(options.priority), 10) : undefined;

      const job = await ctx.client.jobs.enqueue(jobType, payload, {
        queue,
        idempotencyKey,
        delaySeconds,
        priority,
      });

      if (ctx.output.mode === 'json') {
        ctx.output.json(job);
      } else if (ctx.output.mode === 'quiet') {
        ctx.output.quiet(job.id);
      } else {
        ctx.output.success(`Enqueued job "${jobType}" (ID: ${job.id}) on queue "${job.queue}"`);
        ctx.output.keyValue({
          id: job.id,
          jobType: job.jobType,
          queue: job.queue,
          status: job.status,
          createdAt: job.createdAt,
        });
        ctx.output.teaching();
      }
      return;
    }

    // 2. LIST
    if (subAction === 'list') {
      const queue = options.queue as string | undefined;
      const status = options.status as any;
      const limit = options.limit ? parseInt(String(options.limit), 10) : ctx.flags.limit;
      const cursor = (options.cursor as string) || ctx.flags.cursor;

      const page = await ctx.client.jobs.list({
        queue,
        status,
        limit,
        cursor,
      });

      const items: JobSummary[] = page.data ?? [];

      if (ctx.output.mode === 'json') {
        ctx.output.json(page);
      } else if (ctx.output.mode === 'quiet') {
        items.forEach((j) => ctx.output.quiet(j.id));
      } else {
        const headers = ['ID', 'TYPE', 'QUEUE', 'STATUS', 'ATTEMPTS', 'CREATED AT'];
        const rows = items.map((j) => [
          j.id,
          j.jobType,
          j.queue,
          j.status,
          String(j.attemptCount ?? 0),
          j.createdAt,
        ]);
        ctx.output.table(headers, rows);
        if (page.nextCursor) {
          ctx.output.log(`\nNext cursor: ${page.nextCursor}`);
        }
      }
      return;
    }

    // 3. GET
    if (subAction === 'get') {
      const jobId = positionals[1];
      if (!jobId) {
        throw new ArgvError('Missing job ID for "jobs jobs get <id>"');
      }

      const job = await ctx.client.jobs.get(jobId);

      if (ctx.output.mode === 'json') {
        ctx.output.json(job);
      } else if (ctx.output.mode === 'quiet') {
        ctx.output.quiet(job.id);
      } else {
        ctx.output.keyValue({
          id: job.id,
          jobType: job.jobType,
          queue: job.queue,
          status: job.status,
          attemptCount: job.attemptCount,
          maxAttempts: job.maxAttempts,
          createdAt: job.createdAt,
          payload: job.payload,
        });
      }
      return;
    }

    // 4. CANCEL
    if (subAction === 'cancel') {
      const jobId = positionals[1];
      if (!jobId) {
        throw new ArgvError('Missing job ID for "jobs jobs cancel <id>"');
      }

      const job = await ctx.client.jobs.cancel(jobId);

      if (ctx.output.mode === 'json') {
        ctx.output.json(job);
      } else if (ctx.output.mode === 'quiet') {
        ctx.output.quiet(job.id);
      } else {
        ctx.output.success(`Canceled job ${job.id}`);
      }
      return;
    }

    // 5. REPLAY
    if (subAction === 'replay') {
      const jobId = positionals[1];
      if (!jobId) {
        throw new ArgvError('Missing job ID for "jobs jobs replay <id>"');
      }

      const job = await ctx.client.jobs.replay(jobId);

      if (ctx.output.mode === 'json') {
        ctx.output.json(job);
      } else if (ctx.output.mode === 'quiet') {
        ctx.output.quiet(job.id);
      } else {
        ctx.output.success(`Replayed job ${job.id}`);
      }
      return;
    }

    throw new ArgvError(`Unknown jobs subcommand "${subAction}". Valid: enqueue, list, get, cancel, replay`);
  },
};
