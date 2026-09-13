/**
 * @joborc/application-schedules — Schedule Repository Port
 * Strictly per /docs/04-backend/scheduler/README.md §11 and /docs/03-database/05-schedules-workflows-schema.md §10.2
 */

import {
  ScheduleKind,
  ScheduleStatus,
  CatchUpPolicy,
  OverlapPolicy,
} from '@joborc/domain-schedules';
import { UnitOfWork } from './unit-of-work.port.js';

export interface TenantRef {
  organizationId: string;
  projectId: string;
}

export interface NewScheduleRecord {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  description?: string | null;
  kind: ScheduleKind;
  cronExpression?: string | null;
  timezone: string;
  runAt?: Date | null;
  queueName?: string | null;
  jobType: string;
  payloadInline?: unknown;
  payloadBlobKey?: string | null;
  payloadContentType?: string | null;
  payloadByteSize?: number | null;
  priority: number;
  catchUpPolicy: CatchUpPolicy;
  maxCatchUp: number;
  overlapPolicy: OverlapPolicy;
  nextRunAt?: Date | null;
  catchUpCursorAt: Date;
  status: ScheduleStatus;
  createdByActorId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, unknown>;
}

export interface ScheduleRecord extends NewScheduleRecord {
  lastFireAt?: Date | null;
  lastJobId?: string | null;
  pausedAt?: Date | null;
  deletedAt?: Date | null;
}

export interface SchedulePatch {
  name?: string;
  description?: string | null;
  cronExpression?: string | null;
  timezone?: string;
  runAt?: Date | null;
  queueName?: string | null;
  jobType?: string;
  payloadInline?: unknown;
  priority?: number;
  catchUpPolicy?: CatchUpPolicy;
  maxCatchUp?: number;
  overlapPolicy?: OverlapPolicy;
  nextRunAt?: Date | null;
  catchUpCursorAt?: Date;
  status?: ScheduleStatus;
  pausedAt?: Date | null;
  deletedAt?: Date | null;
  updatedAt?: Date;
  metadata?: Record<string, unknown>;
}

export interface AdvanceSchedulePatch {
  nextRunAt: Date | null;
  catchUpCursorAt: Date;
  lastFireAt?: Date | null;
  lastJobId?: string | null;
  status?: ScheduleStatus;
}

export interface ScheduleListQuery {
  status?: ScheduleStatus;
  kind?: ScheduleKind;
  cursor?: string;
  limit?: number;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ScheduleRepository {
  insert(schedule: NewScheduleRecord, uow?: UnitOfWork): Promise<ScheduleRecord>;
  get(tenant: TenantRef, id: string): Promise<ScheduleRecord | null>;
  getByName(tenant: TenantRef, name: string): Promise<ScheduleRecord | null>;
  list(tenant: TenantRef, query: ScheduleListQuery): Promise<CursorPage<ScheduleRecord>>;
  listDue(now: Date, limit: number): Promise<ScheduleRecord[]>;
  update(tenant: TenantRef, id: string, patch: SchedulePatch, uow?: UnitOfWork): Promise<ScheduleRecord | null>;
  advance(id: string, patch: AdvanceSchedulePatch, uow?: UnitOfWork): Promise<void>;
}
