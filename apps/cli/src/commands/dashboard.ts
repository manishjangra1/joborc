/**
 * @jobinn/cli — Dashboard Command (JOBINN-P8-06)
 */
import { CliContext, CommandModule } from '../types/index.js';

export const dashboardCommand: CommandModule = {
  name: 'dashboard',
  description: 'Open or display the Jobinn Web Dashboard URL',
  usage: 'jobs dashboard',
  examples: ['jobs dashboard'],
  async run(argv: string[], ctx: CliContext): Promise<void> {
    const baseUrl = ctx.config.dashboardUrl || 'https://dashboard.jobinn.dev';
    const projectId = ctx.config.projectId;
    const targetUrl = projectId ? `${baseUrl}/projects/${projectId}` : baseUrl;

    if (ctx.output.mode === 'json') {
      ctx.output.json({ url: targetUrl });
    } else {
      ctx.output.success(`Jobinn Dashboard URL: ${targetUrl}`);
      ctx.output.log(`Open in browser: ${targetUrl}`);
    }
  },
};
