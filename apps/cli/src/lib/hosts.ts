/**
 * Loopback host helpers for CLI (kept local so @joborc/cli publishes without private deps).
 */
const BIND_HOSTNAMES = new Set(['0.0.0.0', '::', '::0']);
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

/** Dummy origin for parsing relative URLs in the offline mock. */
export const RELATIVE_URL_BASE = 'http://url.invalid';

function normalizeHostname(hostname: string): string {
  const trimmed = hostname.trim().toLowerCase();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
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
