#!/usr/bin/env node
/**
 * @joborc/cli — Main Binary Entrypoint (`jobs` / `joborc` per ADR-P8-BIN)
 */
import { extractGlobalFlags } from './argv/global-flags.js';
import { getCommand, getAllCommands } from './commands/index.js';
import { createCliContext } from './composition-root.js';
import { ArgvError } from './errors/cli-error.js';
import { formatError } from './errors/format-error.js';
import { mapExitCode } from './errors/map-exit-code.js';
import { ExitCode } from './types/index.js';
import { colors } from './ui/themes.js';
import { getTeachingText } from './ui/teaching.js';

export const CLI_VERSION = '0.2.0';

export async function runCli(argv: string[]): Promise<number> {
  const { flags, remainingArgs } = extractGlobalFlags(argv);

  // 1. Version Flag
  if (flags.version) {
    process.stdout.write(`@joborc/cli/${CLI_VERSION} jobs\n`);
    return ExitCode.SUCCESS;
  }

  // 2. Root Help
  if (flags.help && remainingArgs.length === 0) {
    printRootHelp(flags.noColor);
    return ExitCode.SUCCESS;
  }

  // 3. Command Dispatch
  const commandName = remainingArgs[0];
  if (!commandName) {
    printRootHelp(flags.noColor);
    return ExitCode.SUCCESS;
  }

  const command = getCommand(commandName);
  if (!command) {
    const errorMsg = `Unknown command "${commandName}". See "jobs --help" for available commands.`;
    const err = new ArgvError(errorMsg);
    const outputMode = flags.output || (flags.json ? 'json' : 'table');
    process.stderr.write(formatError(err, outputMode, 'jobs --help') + '\n');
    return ExitCode.USAGE;
  }

  // 4. Command-specific Help
  const commandArgs = remainingArgs.slice(1);
  if (flags.help) {
    printCommandHelp(command, flags.noColor);
    return ExitCode.SUCCESS;
  }

  // 5. Execute Command
  try {
    const ctx = await createCliContext({ flags });
    const result = await command.run(commandArgs, ctx);
    return typeof result === 'number' ? result : ExitCode.SUCCESS;
  } catch (err: unknown) {
    const exitCode = mapExitCode(err);
    const outputMode = flags.output || (flags.json ? 'json' : 'table');
    process.stderr.write(formatError(err, outputMode) + '\n');
    return exitCode;
  }
}

function printRootHelp(noColor?: boolean): void {
  const c = !noColor;
  const lines = [
    `${colors.bold('JobOrc CLI', c)} — Developer terminal for background jobs (API key only)`,
    '',
    `${colors.bold('GET STARTED:', c)}`,
    `  export ${colors.yellow('JOBORC_API_KEY', c)}=jk_live_...`,
    `  ${colors.cyan('jobs whoami', c)}`,
    `  ${colors.cyan('jobs jobs enqueue', c)} email.send --payload '{"to":"you@example.com"}'`,
    '',
    `${colors.bold('USAGE:', c)}`,
    `  ${colors.cyan('jobs', c)} [global-flags] <command> [subcommand] [flags]`,
    `  ${colors.cyan('joborc', c)} [global-flags] <command> [subcommand] [flags]  ${colors.dim('(alias)', c)}`,
    '',
    `${colors.bold('CORE COMMANDS:', c)}`,
    `  ${colors.cyan('auth', c)}        Manage login sessions and credentials (login, logout, whoami)`,
    `  ${colors.cyan('config', c)}      Get, set, and list project and user configuration`,
    `  ${colors.cyan('init', c)}        Initialize local JobOrc project (.joborc/config.json)`,
    `  ${colors.cyan('dev', c)}         Run local worker loop against Cloud or in-process Mock`,
    `  ${colors.cyan('jobs', c)}        Enqueue, list, get, cancel, and replay jobs`,
    `  ${colors.cyan('queues', c)}      Create, list, inspect, and configure queues`,
    `  ${colors.cyan('keys', c)}        Manage project API keys (show-once secrets)`,
    `  ${colors.cyan('orgs', c)}        Manage organizations and project context`,
    `  ${colors.cyan('logs', c)}        Stream or inspect job attempt logs`,
    `  ${colors.cyan('workers', c)}     Inspect active worker presences`,
    `  ${colors.cyan('schedule', c)}    Manage recurring cron schedules`,
    `  ${colors.cyan('dashboard', c)}   Open project dashboard URL in browser`,
    `  ${colors.cyan('deploy', c)}      Deploy workers and schedules (Deferred in MVP)`,
    '',
    `${colors.bold('GLOBAL FLAGS:', c)}`,
    `  ${colors.yellow('--project <id>', c)}    Override active project ID`,
    `  ${colors.yellow('--org <id>', c)}        Override active organization ID`,
    `  ${colors.yellow('--profile <name>', c)}  Select config profile (default: "default")`,
    `  ${colors.yellow('--api-key <key>', c)}   Override API key for execution`,
    `  ${colors.yellow('--base-url <url>', c)}  Override API base URL`,
    `  ${colors.yellow('--json', c)}            Output JSON (stdout for success, stderr for errors)`,
    `  ${colors.yellow('--quiet, -q', c)}       Minimal machine-readable output`,
    `  ${colors.yellow('--yes, -y', c)}         Skip confirmation prompts (CI mode)`,
    `  ${colors.yellow('--no-color', c)}        Disable ANSI color styling`,
    `  ${colors.yellow('--offline', c)}         Use in-process mock API`,
    `  ${colors.yellow('--help, -h', c)}        Show help documentation`,
    `  ${colors.yellow('--version, -V', c)}     Show CLI version`,
    '',
    getTeachingText(c),
  ];

  process.stdout.write(lines.join('\n') + '\n');
}

function printCommandHelp(command: { name: string; description: string; usage?: string; examples?: string[] }, noColor?: boolean): void {
  const c = !noColor;
  const lines = [
    `${colors.bold(`jobs ${command.name}`, c)} — ${command.description}`,
    '',
  ];
  if (command.usage) {
    lines.push(`${colors.bold('USAGE:', c)}`);
    lines.push(`  ${colors.cyan(command.usage, c)}`);
    lines.push('');
  }
  if (command.examples && command.examples.length > 0) {
    lines.push(`${colors.bold('EXAMPLES:', c)}`);
    command.examples.forEach((ex) => lines.push(`  ${colors.dim('$', c)} ${ex}`));
    lines.push('');
  }
  process.stdout.write(lines.join('\n') + '\n');
}

// Auto-run if executed directly
if (typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('main.js')) {
  runCli(process.argv.slice(2)).then((code) => {
    if (code !== 0) {
      process.exit(code);
    }
  });
}
