import { firstEnv, readEnv, type EnvMap } from './env.js';
import { isBindHostname, isLoopbackHostname } from './hosts.js';

const APP_BASE_URL_KEYS = ['APP_BASE_URL', 'DASHBOARD_BASE_URL', 'NEXT_PUBLIC_APP_URL'] as const;
const API_BASE_URL_KEYS = ['API_BASE_URL', 'API_URL', 'NEXT_PUBLIC_API_URL', 'JOBORC_BASE_URL'] as const;
const BLOB_ENDPOINT_KEYS = ['BLOB_ENDPOINT', 'S3_ENDPOINT', 'MINIO_ENDPOINT'] as const;

export function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export function parseAbsoluteHttpUrl(raw: string | undefined | null): URL | undefined {
  if (!raw?.trim()) return undefined;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    if (isBindHostname(url.hostname)) return undefined;
    return url;
  } catch {
    return undefined;
  }
}

export function resolveAppBaseUrl(env: EnvMap = process.env): string | undefined {
  const parsed = parseAbsoluteHttpUrl(firstEnv(env, APP_BASE_URL_KEYS));
  return parsed ? stripTrailingSlash(parsed.origin) : undefined;
}

export function resolveApiBaseUrl(env: EnvMap = process.env): string | undefined {
  const parsed = parseAbsoluteHttpUrl(firstEnv(env, API_BASE_URL_KEYS));
  if (!parsed) return undefined;
  return stripTrailingSlash(`${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`);
}

export function requireApiBaseUrl(env: EnvMap = process.env): string {
  const url = resolveApiBaseUrl(env);
  if (!url) {
    throw new Error('Missing API base URL. Set API_BASE_URL, API_URL, or NEXT_PUBLIC_API_URL.');
  }
  return url;
}

export function requireAppBaseUrl(env: EnvMap = process.env): string {
  const url = resolveAppBaseUrl(env);
  if (!url) {
    throw new Error('Missing APP_BASE_URL (or DASHBOARD_BASE_URL / NEXT_PUBLIC_APP_URL).');
  }
  return url;
}

export function resolveBlobEndpoint(env: EnvMap = process.env): string | undefined {
  const parsed = parseAbsoluteHttpUrl(firstEnv(env, BLOB_ENDPOINT_KEYS));
  return parsed ? stripTrailingSlash(parsed.href) : undefined;
}

export function resolveDatabaseUrl(env: EnvMap = process.env): string | undefined {
  return readEnv(env, 'DATABASE_URL');
}

export function resolveListenHost(env: EnvMap = process.env): string | undefined {
  const explicit = readEnv(env, 'JOBORC_BIND_HOST');
  if (explicit) return explicit;
  const hostname = readEnv(env, 'HOSTNAME');
  if (hostname && isBindHostname(hostname)) return hostname;
  return undefined;
}

export function resolveListenPort(env: EnvMap = process.env, fallback: number): number {
  const raw = readEnv(env, 'PORT');
  if (!raw) return fallback;
  const port = Number.parseInt(raw, 10);
  return Number.isFinite(port) && port > 0 ? port : fallback;
}

export function isConfiguredLoopbackOrigin(env: EnvMap = process.env): boolean {
  const configured = firstEnv(env, APP_BASE_URL_KEYS);
  if (!configured) return false;
  try {
    return isLoopbackHostname(new URL(configured).hostname);
  } catch {
    return false;
  }
}
