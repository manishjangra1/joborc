/**
 * @joborc/application-schedules — Resume Schedule Use Case
 * Strictly per /docs/04-backend/scheduler/api.md §12
 */

import {
  CronExpression,
  ScheduleNotFoundError,
  ScheduleStateError,
} from '@joborc/domain-schedules';
import { ScheduleRepository, TenantRef } from '../ports/schedule-repository.port.js';
import { ClockPort } from '../ports/clock.port.js';
import { ScheduleDto, toScheduleDto } from '../dto/schedule.dto.js';

export interface ResumeScheduleInput {
  organizationId: string;
  projectId: string;
  scheduleId: string;
}

export class ResumeScheduleUseCase {
  constructor(
    private scheduleRepo: ScheduleRepository,
    private clock: ClockPort
  ) { }

  async execute(input: ResumeScheduleInput): Promise<ScheduleDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.scheduleRepo.get(tenant, input.scheduleId);
    if (!existing || existing.deletedAt) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    if (existing.status === 'active') {
      return toScheduleDto(existing);
    }
    if (existing.status !== 'paused') {
      throw new ScheduleStateError(`Cannot resume schedule in "${existing.status}" status`);
    }

    const now = this.clock.now();
    let nextRunAt: Date | null = null;

    if (existing.kind === 'cron' && existing.cronExpression) {
      const cron = new CronExpression(existing.cronExpression, existing.timezone);
      nextRunAt = cron.getNextRun(now);
    } else if (existing.kind === 'one_shot' && existing.runAt) {
      if (existing.runAt.getTime() > now.getTime()) {
        nextRunAt = existing.runAt;
      } else {
        // One-shot already past its runAt
        nextRunAt = null;
      }
    }

    const updated = await this.scheduleRepo.update(tenant, input.scheduleId, {
      status: 'active',
      pausedAt: null,
      nextRunAt,
      catchUpCursorAt: now,
      updatedAt: now,
    });

    if (!updated) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    return toScheduleDto(updated);
  }
}
