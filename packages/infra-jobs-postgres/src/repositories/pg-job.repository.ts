/**
 * @joborc/infra-jobs-postgres — Postgres Job Repository
 */
import type { Pool } from 'pg';
import {
  JobRepository,
  TenantRef,
  NewJobRecord,
  JobRecord,
  JobPatch,
  JobListQuery,
  CursorPage,
  UnitOfWork,
} from '@joborc/application-jobs';
import { codedError, query, resolveQueryClient } from './pg-client.js';
import { JobRow, mapJobRow } from './pg-mappers.js';

export class PgJobRepository implements JobRepository {
  constructor(private readonly pool: Pool) { }

  async insert(job: NewJobRecord, uow?: UnitOfWork): Promise<JobRecord> {
    const client = resolveQueryClient(this.pool, uow);
    const result = await query<JobRow>(
      client,
      `
        INSERT INTO jobs.jobs (
          id, organization_id, project_id, queue_id, job_type, status, priority,
          run_at, version, attempt_count, max_attempts, idempotency_key,
          payload_storage, payload_inline, payload_ref, payload_sha256, payload_bytes,
          timeout_seconds, locked_by_worker_id, lock_fenced_at, last_error_code,
          last_error_message, scheduled_job_id, traceparent,
          created_at, updated_at, started_at, finished_at, deleted_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16, $17,
          $18, $19, $20, $21,
          $22, $23, $24,
          $25, $26, $27, $28, $29
        )
        RETURNING *
      `,
      [
        job.id,
        job.organizationId,
        job.projectId,
        job.queueId,
        job.jobType,
        job.status,
        job.priority,
        job.runAt,
        job.version,
        job.attemptCount,
        job.maxAttempts,
        job.idempotencyKey ?? null,
        job.payloadStorage,
        job.payloadInline ?? null,
        job.payloadRef ?? null,
        job.payloadSha256 ?? null,
        job.payloadBytes,
        job.timeoutSeconds ?? null,
        job.lockedByWorkerId ?? null,
        job.lockFencedAt ?? null,
        job.lastErrorCode ?? null,
        job.lastErrorMessage ?? null,
        job.scheduledJobId ?? null,
        job.traceparent ?? null,
        job.createdAt,
        job.updatedAt,
        job.startedAt ?? null,
        job.finishedAt ?? null,
        job.deletedAt ?? null,
      ],
    );
    return mapJobRow(result.rows[0]!);
  }

  async get(tenant: TenantRef, id: string): Promise<JobRecord | null> {
    const result = await query<JobRow>(
      this.pool,
      `
        SELECT * FROM jobs.jobs
        WHERE id = $1
          AND organization_id = $2
          AND project_id = $3
          AND deleted_at IS NULL
      `,
      [id, tenant.organizationId, tenant.projectId],
    );
    if (result.rows.length === 0) {
      return null;
    }
    return mapJobRow(result.rows[0]!);
  }

  async list(tenant: TenantRef, queryParams: JobListQuery): Promise<CursorPage<JobRecord>> {
    const limit = queryParams.limit ?? 50;
    const conditions = [
      'organization_id = $1',
      'project_id = $2',
      'deleted_at IS NULL',
    ];
    const params: unknown[] = [tenant.organizationId, tenant.projectId];
    let idx = 3;

    if (queryParams.status) {
      conditions.push(`status = $${idx++}`);
      params.push(queryParams.status);
    }
    if (queryParams.queueId) {
      conditions.push(`queue_id = $${idx++}`);
      params.push(queryParams.queueId);
    }
    if (queryParams.jobType) {
      conditions.push(`job_type = $${idx++}`);
      params.push(queryParams.jobType);
    }
    if (queryParams.cursor) {
      conditions.push(
        `(created_at < $${idx} OR (created_at = $${idx} AND id < $${idx + 1}))`,
      );
      params.push(queryParams.cursor.createdAt, queryParams.cursor.id);
      idx += 2;
    }

    params.push(limit + 1);
    const sql = `
      SELECT * FROM jobs.jobs
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC, id DESC
      LIMIT $${idx}
    `;

    const result = await query<JobRow>(this.pool, sql, params);
    const hasMore = result.rows.length > limit;
    const pageRows = hasMore ? result.rows.slice(0, limit) : result.rows;
    const data = pageRows.map(mapJobRow);

    let nextCursor: string | null = null;
    if (hasMore && data.length > 0) {
      const lastItem = data[data.length - 1]!;
      const rawCursor = JSON.stringify({
        c: lastItem.createdAt.toISOString(),
        i: lastItem.id,
      });
      nextCursor = Buffer.from(rawCursor).toString('base64url');
    }

    return { data, nextCursor };
  }

