/**
 * @joborc/application-metrics — Application Ports
 */

import {
  JobTimelineEvent,
  LogObjectRef,
  UsageCounter,
  UsageRollup,
  MetricsExportJob,
} from '@joborc/domain-metrics';

export interface UsageReadRepository {
  summarize(params: {
    organizationId: string;
    projectId?: string | null;
    periodStart: Date;
    periodEnd: Date;
    granularity: 'hour' | 'day';
    groupBy?: 'project' | 'queue';
  }): Promise<{
    dimensions: Record<string, number>;
    series?: Record<string, Array<{ bucketStart: Date; quantity: number }>>;
  }>;
  incrementCounter(params: {
    organizationId: string;
    projectId: string;
    periodStart: Date;
    periodGrain: 'hour' | 'day';
    dimension: string;
    dims?: Record<string, string>;
    quantity: number;
    dedupeKey?: string;
  }): Promise<{ applied: boolean; quantity: number }>;
}

export interface TimelineRepository {
  append(event: JobTimelineEvent): Promise<'ok' | 'dropped_cap' | 'truncated'>;
  listByJob(
    organizationId: string,
    projectId: string,
    jobId: string,
    limit?: number
  ): Promise<{ events: JobTimelineEvent[]; totalCount: number; truncated: boolean; overflowRef?: string | null }>;
}

export interface LogRefRepository {
  put(ref: LogObjectRef): Promise<void>;
  listByJob(organizationId: string, projectId: string, jobId: string): Promise<LogObjectRef[]>;
}

export interface RollupRepository {
  upsertRollup(rollup: UsageRollup): Promise<void>;
  listUncompactedWindows(grain: 'hour' | 'day', asOf: Date): Promise<Array<{ organizationId: string; projectId: string; windowStart: Date }>>;
}

export interface ExportRepository {
  findById(organizationId: string, id: string): Promise<MetricsExportJob | null>;
  listByOrg(organizationId: string, limit?: number): Promise<MetricsExportJob[]>;
  listPending(limit?: number): Promise<MetricsExportJob[]>;
  save(exportJob: MetricsExportJob): Promise<void>;
}

export interface BlobStorePort {
  putObject(key: string, data: Buffer | string, contentType?: string): Promise<{ blobKey: string; byteSize: number }>;
  getPresignedDownloadUrl(key: string, ttlSeconds?: number): Promise<string>;
}

export interface OutboxPort {
  publish(event: {
    eventType: string;
    organizationId: string;
    projectId?: string | null;
    data: Record<string, unknown>;
  }): Promise<void>;
}

export interface ClockPort {
  now(): Date;
}
