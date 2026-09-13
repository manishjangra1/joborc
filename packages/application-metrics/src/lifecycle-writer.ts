/**
 * In-process metrics + billing side-effects for job lifecycle (ADR-MET-002).
 * Timeline writes are durable via TimelineRepository (Pg when configured).
 * Billable executions meter at attempt RUNNING (Pricing §5.2 / BILL-R).
 * Product compute buckets / failures update on terminal complete/fail.
 */

import type { MetricsUseCases } from './use-cases.js';
import type { UsageReadRepository } from './ports.js';

export interface BillingUsageRecorder {
  recordUsage(input: {
    dedupeKey: string;
    organizationId: string;
    projectId?: string | null;
    dimension: string;
    quantity: number;
    occurredAt?: Date;
    resourceType?: string | null;
    resourceId?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<unknown>;
}

export interface MetricsLifecycleWriterDeps {
  metrics: MetricsUseCases;
  usageRepo: UsageReadRepository;
  billing?: BillingUsageRecorder;
}

export interface LifecycleEnqueuedCtx {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  queueName: string;
  jobType: string;
  occurredAt: Date;
  traceId?: string | null;
}

export interface LifecycleClaimedCtx {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId: string;
  attemptNumber: number;
  workerId: string;
  occurredAt: Date;
}

export interface LifecycleCompletedCtx {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId?: string | null;
  attemptNumber: number;
  occurredAt: Date;
  durationMs?: number | null;
}

export interface LifecycleFailedCtx {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId?: string | null;
  attemptNumber: number;
  occurredAt: Date;
  terminal: boolean;
  retrying: boolean;
  errorCode?: string | null;
  errorMessage?: string | null;
  durationMs?: number | null;
}

export interface LifecycleCancelledCtx {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  occurredAt: Date;
  fromStatus: string;
}

export interface LifecycleDeadLetteredCtx {
  organizationId: string;
  projectId: string;
  jobId: string;
  queueId: string;
  attemptId?: string | null;
  occurredAt: Date;
  reasonCode: string;
  errorCode?: string | null;
}

function hourBucketStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours()));
}

function dayBucketStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function computeBucketDimension(durationMs: number | null | undefined): string | null {
  if (durationMs == null || !Number.isFinite(durationMs) || durationMs < 0) return null;
  if (durationMs <= 1_000) return 'compute_b_le_1s';
  if (durationMs <= 10_000) return 'compute_b_le_10s';
  if (durationMs <= 60_000) return 'compute_b_le_60s';
  if (durationMs <= 900_000) return 'compute_b_le_15m';
  return 'compute_b_gt_15m';
}

export class MetricsLifecycleWriter {
  constructor(private readonly deps: MetricsLifecycleWriterDeps) {}

  async afterEnqueued(ctx: LifecycleEnqueuedCtx): Promise<void> {
    await this.deps.metrics.appendTimelineEvent({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      jobId: ctx.jobId,
      eventType: 'job.enqueued',
      occurredAt: ctx.occurredAt,
      attrs: {
        queueId: ctx.queueId,
        queueName: ctx.queueName,
        jobType: ctx.jobType,
      },
      traceId: ctx.traceId ?? null,
    });
  }

  async afterClaimed(ctx: LifecycleClaimedCtx): Promise<void> {
    await this.deps.metrics.appendTimelineEvent({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      jobId: ctx.jobId,
      attemptId: ctx.attemptId,
      eventType: 'attempt.started',
      occurredAt: ctx.occurredAt,
      attrs: {
        attemptNumber: ctx.attemptNumber,
        workerId: ctx.workerId,
        queueId: ctx.queueId,
      },
    });

    await this.meterExecution(ctx);
  }

  async afterCompleted(ctx: LifecycleCompletedCtx): Promise<void> {
    await this.deps.metrics.appendTimelineEvent({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      jobId: ctx.jobId,
      attemptId: ctx.attemptId,
      eventType: 'job.completed',
      occurredAt: ctx.occurredAt,
      attrs: {
        attemptNumber: ctx.attemptNumber,
        durationMs: ctx.durationMs ?? null,
        queueId: ctx.queueId,
      },
    });

    await this.incrementProductCounters(ctx, { includeCompute: true, failure: false });
  }

  async afterFailed(ctx: LifecycleFailedCtx): Promise<void> {
    await this.deps.metrics.appendTimelineEvent({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      jobId: ctx.jobId,
      attemptId: ctx.attemptId,
      eventType: 'job.failed',
      occurredAt: ctx.occurredAt,
      attrs: {
        attemptNumber: ctx.attemptNumber,
        terminal: ctx.terminal,
        retrying: ctx.retrying,
        errorCode: ctx.errorCode ?? null,
        errorMessage: ctx.errorMessage ?? null,
        queueId: ctx.queueId,
      },
    });

    if (ctx.terminal) {
      await this.incrementProductCounters(ctx, { includeCompute: true, failure: true });
    }
  }

