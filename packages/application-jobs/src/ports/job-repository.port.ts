/**
 * @joborc/application-jobs — Job Repository Port
 * Strictly per /docs/04-backend/queue-service/repositories.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

import { UnitOfWork } from './unit-of-work.port.js';

export interface TenantRef {
  organizationId: string;
  projectId: string;
}

export interface NewJobRecord {
  id: string; // UUIDv7
  organizationId: string;
  projectId: string;
  queueId: string;
  jobType: string;
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'retrying' | 'cancelled';
  priority: number;
  runAt: Date;
  version: number;
  attemptCount: number;
  maxAttempts: number;
  idempotencyKey?: string | null;
  payloadStorage: 'inline' | 'object';
  payloadInline?: unknown | null;
  payloadRef?: string | null;
  payloadSha256?: string | null;
  payloadBytes: number;
  timeoutSeconds?: number | null;
  lockedByWorkerId?: string | null;
  lockFencedAt?: Date | null;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  scheduledJobId?: string | null;
  traceparent?: string | null;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date | null;
  finishedAt?: Date | null;
  deletedAt?: Date | null;
}

export interface JobRecord extends NewJobRecord {
  // same fields
}

export interface JobPatch {
  status?: 'queued' | 'running' | 'succeeded' | 'failed' | 'retrying' | 'cancelled';
  runAt?: Date;
  attemptCount?: number;
  maxAttempts?: number;
  lockedByWorkerId?: string | null;
  lockFencedAt?: Date | null;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
  startedAt?: Date | null;
  finishedAt?: Date | null;
  deletedAt?: Date | null;
}

export interface JobListQuery {
  status?: 'queued' | 'running' | 'succeeded' | 'failed' | 'retrying' | 'cancelled';
  queueId?: string;
  jobType?: string;
  cursor?: { createdAt: Date; id: string } | null;
  limit?: number;
}

export interface CursorPage<T> {
  data: T[];
  nextCursor?: string | null;
}

export interface JobRepository {
  insert(job: NewJobRecord, uow?: UnitOfWork): Promise<JobRecord>;
  get(tenant: TenantRef, id: string): Promise<JobRecord | null>;
  list(tenant: TenantRef, query: JobListQuery): Promise<CursorPage<JobRecord>>;
  casUpdate(
    tenant: TenantRef,
    id: string,
    expectedVersion: number,
    patch: JobPatch,
    uow?: UnitOfWork
  ): Promise<JobRecord>;
  listRunnableForReconcile(batch: number): Promise<JobRecord[]>;
  /** Platform reclaim: running jobs whose lock fence is older than `olderThan` (all tenants). */
  listStalledForReconcile(batch: number, olderThan: Date): Promise<JobRecord[]>;
}
