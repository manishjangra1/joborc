/**
 * Main boot entrypoint for apps/worker per JOBINN-P1-03 §9.5.
 */
import { createWorkerContainer } from './composition-root.js';
import { OrphanGcRunner } from './orphan-gc-runner.js';
import { LeaseReclaimerRunner } from './lease-reclaimer-runner.js';

export async function bootstrap(): Promise<void> {
  const container = createWorkerContainer(process.env);
  if (process.env['NODE_ENV'] !== 'test') {
    const gcInterval = Number.parseInt(process.env['BLOB_GC_SWEEP_INTERVAL_MS'] ?? '3600000', 10);
    const gcRunner = new OrphanGcRunner(container.storage.orphanGcUseCase, {
      intervalMs: Number.isNaN(gcInterval) ? 3600000 : gcInterval,
    });
    gcRunner.start();

    container.runtime.leaseReclaimerRunner.start();
  }
}

export { createWorkerContainer, OrphanGcRunner, LeaseReclaimerRunner };
