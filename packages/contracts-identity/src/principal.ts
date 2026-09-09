/**
 * Shared Principal type across Jobinn control plane
 * Cited strictly from /docs/04-backend/auth/README.md §12 and /docs/04-backend/00-index.md §25
 */
export type Principal =
  | { type: 'user'; userId: string; sessionId: string }
  | { type: 'api_key'; apiKeyId: string; organizationId: string; projectId: string; scopes: string[] | null }
  | { type: 'system'; reason: string };

export function isUserPrincipal(p: Principal): p is Principal & { type: 'user' } {
  return p.type === 'user';
}

export function isApiKeyPrincipal(p: Principal): p is Principal & { type: 'api_key' } {
  return p.type === 'api_key';
}

export function isSystemPrincipal(p: Principal): p is Principal & { type: 'system' } {
  return p.type === 'system';
}
