/**
 * @joborc/infra-jobs-postgres — Postgres Idempotency Repository
 */
import type { Pool } from 'pg';
import {
  IdempotencyRepository,
  TenantRef,
  NewIdempotencyRecord,
  IdempotencyRecord,
  IdempotencyResult,
  UnitOfWork,
} from '@joborc/application-jobs';
import { isUniqueViolation, query, resolveQueryClient } from './pg-client.js';

interface IdempotencyRow {
  id: string;
  organization_id: string;
  project_id: string;
  key: string;
  job_id: string;
  request_hash: string | null;
  created_at: Date;
  expires_at: Date;
}

function mapIdempotencyRow(row: IdempotencyRow): IdempotencyRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    key: row.key,
    jobId: row.job_id,
    requestHash: row.request_hash,
    createdAt: new Date(row.created_at),
    expiresAt: new Date(row.expires_at),
  };
}

export class PgIdempotencyRepository implements IdempotencyRepository {
  constructor(private readonly pool: Pool) { }

  async tryInsert(
    row: NewIdempotencyRecord,
    uow?: UnitOfWork,
  ): Promise<IdempotencyResult> {
    const client = resolveQueryClient(this.pool, uow);
    try {
      const result = await query<IdempotencyRow>(
        client,
        `
          INSERT INTO jobs.idempotency_keys (
            id, organization_id, project_id, key, job_id, request_hash, created_at, expires_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING *
        `,
        [
          row.id,
          row.organizationId,
          row.projectId,
          row.key,
          row.jobId,
          row.requestHash ?? null,
          row.createdAt,
          row.expiresAt,
        ],
      );
      return {
        type: 'inserted',
        record: mapIdempotencyRow(result.rows[0]!),
      };
    } catch (err) {
      if (isUniqueViolation(err)) {
        const existing = await this.get(
          { organizationId: row.organizationId, projectId: row.projectId },
          row.key,
          uow,
        );
        if (!existing) {
          throw err;
        }
        return {
          type: 'conflict',
          existingRecord: existing,
        };
      }
      throw err;
    }
  }

  async get(
    tenant: TenantRef,
    key: string,
    uow?: UnitOfWork,
  ): Promise<IdempotencyRecord | null> {
    const client = resolveQueryClient(this.pool, uow);
    const result = await query<IdempotencyRow>(
      client,
      `
        SELECT * FROM jobs.idempotency_keys
        WHERE project_id = $1
          AND key = $2
          AND organization_id = $3
      `,
      [tenant.projectId, key, tenant.organizationId],
    );
    if (result.rows.length === 0) {
      return null;
    }
    return mapIdempotencyRow(result.rows[0]!);
  }
}
