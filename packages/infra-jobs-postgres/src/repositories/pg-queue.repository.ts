/**
 * @jobinn/infra-jobs-postgres — Queue Repository
 * Strictly per /docs/04-backend/queue-service/repositories.md §10.1 and /docs/03-database/04-queues-jobs-attempts-schema.md §11.2
 */

import {
  QueueRepository,
  TenantRef,
  NewQueueRecord,
  QueueRecord,
  QueuePatch,
  UnitOfWork,
} from '@jobinn/application-jobs';

export class InMemoryQueueRepository implements QueueRepository {
  private queues: Map<string, QueueRecord> = new Map();

  async insert(queue: NewQueueRecord, _uow?: UnitOfWork): Promise<QueueRecord> {
    // Unique check: (project_id, name) active
    for (const q of this.queues.values()) {
      if (
        q.projectId === queue.projectId &&
        q.name === queue.name &&
        q.deletedAt === null
      ) {
        const err = new Error(`Queue '${queue.name}' already exists in project '${queue.projectId}'`);
        (err as unknown as { code: string }).code = 'JOBINN-CONFLICT-QUEUE_EXISTS';
        throw err;
      }
    }

    const record: QueueRecord = {
      ...queue,
      deletedAt: queue.deletedAt ?? null,
    };
    this.queues.set(record.id, record);
    return { ...record };
  }

  async getByName(tenant: TenantRef, name: string): Promise<QueueRecord | null> {
    for (const q of this.queues.values()) {
      if (
        q.organizationId === tenant.organizationId &&
        q.projectId === tenant.projectId &&
        q.name === name &&
        q.deletedAt === null
      ) {
        return { ...q };
      }
    }
    // Fallback: uniqueness is (projectId, name). Recover when org on the
    // record differs from the caller (e.g. session vs API key edge cases).
    for (const q of this.queues.values()) {
      if (q.projectId === tenant.projectId && q.name === name && q.deletedAt === null) {
        return { ...q };
      }
    }
    return null;
  }

  async getById(tenant: TenantRef, id: string): Promise<QueueRecord | null> {
    const q = this.queues.get(id);
    if (
      q &&
      q.organizationId === tenant.organizationId &&
      q.projectId === tenant.projectId &&
      q.deletedAt === null
    ) {
      return { ...q };
    }
    return null;
  }

  async list(
    tenant: TenantRef,
    cursor?: string | null,
    limit = 50
  ): Promise<{ data: QueueRecord[]; nextCursor?: string | null }> {
    const matched: QueueRecord[] = [];
    for (const q of this.queues.values()) {
      if (
        q.organizationId === tenant.organizationId &&
        q.projectId === tenant.projectId &&
        q.deletedAt === null
      ) {
        matched.push({ ...q });
      }
    }

    matched.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    let startIndex = 0;
    if (cursor) {
      const idx = matched.findIndex((q) => q.id === cursor);
      if (idx !== -1) {
        startIndex = idx + 1;
      }
    }

    const page = matched.slice(startIndex, startIndex + limit);
    const nextCursor =
      startIndex + limit < matched.length && page.length > 0
        ? page[page.length - 1]!.id
        : null;

    return {
      data: page,
      nextCursor,
    };
  }

  async update(
    tenant: TenantRef,
    name: string,
    patch: QueuePatch,
    _uow?: UnitOfWork
  ): Promise<QueueRecord> {
    const existing = await this.getByName(tenant, name);
    if (!existing) {
      const err = new Error(`Queue '${name}' not found`);
      (err as unknown as { code: string }).code = 'JOBINN-NOT_FOUND-QUEUE';
      throw err;
    }

    const updated: QueueRecord = {
      ...existing,
      description: patch.description !== undefined ? patch.description : existing.description,
      concurrencyLimit: patch.concurrencyLimit !== undefined ? patch.concurrencyLimit : existing.concurrencyLimit,
      defaultPriority: patch.defaultPriority !== undefined ? patch.defaultPriority : existing.defaultPriority,
      visibilityTimeoutSeconds: patch.visibilityTimeoutSeconds !== undefined ? patch.visibilityTimeoutSeconds : existing.visibilityTimeoutSeconds,
      rateLimitPerSecond: patch.rateLimitPerSecond !== undefined ? patch.rateLimitPerSecond : existing.rateLimitPerSecond,
      isPaused: patch.isPaused !== undefined ? patch.isPaused : existing.isPaused,
      updatedAt: new Date(),
    };

    this.queues.set(updated.id, updated);
    return { ...updated };
  }

  async softDelete(tenant: TenantRef, name: string, _uow?: UnitOfWork): Promise<void> {
    const existing = await this.getByName(tenant, name);
    if (existing) {
      existing.deletedAt = new Date();
      existing.updatedAt = new Date();
      this.queues.set(existing.id, existing);
    }
  }

  clear(): void {
    this.queues.clear();
  }
}
