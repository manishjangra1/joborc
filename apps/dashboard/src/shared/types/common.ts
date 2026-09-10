import type { JobStatus } from '@jobinn/tokens';

export type { JobStatus };

export interface TenantContext {
  organizationId: string;
  projectId: string;
}

export interface UserSession {
  userId: string;
  email: string;
  displayName: string;
  organization: {
    id: string;
    name: string;
    slug: string;
    role: 'owner' | 'member';
  };
  project: {
    id: string;
    name: string;
    slug: string;
  };
  availableProjects: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
}

export interface ApiProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string;
  invalidParams?: Array<{ name: string; reason: string }>;
}
