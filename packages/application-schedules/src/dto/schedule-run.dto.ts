/**
 * @jobinn/application-schedules — Schedule Run DTOs
 * Strictly per /docs/04-backend/scheduler/api.md §11
 */

import { ScheduleRunStatus } from '@jobinn/domain-schedules';
import { ScheduleRunRecord } from '../ports/schedule-run-repository.port.js';

export interface ScheduleRunDto {
  id: string;
  scheduleId: string;
  fireBucket: string;
  nominalFireAt: string;
  status: ScheduleRunStatus;
  jobId?: string | null;
  idempotencyKey: string;
  errorCode?: string | null;
  errorMessage?: string | null;
  firedAt: string;
  updatedAt: string;
}

export function toScheduleRunDto(record: ScheduleRunRecord): ScheduleRunDto {
  return {
    id: record.id,
    scheduleId: record.scheduleId,
    fireBucket: record.fireBucket,
    nominalFireAt: record.nominalFireAt.toISOString(),
    status: record.status,
    jobId: record.jobId ?? null,
    idempotencyKey: record.idempotencyKey,
    errorCode: record.errorCode ?? null,
    errorMessage: record.errorMessage ?? null,
    firedAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
