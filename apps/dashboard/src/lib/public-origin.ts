import type { NextRequest, NextResponse } from 'next/server';
import {
  isBindHostname,
  isLoopbackHostname,
  isLoopbackOrigin,
  parseAbsoluteHttpUrl,
  readEnv,
  resolveAppBaseUrl,
  type EnvMap,
} from '@joborc/config';

export const OAUTH_ORIGIN_COOKIE = 'joborc_oauth_origin';

type OriginRequest = Pick<NextRequest, 'headers' | 'nextUrl'> & {
  cookies?: Pick<NextRequest['cookies'], 'get'>;
};

function firstHeaderValue(value: string | null): string | null {
  if (!value) return null;
  return value.split(',')[0]?.trim() || null;
}

function forwardedDirective(value: string | null, name: string): string | null {
  if (!value) return null;
  const first = value.split(',')[0] ?? '';
  const match = first.match(new RegExp(`(?:^|;)\\s*${name}\\s*=\\s*"?([^;";]+)"?`, 'i'));
  return match?.[1]?.trim() || null;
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
  if (!hostname || isBindHostname(hostname)) return null;
  const scheme = protocol === 'https' ? 'https' : 'http';
  try {
    return new URL(`${scheme}://${host}`).origin;
  } catch {
    return null;
  }
}

function requestOriginCandidates(
  request: OriginRequest,
): { publicOrigins: string[]; localOrigins: string[] } {
  const forwarded = request.headers.get('forwarded');
  const protocol =
    firstHeaderValue(request.headers.get('x-forwarded-proto'))?.split(':')[0] ||
    forwardedDirective(forwarded, 'proto') ||
    request.nextUrl.protocol.replace(/:$/, '') ||
    'http';

  const headerHosts = [
    firstHeaderValue(request.headers.get('x-forwarded-host')),
    forwardedDirective(forwarded, 'host'),
    firstHeaderValue(request.headers.get('x-original-host')),
    firstHeaderValue(request.headers.get('x-real-host')),
    firstHeaderValue(request.headers.get('host')),
  ];

  const publicOrigins: string[] = [];
  const localOrigins: string[] = [];
  const seen = new Set<string>();

  const pushOrigin = (origin: string | null | undefined) => {
    if (!origin || seen.has(origin)) return;
    seen.add(origin);
    if (isLoopbackOrigin(origin)) localOrigins.push(origin);
    else publicOrigins.push(origin);
  };

  for (const host of headerHosts) {
    pushOrigin(originFromHost(protocol, host));
  }

  // Do not use Origin/Referer: OAuth callbacks send Referer: https://github.com
  // (or Google/Microsoft), which would steal post-login redirects.
  pushOrigin(parseAbsoluteHttpUrl(request.nextUrl.origin)?.origin);

  return { publicOrigins, localOrigins };
}

/**
 * Public dashboard origin for redirects (OAuth callback, login, cookies).
 *
 * Same resolver in development and production: configured APP_BASE_URL wins when
 * it is a public origin; otherwise the incoming request host is used. Bind
 * addresses from Next.js standalone are skipped rather than rewritten.
 */
export function resolvePublicOrigin(
  request: OriginRequest,
  env: EnvMap = process.env,
): string {
  const configured = resolveAppBaseUrl(env);
  const { publicOrigins, localOrigins } = requestOriginCandidates(request);

  if (configured && !isLoopbackOrigin(configured)) {
    return configured;
  }

  const publicFromRequest = publicOrigins[0];
  if (publicFromRequest) return publicFromRequest;

  if (configured) return configured;

  return localOrigins[0] || request.nextUrl.origin;
}

/**
 * Origin used for OAuth authorize/token redirect_uri.
 * When the process only has a loopback APP_BASE_URL, fall back to the browser
 * origin query param or a short-lived cookie from OAuth start.
 */
export function resolveOAuthPublicOrigin(
  request: OriginRequest,
  env: EnvMap = process.env,
): string {
  const resolved = resolvePublicOrigin(request, env);
  try {
    if (!isLoopbackHostname(new URL(resolved).hostname)) return resolved;
  } catch {
    // Fall through to browser origin / cookie.
  }

  const hinted = parseAbsoluteHttpUrl(request.nextUrl.searchParams.get('origin'))?.origin;
  if (hinted && !isLoopbackOrigin(hinted)) return hinted;

  const fromCookie = parseAbsoluteHttpUrl(request.cookies?.get(OAUTH_ORIGIN_COOKIE)?.value)?.origin;
  if (fromCookie && !isLoopbackOrigin(fromCookie)) return fromCookie;

  return resolved;
}

export function publicUrl(
  path: string,
  request: OriginRequest,
  env: EnvMap = process.env,
): URL {
  return new URL(path, `${resolvePublicOrigin(request, env)}/`);
}

export function oauthPublicUrl(
  path: string,
  request: OriginRequest,
  env: EnvMap = process.env,
): URL {
  return new URL(path, `${resolveOAuthPublicOrigin(request, env)}/`);
}

export function attachOAuthOriginCookie(response: NextResponse, origin: string): void {
  if (isLoopbackOrigin(origin)) return;
  response.cookies.set(OAUTH_ORIGIN_COOKIE, origin, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https:'),
    maxAge: 60 * 10,
  });
}

export function clearOAuthOriginCookie(response: NextResponse): void {
  response.cookies.set(OAUTH_ORIGIN_COOKIE, '', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    expires: new Date(0),
  });
}

export function isPublicHttps(
  request: OriginRequest,
  env: EnvMap = process.env,
): boolean {
  const forwardedProto = firstHeaderValue(request.headers.get('x-forwarded-proto'));
  if (forwardedProto) return forwardedProto.toLowerCase().startsWith('https');
  return resolveOAuthPublicOrigin(request, env).startsWith('https:');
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
