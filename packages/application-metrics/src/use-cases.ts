/**
 * @joborc/application-metrics — Application Use-Cases
 */

import {
  JobTimelineEvent,
  LogObjectRef,
  UsageCounter,
  UsageRollup,
  MetricsExportJob,
  MetricsExportNotFoundError,
  MetricsValidationError,
} from '@joborc/domain-metrics';
import {
  UsageReadRepository,
  TimelineRepository,
  LogRefRepository,
  RollupRepository,
  ExportRepository,
  BlobStorePort,
  OutboxPort,
  ClockPort,
} from './ports.js';
import {
  MetricsUsageSummaryDto,
  JobTimelineResponseDto,
  JobLogsResponseDto,
  MetricsExportDto,
  METRICS_EVENT_TYPES,
} from '@joborc/contracts-metrics';

export interface MetricsUseCasesDependencies {
  usageRepo: UsageReadRepository;
  timelineRepo: TimelineRepository;
  logRefRepo: LogRefRepository;
  rollupRepo: RollupRepository;
  exportRepo: ExportRepository;
  blobStore?: BlobStorePort;
  outbox: OutboxPort;
  clock: ClockPort;
}

export class MetricsUseCases {
  constructor(private readonly deps: MetricsUseCasesDependencies) { }

  // 1. Get Usage Summary
  async getUsageSummary(params: {
    organizationId: string;
    projectId?: string | null;
    periodStart: Date;
    periodEnd: Date;
    granularity?: 'hour' | 'day';
    groupBy?: 'project' | 'queue';
  }): Promise<MetricsUsageSummaryDto> {
    const grain = params.granularity ?? 'day';
    const result = await this.deps.usageRepo.summarize({
      organizationId: params.organizationId,
      projectId: params.projectId ?? null,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      granularity: grain,
      groupBy: params.groupBy,
    });

    const exec = result.dimensions['executions'] ?? 0;
    const le1s = result.dimensions['compute_b_le_1s'] ?? 0;
    const le10s = result.dimensions['compute_b_le_10s'] ?? 0;
    const le60s = result.dimensions['compute_b_le_60s'] ?? 0;
    const le15m = result.dimensions['compute_b_le_15m'] ?? 0;
    const gt15m = result.dimensions['compute_b_gt_15m'] ?? 0;

    const seriesDto: Record<string, Array<{ bucketStart: string; quantity: number }>> = {};
    if (result.series) {
      for (const [dim, points] of Object.entries(result.series)) {
        seriesDto[dim] = points.map((p) => ({
          bucketStart: p.bucketStart.toISOString(),
          quantity: p.quantity,
        }));
      }
    }

    return {
      object: 'metrics_usage_summary',
      organizationId: params.organizationId,
      projectId: params.projectId ?? null,
      periodStart: params.periodStart.toISOString(),
      periodEnd: params.periodEnd.toISOString(),
      granularity: grain,
      dimensions: {
        executions: exec,
        computeBuckets: {
          le1s,
          le10s,
          le60s,
          le15m,
          gt15m,
        },
        ...result.dimensions,
      },
      series: seriesDto,
    };
  }

  // 2. Get Job Timeline (bounded)
  async getJobTimeline(params: {
    organizationId: string;
    projectId: string;
    jobId: string;
    limit?: number;
  }): Promise<JobTimelineResponseDto> {
    const { events, totalCount, truncated, overflowRef } = await this.deps.timelineRepo.listByJob(
      params.organizationId,
      params.projectId,
      params.jobId,
      params.limit ?? 200
    );

    return {
      object: 'job_timeline',
      jobId: params.jobId,
      projectId: params.projectId,
      organizationId: params.organizationId,
      events: events.map((e) => ({
        id: e.id,
        jobId: e.jobId,
        attemptId: e.attemptId,
        eventType: e.eventType,
        occurredAt: e.occurredAt.toISOString(),
        attrs: e.attrs,
        requestId: e.requestId,
        traceId: e.traceId,
      })),
      totalEvents: totalCount,
      truncated,
      overflowRef: overflowRef ?? null,
    };
  }

  // 3. Append Timeline Event
  async appendTimelineEvent(params: {
    organizationId: string;
    projectId: string;
    jobId: string;
    attemptId?: string | null;
    eventType: string;
    occurredAt?: Date;
    attrs?: Record<string, unknown>;
    requestId?: string | null;
    traceId?: string | null;
  }): Promise<'ok' | 'dropped_cap' | 'truncated'> {
    const event = new JobTimelineEvent({
      organizationId: params.organizationId,
      projectId: params.projectId,
      jobId: params.jobId,
      attemptId: params.attemptId,
      eventType: params.eventType,
      occurredAt: params.occurredAt ?? this.deps.clock.now(),
      attrs: params.attrs,
      requestId: params.requestId,
      traceId: params.traceId,
    });

    return this.deps.timelineRepo.append(event);
  }

