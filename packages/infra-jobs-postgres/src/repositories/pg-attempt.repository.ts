/**
 * @joborc/infra-jobs-postgres — Postgres Attempt Repository
 */
import type { Pool } from 'pg';
import {
  AttemptRepository,
  TenantRef,
  NewAttemptRecord,
  AttemptRecord,
  FinalizeAttemptInput,
  UnitOfWork,
} from '@joborc/application-jobs';
import { codedError, isUniqueViolation, query, resolveQueryClient } from './pg-client.js';

interface AttemptRow {
  id: string;
  organization_id: string;
  project_id: string;
  job_id: string;
  attempt_number: number;
  status: AttemptRecord['status'];
  worker_id: string | null;
  lease_token: string | null;
  error_code: string | null;
  error_message: string | null;
  started_at: Date;
  finished_at: Date | null;
  duration_ms: number | null;
  created_at: Date;
}

function mapAttemptRow(row: AttemptRow): AttemptRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    jobId: row.job_id,
    attemptNumber: row.attempt_number,
    status: row.status,
    workerId: row.worker_id,
    leaseToken: row.lease_token,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    startedAt: new Date(row.started_at),
    finishedAt: row.finished_at ? new Date(row.finished_at) : null,
    durationMs: row.duration_ms,
    createdAt: new Date(row.created_at),
  };
}

export class PgAttemptRepository implements AttemptRepository {
  constructor(private readonly pool: Pool) { }

  async insertRunning(
    attempt: NewAttemptRecord,
    uow?: UnitOfWork,
  ): Promise<AttemptRecord> {
    const client = resolveQueryClient(this.pool, uow);
    try {
      const result = await query<AttemptRow>(
        client,
        `
          INSERT INTO jobs.job_attempts (
            id, organization_id, project_id, job_id, attempt_number, status,
            worker_id, lease_token, error_code, error_message,
            started_at, finished_at, duration_ms, created_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10,
            $11, $12, $13, $14
          )
          RETURNING *
        `,
        [
          attempt.id,
          attempt.organizationId,
          attempt.projectId,
          attempt.jobId,
          attempt.attemptNumber,
          attempt.status,
          attempt.workerId ?? null,
          attempt.leaseToken ?? null,
          attempt.errorCode ?? null,
          attempt.errorMessage ?? null,
          attempt.startedAt,
          attempt.finishedAt ?? null,
          attempt.durationMs ?? null,
          attempt.createdAt,
        ],
      );
      return mapAttemptRow(result.rows[0]!);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw codedError(
          `Attempt #${attempt.attemptNumber} already exists for job '${attempt.jobId}'`,
          'JOBORC-CONFLICT-ATTEMPT_NUMBER',
        );
      }
      throw err;
    }
  }

  async finalize(
    tenant: TenantRef,
    attemptId: string,
    result: FinalizeAttemptInput,
    uow?: UnitOfWork,
  ): Promise<AttemptRecord> {
    const client = resolveQueryClient(this.pool, uow);
    const durationMs =
      result.durationMs ??
      null;

    const updateResult = await query<AttemptRow>(
      client,
      `
        UPDATE jobs.job_attempts
        SET
          status = $4,
          error_code = $5,
          error_message = $6,
          finished_at = $7,
          duration_ms = COALESCE($8, EXTRACT(EPOCH FROM ($7 - started_at)) * 1000)::int
        WHERE id = $1
          AND organization_id = $2
          AND project_id = $3
        RETURNING *
      `,
      [
        attemptId,
        tenant.organizationId,
        tenant.projectId,
        result.status,
        result.errorCode ?? null,
        result.errorMessage ?? null,
        result.finishedAt,
        durationMs,
      ],
    );

    if (updateResult.rows.length === 0) {
      throw codedError(`Attempt '${attemptId}' not found`, 'JOBORC-NOT_FOUND-ATTEMPT');
    }

    return mapAttemptRow(updateResult.rows[0]!);
  }

  async listForJob(tenant: TenantRef, jobId: string): Promise<AttemptRecord[]> {
    const result = await query<AttemptRow>(
      this.pool,
      `
        SELECT * FROM jobs.job_attempts
        WHERE organization_id = $1
          AND project_id = $2
          AND job_id = $3
        ORDER BY attempt_number DESC
      `,
      [tenant.organizationId, tenant.projectId, jobId],
    );
    return result.rows.map(mapAttemptRow);
  }
}
