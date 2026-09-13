/**
 * @joborc/infra-metrics-postgres — Metrics Repositories
 * Strictly per /docs/04-backend/metrics/README.md and /docs/03-database/06-metrics-logs-schema.md
 */

import type { Pool } from 'pg';
import {
  JobTimelineEvent,
  LogObjectRef,
  UsageCounter,
  UsageRollup,
  MetricsExportJob,
  type MetricsExportStatus,
} from '@joborc/domain-metrics';
import {
  UsageReadRepository,
  TimelineRepository,
  LogRefRepository,
  RollupRepository,
  ExportRepository,
} from '@joborc/application-metrics';

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

/** Canonicalize dims so jsonb unique equality is stable across writers. */
function canonicalizeDims(dims: Record<string, string> = {}): Record<string, string> {
  const keys = Object.keys(dims).sort();
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = dims[k]!;
  return out;
}

const MILESTONE_LIST = Array.from(JobTimelineEvent.MILESTONE_EVENTS);

export class PgUsageReadRepository implements UsageReadRepository {
  constructor(private readonly pool: Pool) {}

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
    const queryParams: unknown[] = [
      params.organizationId,
      params.periodStart,
      params.periodEnd,
      params.granularity,
    ];
    let projectClause = '';
    if (params.projectId) {
      projectClause = 'AND project_id = $5';
      queryParams.push(params.projectId);
    }

    const { rows } = await this.pool.query<{
      dimension: string;
      period_start: Date;
      quantity: string;
    }>(
      `SELECT dimension, period_start, SUM(quantity)::bigint AS quantity
       FROM metrics.usage_counters
       WHERE organization_id = $1
         AND period_start >= $2
         AND period_start <= $3
         AND period_grain = $4
         ${projectClause}
       GROUP BY dimension, period_start
       ORDER BY period_start ASC`,
      queryParams
    );

    const dimensions: Record<string, number> = {};
    const series: Record<string, Array<{ bucketStart: Date; quantity: number }>> = {};

