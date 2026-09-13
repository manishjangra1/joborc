/**
 * @joborc/application-schedules — Get Schedule Use Case
 * Strictly per /docs/04-backend/scheduler/api.md §12
 */

import { ScheduleNotFoundError } from '@joborc/domain-schedules';
import { ScheduleRepository, TenantRef } from '../ports/schedule-repository.port.js';
import { ScheduleDto, toScheduleDto } from '../dto/schedule.dto.js';

export interface GetScheduleInput {
  organizationId: string;
  projectId: string;
  scheduleId: string;
}

export class GetScheduleUseCase {
  constructor(private scheduleRepo: ScheduleRepository) { }

  async execute(input: GetScheduleInput): Promise<ScheduleDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const schedule = await this.scheduleRepo.get(tenant, input.scheduleId);
    if (!schedule || schedule.deletedAt) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    return toScheduleDto(schedule);
  }
}
