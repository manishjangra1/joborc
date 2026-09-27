/**
 * Postgres adapter for billing plan-change idempotency.
 */
import type { Pool } from 'pg';
import type {
  PlanChangeIdempotencyPort,
  PlanChangeIdempotencyRecord,
} from '@joborc/application-billing';

export class PgPlanChangeIdempotencyStore implements PlanChangeIdempotencyPort {
  constructor(private readonly pool: Pool) {}

  async get(organizationId: string, key: string): Promise<PlanChangeIdempotencyRecord | null> {
    const res = await this.pool.query(
      `SELECT organization_id, idempotency_key, request_hash, result_plan_code, result_plan_version, created_at
       FROM billing.plan_change_idempotency
       WHERE organization_id = $1 AND idempotency_key = $2`,
      [organizationId, key],
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      organizationId: row.organization_id,
      key: row.idempotency_key,
      requestHash: row.request_hash,
      resultPlanCode: row.result_plan_code,
      resultPlanVersion: Number(row.result_plan_version),
      createdAt: new Date(row.created_at),
    };
  }

  async tryInsert(
    record: PlanChangeIdempotencyRecord,
  ): Promise<
    | { type: 'inserted'; record: PlanChangeIdempotencyRecord }
    | { type: 'conflict'; existing: PlanChangeIdempotencyRecord }
  > {
    try {
      await this.pool.query(
        `INSERT INTO billing.plan_change_idempotency
          (organization_id, idempotency_key, request_hash, result_plan_code, result_plan_version, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          record.organizationId,
          record.key,
          record.requestHash,
          record.resultPlanCode,
          record.resultPlanVersion,
          record.createdAt,
        ],
      );
      return { type: 'inserted', record };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === '23505') {
        const existing = await this.get(record.organizationId, record.key);
        if (existing) return { type: 'conflict', existing };
      }
      throw err;
    }
  }
}
