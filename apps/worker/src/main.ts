/**
 * Main boot entrypoint for apps/worker per JOBINN-P1-03 §9.5.
 * Worker runner loops deferred to Phase 12 Pack 07 (07-worker-runtime.md).
 */
import { createWorkerContainer } from './composition-root.js';

export async function bootstrap(): Promise<void> {
  const container = createWorkerContainer(process.env);
  if (process.env['NODE_ENV'] !== 'test') {
    // Scaffold stub ready
  }
}

export { createWorkerContainer };
