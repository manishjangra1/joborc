/**
 * @jobinn/infra-jobs-postgres — Idempotency Repository
 * Strictly per /docs/04-backend/queue-service/repositories.md §10.3 and /docs/03-database/04-queues-jobs-attempts-schema.md §11.6
 */

import {
  IdempotencyRepository,
  TenantRef,
  NewIdempotencyRecord,
  IdempotencyRecord,
  IdempotencyResult,
  UnitOfWork,
} from '@jobinn/application-jobs';

export class InMemoryIdempotencyRepository implements IdempotencyRepository {
  private records: Map<string, IdempotencyRecord> = new Map();

  private keyOf(projectId: string, key: string): string {
    return `${projectId}:${key}`;
  }

  async tryInsert(
    row: NewIdempotencyRecord,
    _uow?: UnitOfWork
  ): Promise<IdempotencyResult> {
    const compositeKey = this.keyOf(row.projectId, row.key);
    const existing = this.records.get(compositeKey);

    if (existing) {
      return {
        type: 'conflict',
        existingRecord: { ...existing },
      };
    }

    const record: IdempotencyRecord = { ...row };
    this.records.set(compositeKey, record);

    return {
      type: 'inserted',
      record: { ...record },
    };
  }

  async get(
    tenant: TenantRef,
    key: string,
    _uow?: UnitOfWork
  ): Promise<IdempotencyRecord | null> {
    const compositeKey = this.keyOf(tenant.projectId, key);
    const record = this.records.get(compositeKey);
    if (record && record.organizationId === tenant.organizationId) {
      return { ...record };
    }
    return null;
  }

  clear(): void {
    this.records.clear();
  }
}
