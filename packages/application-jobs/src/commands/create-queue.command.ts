/**
 * @joborc/application-jobs — CreateQueue Use Case
 * Strictly per /docs/04-backend/queue-service/api.md §12.1 and /docs/04-backend/queue-service/events.md
 */

import { Queue } from '@joborc/domain-jobs';
import {
  QueueDto,
  CreateQueueRequest,
  JOB_EVENT_TYPES,
  QueueCreatedEvent,
} from '@joborc/contracts-jobs';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { TenantRef } from '../ports/job-repository.port.js';
import { UnitOfWorkFactory } from '../ports/unit-of-work.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';

export interface CreateQueueInput extends CreateQueueRequest {
  organizationId: string;
  projectId: string;
}

export class CreateQueueUseCase {
  constructor(
    private queueRepo: QueueRepository,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort
  ) { }

  async execute(input: CreateQueueInput): Promise<QueueDto> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    const now = this.clock.now();
    const queueAggregate = Queue.create({
      id: this.idGenerator.generate(),
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      name: input.name,
      description: input.description,
      concurrencyLimit: input.concurrencyLimit ?? 10,
      defaultPriority: input.defaultPriority ?? 0,
      visibilityTimeoutSeconds: input.visibilityTimeoutSeconds ?? 30,
      rateLimitPerSecond: input.rateLimitPerSecond ?? null,
      createdAt: now,
      updatedAt: now,
    });

    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      const inserted = await this.queueRepo.insert(
        {
          id: queueAggregate.id,
          organizationId: queueAggregate.organizationId,
          projectId: queueAggregate.projectId,
          name: queueAggregate.name,
          description: queueAggregate.description,
          concurrencyLimit: queueAggregate.concurrencyLimit,
          defaultPriority: queueAggregate.defaultPriority,
          visibilityTimeoutSeconds: queueAggregate.visibilityTimeoutSeconds,
          rateLimitPerSecond: queueAggregate.rateLimitPerSecond,
          isPaused: queueAggregate.isPaused,
          createdAt: queueAggregate.createdAt,
          updatedAt: queueAggregate.updatedAt,
        },
        uow
      );

      const event: QueueCreatedEvent = {
        id: this.idGenerator.generate(),
        type: JOB_EVENT_TYPES.QUEUE_CREATED,
        specversion: '1.0',
        source: 'joborc/queue-service',
        time: now.toISOString(),
        subject: inserted.id,
        datacontenttype: 'application/json',
        data: {
          queueId: inserted.id,
          name: inserted.name,
          concurrencyLimit: inserted.concurrencyLimit,
          visibilityTimeoutSeconds: inserted.visibilityTimeoutSeconds,
          createdAt: inserted.createdAt.toISOString(),
        },
        joborc: {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
        },
      };

      await uow.outbox.append(event);
      await uow.commit();

      return {
        id: inserted.id,
        projectId: inserted.projectId,
        name: inserted.name,
        description: inserted.description,
        concurrencyLimit: inserted.concurrencyLimit,
        defaultPriority: inserted.defaultPriority,
        visibilityTimeoutSeconds: inserted.visibilityTimeoutSeconds,
        rateLimitPerSecond: inserted.rateLimitPerSecond,
        isPaused: inserted.isPaused,
        createdAt: inserted.createdAt.toISOString(),
        updatedAt: inserted.updatedAt.toISOString(),
      };
    } catch (err) {
      await uow.rollback();
      throw err;
    }
  }
}
