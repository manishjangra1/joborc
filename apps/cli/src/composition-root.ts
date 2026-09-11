/**
 * @jobinn/cli — Composition Root (Dependency Injection Wiring)
 */
import { createJobinn, JobinnClient } from '@jobinn/sdk';
import { CliContext, GlobalFlags, Printer } from './types/index.js';
import { FileCredentialsStore } from './config/credentials-store.js';
import { resolveConfig } from './config/load-config.js';
import { CliPrinter } from './output/printer.js';
import { CliHttpClient } from './http/client.js';
import { createMockFetch } from './mock/mock-api.js';

export interface CreateContextOptions {
  flags: GlobalFlags;
  cwd?: string;
  env?: Record<string, string | undefined>;
  printer?: Printer;
}

export async function createCliContext(options: CreateContextOptions): Promise<CliContext> {
  const cwd = options.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  const flags = options.flags;

  const credentialsStore = new FileCredentialsStore();

  const config = await resolveConfig({
    flags,
    env,
    cwd,
    credentialsStore,
  });

  const printer =
    options.printer ??
    new CliPrinter({
      mode: config.output,
      color: config.color,
    });

  const httpClient = new CliHttpClient(config);

  let client: JobinnClient | null = null;
  const isOffline = Boolean(flags.offline);

  if (isOffline) {
    if (!config.projectId) {
      throw new Error('Offline mode requires --project-id or JOBINN_PROJECT_ID.');
    }
    client = createJobinn({
      apiKey: config.apiKey ?? 'jk_offline_mock',
      projectId: config.projectId,
      baseUrl: config.baseUrl,
      fetch: createMockFetch(),
    });
  } else if (config.apiKey || config.accessToken) {
    client = createJobinn({
      apiKey: config.apiKey ?? config.accessToken ?? '',
      projectId: config.projectId ?? undefined,
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
    });
  }

  return {
    config,
    client,
    httpClient,
    credentials: credentialsStore,
    output: printer,
    cwd,
    offline: isOffline,
    flags,
  };
}
