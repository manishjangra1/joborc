/**
 * Postgres orphan ledger for multi-instance blob GC.
 */
import type { Pool } from 'pg';
import { type OrphanLedgerPort, type BlobPutRecord } from '@joborc/domain-storage';

export class PgOrphanLedger implements OrphanLedgerPort {
  constructor(private readonly pool: Pool) {}

  async recordPut(record: BlobPutRecord): Promise<void> {
    await this.pool.query(
      `
      INSERT INTO storage.orphan_objects (
        key, organization_id, project_id, job_id, content_hash, byte_size, created_at, linked_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (key) DO UPDATE SET
        organization_id = EXCLUDED.organization_id,
        project_id = EXCLUDED.project_id,
        job_id = EXCLUDED.job_id,
        content_hash = EXCLUDED.content_hash,
        byte_size = EXCLUDED.byte_size,
        created_at = EXCLUDED.created_at,
        linked_at = EXCLUDED.linked_at
      `,
      [
        record.key,
        record.organizationId,
        record.projectId,
        record.jobId,
        record.hash,
        record.size,
        record.createdAt,
        record.linkedAt,
      ],
    );
  }

  async markLinked(key: string, linkedAt: Date = new Date()): Promise<void> {
    await this.pool.query(
      `UPDATE storage.orphan_objects SET linked_at = $2 WHERE key = $1`,
      [key, linkedAt],
    );
  }

  async listUnlinkedCandidates(olderThan: Date, limit: number): Promise<readonly BlobPutRecord[]> {
    const { rows } = await this.pool.query(
      `
      SELECT key, organization_id, project_id, job_id, content_hash, byte_size, created_at, linked_at
      FROM storage.orphan_objects
      WHERE linked_at IS NULL AND created_at < $1
      ORDER BY created_at ASC
      LIMIT $2
      `,
      [olderThan, limit],
    );
    return rows.map((row) => ({
      key: String(row.key),
      organizationId: String(row.organization_id),
      projectId: String(row.project_id),
      jobId: row.job_id ? String(row.job_id) : null,
      hash: String(row.content_hash),
      size: Number(row.byte_size),
      createdAt: new Date(row.created_at),
      linkedAt: row.linked_at ? new Date(row.linked_at) : null,
    }));
  }

  async deleteRecords(keys: readonly string[]): Promise<void> {
    if (keys.length === 0) return;
    await this.pool.query(`DELETE FROM storage.orphan_objects WHERE key = ANY($1::text[])`, [
      [...keys],
    ]);
  }
}
