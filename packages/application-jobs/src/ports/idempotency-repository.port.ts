/**
 * @joborc/application-jobs — Idempotency Repository Port
 * Strictly per /docs/04-backend/queue-service/repositories.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

import { TenantRef } from './job-repository.port.js';
import { UnitOfWork } from './unit-of-work.port.js';

export interface NewIdempotencyRecord {
  id: string;
  organizationId: string;
  projectId: string;
  key: string;
  jobId: string;
  requestHash?: string | null;
  createdAt: Date;
  expiresAt: Date;
}

export interface IdempotencyRecord extends NewIdempotencyRecord { }

export type IdempotencyResult =
  | { type: 'inserted'; record: IdempotencyRecord }
  | { type: 'conflict'; existingRecord: IdempotencyRecord };

export interface IdempotencyRepository {
  tryInsert(row: NewIdempotencyRecord, uow?: UnitOfWork): Promise<IdempotencyResult>;
  get(tenant: TenantRef, key: string, uow?: UnitOfWork): Promise<IdempotencyRecord | null>;
}
