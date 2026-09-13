/**
 * @joborc/worker — Outbox Relay
 * Strictly per /docs/04-backend/queue-service/events.md §25 and /docs/04-backend/queue-service/README.md §9.3
 */

import {
  JOB_EVENT_TYPES,
  JobEnqueuedEventData,
  JobReplayedEventData,
  JobCancelledEventData,
  QueuePausedEventData,
} from '@joborc/contracts-jobs';
import { QueuePort } from '@joborc/application-jobs';
import { InMemoryOutboxWriter, StoredOutboxMessage } from '@joborc/infra-jobs-postgres';

export class OutboxRelay {
  constructor(
    private outboxWriter: InMemoryOutboxWriter,
    private queuePort: QueuePort
  ) { }

  async processUnpublished(batchSize = 50): Promise<number> {
    const unpublished = this.outboxWriter.messages.filter((m) => m.publishedAt === null);
    const toProcess = unpublished.slice(0, batchSize);

    for (const msg of toProcess) {
      await this.dispatchMessage(msg);
      msg.publishedAt = new Date();
    }

    return toProcess.length;
  }

  private async dispatchMessage(msg: StoredOutboxMessage): Promise<void> {
    switch (msg.eventType) {
      case JOB_EVENT_TYPES.JOB_ENQUEUED: {
        const data = msg.payload as JobEnqueuedEventData;
        await this.queuePort.projectReady({
          organizationId: msg.organizationId,
          projectId: msg.projectId ?? '',
          queueId: data.queueId,
          jobId: data.jobId,
          priority: data.priority,
          runAt: new Date(data.runAt),
        });
        break;
      }

      case JOB_EVENT_TYPES.JOB_REPLAYED: {
        const data = msg.payload as JobReplayedEventData;
        // Project replayed job into ready index
        await this.queuePort.projectReady({
          organizationId: msg.organizationId,
          projectId: msg.projectId ?? '',
          queueId: (data as any).queueId ?? '',
          jobId: data.jobId,
          priority: 0,
          runAt: new Date(data.runAt),
        });
        break;
      }

      case JOB_EVENT_TYPES.JOB_CANCELLED: {
        const data = msg.payload as JobCancelledEventData;
        await this.queuePort.remove(
          { organizationId: msg.organizationId, projectId: msg.projectId ?? '' },
          (data as any).queueId ?? '',
          data.jobId
        );
        break;
      }

      case JOB_EVENT_TYPES.QUEUE_PAUSED: {
        const data = msg.payload as QueuePausedEventData;
        if (data.isPaused && this.queuePort.pause) {
          await this.queuePort.pause(
            { organizationId: msg.organizationId, projectId: msg.projectId ?? '' },
            data.queueId
          );
        } else if (!data.isPaused && this.queuePort.resume) {
          await this.queuePort.resume(
            { organizationId: msg.organizationId, projectId: msg.projectId ?? '' },
            data.queueId
          );
        }
        break;
      }
    }
  }
}
