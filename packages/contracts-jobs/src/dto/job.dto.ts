/**
 * @jobinn/contracts-jobs — Job DTOs
 * Strictly per /docs/04-backend/queue-service/api.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export interface JobDto {
  id: string;
  projectId: string;
  queue: string; // queue name
  queueId: string;
  jobType: string;
  status: JobStatus;
  priority: number;
  runAt: string; // ISO 8601
  attemptCount: number;
  maxAttempts: number;
  payload?: unknown; // Included on GET /jobs/:id; omitted on list by default
  payloadStorage: 'inline' | 'object';
  payloadBytes: number;
  payloadSha256?: string | null;
  timeoutSeconds?: number | null;
  lockedByWorkerId?: string | null;
  lockFencedAt?: string | null;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  scheduledJobId?: string | null;
  traceparent?: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  startedAt?: string | null;
  finishedAt?: string | null;
}

export interface JobSummaryDto {
  id: string;
  projectId: string;
  queue: string;
  queueId: string;
  jobType: string;
  status: JobStatus;
  priority: number;
  runAt: string;
  attemptCount: number;
  maxAttempts: number;
  payloadBytes: number;
  version: number;
  createdAt: string;
  updatedAt: string;
  startedAt?: string | null;
  finishedAt?: string | null;
}

export interface JobListResponse {
  data: JobSummaryDto[];
  nextCursor?: string | null;
}