  // 4. Get Job Logs (metadata pointers only)
  async getJobLogs(params: {
    organizationId: string;
    projectId: string;
    jobId: string;
  }): Promise<JobLogsResponseDto> {
    const refs = await this.deps.logRefRepo.listByJob(
      params.organizationId,
      params.projectId,
      params.jobId
    );

    return {
      object: 'job_logs',
      jobId: params.jobId,
      projectId: params.projectId,
      organizationId: params.organizationId,
      logRefs: refs.map((r) => ({
        id: r.id,
        jobId: r.jobId,
        attemptId: r.attemptId,
        blobKey: r.blobKey,
        contentType: r.contentType,
        byteSize: r.byteSize,
        contentSha256: r.contentSha256,
        compression: r.compression,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Returns a short-lived download URL for one job log blob when the blob store
   * supports presigned GET. Never returns bucket credentials.
   */
  async getJobLogAccess(params: {
    organizationId: string;
    projectId: string;
    jobId: string;
    logRefId: string;
    ttlSeconds?: number;
  }): Promise<{
    object: 'job_log_access';
    logRefId: string;
    jobId: string;
    contentType: string;
    byteSize: number;
    downloadUrl: string;
    expiresInSeconds: number;
  }> {
    const refs = await this.deps.logRefRepo.listByJob(
      params.organizationId,
      params.projectId,
      params.jobId,
    );
    const ref = refs.find((r) => r.id === params.logRefId);
    if (!ref) {
      const err = new Error('Log reference not found');
      (err as unknown as { code: string }).code = 'JOBORC-LOGS-NOT-FOUND';
      throw err;
    }
    if (!this.deps.blobStore) {
      const err = new Error('Log body access is not configured');
      (err as unknown as { code: string }).code = 'JOBORC-LOGS-UNAVAILABLE';
      throw err;
    }
    const ttlSeconds = Math.min(Math.max(params.ttlSeconds ?? 300, 60), 900);
    const downloadUrl = await this.deps.blobStore.getPresignedDownloadUrl(ref.blobKey, ttlSeconds);
    return {
      object: 'job_log_access',
      logRefId: ref.id,
      jobId: ref.jobId,
      contentType: ref.contentType,
      byteSize: ref.byteSize,
      downloadUrl,
      expiresInSeconds: ttlSeconds,
    };
  }

  // 5. Start Export
  async startExport(params: {
    organizationId: string;
    projectId?: string | null;
    periodStart: Date;
    periodEnd: Date;
    granularity?: 'hour' | 'day';
    groupBy?: 'project' | 'queue';
  }): Promise<MetricsExportDto> {
    if (params.periodEnd <= params.periodStart) {
      throw new MetricsValidationError('periodEnd must be greater than periodStart');
    }

    const exportJob = new MetricsExportJob({
      organizationId: params.organizationId,
      projectId: params.projectId ?? null,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      granularity: params.granularity ?? 'day',
      groupBy: params.groupBy ?? null,
    });

    await this.deps.exportRepo.save(exportJob);

    await this.deps.outbox.publish({
      eventType: METRICS_EVENT_TYPES.EXPORT_REQUESTED,
      organizationId: params.organizationId,
      projectId: params.projectId,
      data: {
        exportId: exportJob.id,
        periodStart: exportJob.periodStart.toISOString(),
        periodEnd: exportJob.periodEnd.toISOString(),
        granularity: exportJob.granularity,
        groupBy: exportJob.groupBy,
      },
    });

    return this.mapExportToDto(exportJob);
  }

  // 6. Get Export
  async getExport(organizationId: string, exportId: string): Promise<MetricsExportDto> {
    const job = await this.deps.exportRepo.findById(organizationId, exportId);
    if (!job) throw new MetricsExportNotFoundError(exportId);
    return this.mapExportToDto(job);
  }

  // 7. List Exports
  async listExports(organizationId: string, limit = 20): Promise<MetricsExportDto[]> {
    const list = await this.deps.exportRepo.listByOrg(organizationId, limit);
    return list.map((e) => this.mapExportToDto(e));
  }

  // 8. Process a single export job (blob write + signed URL)
  async processExport(organizationId: string, exportId: string): Promise<MetricsExportDto> {
    const job = await this.deps.exportRepo.findById(organizationId, exportId);
    if (!job) throw new MetricsExportNotFoundError(exportId);

    if (job.status === 'completed') {
      return this.mapExportToDto(job);
    }

    job.markProcessing();
    await this.deps.exportRepo.save(job);

    try {
      if (!this.deps.blobStore) {
        throw new MetricsValidationError('Blob store is not configured for metrics exports');
      }

      const summary = await this.getUsageSummary({
        organizationId: job.organizationId,
        projectId: job.projectId,
        periodStart: job.periodStart,
        periodEnd: job.periodEnd,
        granularity: job.granularity,
        groupBy: (job.groupBy as 'project' | 'queue' | undefined) ?? undefined,
      });

      const payload = JSON.stringify(
        {
          exportId: job.id,
          generatedAt: this.deps.clock.now().toISOString(),
          summary,
        },
        null,
        2,
      );

      const blobKey = `org/${job.organizationId}/metrics-exports/${job.id}.json`;
      const put = await this.deps.blobStore.putObject(blobKey, payload, 'application/json');
      const downloadUrl = await this.deps.blobStore.getPresignedDownloadUrl(put.blobKey, 24 * 3600);

      job.markCompleted(put.blobKey, downloadUrl, 24);
      await this.deps.exportRepo.save(job);

      await this.deps.outbox.publish({
        eventType: METRICS_EVENT_TYPES.EXPORT_COMPLETED,
        organizationId: job.organizationId,
        projectId: job.projectId,
        data: {
          exportId: job.id,
          downloadUrl: job.downloadUrl,
          blobKey: job.blobKey,
        },
      });

      return this.mapExportToDto(job);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      job.markFailed(message.slice(0, 1024));
      await this.deps.exportRepo.save(job);

      await this.deps.outbox.publish({
        eventType: METRICS_EVENT_TYPES.EXPORT_FAILED,
        organizationId: job.organizationId,
        projectId: job.projectId,
        data: {
          exportId: job.id,
          errorMessage: job.errorMessage,
        },
      });

      return this.mapExportToDto(job);
    }
  }

  // 9. Process pending exports batch
  async processPendingExports(limit = 10): Promise<{ processed: number }> {
    const pending = await this.deps.exportRepo.listPending(limit);
    let processed = 0;
    for (const job of pending) {
      await this.processExport(job.organizationId, job.id);
      processed++;
    }
    return { processed };
  }

  // 10. Compact Rollups Worker
  async compactRollups(grain: 'hour' | 'day' = 'hour'): Promise<{ windowsProcessed: number }> {
    const uncompacted = await this.deps.rollupRepo.listUncompactedWindows(
      grain,
      this.deps.clock.now()
    );

    let processed = 0;
    for (const win of uncompacted) {
      const windowEnd = new Date(win.windowStart);
      if (grain === 'hour') {
        windowEnd.setHours(windowEnd.getHours() + 1);
      } else {
        windowEnd.setDate(windowEnd.getDate() + 1);
      }

      const summary = await this.deps.usageRepo.summarize({
        organizationId: win.organizationId,
        projectId: win.projectId,
        periodStart: win.windowStart,
        periodEnd: windowEnd,
        granularity: grain,
      });

      for (const [dim, qty] of Object.entries(summary.dimensions)) {
        const rollup = new UsageRollup({
          organizationId: win.organizationId,
          projectId: win.projectId,
          windowStart: win.windowStart,
          grain,
          dimension: dim,
          quantity: qty,
        });
        await this.deps.rollupRepo.upsertRollup(rollup);
      }

      await this.deps.outbox.publish({
        eventType: METRICS_EVENT_TYPES.ROLLUP_COMPLETED,
        organizationId: win.organizationId,
        projectId: win.projectId,
        data: {
          grain,
          windowStart: win.windowStart.toISOString(),
        },
      });

      processed++;
    }

    return { windowsProcessed: processed };
  }

  private mapExportToDto(e: MetricsExportJob): MetricsExportDto {
    return {
      id: e.id,
      organizationId: e.organizationId,
      projectId: e.projectId,
      periodStart: e.periodStart.toISOString(),
      periodEnd: e.periodEnd.toISOString(),
      granularity: e.granularity,
      groupBy: e.groupBy,
      status: e.status,
      downloadUrl: e.downloadUrl,
      errorMessage: e.errorMessage,
      createdAt: e.createdAt.toISOString(),
      completedAt: e.completedAt?.toISOString(),
      expiresAt: e.expiresAt?.toISOString(),
    };
  }
}
