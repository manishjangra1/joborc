/**
 * Projects unpublished jobs.outbox_messages into QueuePort (ready/delayed).
 * Idempotent: markPublished after successful projectReady.
 */
import { QueuePort } from '../ports/queue-port.js';
import { JOB_EVENT_TYPES } from '@joborc/contracts-jobs';

export interface OutboxMessageForRelay {
  id: string;
  organizationId: string;
  projectId: string | null;
  eventType: string;
  payload: unknown;
}

export interface JobsOutboxDrainStore {
  listUnpublished(limit: number): Promise<OutboxMessageForRelay[]>;
  markPublished(id: string): Promise<void>;
}

export class JobsOutboxRelay {
  constructor(
    private readonly store: JobsOutboxDrainStore,
    private readonly queuePort: QueuePort,
  ) { }

  async tick(limit = 100): Promise<number> {
    const messages = await this.store.listUnpublished(limit);
    let processed = 0;

    for (const msg of messages) {
      if (msg.eventType === JOB_EVENT_TYPES.JOB_ENQUEUED && msg.projectId) {
        const raw = msg.payload;
        const data = (typeof raw === 'string' ? JSON.parse(raw) : raw) as {
          jobId?: string;
          queueId?: string;
          priority?: number;
          runAt?: string;
        };
        if (data.jobId && data.queueId && data.runAt) {
          await this.queuePort.projectReady({
            organizationId: msg.organizationId,
            projectId: msg.projectId,
            queueId: data.queueId,
            jobId: data.jobId,
            priority: data.priority ?? 0,
            runAt: new Date(data.runAt),
          });
        }
      }
      await this.store.markPublished(msg.id);
      processed += 1;
    }

    return processed;
  }
}
