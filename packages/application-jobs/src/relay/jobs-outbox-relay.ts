/**
 * Projects unpublished jobs.outbox_messages into QueuePort (ready/delayed)
 * and fans out integration events to Notifications ingress (webhook deliveries).
 * Idempotent: markPublished after successful projectReady + fan-out.
 */
import { QueuePort } from '../ports/queue-port.js';
import { JOB_EVENT_TYPES } from '@joborc/contracts-jobs';

export interface OutboxMessageForRelay {
  id: string;
  organizationId: string;
  projectId: string | null;
  eventType: string;
  payload: unknown;
  occurredAt?: Date;
}

export interface JobsOutboxDrainStore {
  listUnpublished(limit: number): Promise<OutboxMessageForRelay[]>;
  markPublished(id: string): Promise<void>;
}

/** Optional Notifications (or other) ingress consumer for outbox integration events. */
export type IntegrationEventFanOut = (event: {
  eventId: string;
  eventType: string;
  organizationId: string;
  projectId?: string | null;
  occurredAt?: Date;
  data: Record<string, unknown>;
}) => Promise<void>;

function parsePayload(raw: unknown): Record<string, unknown> {
  if (raw == null) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export class JobsOutboxRelay {
  constructor(
    private readonly store: JobsOutboxDrainStore,
    private readonly queuePort: QueuePort,
    private readonly fanOut?: IntegrationEventFanOut,
  ) {}

  async tick(limit = 100): Promise<number> {
    const messages = await this.store.listUnpublished(limit);
    let processed = 0;

    for (const msg of messages) {
      if (msg.eventType === JOB_EVENT_TYPES.JOB_ENQUEUED && msg.projectId) {
        const data = parsePayload(msg.payload) as {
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

      if (this.fanOut) {
        await this.fanOut({
          eventId: msg.id,
          eventType: msg.eventType,
          organizationId: msg.organizationId,
          projectId: msg.projectId,
          occurredAt: msg.occurredAt,
          data: parsePayload(msg.payload),
        });
      }

      await this.store.markPublished(msg.id);
      processed += 1;
    }

    return processed;
  }
}
