/**
 * @joborc/cli — Workers Resource Command (JOBORC-P8-09)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';
import { AuthError } from '../errors/cli-error.js';
import type { WorkerPresence } from '@joborc/sdk';

export const workersCommand: CommandModule = {
  name: 'workers',
  description: 'List active worker presences and runtime telemetry',
  usage: 'jobs workers <list>',
  examples: ['jobs workers list'],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const { positionals } = parseCommandArgs(argv);
    const subAction = positionals[0] || 'list';

    if (!ctx.client) {
      throw new AuthError('Authentication required. Set JOBORC_API_KEY or run "jobs login".');
    }

    const list: WorkerPresence[] = await ctx.client.workers.list();

    if (ctx.output.mode === 'json') {
      ctx.output.json(list);
    } else if (ctx.output.mode === 'quiet') {
      list.forEach((w) => ctx.output.quiet(w.workerId));
    } else {
      const headers = ['WORKER ID', 'HOSTNAME', 'ACTIVE JOBS', 'LAST HEARTBEAT'];
      const rows = list.map((w) => [
        w.workerId,
        w.hostname || '-',
        String(w.activeJobsCount ?? 0),
        w.lastHeartbeatAt || '-',
      ]);
      ctx.output.table(headers, rows);
    }
  },
};
