/**
 * @joborc/infra-jobs-postgres — Postgres Dead Letter Repository
 */
import type { Pool } from 'pg';
import {
  DeadLetterRepository,
  TenantRef,
  NewDeadLetterRecord,
  DeadLetterRecord,
  CursorPage,
  UnitOfWork,
} from '@joborc/application-jobs';
import { query, resolveQueryClient } from './pg-client.js';

interface DeadLetterRow {
  id: string;
  organization_id: string;
  project_id: string;
  job_id: string;
  queue_id: string;
  reason_code: string;
  reason_detail: string | null;
  last_attempt_id: string | null;
  dead_lettered_at: Date;
  redriven_at: Date | null;
  created_at: Date;
}

function mapDeadLetterRow(row: DeadLetterRow): DeadLetterRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    jobId: row.job_id,
    queueId: row.queue_id,
    reasonCode: row.reason_code,
    reasonDetail: row.reason_detail,
    lastAttemptId: row.last_attempt_id,
    deadLetteredAt: new Date(row.dead_lettered_at),
    redrivenAt: row.redriven_at ? new Date(row.redriven_at) : null,
    createdAt: new Date(row.created_at),
  };
}

export class PgDeadLetterRepository implements DeadLetterRepository {
  constructor(private readonly pool: Pool) { }

  async insert(row: NewDeadLetterRecord, uow?: UnitOfWork): Promise<DeadLetterRecord> {
    const client = resolveQueryClient(this.pool, uow);
    const result = await query<DeadLetterRow>(
      client,
      `
        INSERT INTO jobs.dead_letter_jobs (
          id, organization_id, project_id, job_id, queue_id,
          reason_code, reason_detail, last_attempt_id,
          dead_lettered_at, redriven_at, created_at
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8,
          $9, $10, $11
        )
        ON CONFLICT (job_id) DO UPDATE SET
          organization_id = EXCLUDED.organization_id,
          project_id = EXCLUDED.project_id,
          queue_id = EXCLUDED.queue_id,
          reason_code = EXCLUDED.reason_code,
          reason_detail = EXCLUDED.reason_detail,
          last_attempt_id = EXCLUDED.last_attempt_id,
          dead_lettered_at = EXCLUDED.dead_lettered_at,
          redriven_at = EXCLUDED.redriven_at,
          created_at = EXCLUDED.created_at
        RETURNING *
      `,
      [
        row.id,
        row.organizationId,
        row.projectId,
        row.jobId,
        row.queueId,
        row.reasonCode,
        row.reasonDetail ?? null,
        row.lastAttemptId ?? null,
        row.deadLetteredAt,
        row.redrivenAt ?? null,
        row.createdAt,
      ],
    );
    return mapDeadLetterRow(result.rows[0]!);
  }

  async getByJobId(tenant: TenantRef, jobId: string): Promise<DeadLetterRecord | null> {
    const result = await query<DeadLetterRow>(
      this.pool,
      `
        SELECT * FROM jobs.dead_letter_jobs
        WHERE job_id = $1
          AND organization_id = $2
          AND project_id = $3
      `,
      [jobId, tenant.organizationId, tenant.projectId],
    );
    if (result.rows.length === 0) {
      return null;
    }
    return mapDeadLetterRow(result.rows[0]!);
  }

  async list(
    tenant: TenantRef,
    cursor?: { deadLetteredAt: Date; id: string } | null,
    limit = 50,
  ): Promise<CursorPage<DeadLetterRecord>> {
    const conditions = [
      'organization_id = $1',
      'project_id = $2',
      'redriven_at IS NULL',
    ];
    const params: unknown[] = [tenant.organizationId, tenant.projectId];
    let idx = 3;

    if (cursor) {
      conditions.push(
        `(dead_lettered_at < $${idx} OR (dead_lettered_at = $${idx} AND id < $${idx + 1}))`,
      );
      params.push(cursor.deadLetteredAt, cursor.id);
      idx += 2;
    }

    params.push(limit + 1);
    const sql = `
      SELECT * FROM jobs.dead_letter_jobs
      WHERE ${conditions.join(' AND ')}
      ORDER BY dead_lettered_at DESC, id DESC
      LIMIT $${idx}
    `;

    const result = await query<DeadLetterRow>(this.pool, sql, params);
    const hasMore = result.rows.length > limit;
    const pageRows = hasMore ? result.rows.slice(0, limit) : result.rows;
    const data = pageRows.map(mapDeadLetterRow);

    let nextCursor: string | null = null;
    if (hasMore && data.length > 0) {
      const lastItem = data[data.length - 1]!;
      const rawCursor = JSON.stringify({
        c: lastItem.deadLetteredAt.toISOString(),
        i: lastItem.id,
      });
      nextCursor = Buffer.from(rawCursor).toString('base64url');
    }

    return { data, nextCursor };
  }

  async markRedriven(
    tenant: TenantRef,
    jobId: string,
    redrivenAt: Date,
    uow?: UnitOfWork,
  ): Promise<void> {
    const client = resolveQueryClient(this.pool, uow);
    await query(
      client,
      `
        UPDATE jobs.dead_letter_jobs
        SET redriven_at = $4
        WHERE job_id = $1
          AND organization_id = $2
          AND project_id = $3
      `,
      [jobId, tenant.organizationId, tenant.projectId, redrivenAt],
    );
  }
}
