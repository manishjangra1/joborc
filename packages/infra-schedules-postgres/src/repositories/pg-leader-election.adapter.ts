/**
 * @joborc/infra-schedules-postgres — Postgres Leader Election Adapter
 * Strictly per /docs/04-backend/scheduler/README.md §35 and /docs/03-database/05-schedules-workflows-schema.md §10.4
 */

import {
  SchedulerLeaderPort,
  AcquireLeaderResult,
} from '@joborc/application-schedules';
import { SqlQueryExecutor } from './pg-schedule.repository.js';

export class PgSchedulerLeaderAdapter implements SchedulerLeaderPort {
  constructor(private pool: SqlQueryExecutor) { }

  async tryAcquire(
    shardId: string,
    holderId: string,
    ttlSeconds: number
  ): Promise<AcquireLeaderResult> {
    const upsertSql = `
      INSERT INTO schedules.scheduler_leader_leases (
        shard_id, holder_id, fencing_token, expires_at, renewed_at
      ) VALUES (
        $1, $2, 1, now() + ($3 || ' seconds')::interval, now()
      )
      ON CONFLICT (shard_id) DO UPDATE
      SET
        holder_id = EXCLUDED.holder_id,
        fencing_token = schedules.scheduler_leader_leases.fencing_token + 1,
        expires_at = EXCLUDED.expires_at,
        renewed_at = EXCLUDED.renewed_at
      WHERE schedules.scheduler_leader_leases.expires_at < now()
         OR schedules.scheduler_leader_leases.holder_id = EXCLUDED.holder_id
      RETURNING fencing_token;
    `;

    const result = await this.pool.query(upsertSql, [shardId, holderId, String(ttlSeconds)]);
    if (result.rows.length > 0) {
      return {
        acquired: true,
        fencingToken: Number((result.rows[0] as any).fencing_token),
      };
    }

    // Existing lease held by another active replica
    const current = await this.pool.query(
      `SELECT fencing_token FROM schedules.scheduler_leader_leases WHERE shard_id = $1;`,
      [shardId]
    );

    const fence = current.rows.length > 0 ? Number((current.rows[0] as any).fencing_token) : 0;
    return { acquired: false, fencingToken: fence };
  }

  async renew(
    shardId: string,
    holderId: string,
    fencingToken: number,
    ttlSeconds: number
  ): Promise<boolean> {
    const sql = `
      UPDATE schedules.scheduler_leader_leases
      SET
        expires_at = now() + ($4 || ' seconds')::interval,
        renewed_at = now()
      WHERE shard_id = $1
        AND holder_id = $2
        AND fencing_token = $3
        AND expires_at >= now()
      RETURNING fencing_token;
    `;

    const result = await this.pool.query(sql, [shardId, holderId, fencingToken, String(ttlSeconds)]);
    return result.rows.length > 0;
  }

  async release(
    shardId: string,
    holderId: string,
    fencingToken: number
  ): Promise<void> {
    const sql = `
      UPDATE schedules.scheduler_leader_leases
      SET expires_at = now()
      WHERE shard_id = $1 AND holder_id = $2 AND fencing_token = $3;
    `;
    await this.pool.query(sql, [shardId, holderId, fencingToken]);
  }
}
