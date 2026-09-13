/**
 * @joborc/application-schedules — Update Schedule Use Case
 * Strictly per /docs/04-backend/scheduler/api.md §12
 */

import {
  CronExpression,
  ScheduleNotFoundError,
  ScheduleConflictError,
  ScheduleValidationError,
  CatchUpPolicy,
  OverlapPolicy,
} from '@joborc/domain-schedules';
import { ScheduleRepository, TenantRef, SchedulePatch } from '../ports/schedule-repository.port.js';
import { ClockPort } from '../ports/clock.port.js';
import { ScheduleDto, toScheduleDto } from '../dto/schedule.dto.js';

export interface UpdateScheduleInput {
  organizationId: string;
  projectId: string;
  scheduleId: string;
  name?: string;
  description?: string | null;
  cronExpression?: string;
  timezone?: string;
  runAt?: string | Date | null;
  queue?: string;
  jobType?: string;
  payload?: unknown;
  priority?: number;
  overlapPolicy?: OverlapPolicy;
  catchUpPolicy?: CatchUpPolicy;
  maxCatchUp?: number;
}

export class UpdateScheduleUseCase {
  constructor(
    private scheduleRepo: ScheduleRepository,
    private clock: ClockPort
  ) { }

  async execute(input: UpdateScheduleInput): Promise<ScheduleDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.scheduleRepo.get(tenant, input.scheduleId);
    if (!existing || existing.deletedAt) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    if (input.name && input.name !== existing.name) {
      const nameClash = await this.scheduleRepo.getByName(tenant, input.name);
      if (nameClash && nameClash.id !== input.scheduleId && nameClash.status !== 'deleted') {
        throw new ScheduleConflictError(`Schedule with name "${input.name}" already exists in project`);
      }
    }

    const now = this.clock.now();
    const patch: SchedulePatch = {
      updatedAt: now,
    };

    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.queue !== undefined) patch.queueName = input.queue;
    if (input.jobType !== undefined) patch.jobType = input.jobType;
    if (input.payload !== undefined) patch.payloadInline = input.payload;
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.overlapPolicy !== undefined) patch.overlapPolicy = input.overlapPolicy;
    if (input.catchUpPolicy !== undefined) patch.catchUpPolicy = input.catchUpPolicy;
    if (input.maxCatchUp !== undefined) {
      if (input.maxCatchUp < 0 || input.maxCatchUp > 1000) {
        throw new ScheduleValidationError('maxCatchUp must be between 0 and 1000');
      }
      patch.maxCatchUp = input.maxCatchUp;
    }

    // Recalculate next run if cron/tz/runAt changed
    const effectiveKind = existing.kind;
    const effectiveTz = input.timezone ?? existing.timezone;

    if (effectiveKind === 'cron') {
      const effectiveCron = input.cronExpression ?? existing.cronExpression;
      if (input.cronExpression !== undefined || input.timezone !== undefined) {
        if (!effectiveCron) {
          throw new ScheduleValidationError('cronExpression cannot be empty');
        }
        const cron = new CronExpression(effectiveCron, effectiveTz);
        patch.cronExpression = effectiveCron;
        patch.timezone = effectiveTz;
        if (existing.status === 'active') {
          patch.nextRunAt = cron.getNextRun(now);
          patch.catchUpCursorAt = now;
        }
      }
    } else if (effectiveKind === 'one_shot') {
      if (input.runAt !== undefined) {
        if (!input.runAt) {
          throw new ScheduleValidationError('runAt cannot be empty for one_shot schedule');
        }
        const runAtDate = typeof input.runAt === 'string' ? new Date(input.runAt) : input.runAt;
        if (isNaN(runAtDate.getTime())) {
          throw new ScheduleValidationError('Invalid runAt timestamp');
        }
        patch.runAt = runAtDate;
        if (existing.status === 'active') {
          patch.nextRunAt = runAtDate;
          patch.catchUpCursorAt = now;
        }
      }
    }

    const updated = await this.scheduleRepo.update(tenant, input.scheduleId, patch);
    if (!updated) {
      throw new ScheduleNotFoundError(input.scheduleId);
    }

    return toScheduleDto(updated);
  }
}
