import type { UserSession } from '../types/common.js';

/**
 * Session store / mock provider for Dashboard App.
 * In production, session is backed by httpOnly session cookie.
 */
let currentSession: UserSession = {
  userId: 'usr_0191e4a1-0001-7000-8000-000000000001',
  email: 'developer@jobinn.io',
  displayName: 'Alex Rivers',
  organization: {
    id: 'org_0191e4a1-0002-7000-8000-000000000002',
    name: 'Acme Cloud',
    slug: 'acme-cloud',
    role: 'owner',
  },
  project: {
    id: 'prj_0191e4a1-0003-7000-8000-000000000003',
    name: 'Production Worker',
    slug: 'prod-worker',
  },
  availableProjects: [
    {
      id: 'prj_0191e4a1-0003-7000-8000-000000000003',
      name: 'Production Worker',
      slug: 'prod-worker',
    },
    {
      id: 'prj_0191e4a1-0004-7000-8000-000000000004',
      name: 'Staging Ingest',
      slug: 'staging-ingest',
    },
  ],
};

export function getSession(): UserSession {
  return currentSession;
}

export function setSession(session: UserSession): void {
  currentSession = session;
}

export function switchProject(projectId: string): void {
  const found = currentSession.availableProjects.find((p) => p.id === projectId);
  if (found) {
    currentSession = {
      ...currentSession,
      project: found,
    };
  }
}
