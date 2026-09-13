/**
 * @joborc/application-schedules — Schedule Run Repository Port
 * Strictly per /docs/04-backend/scheduler/README.md §11 and /docs/03-database/05-schedules-workflows-schema.md §10.3
 */

import { ScheduleRunStatus } from '@joborc/domain-schedules';
import { TenantRef, CursorPage } from './schedule-repository.port.js';
import { UnitOfWork } from './unit-of-work.port.js';

export interface ScheduleRunRecord {
  id: string;
  organizationId: string;
  projectId: string;
  scheduleId: string;
  fireBucket: string;
  nominalFireAt: Date;
  status: ScheduleRunStatus;
  jobId?: string | null;
  idempotencyKey: string;
  fencingToken: number;
  errorCode?: string | null;
  errorMessage?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScheduleRunListQuery {
  cursor?: string;
  limit?: number;
}

export type TryBeginFireResult =
  | { status: 'acquired'; run: ScheduleRunRecord }
  | { status: 'exists'; run: ScheduleRunRecord };

export interface ScheduleRunRepository {
  tryBeginFire(
    run: Omit<ScheduleRunRecord, 'id' | 'createdAt' | 'updatedAt'>,
    uow?: UnitOfWork
  ): Promise<TryBeginFireResult>;

  recordOutcome(
    scheduleId: string,
    fireBucket: string,
    status: ScheduleRunStatus,
    jobId?: string | null,
    errorCode?: string | null,
    errorMessage?: string | null,
    uow?: UnitOfWork
  ): Promise<void>;

  listBySchedule(
    tenant: TenantRef,
    scheduleId: string,
    query: ScheduleRunListQuery
  ): Promise<CursorPage<ScheduleRunRecord>>;

  getLastRun(scheduleId: string): Promise<ScheduleRunRecord | null>;
}
