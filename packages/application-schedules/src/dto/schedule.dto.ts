/**
 * @joborc/application-schedules — Schedule DTOs
 * Strictly per /docs/04-backend/scheduler/api.md §11
 */

import { ScheduleKind, ScheduleStatus, CatchUpPolicy, OverlapPolicy } from '@joborc/domain-schedules';
import { ScheduleRecord } from '../ports/schedule-repository.port.js';

export interface ScheduleDto {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  description?: string | null;
  kind: ScheduleKind;
  cronExpression?: string | null;
  timezone: string;
  runAt?: string | null;
  queue: string;
  jobType: string;
  payload: unknown;
  priority: number;
  overlapPolicy: OverlapPolicy;
  catchUpPolicy: CatchUpPolicy;
  maxCatchUp: number;
  nextRunAt?: string | null;
  lastFireAt?: string | null;
  lastJobId?: string | null;
  status: ScheduleStatus;
  createdAt: string;
  updatedAt: string;
}

export function toScheduleDto(record: ScheduleRecord): ScheduleDto {
  return {
    id: record.id,
    organizationId: record.organizationId,
    projectId: record.projectId,
    name: record.name,
    description: record.description ?? null,
    kind: record.kind,
    cronExpression: record.cronExpression ?? null,
    timezone: record.timezone,
    runAt: record.runAt ? record.runAt.toISOString() : null,
    queue: record.queueName ?? 'default',
    jobType: record.jobType,
    payload: record.payloadInline ?? {},
    priority: record.priority,
    overlapPolicy: record.overlapPolicy,
    catchUpPolicy: record.catchUpPolicy,
    maxCatchUp: record.maxCatchUp,
    nextRunAt: record.nextRunAt ? record.nextRunAt.toISOString() : null,
    lastFireAt: record.lastFireAt ? record.lastFireAt.toISOString() : null,
    lastJobId: record.lastJobId ?? null,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