    for (const row of rows) {
      const qty = Number(row.quantity);
      dimensions[row.dimension] = (dimensions[row.dimension] ?? 0) + qty;
      if (!series[row.dimension]) series[row.dimension] = [];
      series[row.dimension]!.push({
        bucketStart: new Date(row.period_start),
        quantity: qty,
      });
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
    const dims = canonicalizeDims(params.dims ?? {});
    const dimsJson = JSON.stringify(dims);
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      if (params.dedupeKey) {
        const dedupe = await client.query(
          `INSERT INTO metrics.usage_counter_dedupe (organization_id, dedupe_key)
           VALUES ($1, $2)
           ON CONFLICT (organization_id, dedupe_key) DO NOTHING
           RETURNING organization_id`,
          [params.organizationId, params.dedupeKey]
        );
        if ((dedupe.rowCount ?? 0) === 0) {
          await client.query('COMMIT');
          return { applied: false, quantity: 0 };
        }
      }

      const counter = new UsageCounter({
        organizationId: params.organizationId,
        projectId: params.projectId,
        periodStart: params.periodStart,
        periodGrain: params.periodGrain,
        dimension: params.dimension,
        dims,
        quantity: params.quantity,
      });

      const upsert = await client.query<{ quantity: string; id: string }>(
        `INSERT INTO metrics.usage_counters (
           id, organization_id, project_id, period_start, period_grain,
           dimension, dims, quantity, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, now())
         ON CONFLICT (organization_id, project_id, period_start, period_grain, dimension, dims)
         DO UPDATE SET
           quantity = metrics.usage_counters.quantity + EXCLUDED.quantity,
           updated_at = now()
         RETURNING id, quantity`,
        [
          counter.id,
          params.organizationId,
          params.projectId,
          params.periodStart,
          params.periodGrain,
          params.dimension,
          dimsJson,
          params.quantity,
        ]
      );

      if (params.dedupeKey) {
        await client.query(
          `UPDATE metrics.usage_counter_dedupe
           SET counter_id = $3
           WHERE organization_id = $1 AND dedupe_key = $2`,
          [params.organizationId, params.dedupeKey, upsert.rows[0]!.id]
        );
      }

      await client.query('COMMIT');
      return { applied: true, quantity: Number(upsert.rows[0]!.quantity) };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

export class PgTimelineRepository implements TimelineRepository {
  constructor(private readonly pool: Pool) {}

  async append(event: JobTimelineEvent): Promise<'ok' | 'dropped_cap' | 'truncated'> {
    const attrsJson = JSON.stringify(event.attrs ?? {});
    if (Buffer.byteLength(attrsJson, 'utf8') > JobTimelineEvent.MAX_ATTRS_BYTES) {
      return 'truncated';
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // Serialize cap enforcement per job
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1::text))`, [event.jobId]);

      const countRes = await client.query<{ count: string }>(
        `SELECT COUNT(*)::bigint AS count
         FROM metrics.job_timeline_events
         WHERE organization_id = $1 AND project_id = $2 AND job_id = $3`,
        [event.organizationId, event.projectId, event.jobId]
      );
      let count = Number(countRes.rows[0]?.count ?? 0);
      let dropped = false;

      if (count >= JobTimelineEvent.MAX_EVENTS_PER_JOB) {
        const pruneNonMilestone = await client.query(
          `DELETE FROM metrics.job_timeline_events
           WHERE id = (
             SELECT id FROM metrics.job_timeline_events
             WHERE organization_id = $1 AND project_id = $2 AND job_id = $3
               AND NOT (event_type = ANY($4::text[]))
             ORDER BY occurred_at ASC, id ASC
             LIMIT 1
           )
           RETURNING id`,
          [event.organizationId, event.projectId, event.jobId, MILESTONE_LIST]
        );

        if ((pruneNonMilestone.rowCount ?? 0) > 0) {
          dropped = true;
          count -= 1;
        } else if (!JobTimelineEvent.MILESTONE_EVENTS.has(event.eventType)) {
          await client.query('COMMIT');
          return 'dropped_cap';
        } else {
          await client.query(
            `DELETE FROM metrics.job_timeline_events
             WHERE id = (
               SELECT id FROM metrics.job_timeline_events
               WHERE organization_id = $1 AND project_id = $2 AND job_id = $3
               ORDER BY occurred_at ASC, id ASC
               LIMIT 1
             )`,
            [event.organizationId, event.projectId, event.jobId]
          );
          dropped = true;
          count -= 1;
        }
      }

      await client.query(
        `INSERT INTO metrics.job_timeline_events (
           id, organization_id, project_id, job_id, attempt_id, event_type,
           occurred_at, attrs, request_id, trace_id, created_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11)`,
        [
          event.id,
          event.organizationId,
          event.projectId,
          event.jobId,
          event.attemptId,
          event.eventType,
          event.occurredAt,
          attrsJson,
          event.requestId,
          event.traceId,
          event.createdAt,
        ]
      );

      await client.query('COMMIT');
      return dropped || count + 1 > JobTimelineEvent.MAX_EVENTS_PER_JOB ? 'dropped_cap' : 'ok';
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async listByJob(
    organizationId: string,
    projectId: string,
    jobId: string,
    limit = 200
  ): Promise<{
    events: JobTimelineEvent[];
    totalCount: number;
    truncated: boolean;
    overflowRef?: string | null;
  }> {
    const countRes = await this.pool.query<{ count: string }>(
      `SELECT COUNT(*)::bigint AS count
       FROM metrics.job_timeline_events
       WHERE organization_id = $1 AND project_id = $2 AND job_id = $3`,
      [organizationId, projectId, jobId]
    );
    const totalCount = Number(countRes.rows[0]?.count ?? 0);

    const { rows } = await this.pool.query<{
      id: string;
      organization_id: string;
      project_id: string;
      job_id: string;
      attempt_id: string | null;
      event_type: string;
      occurred_at: Date;
      attrs: unknown;
      request_id: string | null;
      trace_id: string | null;
      created_at: Date;
    }>(
      `SELECT id, organization_id, project_id, job_id, attempt_id, event_type,
              occurred_at, attrs, request_id, trace_id, created_at
       FROM metrics.job_timeline_events
       WHERE organization_id = $1 AND project_id = $2 AND job_id = $3
       ORDER BY occurred_at ASC, id ASC
       LIMIT $4`,
      [organizationId, projectId, jobId, limit]
    );

    const events = rows.map(
      (row) =>
        new JobTimelineEvent({
          id: String(row.id),
          organizationId: String(row.organization_id),
          projectId: String(row.project_id),
          jobId: String(row.job_id),
          attemptId: row.attempt_id == null ? null : String(row.attempt_id),
          eventType: row.event_type,
          occurredAt: new Date(row.occurred_at),
          attrs: asRecord(row.attrs),
          requestId: row.request_id,
          traceId: row.trace_id,
          createdAt: new Date(row.created_at),
        })
    );

    const truncated = totalCount > limit;
    return {
      events,
      totalCount,
      truncated,
      overflowRef: truncated ? `overflow_${jobId}` : null,
    };
  }
}

export class PgLogRefRepository implements LogRefRepository {
  constructor(private readonly pool: Pool) {}

  async put(ref: LogObjectRef): Promise<void> {
    await this.pool.query(
      `INSERT INTO metrics.log_object_refs (
         id, organization_id, project_id, job_id, attempt_id, blob_key,
         content_type, byte_size, content_sha256, compression,
         retention_expires_at, created_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (blob_key) DO UPDATE SET
         content_type = EXCLUDED.content_type,
         byte_size = EXCLUDED.byte_size,
         content_sha256 = EXCLUDED.content_sha256,
         compression = EXCLUDED.compression,
         retention_expires_at = EXCLUDED.retention_expires_at`,
      [
        ref.id,
        ref.organizationId,
        ref.projectId,
        ref.jobId,
        ref.attemptId,
        ref.blobKey,
        ref.contentType,
        ref.byteSize,
        ref.contentSha256,
        ref.compression,
        ref.retentionExpiresAt,
        ref.createdAt,
      ]
    );
  }

  async listByJob(
    organizationId: string,
    projectId: string,
    jobId: string
  ): Promise<LogObjectRef[]> {
    const { rows } = await this.pool.query<{
      id: string;
      organization_id: string;
      project_id: string;
      job_id: string;
      attempt_id: string | null;
      blob_key: string;
      content_type: string;
      byte_size: string;
      content_sha256: string | null;
      compression: string | null;
      retention_expires_at: Date | null;
      created_at: Date;
    }>(
      `SELECT id, organization_id, project_id, job_id, attempt_id, blob_key,
              content_type, byte_size, content_sha256, compression,
              retention_expires_at, created_at
       FROM metrics.log_object_refs
       WHERE organization_id = $1 AND project_id = $2 AND job_id = $3
       ORDER BY created_at DESC`,
      [organizationId, projectId, jobId]
    );

    return rows.map(
      (row) =>
        new LogObjectRef({
          id: String(row.id),
          organizationId: String(row.organization_id),
          projectId: String(row.project_id),
          jobId: String(row.job_id),
          attemptId: row.attempt_id == null ? null : String(row.attempt_id),
          blobKey: row.blob_key,
          contentType: row.content_type,
          byteSize: Number(row.byte_size),
          contentSha256: row.content_sha256,
          compression: row.compression,
          retentionExpiresAt: row.retention_expires_at
            ? new Date(row.retention_expires_at)
            : null,
          createdAt: new Date(row.created_at),
        })
    );
  }
}

export class PgRollupRepository implements RollupRepository {
  constructor(private readonly pool: Pool) {}

  async upsertRollup(rollup: UsageRollup): Promise<void> {
    if (rollup.grain === 'hour') {
      await this.pool.query(
        `INSERT INTO metrics.usage_rollups_hourly (
           organization_id, project_id, hour_start, dimension, quantity
         ) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (organization_id, project_id, hour_start, dimension)
         DO UPDATE SET quantity = EXCLUDED.quantity`,
        [
          rollup.organizationId,
          rollup.projectId,
          rollup.windowStart,
          rollup.dimension,
          rollup.quantity,
        ]
      );
      return;
    }

    await this.pool.query(
      `INSERT INTO metrics.usage_rollups_daily (
         organization_id, project_id, day_start, dimension, quantity
       ) VALUES ($1, $2, ($3::timestamptz AT TIME ZONE 'UTC')::date, $4, $5)
       ON CONFLICT (organization_id, project_id, day_start, dimension)
       DO UPDATE SET quantity = EXCLUDED.quantity`,
      [
        rollup.organizationId,
        rollup.projectId,
        rollup.windowStart,
        rollup.dimension,
        rollup.quantity,
      ]
    );
  }

  async listUncompactedWindows(
    grain: 'hour' | 'day',
    asOf: Date
  ): Promise<Array<{ organizationId: string; projectId: string; windowStart: Date }>> {
    if (grain === 'hour') {
      const { rows } = await this.pool.query<{
        organization_id: string;
        project_id: string;
        window_start: Date;
      }>(
        `SELECT DISTINCT c.organization_id, c.project_id, c.period_start AS window_start
         FROM metrics.usage_counters c
         WHERE c.period_grain = 'hour'
           AND c.period_start < $1
           AND NOT EXISTS (
             SELECT 1
             FROM metrics.usage_rollups_hourly r
             WHERE r.organization_id = c.organization_id
               AND r.project_id = c.project_id
               AND r.hour_start = c.period_start
           )
         ORDER BY window_start ASC
         LIMIT 100`,
        [asOf]
      );
      return rows.map((r) => ({
        organizationId: String(r.organization_id),
        projectId: String(r.project_id),
        windowStart: new Date(r.window_start),
      }));
    }

    const { rows } = await this.pool.query<{
      organization_id: string;
      project_id: string;
      window_start: Date;
    }>(
      `SELECT DISTINCT c.organization_id, c.project_id, c.period_start AS window_start
       FROM metrics.usage_counters c
       WHERE c.period_grain = 'day'
         AND c.period_start < $1
         AND NOT EXISTS (
           SELECT 1
           FROM metrics.usage_rollups_daily r
           WHERE r.organization_id = c.organization_id
             AND r.project_id = c.project_id
             AND r.day_start = (c.period_start AT TIME ZONE 'UTC')::date
         )
       ORDER BY window_start ASC
       LIMIT 100`,
      [asOf]
    );
    return rows.map((r) => ({
      organizationId: String(r.organization_id),
      projectId: String(r.project_id),
      windowStart: new Date(r.window_start),
    }));
  }
}

export class PgExportRepository implements ExportRepository {
  constructor(private readonly pool: Pool) {}

  private mapRow(row: {
    id: string;
    organization_id: string;
    project_id: string | null;
    period_start: Date;
    period_end: Date;
    granularity: 'hour' | 'day';
    group_by: string | null;
    status: MetricsExportStatus;
    blob_key: string | null;
    download_url: string | null;
    error_message: string | null;
    created_at: Date;
    completed_at: Date | null;
    expires_at: Date | null;
  }): MetricsExportJob {
    return new MetricsExportJob({
      id: String(row.id),
      organizationId: String(row.organization_id),
      projectId: row.project_id == null ? null : String(row.project_id),
      periodStart: new Date(row.period_start),
      periodEnd: new Date(row.period_end),
      granularity: row.granularity,
      groupBy: row.group_by,
      status: row.status,
      blobKey: row.blob_key,
      downloadUrl: row.download_url,
      errorMessage: row.error_message,
      createdAt: new Date(row.created_at),
      completedAt: row.completed_at ? new Date(row.completed_at) : null,
      expiresAt: row.expires_at ? new Date(row.expires_at) : null,
    });
  }

  async findById(organizationId: string, id: string): Promise<MetricsExportJob | null> {
    const { rows } = await this.pool.query({
      text: `SELECT id, organization_id, project_id, period_start, period_end, granularity,
                    group_by, status, blob_key, download_url, error_message,
                    created_at, completed_at, expires_at
             FROM metrics.metrics_exports
             WHERE organization_id = $1 AND id = $2`,
      values: [organizationId, id],
    });
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]!);
  }

  async listByOrg(organizationId: string, limit = 20): Promise<MetricsExportJob[]> {
    const { rows } = await this.pool.query({
      text: `SELECT id, organization_id, project_id, period_start, period_end, granularity,
                    group_by, status, blob_key, download_url, error_message,
                    created_at, completed_at, expires_at
             FROM metrics.metrics_exports
             WHERE organization_id = $1
             ORDER BY created_at DESC, id DESC
             LIMIT $2`,
      values: [organizationId, limit],
    });
    return rows.map((row) => this.mapRow(row));
  }

  async listPending(limit = 20): Promise<MetricsExportJob[]> {
    const { rows } = await this.pool.query({
      text: `SELECT id, organization_id, project_id, period_start, period_end, granularity,
                    group_by, status, blob_key, download_url, error_message,
                    created_at, completed_at, expires_at
             FROM metrics.metrics_exports
             WHERE status = 'pending'
             ORDER BY created_at ASC, id ASC
             LIMIT $1`,
      values: [limit],
    });
    return rows.map((row) => this.mapRow(row));
  }

  async save(exportJob: MetricsExportJob): Promise<void> {
    await this.pool.query(
      `INSERT INTO metrics.metrics_exports (
         id, organization_id, project_id, period_start, period_end, granularity,
         group_by, status, blob_key, download_url, error_message,
         created_at, completed_at, expires_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (id) DO UPDATE SET
         status = EXCLUDED.status,
         blob_key = EXCLUDED.blob_key,
         download_url = EXCLUDED.download_url,
         error_message = EXCLUDED.error_message,
         completed_at = EXCLUDED.completed_at,
         expires_at = EXCLUDED.expires_at`,
      [
        exportJob.id,
        exportJob.organizationId,
        exportJob.projectId,
        exportJob.periodStart,
        exportJob.periodEnd,
        exportJob.granularity,
        exportJob.groupBy,
        exportJob.status,
        exportJob.blobKey,
        exportJob.downloadUrl,
        exportJob.errorMessage,
        exportJob.createdAt,
        exportJob.completedAt,
        exportJob.expiresAt,
      ]
    );
  }
}
