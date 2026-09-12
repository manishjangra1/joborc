export type TeamViewTab = 'projects' | 'members' | 'invitations';

export interface Member {
  id?: string;
  userId?: string;
  role?: 'owner' | 'member' | string;
  user?: { email?: string; name?: string };
  email?: string;
  name?: string;
  createdAt?: string;
}

export interface Invitation {
  id: string;
  email: string;
  role?: string;
  expiresAt?: string;
  createdAt?: string;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  organizationId: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  role?: string;
}
