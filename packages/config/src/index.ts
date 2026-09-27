/**
 * @joborc/config — shared environment, hosts, and public URL resolution.
 * Development and production use the same resolvers; values come from env.
 */
export const CONFIG_VERSION = '0.1.0';

export type { EnvMap } from './env.js';
export { firstEnv, parseFeatureFlag, readEnv } from './env.js';
export { loadPlatformRuntimeConfig } from './platform-runtime.js';
export type { PlatformRuntimeConfig } from './platform-runtime.js';
export {
  RELATIVE_URL_BASE,
  isBindHostname,
  isLoopbackHostname,
  isLoopbackOrigin,
  isLoopbackUrl,
  normalizeHostname,
} from './hosts.js';
export {
  isConfiguredLoopbackOrigin,
  parseAbsoluteHttpUrl,
  requireApiBaseUrl,
  requireAppBaseUrl,
  resolveApiBaseUrl,
  resolveAppBaseUrl,
  resolveBlobEndpoint,
  resolveDatabaseUrl,
  resolveListenHost,
  resolveListenPort,
  stripTrailingSlash,
} from './urls.js';
