import type { Pool } from 'pg';
import {
  InvitationRepository,
  InvitationRecord,
  CreateInvitationInput,
  OrganizationRole,
} from '@joborc/application-identity';

/**
 * PostgreSQL adapter for InvitationRepository
 * Table: identity.invitations
 */
export class PostgresInvitationRepository implements InvitationRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: CreateInvitationInput): Promise<InvitationRecord> {
    const query = `
      INSERT INTO identity.invitations (
        id, organization_id, email, role, token_hash, invited_by_user_id,
        expires_at, accepted_at, accepted_by_user_id, revoked_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, NULL, NULL, NULL, NOW(), NOW()
      )
      RETURNING *;
    `;
    const values = [
      input.id,
      input.organizationId,
      input.email.trim().toLowerCase(),
      input.role,
      input.tokenHash,
      input.invitedByUserId,
      input.expiresAt,
    ];
    const { rows } = await this.pool.query(query, values);
    return this.mapRow(rows[0]);
  }

  async findValidByTokenHash(tokenHash: string): Promise<InvitationRecord | null> {
    const query = `
      SELECT *
      FROM identity.invitations
      WHERE token_hash = $1
        AND accepted_at IS NULL
        AND revoked_at IS NULL
        AND expires_at > NOW()
      LIMIT 1;
    `;
    const { rows } = await this.pool.query(query, [tokenHash]);
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async markAccepted(id: string, acceptedByUserId: string): Promise<void> {
    const query = `
      UPDATE identity.invitations
      SET accepted_at = NOW(),
          accepted_by_user_id = $2,
          updated_at = NOW()
      WHERE id = $1
        AND accepted_at IS NULL
        AND revoked_at IS NULL;
    `;
    await this.pool.query(query, [id, acceptedByUserId]);
  }

  async revoke(organizationId: string, id: string): Promise<void> {
    const query = `
      UPDATE identity.invitations
      SET revoked_at = NOW(),
          updated_at = NOW()
      WHERE id = $1
        AND organization_id = $2
        AND revoked_at IS NULL
        AND accepted_at IS NULL;
    `;
    await this.pool.query(query, [id, organizationId]);
  }

  async listPending(organizationId: string): Promise<InvitationRecord[]> {
    const query = `
      SELECT *
      FROM identity.invitations
      WHERE organization_id = $1
        AND accepted_at IS NULL
        AND revoked_at IS NULL
        AND expires_at > NOW()
      ORDER BY created_at DESC;
    `;
    const { rows } = await this.pool.query(query, [organizationId]);
    return rows.map((row) => this.mapRow(row));
  }

  private mapRow(row: Record<string, unknown>): InvitationRecord {
    return {
      id: String(row['id']),
      organizationId: String(row['organization_id']),
      email: String(row['email']),
      role: row['role'] as OrganizationRole,
      tokenHash: String(row['token_hash']),
      invitedByUserId: String(row['invited_by_user_id'] ?? ''),
      expiresAt: new Date(String(row['expires_at'])),
      acceptedAt: row['accepted_at'] ? new Date(String(row['accepted_at'])) : null,
      acceptedByUserId: row['accepted_by_user_id'] ? String(row['accepted_by_user_id']) : null,
      revokedAt: row['revoked_at'] ? new Date(String(row['revoked_at'])) : null,
      createdAt: new Date(String(row['created_at'])),
      updatedAt: row['updated_at']
        ? new Date(String(row['updated_at']))
        : new Date(String(row['created_at'])),
    };
  }
}
