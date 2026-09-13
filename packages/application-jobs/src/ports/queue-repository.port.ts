/**
 * @joborc/application-jobs — Queue Repository Port
 * Strictly per /docs/04-backend/queue-service/repositories.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

import { TenantRef } from './job-repository.port.js';
import { UnitOfWork } from './unit-of-work.port.js';

export interface NewQueueRecord {
  id: string; // UUIDv7
  organizationId: string;
  projectId: string;
  name: string;
  description?: string | null;
  concurrencyLimit: number;
  defaultPriority: number;
  visibilityTimeoutSeconds: number;
  rateLimitPerSecond?: number | null;
  isPaused: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface QueueRecord extends NewQueueRecord {
  // same fields
}

export interface QueuePatch {
  description?: string | null;
  concurrencyLimit?: number;
  defaultPriority?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
  isPaused?: boolean;
}

export interface QueueRepository {
  insert(queue: NewQueueRecord, uow?: UnitOfWork): Promise<QueueRecord>;
  getByName(tenant: TenantRef, name: string): Promise<QueueRecord | null>;
  getById(tenant: TenantRef, id: string): Promise<QueueRecord | null>;
  list(tenant: TenantRef, cursor?: string | null, limit?: number): Promise<{ data: QueueRecord[]; nextCursor?: string | null }>;
  update(tenant: TenantRef, name: string, patch: QueuePatch, uow?: UnitOfWork): Promise<QueueRecord>;
  softDelete(tenant: TenantRef, name: string, uow?: UnitOfWork): Promise<void>;
}
