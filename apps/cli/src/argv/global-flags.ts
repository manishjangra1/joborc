/**
 * @joborc/cli — Global Flags Extractor (JOBORC-P8-01 §13 / JOBORC-P8-13 §13)
 */
import { GlobalFlags, OutputMode } from '../types/index.js';

export function extractGlobalFlags(args: string[]): { flags: GlobalFlags; remainingArgs: string[] } {
  const flags: GlobalFlags = {};
  const remainingArgs: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      flags.help = true;
    } else if (arg === '--version' || arg === '-V' || arg === '-v' && args.length === 1) {
      flags.version = true;
    } else if (arg === '--json') {
      flags.json = true;
    } else if (arg === '--quiet' || arg === '-q') {
      flags.quiet = true;
    } else if (arg === '--yes' || arg === '-y') {
      flags.yes = true;
    } else if (arg === '--no-color') {
      flags.noColor = true;
    } else if (arg === '--verbose') {
      flags.verbose = true;
    } else if (arg === '--offline') {
      flags.offline = true;
    } else if (arg === '--profile' && i + 1 < args.length) {
      flags.profile = args[++i];
    } else if (arg.startsWith('--profile=')) {
      flags.profile = arg.slice('--profile='.length);
    } else if ((arg === '--project' || arg === '--project-id') && i + 1 < args.length) {
      flags.project = args[++i];
    } else if (arg.startsWith('--project=')) {
      flags.project = arg.slice('--project='.length);
    } else if (arg.startsWith('--project-id=')) {
      flags.project = arg.slice('--project-id='.length);
    } else if ((arg === '--org' || arg === '--org-id') && i + 1 < args.length) {
      flags.org = args[++i];
    } else if (arg.startsWith('--org=')) {
      flags.org = arg.slice('--org='.length);
    } else if (arg.startsWith('--org-id=')) {
      flags.org = arg.slice('--org-id='.length);
    } else if (arg === '--base-url' && i + 1 < args.length) {
      flags.baseUrl = args[++i];
    } else if (arg.startsWith('--base-url=')) {
      flags.baseUrl = arg.slice('--base-url='.length);
    } else if (arg === '--api-key' && i + 1 < args.length) {
      flags.apiKey = args[++i];
    } else if (arg.startsWith('--api-key=')) {
      flags.apiKey = arg.slice('--api-key='.length);
    } else if (arg === '--output' && i + 1 < args.length) {
      const mode = args[++i] as OutputMode;
      if (mode === 'table' || mode === 'json' || mode === 'quiet') {
        flags.output = mode;
      }
    } else if (arg.startsWith('--output=')) {
      const mode = arg.slice('--output='.length) as OutputMode;
      if (mode === 'table' || mode === 'json' || mode === 'quiet') {
        flags.output = mode;
      }
    } else if (arg === '--cursor' && i + 1 < args.length) {
      flags.cursor = args[++i];
    } else if (arg.startsWith('--cursor=')) {
      flags.cursor = arg.slice('--cursor='.length);
    } else if (arg === '--limit' && i + 1 < args.length) {
      flags.limit = parseInt(args[++i], 10);
    } else if (arg.startsWith('--limit=')) {
      flags.limit = parseInt(arg.slice('--limit='.length), 10);
    } else {
      remainingArgs.push(arg);
    }
  }

  return { flags, remainingArgs };
}
