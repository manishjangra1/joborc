import { OrganizationRole } from './membership-repository.js';

export interface InvitationRecord {
  id: string;
  organizationId: string;
  email: string;
  role: OrganizationRole;
  tokenHash: string;
  invitedByUserId: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  acceptedByUserId: Date | string | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateInvitationInput {
  id: string;
  organizationId: string;
  email: string;
  role: OrganizationRole;
  tokenHash: string;
  invitedByUserId: string;
  expiresAt: Date;
}

export interface InvitationRepository {
  create(input: CreateInvitationInput): Promise<InvitationRecord>;
  findValidByTokenHash(tokenHash: string): Promise<InvitationRecord | null>;
  markAccepted(id: string, acceptedByUserId: string): Promise<void>;
  revoke(organizationId: string, id: string): Promise<void>;
  listPending(organizationId: string): Promise<InvitationRecord[]>;
}
