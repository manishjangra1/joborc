import type { Role } from '@joborc/domain-identity';

export type OrganizationRole = Role;

export interface MembershipRecord {
  id: string;
  organizationId: string;
  userId: string;
  role: OrganizationRole;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  userEmail?: string;
  userName?: string | null;
}

export interface AddMembershipInput {
  id: string;
  organizationId: string;
  userId: string;
  role: OrganizationRole;
}

export interface MembershipRepository {
  add(input: AddMembershipInput): Promise<MembershipRecord>;
  getActive(organizationId: string, userId: string): Promise<MembershipRecord | null>;
  listByOrg(organizationId: string): Promise<MembershipRecord[]>;
  listByUser(userId: string): Promise<MembershipRecord[]>;
  changeRole(organizationId: string, userId: string, newRole: OrganizationRole): Promise<void>;
  softDelete(organizationId: string, userId: string): Promise<void>;
  countActiveOwners(organizationId: string): Promise<number>;
  softDeleteAllForOrg(organizationId: string): Promise<number>;
}
