/**
 * @joborc/application-metrics — Test Fakes
 */

import {
  JobTimelineEvent,
  LogObjectRef,
  UsageCounter,
  UsageRollup,
  MetricsExportJob,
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

export class FakeUsageReadRepository implements UsageReadRepository {
  private counters: Map<string, UsageCounter> = new Map();
  private dedupe: Set<string> = new Set();

  async summarize(params: {
    organizationId: string;
    projectId?: string | null;
    periodStart: Date;
    periodEnd: Date;
    granularity: 'hour' | 'day';
    groupBy?: 'project' | 'queue';
  }): Promise<{
    dimensions: Record<string, number>;
    series?: Record<string, Array<{ bucketStart: Date; quantity: number }>>;
  }> {
    const dimensions: Record<string, number> = {};
    const series: Record<string, Array<{ bucketStart: Date; quantity: number }>> = {};

    for (const c of this.counters.values()) {
      if (
        c.organizationId === params.organizationId &&
        (!params.projectId || c.projectId === params.projectId) &&
        c.periodStart >= params.periodStart &&
        c.periodStart <= params.periodEnd
      ) {
        dimensions[c.dimension] = (dimensions[c.dimension] ?? 0) + c.quantity;

        if (!series[c.dimension]) {
          series[c.dimension] = [];
        }
        series[c.dimension].push({
          bucketStart: c.periodStart,
          quantity: c.quantity,
        });
      }
    }

    return { dimensions, series };
  }

  async incrementCounter(params: {
    organizationId: string;
    projectId: string;
    periodStart: Date;
    periodGrain: 'hour' | 'day';
    dimension: string;
    dims?: Record<string, string>;
    quantity: number;
    dedupeKey?: string;
  }): Promise<{ applied: boolean; quantity: number }> {
    if (params.dedupeKey) {
      const dedupeKey = `${params.organizationId}:${params.dedupeKey}`;
      if (this.dedupe.has(dedupeKey)) {
        return { applied: false, quantity: 0 };
      }
      this.dedupe.add(dedupeKey);
    }

    const key = `${params.organizationId}:${params.projectId}:${params.dimension}:${params.periodStart.toISOString()}`;
    let counter = this.counters.get(key);
    if (!counter) {
      counter = new UsageCounter({
        organizationId: params.organizationId,
        projectId: params.projectId,
        periodStart: params.periodStart,
        periodGrain: params.periodGrain,
        dimension: params.dimension,
        dims: params.dims,
        quantity: 0,
      });
      this.counters.set(key, counter);
    }

    counter.increment(params.quantity);
    return { applied: true, quantity: counter.quantity };
  }
}

export class FakeTimelineRepository implements TimelineRepository {
  private events: Map<string, JobTimelineEvent[]> = new Map(); // key = orgId:projectId:jobId

  async append(event: JobTimelineEvent): Promise<'ok' | 'dropped_cap' | 'truncated'> {
    const key = `${event.organizationId}:${event.projectId}:${event.jobId}`;
    if (!this.events.has(key)) {
      this.events.set(key, []);
    }
    const list = this.events.get(key)!;

    if (list.length >= JobTimelineEvent.MAX_EVENTS_PER_JOB) {
      // Find oldest non-milestone event to prune
      const nonMilestoneIdx = list.findIndex((e) => !JobTimelineEvent.MILESTONE_EVENTS.has(e.eventType));
      if (nonMilestoneIdx !== -1) {
        list.splice(nonMilestoneIdx, 1);
        list.push(event);
        return 'dropped_cap';
      } else {
        // If all are milestones, discard event if it is non-milestone, otherwise replace oldest milestone
        if (!JobTimelineEvent.MILESTONE_EVENTS.has(event.eventType)) {
          return 'dropped_cap';
        }
        list.shift();
        list.push(event);
        return 'dropped_cap';
      }
    }

    list.push(event);
    return 'ok';
  }

  async listByJob(
    organizationId: string,
    projectId: string,
    jobId: string,
    limit = 200
  ): Promise<{ events: JobTimelineEvent[]; totalCount: number; truncated: boolean; overflowRef?: string | null }> {
    const key = `${organizationId}:${projectId}:${jobId}`;
    const list = this.events.get(key) ?? [];
    const sorted = [...list].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
    const paginated = sorted.slice(0, limit);

    return {
      events: paginated,
      totalCount: sorted.length,
      truncated: sorted.length > limit,
      overflowRef: sorted.length > limit ? `overflow_${jobId}` : null,
    };
  }
}

export class FakeLogRefRepository implements LogRefRepository {
  private refs: Map<string, LogObjectRef[]> = new Map(); // key = orgId:projectId:jobId

  async put(ref: LogObjectRef): Promise<void> {
    const key = `${ref.organizationId}:${ref.projectId}:${ref.jobId}`;
    if (!this.refs.has(key)) this.refs.set(key, []);
    this.refs.get(key)!.push(ref);
  }

  async listByJob(organizationId: string, projectId: string, jobId: string): Promise<LogObjectRef[]> {
    const key = `${organizationId}:${projectId}:${jobId}`;
    return this.refs.get(key) ?? [];
  }
}

export class FakeRollupRepository implements RollupRepository {
  private rollups: Map<string, UsageRollup> = new Map();

  async upsertRollup(rollup: UsageRollup): Promise<void> {
    const key = `${rollup.organizationId}:${rollup.projectId}:${rollup.windowStart.toISOString()}:${rollup.dimension}:${rollup.grain}`;
    this.rollups.set(key, rollup);
  }

  async listUncompactedWindows(
    grain: 'hour' | 'day',
    asOf: Date
  ): Promise<Array<{ organizationId: string; projectId: string; windowStart: Date }>> {
    return [];
  }
}

export class FakeExportRepository implements ExportRepository {
  private exports: Map<string, MetricsExportJob> = new Map();

  async findById(organizationId: string, id: string): Promise<MetricsExportJob | null> {
    const exp = this.exports.get(id);
    if (exp && exp.organizationId === organizationId) return exp;
    return null;
  }

  async listByOrg(organizationId: string, limit = 20): Promise<MetricsExportJob[]> {
    const list = Array.from(this.exports.values()).filter((e) => e.organizationId === organizationId);
    list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return list.slice(0, limit);
  }

  async listPending(limit = 20): Promise<MetricsExportJob[]> {
    const list = Array.from(this.exports.values()).filter((e) => e.status === 'pending');
    list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return list.slice(0, limit);
  }

  async save(exportJob: MetricsExportJob): Promise<void> {
    this.exports.set(exportJob.id, exportJob);
  }
}

export class FakeBlobStore implements BlobStorePort {
  private blobs: Map<string, Buffer> = new Map();

  async putObject(key: string, data: Buffer | string): Promise<{ blobKey: string; byteSize: number }> {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    this.blobs.set(key, buf);
    return { blobKey: key, byteSize: buf.length };
  }

  async getPresignedDownloadUrl(key: string): Promise<string> {
    return `https://storage.joborc.local/downloads/${key}?sig=mock`;
  }
}
