export interface UserRegisteredEventData {
  userId: string;
  email: string;
  name?: string | null;
}

export interface SessionCreatedEventData {
  sessionId: string;
  userId: string;
  expiresAt: string;
}

export interface SessionRevokedEventData {
  sessionId: string;
  userId: string;
}

export interface OrganizationCreatedEventData {
  organizationId: string;
  name: string;
  slug: string;
  createdById: string;
}

export interface OrganizationUpdatedEventData {
  organizationId: string;
  name?: string;
  slug?: string;
}

export interface OrganizationDeletedEventData {
  organizationId: string;
}

export interface ProjectCreatedEventData {
  projectId: string;
  organizationId: string;
  name: string;
  slug: string;
}

export interface ProjectUpdatedEventData {
  projectId: string;
  organizationId: string;
  name?: string;
  slug?: string;
}

export interface ProjectDeletedEventData {
  projectId: string;
  organizationId: string;
}

export interface MembershipCreatedEventData {
  membershipId: string;
  organizationId: string;
  userId: string;
  role: import('../role.js').Role;
}

export interface MembershipUpdatedEventData {
  membershipId: string;
  organizationId: string;
  userId: string;
  newRole: import('../role.js').Role;
}

export interface MembershipDeletedEventData {
  membershipId: string;
  organizationId: string;
  userId: string;
}

export interface InvitationCreatedEventData {
  invitationId: string;
  organizationId: string;
  email: string;
  role: import('../role.js').Role;
}

export interface InvitationAcceptedEventData {
  invitationId: string;
  organizationId: string;
  userId: string;
  role: 'owner' | 'member';
}

export interface InvitationRevokedEventData {
  invitationId: string;
  organizationId: string;
}

export interface ApiKeyCreatedEventData {
  apiKeyId: string;
  organizationId: string;
  projectId: string;
  keyPrefix: string;
  scopes: string[] | null;
}

export interface ApiKeyRevokedEventData {
  apiKeyId: string;
  organizationId: string;
  projectId: string;
}
