/**
 * @joborc/contracts-metrics — Job Timeline DTOs
 */

export interface JobTimelineEventDto {
  id: string;
  jobId: string;
  attemptId?: string | null;
  eventType: string;
  occurredAt: string;
  attrs: Record<string, unknown>;
  requestId?: string | null;
  traceId?: string | null;
}

export interface JobTimelineResponseDto {
  object: 'job_timeline';
  jobId: string;
  projectId: string;
  organizationId: string;
  events: JobTimelineEventDto[];
  totalEvents: number;
  truncated: boolean;
  overflowRef?: string | null;
}
