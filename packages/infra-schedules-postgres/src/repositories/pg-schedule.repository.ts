/**
 * @joborc/infra-schedules-postgres — Postgres Schedule Repository
 * Strictly per /docs/04-backend/scheduler/README.md §10, §11 and /docs/03-database/05-schedules-workflows-schema.md §10.2
 */

import {
  ScheduleRepository,
  TenantRef,
  NewScheduleRecord,
  ScheduleRecord,
  SchedulePatch,
  AdvanceSchedulePatch,
  ScheduleListQuery,
  CursorPage,
  UnitOfWork,
} from '@joborc/application-schedules';

export interface SqlQueryExecutor {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[]; rowCount?: number }>;
}

export class PgScheduleRepository implements ScheduleRepository {
  constructor(private pool: SqlQueryExecutor) { }

  private getExecutor(uow?: UnitOfWork): SqlQueryExecutor {
    if (uow && 'getClient' in uow && typeof (uow as any).getClient === 'function') {
      return (uow as any).getClient();
    }
    return this.pool;
  }

  async insert(schedule: NewScheduleRecord, uow?: UnitOfWork): Promise<ScheduleRecord> {
    const executor = this.getExecutor(uow);
    const sql = `
      INSERT INTO schedules.schedules (
        id, organization_id, project_id, name, description, kind,
        cron_expression, timezone, run_at, queue_name, job_type,
        payload_inline, priority, catch_up_policy, max_catch_up,
        overlap_policy, next_run_at, catch_up_cursor_at, status,
        created_by_actor_id, created_at, updated_at, metadata
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        $12, $13, $14, $15,
        $16, $17, $18, $19,
        $20, $21, $22, $23
      )
      RETURNING *;
    `;

    const params = [
      schedule.id,
      schedule.organizationId,
      schedule.projectId,
      schedule.name,
      schedule.description ?? null,
      schedule.kind,
      schedule.cronExpression ?? null,
      schedule.timezone,
      schedule.runAt ?? null,
      schedule.queueName ?? null,
      schedule.jobType,
      schedule.payloadInline ? JSON.stringify(schedule.payloadInline) : null,
      schedule.priority,
      schedule.catchUpPolicy,
      schedule.maxCatchUp,
      schedule.overlapPolicy,
      schedule.nextRunAt ?? null,
      schedule.catchUpCursorAt,
      schedule.status,
      schedule.createdByActorId ?? null,
      schedule.createdAt,
      schedule.updatedAt,
      JSON.stringify(schedule.metadata ?? {}),
    ];

    const result = await executor.query(sql, params);
    return this.mapRow(result.rows[0]);
  }

