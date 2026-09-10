/**
 * @jobinn/infra-schedules-postgres — In-Memory Schedule Repository
 * For testing and fast in-memory composition.
 */

import {
  ScheduleRepository,
  TenantRef,
  NewScheduleRecord,
  ScheduleRecord,
  SchedulePatch,
  AdvanceSchedulePatch,
  ScheduleListQuery,
  CursorPage,
  UnitOfWork,
} from '@jobinn/application-schedules';

export class InMemoryScheduleRepository implements ScheduleRepository {
  private schedules: Map<string, ScheduleRecord> = new Map();

  async insert(schedule: NewScheduleRecord, _uow?: UnitOfWork): Promise<ScheduleRecord> {
    const record: ScheduleRecord = {
      ...schedule,
      lastFireAt: null,
      lastJobId: null,
      pausedAt: null,
      deletedAt: null,
    };
    this.schedules.set(record.id, record);
    return { ...record };
  }

  async get(tenant: TenantRef, id: string): Promise<ScheduleRecord | null> {
    const item = this.schedules.get(id);
    if (
      item &&
      item.organizationId === tenant.organizationId &&
      item.projectId === tenant.projectId &&
      item.deletedAt === null
    ) {
      return { ...item };
    }
    return null;
  }

  async getByName(tenant: TenantRef, name: string): Promise<ScheduleRecord | null> {
    for (const item of this.schedules.values()) {
      if (
        item.organizationId === tenant.organizationId &&
        item.projectId === tenant.projectId &&
        item.name === name &&
        item.deletedAt === null
      ) {
        return { ...item };
      }
    }
    return null;
  }

  async list(tenant: TenantRef, query: ScheduleListQuery): Promise<CursorPage<ScheduleRecord>> {
    let items = Array.from(this.schedules.values()).filter(
      (s) =>
        s.organizationId === tenant.organizationId &&
        s.projectId === tenant.projectId &&
        s.deletedAt === null
    );

    if (query.status) {
      items = items.filter((s) => s.status === query.status);
    }
    if (query.kind) {
      items = items.filter((s) => s.kind === query.kind);
    }

    // Sort by createdAt DESC
    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const limit = query.limit ?? 50;
    let startIndex = 0;
    if (query.cursor) {
      const idx = items.findIndex((i) => i.id === query.cursor);
      if (idx !== -1) {
        startIndex = idx + 1;
      }
    }

    const pageItems = items.slice(startIndex, startIndex + limit);
    const nextCursor =
      startIndex + limit < items.length && pageItems.length > 0
        ? pageItems[pageItems.length - 1]!.id
        : null;

    return {
      items: pageItems.map((i) => ({ ...i })),
      nextCursor,
    };
  }

  async listDue(now: Date, limit: number): Promise<ScheduleRecord[]> {
    const due = Array.from(this.schedules.values()).filter(
      (s) =>
        s.status === 'active' &&
        s.deletedAt === null &&
        s.nextRunAt !== null &&
        s.nextRunAt !== undefined &&
        s.nextRunAt.getTime() <= now.getTime()
    );

    due.sort((a, b) => (a.nextRunAt?.getTime() ?? 0) - (b.nextRunAt?.getTime() ?? 0));
    return due.slice(0, limit).map((i) => ({ ...i }));
  }

  async update(
    tenant: TenantRef,
    id: string,
    patch: SchedulePatch,
    _uow?: UnitOfWork
  ): Promise<ScheduleRecord | null> {
    const existing = await this.get(tenant, id);
    if (!existing) return null;

    const updated: ScheduleRecord = {
      ...existing,
      ...patch,
      updatedAt: patch.updatedAt ?? new Date(),
    };
    this.schedules.set(id, updated);
    return { ...updated };
  }

  async advance(id: string, patch: AdvanceSchedulePatch, _uow?: UnitOfWork): Promise<void> {
    const existing = this.schedules.get(id);
    if (!existing) return;

    const updated: ScheduleRecord = {
      ...existing,
      nextRunAt: patch.nextRunAt,
      catchUpCursorAt: patch.catchUpCursorAt,
      lastFireAt: patch.lastFireAt ?? existing.lastFireAt,
      lastJobId: patch.lastJobId ?? existing.lastJobId,
      status: patch.status ?? existing.status,
      updatedAt: new Date(),
    };
    this.schedules.set(id, updated);
  }
}
