/**
 * DI Composition Root stub for apps/api per JOBINN-P1-03 §9.4 and ADR-P4-001.
 * Only composition root connects concrete adapters to application ports.
 */
export interface ApiContainer {
  readonly environment: string;
}

export function createApiContainer(env: Record<string, string | undefined>): ApiContainer {
  return {
    environment: env['NODE_ENV'] ?? 'development',
  };
}
