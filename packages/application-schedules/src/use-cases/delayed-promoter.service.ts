/**
 * @joborc/application-schedules — Delayed Promoter Service (MVP MUST Path)
 * Strictly per /docs/04-backend/scheduler/README.md §5.7 and /docs/02-architecture/06-queue-layer.md §9.1
 */

import { ClockPort } from '../ports/clock.port.js';

export interface DelayedJobCandidate {
  organizationId: string;
  projectId: string;
  queueId: string;
  id: string;
  priority: number;
  runAt: Date;
}

export interface DelayedJobQueryPort {
  listRunnableForReconcile(limit: number): Promise<DelayedJobCandidate[]>;
}

export interface ReadyQueueProjectionPort {
  projectReady(item: {
    organizationId: string;
    projectId: string;
    queueId: string;
    jobId: string;
    priority: number;
    runAt: Date;
  }): Promise<void>;
}

export class DelayedPromoterService {
  constructor(
    private jobQueryPort: DelayedJobQueryPort,
    private readyQueuePort: ReadyQueueProjectionPort,
    private clock: ClockPort
  ) { }

  async promoteDueJobs(batchSize = 100): Promise<number> {
    const dueJobs = await this.jobQueryPort.listRunnableForReconcile(batchSize);
    const now = this.clock.now();
    let promotedCount = 0;

    for (const job of dueJobs) {
      if (job.runAt.getTime() <= now.getTime()) {
        await this.readyQueuePort.projectReady({
          organizationId: job.organizationId,
          projectId: job.projectId,
          queueId: job.queueId,
          jobId: job.id,
          priority: job.priority,
          runAt: job.runAt,
        });
        promotedCount++;
      }
    }

    return promotedCount;
  }
}
