/**
 * @joborc/contracts-jobs — Integration Events
 * Strictly per /docs/04-backend/queue-service/events.md
 */

export interface IntegrationEventEnvelope<T = unknown> {
  id: string; // UUIDv7
  type: string;
  specversion: '1.0';
  source: string; // e.g. "joborc/queue-service"
  time: string; // ISO 8601
  subject: string; // aggregate_id
  datacontenttype: 'application/json';
  data: T;
  joborc: {
    organizationId: string;
    projectId: string;
    traceparent?: string;
    causationId?: string;
    correlationId?: string;
  };
}

export interface JobEnqueuedEventData {
  jobId: string;
  queueId: string;
  queueName: string;
  jobType: string;
  status: 'queued';
  priority: number;
  runAt: string;
  payloadStorage: 'inline' | 'object';
  payloadSha256?: string | null;
  payloadBytes: number;
  idempotencyKey?: string | null;
  maxAttempts: number;
}

export interface JobStartedEventData {
  jobId: string;
  queueId: string;
  attemptNumber: number;
  workerId?: string | null;
  leaseFence?: string | number | null;
  startedAt: string;
}

export interface JobSucceededEventData {
  jobId: string;
  queueId: string;
  attemptNumber: number;
  finishedAt: string;
  durationMs?: number | null;
}

export interface JobFailedEventData {
  jobId: string;
  queueId: string;
  attemptNumber: number;
  retrying: boolean;
  nextRunAt?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  terminal: boolean;
}

export interface JobDeadLetteredEventData {
  jobId: string;
  queueId: string;
  reasonCode: string;
  lastErrorCode?: string | null;
  deadLetteredAt: string;
}

export interface JobCancelledEventData {
  jobId: string;
  fromStatus: string;
  cancelledAt: string;
}

export interface JobReplayedEventData {
  jobId: string;
  fromStatus: string;
  resetAttempts: boolean;
  runAt: string;
}

export interface QueueCreatedEventData {
  queueId: string;
  name: string;
  concurrencyLimit: number;
  visibilityTimeoutSeconds: number;
  createdAt: string;
}

export interface QueueUpdatedEventData {
  queueId: string;
  name: string;
  changedFields: Record<string, unknown>;
  updatedAt: string;
}

export interface QueuePausedEventData {
  queueId: string;
  name: string;
  isPaused: boolean;
  pausedAt: string;
}

export type JobEnqueuedEvent = IntegrationEventEnvelope<JobEnqueuedEventData>;
export type JobStartedEvent = IntegrationEventEnvelope<JobStartedEventData>;
export type JobSucceededEvent = IntegrationEventEnvelope<JobSucceededEventData>;
export type JobFailedEvent = IntegrationEventEnvelope<JobFailedEventData>;
export type JobDeadLetteredEvent = IntegrationEventEnvelope<JobDeadLetteredEventData>;
export type JobCancelledEvent = IntegrationEventEnvelope<JobCancelledEventData>;
export type JobReplayedEvent = IntegrationEventEnvelope<JobReplayedEventData>;
export type QueueCreatedEvent = IntegrationEventEnvelope<QueueCreatedEventData>;
export type QueueUpdatedEvent = IntegrationEventEnvelope<QueueUpdatedEventData>;
export type QueuePausedEvent = IntegrationEventEnvelope<QueuePausedEventData>;

export const JOB_EVENT_TYPES = {
  JOB_ENQUEUED: 'joborc.jobs.job.enqueued.v1',
  JOB_STARTED: 'joborc.jobs.job.started.v1',
  JOB_SUCCEEDED: 'joborc.jobs.job.succeeded.v1',
  JOB_FAILED: 'joborc.jobs.job.failed.v1',
  JOB_DEAD_LETTERED: 'joborc.jobs.job.dead_lettered.v1',
  JOB_CANCELLED: 'joborc.jobs.job.cancelled.v1',
  JOB_REPLAYED: 'joborc.jobs.job.replayed.v1',
  QUEUE_CREATED: 'joborc.queues.queue.created.v1',
  QUEUE_UPDATED: 'joborc.queues.queue.updated.v1',
  QUEUE_PAUSED: 'joborc.queues.queue.paused.v1',
} as const;
