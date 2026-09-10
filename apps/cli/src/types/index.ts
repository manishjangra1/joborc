/**
 * @jobinn/cli — Core Type Definitions & Ports (JOBINN-P8-01 / JOBINN-P8-02)
 */
import type { JobinnClient } from '@jobinn/sdk';
import type { CliHttpClient } from '../http/client.js';

export type OutputMode = 'table' | 'json' | 'quiet';

export enum ExitCode {
  SUCCESS = 0,
  GENERIC = 1,
  USAGE = 2,
  AUTH = 3,
  NOT_FOUND = 4,
  CONFLICT = 5,
  RATE_LIMIT = 6,
  NETWORK = 7,
  SERVER = 8,
  CANCELED = 9,
  CONFIG = 10,
  DEPENDENCY = 11,
  TIMEOUT = 12,
  DEFERRED = 15,
}

export interface GlobalFlags {
  profile?: string;
  project?: string;
  org?: string;
  baseUrl?: string;
  apiKey?: string;
  json?: boolean;
  quiet?: boolean;
  output?: OutputMode;
  yes?: boolean;
  noColor?: boolean;
  verbose?: boolean;
  offline?: boolean;
  help?: boolean;
  version?: boolean;
  cursor?: string;
  limit?: number;
}

export interface ProfileConfig {
  baseUrl?: string;
  projectId?: string;
  orgId?: string;
  dashboardUrl?: string;
}

export interface UserConfigFile {
  version: number;
  currentProfile?: string;
  profiles?: Record<string, ProfileConfig>;
}

export interface ProjectConfigFile {
  version: number;
  projectId?: string;
  orgId?: string;
  baseUrl?: string;
  defaultQueue?: string;
}

export interface ResolvedConfig {
  profile: string;
  baseUrl: string;
  projectId: string | null;
  orgId: string | null;
  dashboardUrl: string;
  apiKey: string | null;
  accessToken: string | null;
  output: OutputMode;
  color: boolean;
  timeoutMs: number;
  insecureHttp: boolean;
  sources: {
    baseUrl: 'flag' | 'env' | 'project' | 'user' | 'default';
    projectId: 'flag' | 'env' | 'project' | 'user' | 'none';
    orgId: 'flag' | 'env' | 'project' | 'user' | 'none';
    apiKey: 'flag' | 'env' | 'credentials' | 'none';
  };
}

export interface Credentials {
  apiKey?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string; // ISO-8601
  tokenType: 'api_key' | 'session';
}

export interface CredentialsStore {
  get(profile: string): Promise<Credentials | null>;
  set(profile: string, creds: Credentials): Promise<void>;
  delete(profile: string): Promise<void>;
  listProfiles?(): Promise<string[]>;
}

export interface Printer {
  readonly mode: OutputMode;
  table(headers: string[], rows: string[][]): void;
  keyValue(pairs: Record<string, unknown>): void;
  json(value: unknown): void;
  quiet(line?: string): void;
  success(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  log(message: string): void;
  teaching(metaText?: string): void;
}

export interface CliContext {
  config: ResolvedConfig;
  client: JobinnClient | null;
  httpClient: CliHttpClient;
  credentials: CredentialsStore;
  output: Printer;
  cwd: string;
  offline: boolean;
  flags: GlobalFlags;
}

export interface CommandModule {
  name: string;
  description: string;
  usage?: string;
  examples?: string[];
  run(argv: string[], ctx: CliContext): Promise<number | void>;
}
