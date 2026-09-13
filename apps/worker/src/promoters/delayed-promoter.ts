/**
 * @joborc/worker — Delayed Promoter
 * Strictly per /docs/04-backend/queue-service/README.md §26.3 and /docs/02-architecture/06-queue-layer.md §9.1
 */

import { JobRepository, QueuePort, ClockPort } from '@joborc/application-jobs';

export class DelayedPromoter {
  constructor(
    private jobRepo: JobRepository,
    private queuePort: QueuePort,
    private clock: ClockPort
  ) { }

  async promoteDueJobs(batchSize = 100): Promise<number> {
    const dueJobs = await this.jobRepo.listRunnableForReconcile(batchSize);
    const now = this.clock.now();
    let count = 0;

    for (const job of dueJobs) {
      if (job.runAt.getTime() <= now.getTime()) {
        await this.queuePort.projectReady({
          organizationId: job.organizationId,
          projectId: job.projectId,
          queueId: job.queueId,
          jobId: job.id,
          priority: job.priority,
          runAt: job.runAt,
        });
        count++;
      }
    }

    return count;
  }
}
