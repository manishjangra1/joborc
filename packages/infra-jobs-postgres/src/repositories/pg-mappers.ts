/**
 * Row → record mappers for jobs Postgres repositories.
 */
import type { JobRecord, QueueRecord } from '@joborc/application-jobs';

export interface QueueRow {
  id: string;
  organization_id: string;
  project_id: string;
  name: string;
  description: string | null;
  concurrency_limit: number;
  default_priority: number;
  visibility_timeout_seconds: number;
  rate_limit_per_second: string | number | null;
  is_paused: boolean;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface JobRow {
  id: string;
  organization_id: string;
  project_id: string;
  queue_id: string;
  job_type: string;
  status: JobRecord['status'];
  priority: number;
  run_at: Date;
  version: number;
  attempt_count: number;
  max_attempts: number;
  idempotency_key: string | null;
  payload_storage: JobRecord['payloadStorage'];
  payload_inline: unknown | null;
  payload_ref: string | null;
  payload_sha256: string | null;
  payload_bytes: number;
  timeout_seconds: number | null;
  locked_by_worker_id: string | null;
  lock_fenced_at: Date | null;
  last_error_code: string | null;
  last_error_message: string | null;
  scheduled_job_id: string | null;
  traceparent: string | null;
  created_at: Date;
  updated_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
  deleted_at: Date | null;
}

export function mapQueueRow(row: QueueRow): QueueRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    name: row.name,
    description: row.description,
    concurrencyLimit: row.concurrency_limit,
    defaultPriority: row.default_priority,
    visibilityTimeoutSeconds: row.visibility_timeout_seconds,
    rateLimitPerSecond:
      row.rate_limit_per_second === null || row.rate_limit_per_second === undefined
        ? null
        : Number(row.rate_limit_per_second),
    isPaused: row.is_paused,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
  };
}

export function mapJobRow(row: JobRow): JobRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    queueId: row.queue_id,
    jobType: row.job_type,
    status: row.status,
    priority: row.priority,
    runAt: new Date(row.run_at),
    version: row.version,
    attemptCount: row.attempt_count,
    maxAttempts: row.max_attempts,
    idempotencyKey: row.idempotency_key,
    payloadStorage: row.payload_storage,
    payloadInline: row.payload_inline,
    payloadRef: row.payload_ref,
    payloadSha256: row.payload_sha256,
    payloadBytes: row.payload_bytes,
    timeoutSeconds: row.timeout_seconds,
    lockedByWorkerId: row.locked_by_worker_id,
    lockFencedAt: row.lock_fenced_at ? new Date(row.lock_fenced_at) : null,
    lastErrorCode: row.last_error_code,
    lastErrorMessage: row.last_error_message,
    scheduledJobId: row.scheduled_job_id,
    traceparent: row.traceparent,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    startedAt: row.started_at ? new Date(row.started_at) : null,
    finishedAt: row.finished_at ? new Date(row.finished_at) : null,
    deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
  };
}
