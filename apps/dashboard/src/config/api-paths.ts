/**
 * Public API path segments (relative to /v1 and /api/proxy).
 * Marketing SSR and clients should share these constants.
 */

export const API_PATHS = {
  pricingCatalog: '/pricing/catalog',
  authMe: '/auth/me',
  authSessions: '/auth/sessions',
  organizations: '/organizations',
} as const;

/** Prefix used by the dashboard BFF when forwarding to apps/api. */
export const BFF_PROXY_PREFIX = '/api/proxy';
