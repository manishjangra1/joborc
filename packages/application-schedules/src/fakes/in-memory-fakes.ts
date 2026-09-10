/**
 * @jobinn/application-schedules — In-Memory Fakes for Testing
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
} from '../ports/schedule-repository.port.js';
import {
  ScheduleRunRepository,
  ScheduleRunRecord,
  ScheduleRunListQuery,
  TryBeginFireResult,
} from '../ports/schedule-run-repository.port.js';
import {
  SchedulerLeaderPort,
  AcquireLeaderResult,
} from '../ports/leader-election.port.js';
import { ScheduleRunStatus } from '@jobinn/domain-schedules';
import { randomUUID } from 'node:crypto';

export class FakeScheduleRepository implements ScheduleRepository {
  private schedules: Map<string, ScheduleRecord> = new Map();

  async insert(schedule: NewScheduleRecord): Promise<ScheduleRecord> {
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

    if (query.status) items = items.filter((s) => s.status === query.status);
    if (query.kind) items = items.filter((s) => s.kind === query.kind);

    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const limit = query.limit ?? 50;
    let startIndex = 0;
    if (query.cursor) {
      const idx = items.findIndex((i) => i.id === query.cursor);
      if (idx !== -1) startIndex = idx + 1;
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
    patch: SchedulePatch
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

  async advance(id: string, patch: AdvanceSchedulePatch): Promise<void> {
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

export class FakeScheduleRunRepository implements ScheduleRunRepository {
  private runs: Map<string, ScheduleRunRecord> = new Map();

  async tryBeginFire(
    runInput: Omit<ScheduleRunRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<TryBeginFireResult> {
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
    errorMessage?: string | null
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

    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const limit = query.limit ?? 50;
    let startIndex = 0;
    if (query.cursor) {
      const idx = items.findIndex((i) => i.id === query.cursor);
      if (idx !== -1) startIndex = idx + 1;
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

export class FakeSchedulerLeaderAdapter implements SchedulerLeaderPort {
  private leases: Map<
    string,
    { holderId: string; fencingToken: number; expiresAt: Date }
  > = new Map();

  async tryAcquire(
    shardId: string,
    holderId: string,
    ttlSeconds: number
  ): Promise<AcquireLeaderResult> {
    const now = new Date();
    const existing = this.leases.get(shardId);

    if (!existing || existing.expiresAt.getTime() < now.getTime()) {
      const nextFence = (existing?.fencingToken ?? 0) + 1;
      const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      this.leases.set(shardId, {
        holderId,
        fencingToken: nextFence,
        expiresAt,
      });
      return { acquired: true, fencingToken: nextFence };
    }

    if (existing.holderId === holderId) {
      existing.expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      return { acquired: true, fencingToken: existing.fencingToken };
    }

    return { acquired: false, fencingToken: existing.fencingToken };
  }

  async renew(
    shardId: string,
    holderId: string,
    fencingToken: number,
    ttlSeconds: number
  ): Promise<boolean> {
    const now = new Date();
    const existing = this.leases.get(shardId);

    if (
      existing &&
      existing.holderId === holderId &&
      existing.fencingToken === fencingToken &&
      existing.expiresAt.getTime() >= now.getTime()
    ) {
      existing.expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      return true;
    }

    return false;
  }

  async release(
    shardId: string,
    holderId: string,
    fencingToken: number
  ): Promise<void> {
    const existing = this.leases.get(shardId);
    if (
      existing &&
      existing.holderId === holderId &&
      existing.fencingToken === fencingToken
    ) {
      existing.expiresAt = new Date(0);
    }
  }
}
