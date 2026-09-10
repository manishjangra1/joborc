/**
 * MOCK SESSION — replace with real auth (cookies / BFF session) later.
 * Do not treat this as production identity.
 */

export interface MockSessionUser {
  id: string;
  email: string;
  displayName: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
}

export interface MockSession {
  user: MockSessionUser;
  projectId: string;
  projectName: string;
  organizationId: string;
  organizationName: string;
}

export const MOCK_SESSION: MockSession = {
  user: {
    id: 'usr_demo_001',
    email: 'manish@jobinn.dev',
    displayName: 'Manish',
    role: 'owner',
  },
  projectId: 'prj_demo_001',
  projectName: 'Production',
  organizationId: 'org_demo_001',
  organizationName: 'Acme Labs',
};

export function getMockSession(): MockSession {
  return MOCK_SESSION;
}

export function greetingForHour(hour = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
