/**
 * @jobinn/infra-schedules-postgres — In-Memory Schedule Run Repository
 */

import { ScheduleRunStatus } from '@jobinn/domain-schedules';
import {
  ScheduleRunRepository,
  ScheduleRunRecord,
  ScheduleRunListQuery,
  TryBeginFireResult,
  TenantRef,
  CursorPage,
  UnitOfWork,
} from '@jobinn/application-schedules';
import { randomUUID } from 'node:crypto';

export class InMemoryScheduleRunRepository implements ScheduleRunRepository {
  private runs: Map<string, ScheduleRunRecord> = new Map();

  async tryBeginFire(
    runInput: Omit<ScheduleRunRecord, 'id' | 'createdAt' | 'updatedAt'>,
    _uow?: UnitOfWork
  ): Promise<TryBeginFireResult> {
    // Unique on (scheduleId, fireBucket)
    for (const r of this.runs.values()) {
      if (r.scheduleId === runInput.scheduleId && r.fireBucket === runInput.fireBucket) {
        return { status: 'exists', run: { ...r } };
      }
    }

    const now = new Date();
    const run: ScheduleRunRecord = {
      ...runInput,
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
    };

    this.runs.set(run.id, run);
    return { status: 'acquired', run: { ...run } };
  }

  async recordOutcome(
    scheduleId: string,
    fireBucket: string,
    status: ScheduleRunStatus,
    jobId?: string | null,
    errorCode?: string | null,
    errorMessage?: string | null,
    _uow?: UnitOfWork
  ): Promise<void> {
    for (const [id, r] of this.runs.entries()) {
      if (r.scheduleId === scheduleId && r.fireBucket === fireBucket) {
        this.runs.set(id, {
          ...r,
          status,
          jobId: jobId ?? r.jobId,
          errorCode: errorCode ?? r.errorCode,
          errorMessage: errorMessage ?? r.errorMessage,
          updatedAt: new Date(),
        });
        return;
      }
    }
  }

  async listBySchedule(
    tenant: TenantRef,
    scheduleId: string,
    query: ScheduleRunListQuery
  ): Promise<CursorPage<ScheduleRunRecord>> {
    let items = Array.from(this.runs.values()).filter(
      (r) =>
        r.organizationId === tenant.organizationId &&
        r.projectId === tenant.projectId &&
        r.scheduleId === scheduleId
    );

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

  async getLastRun(scheduleId: string): Promise<ScheduleRunRecord | null> {
    const matching = Array.from(this.runs.values()).filter((r) => r.scheduleId === scheduleId);
    if (matching.length === 0) return null;
    matching.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { ...matching[0]! };
  }
}
