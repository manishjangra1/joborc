/**
 * @joborc/application-schedules — List Schedules Use Case
 * Strictly per /docs/04-backend/scheduler/api.md §12, §22
 */

import { ScheduleKind, ScheduleStatus } from '@joborc/domain-schedules';
import { ScheduleRepository, TenantRef, CursorPage } from '../ports/schedule-repository.port.js';
import { ScheduleDto, toScheduleDto } from '../dto/schedule.dto.js';

export interface ListSchedulesInput {
  organizationId: string;
  projectId: string;
  status?: ScheduleStatus;
  kind?: ScheduleKind;
  cursor?: string;
  limit?: number;
}

export class ListSchedulesUseCase {
  constructor(private scheduleRepo: ScheduleRepository) { }

  async execute(input: ListSchedulesInput): Promise<CursorPage<ScheduleDto>> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const result = await this.scheduleRepo.list(tenant, {
      status: input.status,
      kind: input.kind,
      cursor: input.cursor,
      limit: input.limit ?? 50,
    });

    return {
      items: result.items.map(toScheduleDto),
      nextCursor: result.nextCursor,
    };
  }
}
