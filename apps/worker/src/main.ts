/**
 * Main boot entrypoint for apps/worker per JOBORC-P1-03 §9.5.
 * Bootstraps background worker runtime, reclaimer, and GC loops.
 */
import { createWorkerContainer, type WorkerContainer } from './composition-root.js';
import { OrphanGcRunner } from './orphan-gc-runner.js';
import { LeaseReclaimerRunner } from './lease-reclaimer-runner.js';

export async function bootstrap(env = process.env): Promise<WorkerContainer> {
  const container = createWorkerContainer(env);

  if (env['NODE_ENV'] !== 'test') {
    console.log('[joborc-worker] Initializing background workers and reconcilers...');

    const gcInterval = Number.parseInt(env['BLOB_GC_SWEEP_INTERVAL_MS'] ?? '3600000', 10);
    const gcRunner = new OrphanGcRunner(container.storage.orphanGcUseCase, {
      intervalMs: Number.isNaN(gcInterval) ? 3600000 : gcInterval,
    });
    gcRunner.start();

    container.runtime.leaseReclaimerRunner.start();
    console.log('[joborc-worker] LeaseReclaimerRunner and OrphanGcRunner active.');

    const outboxRelayIntervalMs = Number.parseInt(env['OUTBOX_RELAY_INTERVAL_MS'] ?? '1000', 10);
    const outboxRelayTimer = setInterval(() => {
      void container.runtime.outboxRelay.tick().catch((err) => {
        console.error('[joborc-worker] JobsOutboxRelay tick error:', err);
      });
    }, Number.isNaN(outboxRelayIntervalMs) ? 1000 : outboxRelayIntervalMs);

    // Graceful shutdown handling
    const shutdown = () => {
      console.log('[joborc-worker] Shutting down worker runners...');
      clearInterval(outboxRelayTimer);
      gcRunner.stop();
      container.runtime.leaseReclaimerRunner.stop();
      console.log('[joborc-worker] Shutdown complete.');
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }

  return container;
}

// Auto-bootstrap when executed directly as script
if (process.env['NODE_ENV'] !== 'test') {
  bootstrap().catch((err) => {
    console.error('[joborc-worker] Fatal error during bootstrap:', err);
    process.exit(1);
  });
}

export { createWorkerContainer, OrphanGcRunner, LeaseReclaimerRunner };
