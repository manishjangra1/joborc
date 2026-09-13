/**
 * @joborc/application-schedules — Pause Schedule Use Case
 * Strictly per /docs/04-backend/scheduler/api.md §12
 */

import { ScheduleNotFoundError, ScheduleStateError } from '@joborc/domain-schedules';
import { ScheduleRepository, TenantRef } from '../ports/schedule-repository.port.js';
import { ClockPort } from '../ports/clock.port.js';
import { ScheduleDto, toScheduleDto } from '../dto/schedule.dto.js';

export interface PauseScheduleInput {
  organizationId: string;
  projectId: string;
  scheduleId: string;
}

export class PauseScheduleUseCase {
  constructor(
    private scheduleRepo: ScheduleRepository,
    private clock: ClockPort
  ) { }

  async execute(input: PauseScheduleInput): Promise<ScheduleDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.scheduleRepo.get(tenant, input.scheduleId);
    if (!existing || existing.deletedAt) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    if (existing.status === 'paused') {
      return toScheduleDto(existing);
    }
    if (existing.status !== 'active') {
      throw new ScheduleStateError(`Cannot pause schedule in "${existing.status}" status`);
    }

    const now = this.clock.now();
    const updated = await this.scheduleRepo.update(tenant, input.scheduleId, {
      status: 'paused',
      pausedAt: now,
      nextRunAt: null,
      updatedAt: now,
    });

    if (!updated) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    return toScheduleDto(updated);
  }
}
