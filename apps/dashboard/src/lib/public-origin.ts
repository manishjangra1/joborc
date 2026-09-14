import type { NextRequest } from 'next/server';

const BIND_HOSTS = new Set(['0.0.0.0', '::', '[::]', '::0']);

type EnvMap = Record<string, string | undefined>;

function readEnv(env: EnvMap, name: string): string | undefined {
  const value = env[name];
  if (!value?.trim()) return undefined;
  return value.trim();
}

function firstHeaderValue(value: string | null): string | null {
  if (!value) return null;
  return value.split(',')[0]?.trim() || null;
}

function originFromAbsoluteUrl(raw: string | undefined | null): string | null {
  if (!raw?.trim()) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (BIND_HOSTS.has(url.hostname.toLowerCase())) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function hostnameFromHostHeader(host: string): string {
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end >= 0 ? host.slice(0, end + 1).toLowerCase() : host.toLowerCase();
  }
  return host.split(':')[0]?.toLowerCase() ?? '';
}

function originFromHost(protocol: string, host: string | null): string | null {
  if (!host) return null;
  const hostname = hostnameFromHostHeader(host);
  if (!hostname || BIND_HOSTS.has(hostname)) return null;
  const scheme = protocol === 'https' ? 'https' : 'http';
  try {
    return new URL(`${scheme}://${host}`).origin;
  } catch {
    return null;
  }
}

/**
 * Public dashboard origin for redirects (OAuth callback, login, cookies).
 *
 * Next.js standalone binds with HOSTNAME=0.0.0.0, which leaks into
 * `request.url` / `request.nextUrl.origin`. Prefer the configured public URL,
 * then forwarded Host headers from the reverse proxy.
 */
export function resolvePublicOrigin(
  request: Pick<NextRequest, 'headers' | 'nextUrl'>,
  env: EnvMap = process.env,
): string {
  const configured =
    originFromAbsoluteUrl(readEnv(env, 'APP_BASE_URL')) ||
    originFromAbsoluteUrl(readEnv(env, 'NEXT_PUBLIC_APP_URL')) ||
    originFromAbsoluteUrl(readEnv(env, 'DASHBOARD_BASE_URL'));
  if (configured) return configured;

  const protocol =
    firstHeaderValue(request.headers.get('x-forwarded-proto'))?.split(':')[0] ||
    request.nextUrl.protocol.replace(/:$/, '') ||
    'http';

  const host =
    firstHeaderValue(request.headers.get('x-forwarded-host')) ||
    firstHeaderValue(request.headers.get('host'));

  const fromHeaders = originFromHost(protocol, host);
  if (fromHeaders) return fromHeaders;

  const fromNext = originFromAbsoluteUrl(request.nextUrl.origin);
  if (fromNext) return fromNext;

  return 'http://localhost:3000';
}

export function publicUrl(
  path: string,
  request: Pick<NextRequest, 'headers' | 'nextUrl'>,
  env: EnvMap = process.env,
): URL {
  return new URL(path, `${resolvePublicOrigin(request, env)}/`);
}

export function isPublicHttps(
  request: Pick<NextRequest, 'headers' | 'nextUrl'>,
  env: EnvMap = process.env,
): boolean {
  return resolvePublicOrigin(request, env).startsWith('https:');
}

/** Demo OAuth is local-only. Staging/production must use real provider credentials. */
export function allowDemoOAuth(env: EnvMap = process.env): boolean {
  if (readEnv(env, 'NODE_ENV') === 'production') return false;
  const joborcEnv = (readEnv(env, 'JOBORC_ENVIRONMENT') || readEnv(env, 'JOBORC_ENV') || '').toLowerCase();
  return joborcEnv !== 'production' && joborcEnv !== 'staging' && joborcEnv !== 'prod';
}

export function oauthClientId(provider: 'github' | 'google' | 'microsoft', env: EnvMap = process.env): string | undefined {
  const prefix = provider.toUpperCase();
  return readEnv(env, `${prefix}_CLIENT_ID`) || readEnv(env, `NEXT_PUBLIC_${prefix}_CLIENT_ID`);
}

export function oauthClientSecret(provider: 'github' | 'google' | 'microsoft', env: EnvMap = process.env): string | undefined {
  return readEnv(env, `${provider.toUpperCase()}_CLIENT_SECRET`);
}
