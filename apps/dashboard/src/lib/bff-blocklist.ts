/**
 * Shared BFF blocklist — keep in sync with apps/dashboard/src/app/api/proxy/[...path]/route.ts
 */
export const BLOCKED_PROXY_PREFIXES = ['internal/', 'webhooks/', 'internal'] as const;

export function isBlockedProxyPath(subPath: string): boolean {
  const normalized = subPath.replace(/^\/+/, '').toLowerCase();
  return BLOCKED_PROXY_PREFIXES.some(
    (prefix) =>
      normalized === prefix ||
      normalized.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`),
  );
}
