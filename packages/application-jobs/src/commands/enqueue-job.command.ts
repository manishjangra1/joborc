/**
 * @joborc/application-jobs — EnqueueJob Use Case (PC-01 Server Critical Path)
 * Strictly per /docs/04-backend/queue-service/README.md §5.6, §28 and /docs/04-backend/queue-service/api.md §12.4
 */

import { createHash } from 'node:crypto';
import {
  Job,
  ValidationError,
  IdempotencyConflictError,
} from '@joborc/domain-jobs';
import {
  JobDto,
  JOB_EVENT_TYPES,
  JobEnqueuedEvent,
} from '@joborc/contracts-jobs';
import { BlobStorePort } from '@joborc/domain-storage';
import { JobRepository, TenantRef } from '../ports/job-repository.port.js';
import { QueueRepository } from '../ports/queue-repository.port.js';
import { IdempotencyRepository } from '../ports/idempotency-repository.port.js';
import { UnitOfWorkFactory } from '../ports/unit-of-work.port.js';
import { IdGeneratorPort } from '../ports/id-generator.port.js';
import { ClockPort } from '../ports/clock.port.js';
import { QueuePort } from '../ports/queue-port.js';
import {
  type JobLifecycleObserver,
  notifyLifecycle,
} from '../ports/job-lifecycle-observer.port.js';

export interface EnqueueJobInput {
  organizationId: string;
  projectId: string;
  queueName?: string; // default "default"
  jobType: string;
  payload: unknown;
  priority?: number;
  runAt?: string | Date; // RFC3339 or Date
  delaySeconds?: number;
  maxAttempts?: number;
  timeoutSeconds?: number;
  idempotencyKey: string;
  traceparent?: string;
  scheduledJobId?: string;
}

export interface EnqueueJobResult {
  job: JobDto;
  isReplayed: boolean;
}

export class EnqueueJobUseCase {
  constructor(
    private jobRepo: JobRepository,
    private queueRepo: QueueRepository,
    private idempotencyRepo: IdempotencyRepository,
    private uowFactory: UnitOfWorkFactory,
    private idGenerator: IdGeneratorPort,
    private clock: ClockPort,
    private blobStore?: BlobStorePort,
    private inlineThresholdBytes = 32768, // 32 KiB
    private maxPayloadBytes = 262144, // 256 KiB
    private entitlementAuthorizer?: (organizationId: string) => Promise<void>,
    private queuePort?: QueuePort,
    private lifecycleObserver?: JobLifecycleObserver,
  ) { }