  async afterCancelled(ctx: LifecycleCancelledCtx): Promise<void> {
    await this.deps.metrics.appendTimelineEvent({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      jobId: ctx.jobId,
      eventType: 'job.cancelled',
      occurredAt: ctx.occurredAt,
      attrs: {
        fromStatus: ctx.fromStatus,
        queueId: ctx.queueId,
      },
    });
  }

  async afterDeadLettered(ctx: LifecycleDeadLetteredCtx): Promise<void> {
    await this.deps.metrics.appendTimelineEvent({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      jobId: ctx.jobId,
      attemptId: ctx.attemptId,
      eventType: 'job.dead_lettered',
      occurredAt: ctx.occurredAt,
      attrs: {
        reasonCode: ctx.reasonCode,
        errorCode: ctx.errorCode ?? null,
        queueId: ctx.queueId,
      },
    });
  }

  private async meterExecution(ctx: LifecycleClaimedCtx): Promise<void> {
    const occurredAt = ctx.occurredAt;
    const dedupeKey = `exec:attempt:${ctx.attemptId}`;
    const dims = { queue_id: ctx.queueId };

    await this.deps.usageRepo.incrementCounter({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      periodStart: hourBucketStart(occurredAt),
      periodGrain: 'hour',
      dimension: 'executions',
      dims,
      quantity: 1,
      dedupeKey: `${dedupeKey}:hour`,
    });

    await this.deps.usageRepo.incrementCounter({
      organizationId: ctx.organizationId,
      projectId: ctx.projectId,
      periodStart: dayBucketStart(occurredAt),
      periodGrain: 'day',
      dimension: 'executions',
      dims,
      quantity: 1,
      dedupeKey: `${dedupeKey}:day`,
    });

    if (this.deps.billing) {
      await this.deps.billing.recordUsage({
        dedupeKey,
        organizationId: ctx.organizationId,
        projectId: ctx.projectId,
        dimension: 'executions',
        quantity: 1,
        occurredAt,
        resourceType: 'job_attempt',
        resourceId: ctx.attemptId,
        metadata: {
          jobId: ctx.jobId,
          queueId: ctx.queueId,
          attemptNumber: ctx.attemptNumber,
        },
      });
    }
  }

  private async incrementProductCounters(
    ctx: {
      organizationId: string;
      projectId: string;
      jobId: string;
      queueId: string;
      attemptId?: string | null;
      occurredAt: Date;
      durationMs?: number | null;
    },
    opts: { includeCompute: boolean; failure: boolean },
  ): Promise<void> {
    const occurredAt = ctx.occurredAt;
    const dims = { queue_id: ctx.queueId };
    const baseKey = ctx.attemptId
      ? `job:${ctx.jobId}:attempt:${ctx.attemptId}`
      : `job:${ctx.jobId}:${occurredAt.toISOString()}`;

    if (opts.failure) {
      await this.deps.usageRepo.incrementCounter({
        organizationId: ctx.organizationId,
        projectId: ctx.projectId,
        periodStart: hourBucketStart(occurredAt),
        periodGrain: 'hour',
        dimension: 'failures',
        dims,
        quantity: 1,
        dedupeKey: `${baseKey}:failures:hour`,
      });
      await this.deps.usageRepo.incrementCounter({
        organizationId: ctx.organizationId,
        projectId: ctx.projectId,
        periodStart: dayBucketStart(occurredAt),
        periodGrain: 'day',
        dimension: 'failures',
        dims,
        quantity: 1,
        dedupeKey: `${baseKey}:failures:day`,
      });
    }

    if (opts.includeCompute) {
      const dim = computeBucketDimension(ctx.durationMs);
      if (dim) {
        await this.deps.usageRepo.incrementCounter({
          organizationId: ctx.organizationId,
          projectId: ctx.projectId,
          periodStart: hourBucketStart(occurredAt),
          periodGrain: 'hour',
          dimension: dim,
          dims,
          quantity: 1,
          dedupeKey: `${baseKey}:${dim}:hour`,
        });
        await this.deps.usageRepo.incrementCounter({
          organizationId: ctx.organizationId,
          projectId: ctx.projectId,
          periodStart: dayBucketStart(occurredAt),
          periodGrain: 'day',
          dimension: dim,
          dims,
          quantity: 1,
          dedupeKey: `${baseKey}:${dim}:day`,
        });
      }
    }
  }
}