  async casUpdate(
    tenant: TenantRef,
    id: string,
    expectedVersion: number,
    patch: JobPatch,
    uow?: UnitOfWork,
  ): Promise<JobRecord> {
    const existing = await this.get(tenant, id);
    if (!existing) {
      throw codedError(`Job '${id}' not found`, 'JOBORC-NOT_FOUND-JOB');
    }

    const client = resolveQueryClient(this.pool, uow);
    const sets = ['version = version + 1', 'updated_at = now()'];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (patch.status !== undefined) {
      sets.push(`status = $${paramIdx++}`);
      params.push(patch.status);
    }
    if (patch.runAt !== undefined) {
      sets.push(`run_at = $${paramIdx++}`);
      params.push(patch.runAt);
    }
    if (patch.attemptCount !== undefined) {
      sets.push(`attempt_count = $${paramIdx++}`);
      params.push(patch.attemptCount);
    }
    if (patch.maxAttempts !== undefined) {
      sets.push(`max_attempts = $${paramIdx++}`);
      params.push(patch.maxAttempts);
    }
    if (patch.lockedByWorkerId !== undefined) {
      sets.push(`locked_by_worker_id = $${paramIdx++}`);
      params.push(patch.lockedByWorkerId);
    }
    if (patch.lockFencedAt !== undefined) {
      sets.push(`lock_fenced_at = $${paramIdx++}`);
      params.push(patch.lockFencedAt);
    }
    if (patch.lastErrorCode !== undefined) {
      sets.push(`last_error_code = $${paramIdx++}`);
      params.push(patch.lastErrorCode);
    }
    if (patch.lastErrorMessage !== undefined) {
      sets.push(`last_error_message = $${paramIdx++}`);
      params.push(patch.lastErrorMessage);
    }
    if (patch.startedAt !== undefined) {
      sets.push(`started_at = $${paramIdx++}`);
      params.push(patch.startedAt);
    }
    if (patch.finishedAt !== undefined) {
      sets.push(`finished_at = $${paramIdx++}`);
      params.push(patch.finishedAt);
    }
    if (patch.deletedAt !== undefined) {
      sets.push(`deleted_at = $${paramIdx++}`);
      params.push(patch.deletedAt);
    }

    params.push(id, tenant.organizationId, tenant.projectId, expectedVersion);

    const result = await query<JobRow>(
      client,
      `
        UPDATE jobs.jobs
        SET ${sets.join(', ')}
        WHERE id = $${paramIdx++}
          AND organization_id = $${paramIdx++}
          AND project_id = $${paramIdx++}
          AND version = $${paramIdx++}
          AND deleted_at IS NULL
        RETURNING *
      `,
      params,
    );

    if (result.rowCount === 0) {
      throw codedError(
        `Optimistic concurrency conflict on job '${id}'. Expected version ${expectedVersion}`,
        'JOBORC-CONFLICT-VERSION',
      );
    }

    return mapJobRow(result.rows[0]!);
  }

  async listRunnableForReconcile(batch = 100): Promise<JobRecord[]> {
    const result = await query<JobRow>(
      this.pool,
      `
        SELECT * FROM jobs.jobs
        WHERE status IN ('queued', 'retrying')
          AND run_at <= now()
          AND deleted_at IS NULL
        ORDER BY priority DESC, created_at ASC
        LIMIT $1
      `,
      [batch],
    );
    return result.rows.map(mapJobRow);
  }

  async listStalledForReconcile(batch = 100, olderThan: Date): Promise<JobRecord[]> {
    const result = await query<JobRow>(
      this.pool,
      `
        SELECT * FROM jobs.jobs
        WHERE status = 'running'
          AND lock_fenced_at IS NOT NULL
          AND lock_fenced_at < $1
          AND deleted_at IS NULL
        ORDER BY lock_fenced_at ASC
        LIMIT $2
      `,
      [olderThan, batch],
    );
    return result.rows.map(mapJobRow);
  }
}
