/**
 * @joborc/infra-schedules-postgres — Postgres Schedule Run Repository
 * Strictly per /docs/04-backend/scheduler/README.md §10, §11 and /docs/03-database/05-schedules-workflows-schema.md §10.3
 */

import { ScheduleRunStatus } from '@joborc/domain-schedules';
import {
  ScheduleRunRepository,
  ScheduleRunRecord,
  ScheduleRunListQuery,
  TryBeginFireResult,
  TenantRef,
  CursorPage,
  UnitOfWork,
} from '@joborc/application-schedules';
import { randomUUID } from 'node:crypto';
import { SqlQueryExecutor } from './pg-schedule.repository.js';

export class PgScheduleRunRepository implements ScheduleRunRepository {
  constructor(private pool: SqlQueryExecutor) { }

  private getExecutor(uow?: UnitOfWork): SqlQueryExecutor {
    if (uow && 'getClient' in uow && typeof (uow as any).getClient === 'function') {
      return (uow as any).getClient();
    }
    return this.pool;
  }

  async tryBeginFire(
    run: Omit<ScheduleRunRecord, 'id' | 'createdAt' | 'updatedAt'>,
    uow?: UnitOfWork
  ): Promise<TryBeginFireResult> {
    const executor = this.getExecutor(uow);
    const id = randomUUID();
    const sql = `
      INSERT INTO schedules.schedule_runs (
        id, organization_id, project_id, schedule_id, fire_bucket,
        nominal_fire_at, status, idempotency_key, fencing_token,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        now(), now()
      )
      ON CONFLICT (schedule_id, fire_bucket) DO NOTHING
      RETURNING *;
    `;

    const params = [
      id,
      run.organizationId,
      run.projectId,
      run.scheduleId,
      run.fireBucket,
      run.nominalFireAt,
      run.status,
      run.idempotencyKey,
      run.fencingToken,
    ];

    const result = await executor.query(sql, params);
    if (result.rows.length > 0) {
      return { status: 'acquired', run: this.mapRow(result.rows[0]) };
    }

    // Already exists — fetch existing
    const existingResult = await executor.query(
      `SELECT * FROM schedules.schedule_runs WHERE schedule_id = $1 AND fire_bucket = $2;`,
      [run.scheduleId, run.fireBucket]
    );

    return { status: 'exists', run: this.mapRow(existingResult.rows[0]) };
  }

  async recordOutcome(
    scheduleId: string,
    fireBucket: string,
    status: ScheduleRunStatus,
    jobId?: string | null,
    errorCode?: string | null,
    errorMessage?: string | null,
    uow?: UnitOfWork
  ): Promise<void> {
    const executor = this.getExecutor(uow);
    const sql = `
      UPDATE schedules.schedule_runs
      SET
        status = $3,
        job_id = COALESCE($4, job_id),
        error_code = COALESCE($5, error_code),
        error_message = COALESCE($6, error_message),
        updated_at = now()
      WHERE schedule_id = $1 AND fire_bucket = $2;
    `;
    await executor.query(sql, [
      scheduleId,
      fireBucket,
      status,
      jobId ?? null,
      errorCode ?? null,
      errorMessage ?? null,
    ]);
  }

  async listBySchedule(
    tenant: TenantRef,
    scheduleId: string,
    query: ScheduleRunListQuery
  ): Promise<CursorPage<ScheduleRunRecord>> {
    const limit = query.limit ?? 50;
    const sql = `
      SELECT * FROM schedules.schedule_runs
      WHERE organization_id = $1 AND project_id = $2 AND schedule_id = $3
      ORDER BY created_at DESC
      LIMIT $4;
    `;
    const result = await this.pool.query(sql, [
      tenant.organizationId,
      tenant.projectId,
      scheduleId,
      limit + 1,
    ]);

    const rows = result.rows;
    const hasMore = rows.length > limit;
    const items = (hasMore ? rows.slice(0, limit) : rows).map((r) => this.mapRow(r));
    const nextCursor = hasMore && items.length > 0 ? items[items.length - 1]!.id : null;

    return { items, nextCursor };
  }

  async getLastRun(scheduleId: string): Promise<ScheduleRunRecord | null> {
    const sql = `
      SELECT * FROM schedules.schedule_runs
      WHERE schedule_id = $1
      ORDER BY created_at DESC
      LIMIT 1;
    `;
    const result = await this.pool.query(sql, [scheduleId]);
    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  private mapRow(row: any): ScheduleRunRecord {
    return {
      id: row.id,
      organizationId: row.organization_id,
      projectId: row.project_id,
      scheduleId: row.schedule_id,
      fireBucket: row.fire_bucket,
      nominalFireAt: new Date(row.nominal_fire_at),
      status: row.status,
      jobId: row.job_id,
      idempotencyKey: row.idempotency_key,
      fencingToken: Number(row.fencing_token),
      errorCode: row.error_code,
      errorMessage: row.error_message,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
