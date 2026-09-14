import type { NextRequest } from 'next/server';

const BIND_HOSTS = new Set(['0.0.0.0', '::', '[::]', '::0']);
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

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
 * `request.url` / `request.nextUrl.origin`.
 *
 * Resolution priority:
 * 1. An explicit non-localhost APP_BASE_URL / NEXT_PUBLIC_APP_URL / DASHBOARD_BASE_URL.
 * 2. Forwarded headers (x-forwarded-host / host + x-forwarded-proto). If APP_BASE_URL is
 *    set to default localhost, external incoming host headers take precedence so remote/EC2
 *    deployments don't break.
 * 3. Configured localhost APP_BASE_URL.
 * 4. NextRequest origin (if not 0.0.0.0).
 * 5. Fallback: http://localhost:3000
 */
export function resolvePublicOrigin(
  request: Pick<NextRequest, 'headers' | 'nextUrl'>,
  env: EnvMap = process.env,
): string {
  const protocol =
    firstHeaderValue(request.headers.get('x-forwarded-proto'))?.split(':')[0] ||
    request.nextUrl.protocol.replace(/:$/, '') ||
    'http';

  const host =
    firstHeaderValue(request.headers.get('x-forwarded-host')) ||
    firstHeaderValue(request.headers.get('host'));

  const fromHeaders = originFromHost(protocol, host);

  const configured =
    originFromAbsoluteUrl(readEnv(env, 'APP_BASE_URL')) ||
    originFromAbsoluteUrl(readEnv(env, 'NEXT_PUBLIC_APP_URL')) ||
    originFromAbsoluteUrl(readEnv(env, 'DASHBOARD_BASE_URL'));

  if (configured) {
    try {
      const configuredHost = new URL(configured).hostname.toLowerCase();
      // If configured is a loopback address (localhost/127.0.0.1) but the request has a real remote host,
      // prefer the request headers so remote deployments/EC2 instances don't break.
      if (!LOCAL_HOSTNAMES.has(configuredHost)) {
        return configured;
      }
      if (fromHeaders && !LOCAL_HOSTNAMES.has(hostnameFromHostHeader(host!))) {
        return fromHeaders;
      }
      return configured;
    } catch {
      return configured;
    }
  }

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
  const forwardedProto = firstHeaderValue(request.headers.get('x-forwarded-proto'));
  if (forwardedProto) return forwardedProto.toLowerCase().startsWith('https');
  return resolvePublicOrigin(request, env).startsWith('https:');
}

/** Demo OAuth is local-only by default. Staging/production must use real provider credentials or set ALLOW_DEMO_OAUTH=true. */
export function allowDemoOAuth(env: EnvMap = process.env): boolean {
  const explicit = readEnv(env, 'ALLOW_DEMO_OAUTH') || readEnv(env, 'ENABLE_DEMO_OAUTH') || readEnv(env, 'NEXT_PUBLIC_ALLOW_DEMO_OAUTH');
  if (explicit === 'true' || explicit === '1') return true;
  if (explicit === 'false' || explicit === '0') return false;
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
