/**
 * @joborc/application-jobs — Dead Letter Repository Port
 * Strictly per /docs/04-backend/queue-service/repositories.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

import { TenantRef, CursorPage } from './job-repository.port.js';
import { UnitOfWork } from './unit-of-work.port.js';

export interface NewDeadLetterRecord {
  id: string; // UUIDv7
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  reasonCode: string;
  reasonDetail?: string | null;
  lastAttemptId?: string | null;
  deadLetteredAt: Date;
  redrivenAt?: Date | null;
  createdAt: Date;
}

export interface DeadLetterRecord extends NewDeadLetterRecord { }

export interface DeadLetterRepository {
  insert(row: NewDeadLetterRecord, uow?: UnitOfWork): Promise<DeadLetterRecord>;
  getByJobId(tenant: TenantRef, jobId: string): Promise<DeadLetterRecord | null>;
  list(tenant: TenantRef, cursor?: { deadLetteredAt: Date; id: string } | null, limit?: number): Promise<CursorPage<DeadLetterRecord>>;
  markRedriven(tenant: TenantRef, jobId: string, redrivenAt: Date, uow?: UnitOfWork): Promise<void>;
}
