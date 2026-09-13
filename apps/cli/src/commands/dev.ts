/**
 * @joborc/cli — Dev Command (`dev` local worker loop per JOBORC-P8-05 & ADR-CLI-004)
 */
import { CliContext, CommandModule, ExitCode } from '../types/index.js';
import { parseCommandArgs } from '../argv/parse.js';

export const devCommand: CommandModule = {
  name: 'dev',
  description: 'Run background job workers locally against Cloud or in-process Mock API',
  usage: 'jobs dev [--mode <cloud|mock>] [--concurrency <n>] [--queues <list>] [--once]',
  examples: [
    'jobs dev',
    'jobs dev --mode mock',
    'jobs dev --concurrency 4 --queues default,high',
    'jobs dev --once',
  ],
  async run(argv: string[], ctx: CliContext): Promise<number> {
    const { options } = parseCommandArgs(argv);
    const mode = (options.mode as string) || (ctx.offline ? 'mock' : 'cloud');
    const concurrency = parseInt((options.concurrency as string) || '2', 10);
    const queues = options.queues ? String(options.queues).split(',') : ['default'];
    const once = Boolean(options.once);

    ctx.output.log(`Starting JobOrc dev worker [mode=${mode}, concurrency=${concurrency}, queues=${queues.join(',')}]...`);

    if (mode === 'mock') {
      ctx.output.warn('Running in MOCK mode. Jobs are processed in-memory and not persisted to JobOrc Cloud.');
    }

    // Default built-in handlers
    const handlers: Record<string, (payload: any, jobCtx: any) => Promise<void>> = {
      'email.send': async (payload: any, jobCtx: any) => {
        ctx.output.log(`[Job ${jobCtx.jobId}] Processing email.send for ${payload?.to || 'recipient'}...`);
      },
      'smoke.ping': async (payload: any, jobCtx: any) => {
        ctx.output.log(`[Job ${jobCtx.jobId}] Processing smoke.ping...`);
      },
      'default': async (payload: any, jobCtx: any) => {
        ctx.output.log(`[Job ${jobCtx.jobId}] Processing ${jobCtx.jobType}...`);
      },
    };

    // If running with real client
    if (ctx.client && mode === 'cloud') {
      const worker = ctx.client.worker({
        queues,
        concurrency,
        handlers,
      });

      let stopping = false;
      const onSigint = async () => {
        if (stopping) return;
        stopping = true;
        ctx.output.log('\nReceived interrupt signal. Draining and shutting down workers...');
        await worker.stop({ drainTimeoutMs: 5000 });
        process.exit(ExitCode.CANCELED);
      };

      process.once('SIGINT', onSigint);
      process.once('SIGTERM', onSigint);

      await worker.start();
      ctx.output.success('Workers active and listening for jobs.');
      ctx.output.teaching();

      if (once) {
        await new Promise((r) => setTimeout(r, 1500));
        await worker.stop({ drainTimeoutMs: 2000 });
        return ExitCode.SUCCESS;
      }

      // Keep running until signal
      await new Promise(() => { });
      return ExitCode.SUCCESS;
    }

    // Mock dev mode
    ctx.output.success('Mock workers active.');
    ctx.output.teaching();

    if (once) {
      return ExitCode.SUCCESS;
    }

    return new Promise((resolve) => {
      const onSigint = () => {
        ctx.output.log('\nMock dev terminated.');
        process.exit(ExitCode.CANCELED);
      };
      process.once('SIGINT', onSigint);
      process.once('SIGTERM', onSigint);
    });
  },
};
