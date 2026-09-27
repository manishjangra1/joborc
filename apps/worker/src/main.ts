/**
 * Main boot entrypoint for apps/worker per JOBORC-P1-03 §9.5.
 * Bootstraps background worker runtime, reclaimer, GC, delayed promoter, schedules, webhooks.
 */
import { parseFeatureFlag } from '@joborc/config';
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

    const delayedIntervalMs = Number.parseInt(env['DELAYED_PROMOTER_INTERVAL_MS'] ?? '2000', 10);
    const delayedTimer = setInterval(() => {
      void container.scheduler.delayedPromoter.promoteDueJobs().catch((err) => {
        console.error('[joborc-worker] DelayedPromoter error:', err);
      });
    }, Number.isNaN(delayedIntervalMs) ? 2000 : delayedIntervalMs);
    console.log('[joborc-worker] DelayedPromoter active.');

    let scheduleTimer: NodeJS.Timeout | undefined;
    if (container.scheduler.tickLoop && container.scheduler.leaderManager) {
      void container.scheduler.leaderManager.start().catch((err) => {
        console.error('[joborc-worker] SchedulerLeaderManager start error:', err);
      });
      const scheduleIntervalMs = Number.parseInt(env['SCHEDULER_TICK_INTERVAL_MS'] ?? '5000', 10);
      scheduleTimer = setInterval(() => {
        void container.scheduler.tickLoop!.tick().catch((err) => {
          console.error('[joborc-worker] SchedulerTickLoop error:', err);
        });
      }, Number.isNaN(scheduleIntervalMs) ? 5000 : scheduleIntervalMs);
      console.log('[joborc-worker] SchedulerTickLoop active.');
    }

    container.notifications.deliveryRunner.start();
    console.log('[joborc-worker] WebhookDeliveryRunner active.');

    // Metrics rollup + export: on by default; set JOBORC_FF_METRICS_COMPACTOR=false to disable.
    if (parseFeatureFlag(env['JOBORC_FF_METRICS_COMPACTOR'], true)) {
      container.metrics.compactorRunner.start();
      console.log('[joborc-worker] MetricsCompactorRunner active.');
    }
    if (parseFeatureFlag(env['JOBORC_FF_METRICS_EXPORT'], true)) {
      container.metrics.exportRunner.start();
      console.log('[joborc-worker] MetricsExportRunner active.');
    }

    if (parseFeatureFlag(env['JOBORC_FF_ALERTS'], false)) {
      container.platform.alertEvaluatorRunner.start();
      console.log('[joborc-worker] AlertEvaluatorRunner active.');
    }

    if (env['DATABASE_URL']?.trim() && parseFeatureFlag(env['JOBORC_FF_AUDIT_RETENTION'], true)) {
      container.platform.auditRetentionRunner.start();
      console.log('[joborc-worker] AuditRetentionRunner active.');
    }

    // Graceful shutdown handling
    const shutdown = () => {
      console.log('[joborc-worker] Shutting down worker runners...');
      clearInterval(outboxRelayTimer);
      clearInterval(delayedTimer);
      if (scheduleTimer) clearInterval(scheduleTimer);
      gcRunner.stop();
      container.runtime.leaseReclaimerRunner.stop();
      container.notifications.deliveryRunner.stop();
      container.metrics.compactorRunner.stop();
      container.metrics.exportRunner.stop();
      container.platform.alertEvaluatorRunner.stop();
      container.platform.auditRetentionRunner.stop();
      container.scheduler.tickLoop?.stop();
      void container.scheduler.leaderManager?.stop();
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
