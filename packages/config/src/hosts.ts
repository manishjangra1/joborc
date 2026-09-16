/**
 * Loopback and unspecified bind addresses are RFC network facts, not environment URLs.
 * Every app classifies hosts through this module so production code never special-cases
 * "localhost" inline.
 */
const BIND_HOSTNAMES = new Set(['0.0.0.0', '::', '::0']);
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

/** Dummy origin for parsing relative URLs. Not a reachable service address. */
export const RELATIVE_URL_BASE = 'http://url.invalid';

export function normalizeHostname(hostname: string): string {
  const trimmed = hostname.trim().toLowerCase();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function isBindHostname(hostname: string): boolean {
  return BIND_HOSTNAMES.has(normalizeHostname(hostname));
}

export function isLoopbackHostname(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  if (LOOPBACK_HOSTNAMES.has(host) || BIND_HOSTNAMES.has(host)) return true;
  return /^127(?:\.\d{1,3}){3}$/.test(host);
}

export function isLoopbackUrl(value: string): boolean {
  try {
    return isLoopbackHostname(new URL(value).hostname);
  } catch {
    return false;
  }
}

export function isLoopbackOrigin(origin: string): boolean {
  return isLoopbackUrl(origin);
}
