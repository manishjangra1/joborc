/**
 * @jobinn/domain-metrics — Job Timeline Event Entity
 * Complies with /docs/03-database/06-metrics-logs-schema.md §10.5
 */

import { generateUuidV7 } from './uuid.js';

export interface TimelineEventProps {
  id?: string;
  organizationId: string;
  projectId: string;
  jobId: string;
  attemptId?: string | null;
  eventType: string;
  occurredAt: Date;
  attrs?: Record<string, unknown>;
  requestId?: string | null;
  traceId?: string | null;
  createdAt?: Date;
}

export class JobTimelineEvent {
  public static readonly MAX_ATTRS_BYTES = 2048; // 2 KiB
  public static readonly MAX_ERROR_CHARS = 512;
  public static readonly MAX_EVENTS_PER_JOB = 200;

  public static readonly MILESTONE_EVENTS = new Set([
    'job.enqueued',
    'attempt.started',
    'attempt.succeeded',
    'attempt.failed',
    'job.completed',
    'job.failed',
    'job.dead_lettered',
    'job.cancelled',
  ]);

  public readonly id: string;
  public readonly organizationId: string;
  public readonly projectId: string;
  public readonly jobId: string;
  public readonly attemptId: string | null;
  public readonly eventType: string;
  public readonly occurredAt: Date;
  public readonly attrs: Record<string, unknown>;
  public readonly requestId: string | null;
  public readonly traceId: string | null;
  public readonly createdAt: Date;

  constructor(props: TimelineEventProps) {
    this.id = props.id ?? generateUuidV7();
    this.organizationId = props.organizationId;
    this.projectId = props.projectId;
    this.jobId = props.jobId;
    this.attemptId = props.attemptId ?? null;
    this.eventType = props.eventType;
    this.occurredAt = props.occurredAt;
    this.attrs = this.sanitizeAttrs(props.attrs ?? {});
    this.requestId = props.requestId ?? null;
    this.traceId = props.traceId ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }

  private sanitizeAttrs(rawAttrs: Record<string, unknown>): Record<string, unknown> {
    const sanitized = { ...rawAttrs };

    // Truncate error messages if present
    if (typeof sanitized.error === 'string' && sanitized.error.length > JobTimelineEvent.MAX_ERROR_CHARS) {
      sanitized.error = sanitized.error.slice(0, JobTimelineEvent.MAX_ERROR_CHARS) + '...[truncated]';
    }
    if (typeof sanitized.errorMessage === 'string' && sanitized.errorMessage.length > JobTimelineEvent.MAX_ERROR_CHARS) {
      sanitized.errorMessage = sanitized.errorMessage.slice(0, JobTimelineEvent.MAX_ERROR_CHARS) + '...[truncated]';
    }

    // Check overall byte budget
    const jsonStr = JSON.stringify(sanitized);
    if (Buffer.byteLength(jsonStr, 'utf8') > JobTimelineEvent.MAX_ATTRS_BYTES) {
      return {
        _truncated: true,
        summary: 'Payload exceeded 2KB attribute limit and was truncated per ML-R03',
      };
    }

    return sanitized;
  }
}
