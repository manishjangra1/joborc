/**
 * @joborc/application-schedules — List Schedule Runs Use Case
 * Strictly per /docs/04-backend/scheduler/api.md §12, §27
 */

import { ScheduleNotFoundError } from '@joborc/domain-schedules';
import { ScheduleRepository, TenantRef, CursorPage } from '../ports/schedule-repository.port.js';
import { ScheduleRunRepository } from '../ports/schedule-run-repository.port.js';
import { ScheduleRunDto, toScheduleRunDto } from '../dto/schedule-run.dto.js';

export interface ListScheduleRunsInput {
  organizationId: string;
  projectId: string;
  scheduleId: string;
  cursor?: string;
  limit?: number;
}

export class ListScheduleRunsUseCase {
  constructor(
    private scheduleRepo: ScheduleRepository,
    private runRepo: ScheduleRunRepository
  ) { }

  async execute(input: ListScheduleRunsInput): Promise<CursorPage<ScheduleRunDto>> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const schedule = await this.scheduleRepo.get(tenant, input.scheduleId);
    if (!schedule || schedule.deletedAt) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    const result = await this.runRepo.listBySchedule(tenant, input.scheduleId, {
      cursor: input.cursor,
      limit: input.limit ?? 50,
    });

    return {
      items: result.items.map(toScheduleRunDto),
      nextCursor: result.nextCursor,
    };
  }
}
