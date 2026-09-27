import type { Pool } from 'pg';
import type {
  AuditEventRecord,
  AuditListFilters,
  AuditListResult,
  AuditRepositoryPort,
} from '@joborc/application-platform';

function encodeCursor(occurredAt: Date, id: string): string {
  return Buffer.from(`${occurredAt.toISOString()}|${id}`, 'utf8').toString('base64url');
}

function decodeCursor(cursor: string): { occurredAt: Date; id: string } | null {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const sep = raw.indexOf('|');
    if (sep <= 0) return null;
    const occurredAt = new Date(raw.slice(0, sep));
    const id = raw.slice(sep + 1);
    if (Number.isNaN(occurredAt.getTime()) || !id) return null;
    return { occurredAt, id };
  } catch {
    return null;
  }
}

function mapRow(row: Record<string, unknown>): AuditEventRecord {
  return {
    id: String(row.id),
    eventType: String(row.event_type),
    occurredAt: new Date(String(row.occurred_at)),
    organizationId: String(row.organization_id),
    projectId: row.project_id != null ? String(row.project_id) : null,
    actorType: String(row.actor_type),
    actorId: String(row.actor_id),
    action: String(row.action),
    resourceType: row.resource_type != null ? String(row.resource_type) : null,
    resourceId: row.resource_id != null ? String(row.resource_id) : null,
    result: String(row.result ?? 'success'),
    requestId: row.request_id != null ? String(row.request_id) : null,
    correlationId: row.correlation_id != null ? String(row.correlation_id) : null,
    metadata:
      row.metadata && typeof row.metadata === 'object'
        ? (row.metadata as Record<string, unknown>)
        : {},
  };
}

export class PgAuditRepository implements AuditRepositoryPort {
  constructor(private readonly pool: Pool) {}

  async record(entry: AuditEventRecord): Promise<void> {
    await this.pool.query(
      `
      INSERT INTO audit.audit_events (
        id, event_type, occurred_at, organization_id, project_id,
        actor_type, actor_id, action, resource_type, resource_id,
        result, request_id, correlation_id, metadata
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14::jsonb
      )
      ON CONFLICT (id) DO NOTHING
      `,
      [
        entry.id,
        entry.eventType,
        entry.occurredAt,
        entry.organizationId,
        entry.projectId ?? null,
        entry.actorType,
        entry.actorId,
        entry.action,
        entry.resourceType ?? null,
        entry.resourceId ?? null,
        entry.result ?? 'success',
        entry.requestId ?? null,
        entry.correlationId ?? null,
        JSON.stringify(entry.metadata ?? {}),
      ],
    );
  }

  async list(organizationId: string, filters: AuditListFilters): Promise<AuditListResult> {
    const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
    const params: unknown[] = [organizationId];
    const clauses = ['organization_id = $1'];
    let paramIdx = 2;

    if (filters.action) {
      clauses.push(`action = $${paramIdx++}`);
      params.push(filters.action);
    }
    if (filters.actorId) {
      clauses.push(`actor_id = $${paramIdx++}`);
      params.push(filters.actorId);
    }
    if (filters.resourceType) {
      clauses.push(`resource_type = $${paramIdx++}`);
      params.push(filters.resourceType);
    }
    if (filters.resourceId) {
      clauses.push(`resource_id = $${paramIdx++}`);
      params.push(filters.resourceId);
    }
    if (filters.projectId) {
      clauses.push(`project_id = $${paramIdx++}`);
      params.push(filters.projectId);
    }
    if (filters.from) {
      clauses.push(`occurred_at >= $${paramIdx++}`);
      params.push(filters.from);
    }
    if (filters.to) {
      clauses.push(`occurred_at <= $${paramIdx++}`);
      params.push(filters.to);
    }
    if (filters.cursor) {
      const decoded = decodeCursor(filters.cursor);
      if (decoded) {
        clauses.push(
          `(occurred_at, id) < ($${paramIdx}::timestamptz, $${paramIdx + 1}::uuid)`,
        );
        params.push(decoded.occurredAt, decoded.id);
        paramIdx += 2;
      }
    }

    params.push(limit + 1);
    const sql = `
      SELECT id, event_type, occurred_at, organization_id, project_id,
             actor_type, actor_id, action, resource_type, resource_id,
             result, request_id, correlation_id, metadata
      FROM audit.audit_events
      WHERE ${clauses.join(' AND ')}
      ORDER BY occurred_at DESC, id DESC
      LIMIT $${paramIdx}
    `;

    const { rows } = await this.pool.query(sql, params);
    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const events = pageRows.map((row) => mapRow(row as Record<string, unknown>));
    const last = events[events.length - 1];
    return {
      events,
      nextCursor: hasMore && last ? encodeCursor(last.occurredAt, last.id) : null,
    };
  }

  async deleteOlderThan(before: Date, limit: number): Promise<number> {
    const batch = Math.min(Math.max(limit, 1), 5000);
    const result = await this.pool.query(
      `
      DELETE FROM audit.audit_events
      WHERE id IN (
        SELECT id FROM audit.audit_events
        WHERE occurred_at < $1
        ORDER BY occurred_at ASC
        LIMIT $2
      )
      `,
      [before, batch],
    );
    return result.rowCount ?? 0;
  }
}
