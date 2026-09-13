/**
 * @joborc/application-jobs — UpdateQueue Use Case
 * Strictly per /docs/04-backend/queue-service/api.md §12.3 and /docs/04-backend/queue-service/events.md
 */

import { QueueNotFoundError } from '@joborc/domain-jobs';
import {
  QueueDto,
  UpdateQueueRequest,
  JOB_EVENT_TYPES,
  QueueUpdatedEvent,
  QueuePausedEvent,
} from '@joborc/contracts-jobs';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { TenantRef } from '../ports/job-repository.port.js';
import { UnitOfWorkFactory } from '../ports/unit-of-work.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';

export interface UpdateQueueInput extends UpdateQueueRequest {
  organizationId: string;
  projectId: string;
  name: string;
}

export class UpdateQueueUseCase {
  constructor(
    private queueRepo: QueueRepository,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort
  ) { }

  async execute(input: UpdateQueueInput): Promise<QueueDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const existing = await this.queueRepo.getByName(tenant, input.name);
    if (!existing) {
      throw new QueueNotFoundError(input.name);
    }

    const now = this.clock.now();
    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      const updated = await this.queueRepo.update(
        tenant,
        input.name,
        {
          description: input.description,
          concurrencyLimit: input.concurrencyLimit,
          defaultPriority: input.defaultPriority,
          visibilityTimeoutSeconds: input.visibilityTimeoutSeconds,
          rateLimitPerSecond: input.rateLimitPerSecond,
          isPaused: input.isPaused,
        },
        uow
      );

      const changedFields: Record<string, unknown> = {};
      if (input.description !== undefined) changedFields['description'] = input.description;
      if (input.concurrencyLimit !== undefined) changedFields['concurrencyLimit'] = input.concurrencyLimit;
      if (input.defaultPriority !== undefined) changedFields['defaultPriority'] = input.defaultPriority;
      if (input.visibilityTimeoutSeconds !== undefined) changedFields['visibilityTimeoutSeconds'] = input.visibilityTimeoutSeconds;
      if (input.rateLimitPerSecond !== undefined) changedFields['rateLimitPerSecond'] = input.rateLimitPerSecond;
      if (input.isPaused !== undefined) changedFields['isPaused'] = input.isPaused;

      const event: QueueUpdatedEvent = {
        id: this.idGenerator.generate(),
        type: JOB_EVENT_TYPES.QUEUE_UPDATED,
        specversion: '1.0',
        source: 'joborc/queue-service',
        time: now.toISOString(),
        subject: updated.id,
        datacontenttype: 'application/json',
        data: {
          queueId: updated.id,
          name: updated.name,
          changedFields,
          updatedAt: now.toISOString(),
        },
        joborc: {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
        },
      };
      await uow.outbox.append(event);

      if (input.isPaused !== undefined && input.isPaused !== existing.isPaused) {
        const pauseEvent: QueuePausedEvent = {
          id: this.idGenerator.generate(),
          type: JOB_EVENT_TYPES.QUEUE_PAUSED,
          specversion: '1.0',
          source: 'joborc/queue-service',
          time: now.toISOString(),
          subject: updated.id,
          datacontenttype: 'application/json',
          data: {
            queueId: updated.id,
            name: updated.name,
            isPaused: updated.isPaused,
            pausedAt: now.toISOString(),
          },
          joborc: {
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
          },
        };
        await uow.outbox.append(pauseEvent);
      }

      await uow.commit();

      return {
        id: updated.id,
        projectId: updated.projectId,
        name: updated.name,
        description: updated.description,
        concurrencyLimit: updated.concurrencyLimit,
        defaultPriority: updated.defaultPriority,
        visibilityTimeoutSeconds: updated.visibilityTimeoutSeconds,
        rateLimitPerSecond: updated.rateLimitPerSecond,
        isPaused: updated.isPaused,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    } catch (err) {
      await uow.rollback();
      throw err;
    }
  }
}
