/**
 * @jobinn/cli — Command Registry & Router (JOBINN-P8-00 / JOBINN-P8-13)
 */
import { CommandModule } from '../types/index.js';
import { loginCommand, logoutCommand, whoamiCommand } from './auth.js';
import { configCommand } from './config.js';
import { initCommand } from './init.js';
import { devCommand } from './dev.js';
import { jobsCommand } from './jobs.js';
import { queuesCommand } from './queues.js';
import { keysCommand } from './keys.js';
import { orgsCommand } from './orgs.js';
import { logsCommand } from './logs.js';
import { workersCommand } from './workers.js';
import { scheduleCommand } from './schedule.js';
import { dashboardCommand } from './dashboard.js';
import { deployCommand } from './deploy.js';

export const commands: Record<string, CommandModule> = {
  login: loginCommand,
  logout: logoutCommand,
  whoami: whoamiCommand,
  auth: {
    name: 'auth',
    description: 'Authentication and session commands (login, logout, whoami)',
    async run(argv, ctx) {
      const sub = argv[0];
      if (sub === 'login') return loginCommand.run(argv.slice(1), ctx);
      if (sub === 'logout') return logoutCommand.run(argv.slice(1), ctx);
      if (sub === 'whoami') return whoamiCommand.run(argv.slice(1), ctx);
      return whoamiCommand.run(argv, ctx);
    },
  },
  config: configCommand,
  init: initCommand,
  dev: devCommand,
  jobs: jobsCommand,
  queues: queuesCommand,
  keys: keysCommand,
  orgs: orgsCommand,
  logs: logsCommand,
  workers: workersCommand,
  schedule: scheduleCommand,
  schedules: scheduleCommand,
  dashboard: dashboardCommand,
  deploy: deployCommand,
  replay: {
    name: 'replay',
    description: 'Requeue a failed job (alias for "jobs jobs replay")',
    async run(argv, ctx) {
      return jobsCommand.run(['replay', ...argv], ctx);
    },
  },
};

export function getCommand(name: string): CommandModule | undefined {
  return commands[name.toLowerCase()];
}

export function getAllCommands(): CommandModule[] {
  const seen = new Set<CommandModule>();
  for (const cmd of Object.values(commands)) {
    seen.add(cmd);
  }
  return Array.from(seen);
}