  async get(tenant: TenantRef, id: string): Promise<ScheduleRecord | null> {
    const sql = `
      SELECT * FROM schedules.schedules
      WHERE id = $1 AND organization_id = $2 AND project_id = $3 AND deleted_at IS NULL;
    `;
    const result = await this.pool.query(sql, [id, tenant.organizationId, tenant.projectId]);
    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  async getByName(tenant: TenantRef, name: string): Promise<ScheduleRecord | null> {
    const sql = `
      SELECT * FROM schedules.schedules
      WHERE name = $1 AND organization_id = $2 AND project_id = $3 AND deleted_at IS NULL;
    `;
    const result = await this.pool.query(sql, [name, tenant.organizationId, tenant.projectId]);
    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  async list(tenant: TenantRef, query: ScheduleListQuery): Promise<CursorPage<ScheduleRecord>> {
    const conditions = ['organization_id = $1', 'project_id = $2', 'deleted_at IS NULL'];
    const params: unknown[] = [tenant.organizationId, tenant.projectId];
    let paramIdx = 3;

    if (query.status) {
      conditions.push(`status = $${paramIdx++}`);
      params.push(query.status);
    }
    if (query.kind) {
      conditions.push(`kind = $${paramIdx++}`);
      params.push(query.kind);
    }

    const limit = query.limit ?? 50;
    params.push(limit + 1);

    const sql = `
      SELECT * FROM schedules.schedules
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
      LIMIT $${paramIdx};
    `;

    const result = await this.pool.query(sql, params);
    const rows = result.rows;
    const hasMore = rows.length > limit;
    const items = (hasMore ? rows.slice(0, limit) : rows).map((r) => this.mapRow(r));
    const nextCursor = hasMore && items.length > 0 ? items[items.length - 1]!.id : null;

    return { items, nextCursor };
  }

  async listDue(now: Date, limit: number): Promise<ScheduleRecord[]> {
    const sql = `
      SELECT * FROM schedules.schedules
      WHERE status = 'active' AND deleted_at IS NULL AND next_run_at <= $1
      ORDER BY next_run_at ASC
      LIMIT $2;
    `;
    const result = await this.pool.query(sql, [now, limit]);
    return result.rows.map((r) => this.mapRow(r));
  }

  async update(
    tenant: TenantRef,
    id: string,
    patch: SchedulePatch,
    uow?: UnitOfWork
  ): Promise<ScheduleRecord | null> {
    const executor = this.getExecutor(uow);
    const updates: string[] = [];
    const params: unknown[] = [id, tenant.organizationId, tenant.projectId];
    let idx = 4;

    if (patch.name !== undefined) {
      updates.push(`name = $${idx++}`);
      params.push(patch.name);
    }
    if (patch.description !== undefined) {
      updates.push(`description = $${idx++}`);
      params.push(patch.description);
    }
    if (patch.cronExpression !== undefined) {
      updates.push(`cron_expression = $${idx++}`);
      params.push(patch.cronExpression);
    }
    if (patch.timezone !== undefined) {
      updates.push(`timezone = $${idx++}`);
      params.push(patch.timezone);
    }
    if (patch.runAt !== undefined) {
      updates.push(`run_at = $${idx++}`);
      params.push(patch.runAt);
    }
    if (patch.queueName !== undefined) {
      updates.push(`queue_name = $${idx++}`);
      params.push(patch.queueName);
    }
    if (patch.jobType !== undefined) {
      updates.push(`job_type = $${idx++}`);
      params.push(patch.jobType);
    }
    if (patch.payloadInline !== undefined) {
      updates.push(`payload_inline = $${idx++}`);
      params.push(patch.payloadInline ? JSON.stringify(patch.payloadInline) : null);
    }
    if (patch.priority !== undefined) {
      updates.push(`priority = $${idx++}`);
      params.push(patch.priority);
    }
    if (patch.catchUpPolicy !== undefined) {
      updates.push(`catch_up_policy = $${idx++}`);
      params.push(patch.catchUpPolicy);
    }
    if (patch.maxCatchUp !== undefined) {
      updates.push(`max_catch_up = $${idx++}`);
      params.push(patch.maxCatchUp);
    }
    if (patch.overlapPolicy !== undefined) {
      updates.push(`overlap_policy = $${idx++}`);
      params.push(patch.overlapPolicy);
    }
    if (patch.nextRunAt !== undefined) {
      updates.push(`next_run_at = $${idx++}`);
      params.push(patch.nextRunAt);
    }
    if (patch.catchUpCursorAt !== undefined) {
      updates.push(`catch_up_cursor_at = $${idx++}`);
      params.push(patch.catchUpCursorAt);
    }
    if (patch.status !== undefined) {
      updates.push(`status = $${idx++}`);
      params.push(patch.status);
    }
    if (patch.pausedAt !== undefined) {
      updates.push(`paused_at = $${idx++}`);
      params.push(patch.pausedAt);
    }
    if (patch.deletedAt !== undefined) {
      updates.push(`deleted_at = $${idx++}`);
      params.push(patch.deletedAt);
    }

    updates.push(`updated_at = $${idx++}`);
    params.push(patch.updatedAt ?? new Date());

    const sql = `
      UPDATE schedules.schedules
      SET ${updates.join(', ')}
      WHERE id = $1 AND organization_id = $2 AND project_id = $3 AND deleted_at IS NULL
      RETURNING *;
    `;

    const result = await executor.query(sql, params);
    if (result.rows.length === 0) return null;
    return this.mapRow(result.rows[0]);
  }

  async advance(id: string, patch: AdvanceSchedulePatch, uow?: UnitOfWork): Promise<void> {
    const executor = this.getExecutor(uow);
    const sql = `
      UPDATE schedules.schedules
      SET
        next_run_at = $2,
        catch_up_cursor_at = $3,
        last_fire_at = COALESCE($4, last_fire_at),
        last_job_id = COALESCE($5, last_job_id),
        status = COALESCE($6, status),
        updated_at = now()
      WHERE id = $1;
    `;
    await executor.query(sql, [
      id,
      patch.nextRunAt,
      patch.catchUpCursorAt,
      patch.lastFireAt ?? null,
      patch.lastJobId ?? null,
      patch.status ?? null,
    ]);
  }

  private mapRow(row: any): ScheduleRecord {
    return {
      id: row.id,
      organizationId: row.organization_id,
      projectId: row.project_id,
      name: row.name,
      description: row.description,
      kind: row.kind,
      cronExpression: row.cron_expression,
      timezone: row.timezone,
      runAt: row.run_at ? new Date(row.run_at) : null,
      queueName: row.queue_name,
      jobType: row.job_type,
      payloadInline: typeof row.payload_inline === 'string' ? JSON.parse(row.payload_inline) : row.payload_inline,
      priority: row.priority,
      catchUpPolicy: row.catch_up_policy,
      maxCatchUp: row.max_catch_up,
      overlapPolicy: row.overlap_policy,
      nextRunAt: row.next_run_at ? new Date(row.next_run_at) : null,
      catchUpCursorAt: new Date(row.catch_up_cursor_at),
      lastFireAt: row.last_fire_at ? new Date(row.last_fire_at) : null,
      lastJobId: row.last_job_id,
      status: row.status,
      pausedAt: row.paused_at ? new Date(row.paused_at) : null,
      createdByActorId: row.created_by_actor_id,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      deletedAt: row.deleted_at ? new Date(row.deleted_at) : null,
      metadata: typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata ?? {},
    };
  }
}
