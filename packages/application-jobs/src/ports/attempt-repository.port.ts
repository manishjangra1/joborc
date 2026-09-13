/**
 * @joborc/application-jobs — Attempt Repository Port
 * Strictly per /docs/04-backend/queue-service/repositories.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

import { TenantRef } from './job-repository.port.js';
import { UnitOfWork } from './unit-of-work.port.js';

export interface NewAttemptRecord {
  id: string; // UUIDv7
  organizationId: string;
  projectId: string;
  jobId: string;
  attemptNumber: number;
  status: 'running' | 'succeeded' | 'failed';
  workerId?: string | null;
  leaseToken?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  startedAt: Date;
  finishedAt?: Date | null;
  durationMs?: number | null;
  createdAt: Date;
}

export interface AttemptRecord extends NewAttemptRecord { }

export interface FinalizeAttemptInput {
  status: 'succeeded' | 'failed';
  errorCode?: string | null;
  errorMessage?: string | null;
  finishedAt: Date;
  durationMs?: number | null;
}

export interface AttemptRepository {
  insertRunning(attempt: NewAttemptRecord, uow?: UnitOfWork): Promise<AttemptRecord>;
  finalize(
    tenant: TenantRef,
    attemptId: string,
    result: FinalizeAttemptInput,
    uow?: UnitOfWork
  ): Promise<AttemptRecord>;
  listForJob(tenant: TenantRef, jobId: string): Promise<AttemptRecord[]>;
}
