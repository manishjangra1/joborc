/**
 * DI Composition Root stub for apps/worker per JOBINN-P1-03 §9.5 and ADR-P4-001.
 * Connects runner orchestration to application use-cases and persistence adapters.
 */
export interface WorkerContainer {
  readonly concurrency: number;
}

export function createWorkerContainer(env: Record<string, string | undefined>): WorkerContainer {
  const parsed = Number.parseInt(env['WORKER_CONCURRENCY'] ?? '10', 10);
  return {
    concurrency: Number.isNaN(parsed) ? 10 : parsed,
  };
}
