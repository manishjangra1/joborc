/**
 * API Key scopes allowlist and validation
 * Strictly cited from /docs/04-backend/api-keys/README.md §5.4 (KEY-R08) and /docs/01-engineering/10-security-standards.md
 */

export const ALLOWED_API_KEY_SCOPES = [
  'jobs:enqueue',
  'jobs:read',
  'jobs:cancel',
  'jobs:retry',
  'queues:read',
  'queues:write',
  'workers:run',
  'schedules:read',
  'schedules:write',
  'metrics:read',
  'notifications:read',
  'notifications:manage',
  'billing:read',
  'billing:manage',
] as const;

export type ApiKeyScope = (typeof ALLOWED_API_KEY_SCOPES)[number];

export const DEFAULT_API_KEY_SCOPES: readonly ApiKeyScope[] = [
  'jobs:enqueue',
  'jobs:read',
  'queues:read',
  'metrics:read',
];

export function validateApiKeyScopes(scopes: string[] | null | undefined): { valid: boolean; invalidScope?: string } {
  if (!scopes) {
    return { valid: true };
  }
  for (const s of scopes) {
    if (!ALLOWED_API_KEY_SCOPES.includes(s as ApiKeyScope)) {
      return { valid: false, invalidScope: s };
    }
  }
  return { valid: true };
}
