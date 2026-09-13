/**
 * @joborc/cli — Config Resolver (JOBORC-P8-01 ADR-P8-CFG & ADR-P8-BASE)
 * Precedence: Flags > Env > Project File > User Profile > Built-in Defaults
 */
import { CredentialsStore, GlobalFlags, OutputMode, ResolvedConfig } from '../types/index.js';
import { readProjectConfig, readUserConfig } from './profiles.js';
import { shouldUseColor } from '../ui/themes.js';

export const DEFAULT_BASE_URL = 'https://api.joborc.dev';
export const DEFAULT_DASHBOARD_URL = 'https://dashboard.joborc.dev';

export interface ResolveConfigOptions {
  flags?: GlobalFlags;
  env?: Record<string, string | undefined>;
  cwd?: string;
  credentialsStore?: CredentialsStore;
}

export async function resolveConfig(options: ResolveConfigOptions = {}): Promise<ResolvedConfig> {
  const flags = options.flags ?? {};
  const env = options.env ?? process.env;
  const cwd = options.cwd ?? process.cwd();

  // 1. Resolve Profile Name
  const userConfig = readUserConfig();
  const profileName =
    flags.profile ??
    env.JOBORC_PROFILE ??
    userConfig.currentProfile ??
    'default';

  const userProfile = userConfig.profiles?.[profileName] ?? {};
  const projectConfig = readProjectConfig(cwd);

  // 2. Resolve Base URL
  let baseUrl = DEFAULT_BASE_URL;
  let baseUrlSource: ResolvedConfig['sources']['baseUrl'] = 'default';

  if (flags.baseUrl) {
    baseUrl = flags.baseUrl;
    baseUrlSource = 'flag';
  } else if (env.JOBORC_BASE_URL) {
    baseUrl = env.JOBORC_BASE_URL;
    baseUrlSource = 'env';
  } else if (projectConfig?.baseUrl) {
    baseUrl = projectConfig.baseUrl;
    baseUrlSource = 'project';
  } else if (userProfile.baseUrl) {
    baseUrl = userProfile.baseUrl;
    baseUrlSource = 'user';
  }

  // 3. Resolve Project ID
  let projectId: string | null = null;
  let projectIdSource: ResolvedConfig['sources']['projectId'] = 'none';

  if (flags.project) {
    projectId = flags.project;
    projectIdSource = 'flag';
  } else if (env.JOBORC_PROJECT_ID) {
    projectId = env.JOBORC_PROJECT_ID;
    projectIdSource = 'env';
  } else if (projectConfig?.projectId) {
    projectId = projectConfig.projectId;
    projectIdSource = 'project';
  } else if (userProfile.projectId) {
    projectId = userProfile.projectId;
    projectIdSource = 'user';
  }

  // 4. Resolve Org ID
  let orgId: string | null = null;
  let orgIdSource: ResolvedConfig['sources']['orgId'] = 'none';

  if (flags.org) {
    orgId = flags.org;
    orgIdSource = 'flag';
  } else if (env.JOBORC_ORG_ID) {
    orgId = env.JOBORC_ORG_ID;
    orgIdSource = 'env';
  } else if (projectConfig?.orgId) {
    orgId = projectConfig.orgId;
    orgIdSource = 'project';
  } else if (userProfile.orgId) {
    orgId = userProfile.orgId;
    orgIdSource = 'user';
  }

  // 5. Resolve API Key / Credentials
  let apiKey: string | null = null;
  let accessToken: string | null = null;
  let apiKeySource: ResolvedConfig['sources']['apiKey'] = 'none';

  if (flags.apiKey) {
    apiKey = flags.apiKey;
    apiKeySource = 'flag';
  } else if (env.JOBORC_API_KEY) {
    apiKey = env.JOBORC_API_KEY;
    apiKeySource = 'env';
  } else if (options.credentialsStore) {
    const creds = await options.credentialsStore.get(profileName);
    if (creds) {
      if (creds.tokenType === 'api_key' && creds.apiKey) {
        apiKey = creds.apiKey;
        apiKeySource = 'credentials';
      } else if (creds.tokenType === 'session' && creds.accessToken) {
        accessToken = creds.accessToken;
        apiKeySource = 'credentials';
      }
    }
  }

  // 6. Resolve Output Mode (ADR-P8-OUT & ADR-P8-PIPE)
  let output: OutputMode = 'table';
  if (flags.quiet) {
    output = 'quiet';
  } else if (flags.json || env.JOBORC_OUTPUT === 'json') {
    output = 'json';
  } else if (flags.output) {
    output = flags.output;
  } else if (typeof process !== 'undefined' && process.stdout && !process.stdout.isTTY) {
    // Non-TTY pipes default to json per ADR-P8-PIPE
    output = 'json';
  }

  // 7. Resolve Color
  const color = shouldUseColor(flags.noColor);

  return {
    profile: profileName,
    baseUrl: baseUrl.replace(/\/+$/, ''),
    projectId,
    orgId,
    dashboardUrl: userProfile.dashboardUrl ?? DEFAULT_DASHBOARD_URL,
    apiKey,
    accessToken,
    output,
    color,
    timeoutMs: 30000,
    insecureHttp: baseUrl.startsWith('http://localhost') || baseUrl.startsWith('http://127.0.0.1'),
    sources: {
      baseUrl: baseUrlSource,
      projectId: projectIdSource,
      orgId: orgIdSource,
      apiKey: apiKeySource,
    },
  };
}
