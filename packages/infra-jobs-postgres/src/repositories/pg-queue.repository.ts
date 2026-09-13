/**
 * @joborc/infra-jobs-postgres — Postgres Queue Repository
 */
import type { Pool } from 'pg';
import {
  QueueRepository,
  TenantRef,
  NewQueueRecord,
  QueueRecord,
  QueuePatch,
  UnitOfWork,
} from '@joborc/application-jobs';
import { codedError, isUniqueViolation, query, resolveQueryClient } from './pg-client.js';
import { QueueRow, mapQueueRow } from './pg-mappers.js';

export class PgQueueRepository implements QueueRepository {
  constructor(private readonly pool: Pool) { }

  async insert(queue: NewQueueRecord, uow?: UnitOfWork): Promise<QueueRecord> {
    const client = resolveQueryClient(this.pool, uow);
    try {
      const result = await query<QueueRow>(
        client,
        `
          INSERT INTO jobs.queues (
            id, organization_id, project_id, name, description,
            concurrency_limit, default_priority, visibility_timeout_seconds,
            rate_limit_per_second, is_paused, created_at, updated_at, deleted_at
          ) VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8,
            $9, $10, $11, $12, $13
          )
          RETURNING *
        `,
        [
          queue.id,
          queue.organizationId,
          queue.projectId,
          queue.name,
          queue.description ?? null,
          queue.concurrencyLimit,
          queue.defaultPriority,
          queue.visibilityTimeoutSeconds,
          queue.rateLimitPerSecond ?? null,
          queue.isPaused,
          queue.createdAt,
          queue.updatedAt,
          queue.deletedAt ?? null,
        ],
      );
      return mapQueueRow(result.rows[0]!);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw codedError(
          `Queue '${queue.name}' already exists in project '${queue.projectId}'`,
          'JOBORC-CONFLICT-QUEUE_EXISTS',
        );
      }
      throw err;
    }
  }

  async getByName(tenant: TenantRef, name: string): Promise<QueueRecord | null> {
    const result = await query<QueueRow>(
      this.pool,
      `
        SELECT * FROM jobs.queues
        WHERE organization_id = $1
          AND project_id = $2
          AND name = $3
          AND deleted_at IS NULL
      `,
      [tenant.organizationId, tenant.projectId, name],
    );
    if (result.rows.length === 0) {
      return null;
    }
    return mapQueueRow(result.rows[0]!);
  }

  async getById(tenant: TenantRef, id: string): Promise<QueueRecord | null> {
    const result = await query<QueueRow>(
      this.pool,
      `
        SELECT * FROM jobs.queues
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
    return mapQueueRow(result.rows[0]!);
  }

  async list(
    tenant: TenantRef,
    cursor?: string | null,
    limit = 50,
  ): Promise<{ data: QueueRecord[]; nextCursor?: string | null }> {
    const params: unknown[] = [tenant.organizationId, tenant.projectId];
    let cursorCondition = '';
    if (cursor) {
      cursorCondition = `
        AND (created_at, id) < (
          SELECT created_at, id FROM jobs.queues
          WHERE id = $3 AND organization_id = $1 AND project_id = $2
        )
      `;
      params.push(cursor);
    }
    params.push(limit + 1);

    const result = await query<QueueRow>(
      this.pool,
      `
        SELECT * FROM jobs.queues
        WHERE organization_id = $1
          AND project_id = $2
          AND deleted_at IS NULL
          ${cursorCondition}
        ORDER BY created_at DESC, id DESC
        LIMIT $${params.length}
      `,
      params,
    );

    const hasMore = result.rows.length > limit;
    const pageRows = hasMore ? result.rows.slice(0, limit) : result.rows;
    const data = pageRows.map(mapQueueRow);
    const nextCursor =
      hasMore && data.length > 0 ? data[data.length - 1]!.id : null;

    return { data, nextCursor };
  }

  async update(
    tenant: TenantRef,
    name: string,
    patch: QueuePatch,
    uow?: UnitOfWork,
  ): Promise<QueueRecord> {
    const existing = await this.getByName(tenant, name);
    if (!existing) {
      throw codedError(`Queue '${name}' not found`, 'JOBORC-NOT_FOUND-QUEUE');
    }

    const client = resolveQueryClient(this.pool, uow);
    const sets = ['updated_at = now()'];
    const params: unknown[] = [];
    let idx = 1;

    if (patch.description !== undefined) {
      sets.push(`description = $${idx++}`);
      params.push(patch.description);
    }
    if (patch.concurrencyLimit !== undefined) {
      sets.push(`concurrency_limit = $${idx++}`);
      params.push(patch.concurrencyLimit);
    }
    if (patch.defaultPriority !== undefined) {
      sets.push(`default_priority = $${idx++}`);
      params.push(patch.defaultPriority);
    }
    if (patch.visibilityTimeoutSeconds !== undefined) {
      sets.push(`visibility_timeout_seconds = $${idx++}`);
      params.push(patch.visibilityTimeoutSeconds);
    }
    if (patch.rateLimitPerSecond !== undefined) {
      sets.push(`rate_limit_per_second = $${idx++}`);
      params.push(patch.rateLimitPerSecond);
    }
    if (patch.isPaused !== undefined) {
      sets.push(`is_paused = $${idx++}`);
      params.push(patch.isPaused);
    }

    params.push(tenant.organizationId, tenant.projectId, name);

    const result = await query<QueueRow>(
      client,
      `
        UPDATE jobs.queues
        SET ${sets.join(', ')}
        WHERE organization_id = $${idx++}
          AND project_id = $${idx++}
          AND name = $${idx++}
          AND deleted_at IS NULL
        RETURNING *
      `,
      params,
    );

    return mapQueueRow(result.rows[0]!);
  }

  async softDelete(tenant: TenantRef, name: string, uow?: UnitOfWork): Promise<void> {
    const client = resolveQueryClient(this.pool, uow);
    await query(
      client,
      `
        UPDATE jobs.queues
        SET deleted_at = now(), updated_at = now()
        WHERE organization_id = $1
          AND project_id = $2
          AND name = $3
          AND deleted_at IS NULL
      `,
      [tenant.organizationId, tenant.projectId, name],
    );
  }
}
