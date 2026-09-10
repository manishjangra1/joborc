/**
 * @jobinn/cli — Deploy Command (JOBINN-P8-06 ADR-P8-DEPLOY / Deferred Feature)
 */
import { CliContext, CommandModule } from '../types/index.js';
import { DeferredFeatureError } from '../errors/cli-error.js';

export const deployCommand: CommandModule = {
  name: 'deploy',
  description: 'Deploy project workers and synchronize schedules (Deferred to Growth / Phase 9)',
  usage: 'jobs deploy',
  examples: ['jobs deploy'],
  async run(_argv: string[], _ctx: CliContext): Promise<void> {
    throw new DeferredFeatureError(
      'deploy',
      'The "jobs deploy" command is deferred to Growth and not included in MVP. Use CI/CD to build and run your workers with @jobinn/sdk.'
    );
  },
};
