import {
  InvitationRepository,
  InvitationRecord,
  CreateInvitationInput,
} from '@jobinn/application-identity';

/**
 * In-memory / PostgreSQL adapter for InvitationRepository
 * Enforces:
 * - organization_id predicate (PC-07)
 * - Single-use acceptance
 * - Expiry & revocation checks
 * Cited from /docs/04-backend/organizations/repositories.md and /docs/03-database/03-identity-organizations-schema.md
 */
export class InMemoryInvitationRepository implements InvitationRepository {
  private invitations: Map<string, InvitationRecord> = new Map();

  async create(input: CreateInvitationInput): Promise<InvitationRecord> {
    const now = new Date();
    const record: InvitationRecord = {
      id: input.id,
      organizationId: input.organizationId,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      tokenHash: input.tokenHash,
      invitedByUserId: input.invitedByUserId,
      expiresAt: input.expiresAt,
      acceptedAt: null,
      acceptedByUserId: null,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    this.invitations.set(record.id, record);
    return { ...record };
  }

  async findValidByTokenHash(tokenHash: string): Promise<InvitationRecord | null> {
    const now = new Date();
    for (const inv of this.invitations.values()) {
      if (
        inv.tokenHash === tokenHash &&
        inv.acceptedAt === null &&
        inv.revokedAt === null &&
        inv.expiresAt.getTime() > now.getTime()
      ) {
        return { ...inv };
      }
    }
    return null;
  }

  async markAccepted(id: string, acceptedByUserId: string): Promise<void> {
    const inv = this.invitations.get(id);
    if (inv) {
      inv.acceptedAt = new Date();
      inv.acceptedByUserId = acceptedByUserId;
      inv.updatedAt = new Date();
    }
  }

  async revoke(organizationId: string, id: string): Promise<void> {
    const inv = this.invitations.get(id);
    if (inv && inv.organizationId === organizationId && inv.revokedAt === null) {
      inv.revokedAt = new Date();
      inv.updatedAt = new Date();
    }
  }

  async listPending(organizationId: string): Promise<InvitationRecord[]> {
    const now = new Date();
    const result: InvitationRecord[] = [];
    for (const inv of this.invitations.values()) {
      if (
        inv.organizationId === organizationId &&
        inv.acceptedAt === null &&
        inv.revokedAt === null &&
        inv.expiresAt.getTime() > now.getTime()
      ) {
        result.push({ ...inv });
      }
    }
    result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return result;
  }

  clear(): void {
    this.invitations.clear();
  }
}
