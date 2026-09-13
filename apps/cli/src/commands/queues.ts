/**
 * @joborc/cli — Queues Resource Commands (JOBORC-P8-08)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { ArgvError, AuthError } from '../errors/cli-error.js';
import type { Queue } from '@joborc/sdk';

export const queuesCommand: CommandModule = {
  name: 'queues',
  description: 'Manage JobOrc processing queues and rate limits',
  usage: 'jobs queues <list|create|get|update> [name] [options]',
  examples: [
    'jobs queues list',
    'jobs queues create high-priority --concurrency-limit 50',
    'jobs queues get default',
    'jobs queues update default --paused',
    'jobs queues update default --paused=false',
  ],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals, options } = parseCommandArgs(argv);
    const subAction = positionals[0] || 'list';

    if (!ctx.client) {
      throw new AuthError('Authentication required. Set JOBORC_API_KEY or run "jobs login".');
    }

    if (subAction === 'list') {
      const page = await ctx.client.queues.list();
      const items: Queue[] = page.data ?? [];

      if (ctx.output.mode === 'json') {
        ctx.output.json(page);
      } else if (ctx.output.mode === 'quiet') {
        items.forEach((q) => ctx.output.quiet(q.name));
      } else {
        const headers = ['NAME', 'PAUSED', 'CONCURRENCY LIMIT', 'CREATED AT'];
        const rows = items.map((q) => [
          q.name,
          q.isPaused ? 'YES' : 'NO',
          q.concurrencyLimit ? String(q.concurrencyLimit) : 'unlimited',
          q.createdAt || '-',
        ]);
        ctx.output.table(headers, rows);
      }
      return;
    }

    if (subAction === 'create') {
      const name = positionals[1];
      if (!name) {
        throw new ArgvError('Missing queue name for "jobs queues create <name>"');
      }
      const concurrencyLimit = options['concurrency-limit']
        ? parseInt(String(options['concurrency-limit']), 10)
        : undefined;

      const queue = await ctx.client.queues.create({
        name,
        concurrencyLimit,
      });

      if (ctx.output.mode === 'json') {
        ctx.output.json(queue);
      } else {
        ctx.output.success(`Created queue "${queue.name}"`);
      }
      return;
    }

    if (subAction === 'get') {
      const name = positionals[1];
      if (!name) {
        throw new ArgvError('Missing queue name for "jobs queues get <name>"');
      }

      const queue = await ctx.client.queues.get(name);
      if (ctx.output.mode === 'json') {
        ctx.output.json(queue);
      } else {
        ctx.output.keyValue(queue as unknown as Record<string, unknown>);
      }
      return;
    }

    if (subAction === 'update') {
      const name = positionals[1];
      if (!name) {
        throw new ArgvError('Missing queue name for "jobs queues update <name>"');
      }

      let isPaused: boolean | undefined = undefined;
      if (options.paused !== undefined) {
        isPaused = options.paused === true || options.paused === 'true';
      } else if (options.resume !== undefined) {
        isPaused = false;
      }

      const concurrencyLimit = options['concurrency-limit']
        ? parseInt(String(options['concurrency-limit']), 10)
        : undefined;

      const queue = await ctx.client.queues.update(name, {
        isPaused,
        concurrencyLimit,
      });

      if (ctx.output.mode === 'json') {
        ctx.output.json(queue);
      } else {
        ctx.output.success(`Updated queue "${queue.name}"`);
      }
      return;
    }

    throw new ArgvError(`Unknown queues subcommand "${subAction}". Valid: list, create, get, update`);
  },
};
