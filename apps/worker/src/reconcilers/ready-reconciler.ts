/**
 * @joborc/worker — Ready Reconciler
 * Strictly per /docs/04-backend/queue-service/README.md §26.3
 */

import { JobRepository, QueuePort, ClockPort } from '@joborc/application-jobs';

export class ReadyReconciler {
  constructor(
    private jobRepo: JobRepository,
    private queuePort: QueuePort,
    private clock: ClockPort
  ) { }

  async reconcile(batchSize = 100): Promise<{ scanned: number; reprojected: number }> {
    const runnable = await this.jobRepo.listRunnableForReconcile(batchSize);
    const now = this.clock.now();
    let reprojected = 0;

    for (const job of runnable) {
      if (job.runAt.getTime() <= now.getTime()) {
        await this.queuePort.projectReady({
          organizationId: job.organizationId,
          projectId: job.projectId,
          queueId: job.queueId,
          jobId: job.id,
          priority: job.priority,
          runAt: job.runAt,
        });
        reprojected++;
      }
    }

    return {
      scanned: runnable.length,
      reprojected,
    };
  }
}