  async execute(input: EnqueueJobInput): Promise<EnqueueJobResult> {
    const tenant: TenantRef = {
      organizationId: input.organizationId,
      projectId: input.projectId,
    };

    // Commercial entitlement authorize hook (fail-closed before job transaction per INV-01 / PC-01)
    if (this.entitlementAuthorizer) {
      await this.entitlementAuthorizer(tenant.organizationId);
    }

    if (!input.idempotencyKey || input.idempotencyKey.trim().length === 0 || input.idempotencyKey.length > 256) {
      throw new ValidationError(
        'Idempotency-Key header is required and must be between 1 and 256 characters',
        'JOBORC-VALIDATION-IDEMPOTENCY_KEY'
      );
    }

    if (!input.jobType || !/^[a-zA-Z][a-zA-Z0-9._-]*$/.test(input.jobType) || input.jobType.length > 128) {
      throw new ValidationError(
        `jobType '${input.jobType}' is invalid. Must match regex ^[a-zA-Z][a-zA-Z0-9._-]*$ and be <= 128 characters`,
        'JOBORC-VALIDATION-JOB_TYPE'
      );
    }

    if (input.runAt !== undefined && input.delaySeconds !== undefined) {
      throw new ValidationError(
        'Cannot specify both runAt and delaySeconds. Please specify one.',
        'JOBORC-VALIDATION-PAYLOAD'
      );
    }

    const now = this.clock.now();
    let resolvedRunAt = now;
    if (input.runAt) {
      resolvedRunAt = typeof input.runAt === 'string' ? new Date(input.runAt) : input.runAt;
      if (isNaN(resolvedRunAt.getTime())) {
        throw new ValidationError('Invalid runAt timestamp format', 'JOBORC-VALIDATION-PAYLOAD');
      }
    } else if (input.delaySeconds !== undefined) {
      if (input.delaySeconds < 0) {
        throw new ValidationError('delaySeconds cannot be negative', 'JOBORC-VALIDATION-PAYLOAD');
      }
      resolvedRunAt = new Date(now.getTime() + input.delaySeconds * 1000);
    }

    const queueName = input.queueName ? input.queueName.trim().toLowerCase() : 'default';

    // Canonical request fingerprint calculation
    const canonicalObject = {
      queue: queueName,
      jobType: input.jobType,
      payload: input.payload,
      priority: input.priority ?? 0,
      runAt: input.runAt ? resolvedRunAt.toISOString() : null,
      delaySeconds: input.delaySeconds ?? null,
      maxAttempts: input.maxAttempts ?? 5,
      timeoutSeconds: input.timeoutSeconds ?? null,
    };
    const requestFingerprint = createHash('sha256')
      .update(JSON.stringify(canonicalObject))
      .digest('hex');

    // Payload serialization and size determination
    const serializedPayload = Buffer.from(JSON.stringify(input.payload ?? null), 'utf8');
    const payloadBytes = serializedPayload.length;
    const payloadSha256 = createHash('sha256').update(serializedPayload).digest('hex');

    if (payloadBytes > this.maxPayloadBytes) {
      throw new ValidationError(
        `Payload size of ${payloadBytes} bytes exceeds maximum allowed limit of ${this.maxPayloadBytes} bytes`,
        'JOBORC-JOB-PAYLOAD_TOO_LARGE'
      );
    }

    const isInline = payloadBytes <= this.inlineThresholdBytes;
    const payloadStorage: 'inline' | 'object' = isInline ? 'inline' : 'object';

    let payloadRef: string | null = null;
    let payloadInline: unknown | null = null;

    // Pre-allocate UUIDv7 for job
    const jobId = this.idGenerator.generate();

    if (isInline) {
      payloadInline = input.payload;
    } else {
      // Put object first before DB TX (Put-then-PG per ADR-STO-002 / ADR-QS-001)
      payloadRef = `org/${tenant.organizationId}/proj/${tenant.projectId}/payloads/${jobId}/0`;
      if (this.blobStore) {
        await this.blobStore.put(payloadRef, new Uint8Array(serializedPayload), {
          contentType: 'application/json',
          expectedHash: payloadSha256,
        });
      }
    }

    // Begin single atomic transaction for Job + Idempotency + Outbox
    const uow = await this.uowFactory.create();
    await uow.begin();

    try {
      // 1. Fast-path idempotent replay (must run before job insert — FK on idempotency_keys.job_id)
      const existingIdem = await this.idempotencyRepo.get(tenant, input.idempotencyKey, uow);
      if (existingIdem) {
        if (existingIdem.requestHash && existingIdem.requestHash !== requestFingerprint) {
          throw new IdempotencyConflictError(input.idempotencyKey);
        }

        const existingJob = await this.jobRepo.get(tenant, existingIdem.jobId);
        await uow.rollback();

        if (!existingJob) {
          throw new ValidationError('Previous idempotent job was not found', 'JOBORC-NOT_FOUND-JOB');
        }

        const existingQueue = await this.queueRepo.getById(tenant, existingJob.queueId);

        return {
          job: {
            id: existingJob.id,
            projectId: existingJob.projectId,
            queue: existingQueue?.name ?? 'default',
            queueId: existingJob.queueId,
            jobType: existingJob.jobType,
            status: existingJob.status,
            priority: existingJob.priority,
            runAt: existingJob.runAt.toISOString(),
            attemptCount: existingJob.attemptCount,
            maxAttempts: existingJob.maxAttempts,
            payload: existingJob.payloadStorage === 'inline' ? existingJob.payloadInline : undefined,
            payloadStorage: existingJob.payloadStorage,
            payloadBytes: existingJob.payloadBytes,
            payloadSha256: existingJob.payloadSha256,
            timeoutSeconds: existingJob.timeoutSeconds,
            lockedByWorkerId: existingJob.lockedByWorkerId,
            lockFencedAt: existingJob.lockFencedAt?.toISOString() ?? null,
            lastErrorCode: existingJob.lastErrorCode,
            lastErrorMessage: existingJob.lastErrorMessage,
            scheduledJobId: existingJob.scheduledJobId,
            traceparent: existingJob.traceparent,
            version: existingJob.version,
            createdAt: existingJob.createdAt.toISOString(),
            updatedAt: existingJob.updatedAt.toISOString(),
            startedAt: existingJob.startedAt?.toISOString() ?? null,
            finishedAt: existingJob.finishedAt?.toISOString() ?? null,
          },
          isReplayed: true,
        };
      }

      // 2. Resolve or auto-create queue
      let queue = await this.queueRepo.getByName(tenant, queueName);
      if (!queue) {
        try {
          queue = await this.queueRepo.insert(
            {
              id: this.idGenerator.generate(),
              organizationId: tenant.organizationId,
              projectId: tenant.projectId,
              name: queueName,
              description: queueName === 'default' ? 'Default system queue' : null,
              concurrencyLimit: 10,
              defaultPriority: 0,
              visibilityTimeoutSeconds: 30,
              rateLimitPerSecond: null,
              isPaused: false,
              createdAt: now,
              updatedAt: now,
            },
            uow
          );
        } catch (err) {
          // Concurrent create (dashboard / another enqueue) — reuse existing queue.
          const code = (err as { code?: string } | null)?.code;
          const msg = err instanceof Error ? err.message : String(err);
          if (code === 'JOBORC-CONFLICT-QUEUE_EXISTS' || /already exists/i.test(msg)) {
            queue = await this.queueRepo.getByName(tenant, queueName);
            if (!queue) throw err;
          } else {
            throw err;
          }
        }
      }

      // 3. Create domain Job aggregate
      const jobAggregate = Job.create({
        id: jobId,
        organizationId: tenant.organizationId,
        projectId: tenant.projectId,
        queueId: queue.id,
        jobType: input.jobType,
        payloadStorage,
        payloadBytes,
        payloadInline,
        payloadRef,
        payloadSha256,
        priority: input.priority ?? queue.defaultPriority,
        runAt: resolvedRunAt,
        maxAttempts: input.maxAttempts ?? 5,
        timeoutSeconds: input.timeoutSeconds,
        idempotencyKey: input.idempotencyKey,
        traceparent: input.traceparent,
        scheduledJobId: input.scheduledJobId,
        createdAt: now,
        maxAllowedPayloadBytes: this.maxPayloadBytes,
      });

      // 4. Insert job first (idempotency_keys.job_id FK requires jobs row)
      const inserted = await this.jobRepo.insert(
        {
          id: jobAggregate.id,
          organizationId: jobAggregate.organizationId,
          projectId: jobAggregate.projectId,
          queueId: jobAggregate.queueId,
          jobType: jobAggregate.jobType,
          status: jobAggregate.status,
          priority: jobAggregate.priority,
          runAt: jobAggregate.runAt,
          version: jobAggregate.version,
          attemptCount: jobAggregate.attemptCount,
          maxAttempts: jobAggregate.maxAttempts,
          idempotencyKey: jobAggregate.idempotencyKey,
          payloadStorage: jobAggregate.payloadStorage,
          payloadInline: jobAggregate.payloadInline,
          payloadRef: jobAggregate.payloadRef,
          payloadSha256: jobAggregate.payloadSha256,
          payloadBytes: jobAggregate.payloadBytes,
          timeoutSeconds: jobAggregate.timeoutSeconds,
          lockedByWorkerId: jobAggregate.lockedByWorkerId,
          lockFencedAt: jobAggregate.lockFencedAt,
          lastErrorCode: jobAggregate.lastErrorCode,
          lastErrorMessage: jobAggregate.lastErrorMessage,
          scheduledJobId: jobAggregate.scheduledJobId,
          traceparent: jobAggregate.traceparent,
          createdAt: jobAggregate.createdAt,
          updatedAt: jobAggregate.updatedAt,
          startedAt: jobAggregate.startedAt,
          finishedAt: jobAggregate.finishedAt,
          deletedAt: jobAggregate.deletedAt,
        },
        uow
      );

      // 5. Reserve idempotency key after job insert (unique race → replay winner)
      const idempotencyResult = await this.idempotencyRepo.tryInsert(
        {
          id: this.idGenerator.generate(),
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          key: input.idempotencyKey,
          jobId: inserted.id,
          requestHash: requestFingerprint,
          createdAt: now,
          expiresAt: new Date(now.getTime() + 86400 * 1000 * 30), // 30 days
        },
        uow
      );

      if (idempotencyResult.type === 'conflict') {
        const existing = idempotencyResult.existingRecord;
        if (existing.requestHash && existing.requestHash !== requestFingerprint) {
          throw new IdempotencyConflictError(input.idempotencyKey);
        }
        await uow.rollback();
        const existingJob = await this.jobRepo.get(tenant, existing.jobId);
        if (!existingJob) {
          throw new ValidationError('Previous idempotent job was not found', 'JOBORC-NOT_FOUND-JOB');
        }
        const existingQueue = await this.queueRepo.getById(tenant, existingJob.queueId);
        return {
          job: {
            id: existingJob.id,
            projectId: existingJob.projectId,
            queue: existingQueue?.name ?? 'default',
            queueId: existingJob.queueId,
            jobType: existingJob.jobType,
            status: existingJob.status,
            priority: existingJob.priority,
            runAt: existingJob.runAt.toISOString(),
            attemptCount: existingJob.attemptCount,
            maxAttempts: existingJob.maxAttempts,
            payload: existingJob.payloadStorage === 'inline' ? existingJob.payloadInline : undefined,
            payloadStorage: existingJob.payloadStorage,
            payloadBytes: existingJob.payloadBytes,
            payloadSha256: existingJob.payloadSha256,
            timeoutSeconds: existingJob.timeoutSeconds,
            lockedByWorkerId: existingJob.lockedByWorkerId,
            lockFencedAt: existingJob.lockFencedAt?.toISOString() ?? null,
            lastErrorCode: existingJob.lastErrorCode,
            lastErrorMessage: existingJob.lastErrorMessage,
            scheduledJobId: existingJob.scheduledJobId,
            traceparent: existingJob.traceparent,
            version: existingJob.version,
            createdAt: existingJob.createdAt.toISOString(),
            updatedAt: existingJob.updatedAt.toISOString(),
            startedAt: existingJob.startedAt?.toISOString() ?? null,
            finishedAt: existingJob.finishedAt?.toISOString() ?? null,
          },
          isReplayed: true,
        };
      }

      // 6. Append Outbox Message (same TX)
      const event: JobEnqueuedEvent = {
        id: this.idGenerator.generate(),
        type: JOB_EVENT_TYPES.JOB_ENQUEUED,
        specversion: '1.0',
        source: 'joborc/queue-service',
        time: now.toISOString(),
        subject: inserted.id,
        datacontenttype: 'application/json',
        data: {
          jobId: inserted.id,
          queueId: queue.id,
          queueName: queue.name,
          jobType: inserted.jobType,
          status: 'queued',
          priority: inserted.priority,
          runAt: inserted.runAt.toISOString(),
          payloadStorage: inserted.payloadStorage,
          payloadSha256: inserted.payloadSha256,
          payloadBytes: inserted.payloadBytes,
          idempotencyKey: inserted.idempotencyKey,
          maxAttempts: inserted.maxAttempts,
        },
        joborc: {
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          traceparent: input.traceparent,
        },
      };

      await uow.outbox.append(event);

      // 7. Commit single database transaction
      await uow.commit();

      const result: EnqueueJobResult = {
        job: {
          id: inserted.id,
          projectId: inserted.projectId,
          queue: queue.name,
          queueId: queue.id,
          jobType: inserted.jobType,
          status: inserted.status,
          priority: inserted.priority,
          runAt: inserted.runAt.toISOString(),
          attemptCount: inserted.attemptCount,
          maxAttempts: inserted.maxAttempts,
          payload: isInline ? input.payload : undefined,
          payloadStorage: inserted.payloadStorage,
          payloadBytes: inserted.payloadBytes,
          payloadSha256: inserted.payloadSha256,
          timeoutSeconds: inserted.timeoutSeconds,
          lockedByWorkerId: inserted.lockedByWorkerId,
          lockFencedAt: inserted.lockFencedAt?.toISOString() ?? null,
          lastErrorCode: inserted.lastErrorCode,
          lastErrorMessage: inserted.lastErrorMessage,
          scheduledJobId: inserted.scheduledJobId,
          traceparent: inserted.traceparent,
          version: inserted.version,
          createdAt: inserted.createdAt.toISOString(),
          updatedAt: inserted.updatedAt.toISOString(),
          startedAt: inserted.startedAt?.toISOString() ?? null,
          finishedAt: inserted.finishedAt?.toISOString() ?? null,
        },
        isReplayed: false,
      };

      // 8. Project after commit (outbox relay recovers on failure — do not rollback)
      if (this.queuePort) {
        try {
          await this.queuePort.projectReady({
            organizationId: tenant.organizationId,
            projectId: tenant.projectId,
            queueId: queue.id,
            jobId: inserted.id,
            priority: inserted.priority,
            runAt: inserted.runAt,
          });
        } catch {
          // Durable job remains; relay will project.
        }
      }

      await notifyLifecycle(this.lifecycleObserver, 'afterEnqueued', {
        organizationId: tenant.organizationId,
        projectId: tenant.projectId,
        jobId: inserted.id,
        queueId: queue.id,
        queueName: queue.name,
        jobType: inserted.jobType,
        occurredAt: now,
        traceId: input.traceparent ?? null,
      });

      return result;
    } catch (err) {
      await uow.rollback();
      throw err;
    }
  }
}
