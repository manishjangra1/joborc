/**
 * RBAC Role and Permissions definition
 * Strictly cited from /docs/01-engineering/10-security-standards.md §5 and /docs/04-backend/organizations/README.md §5.6
 */

export type Role = 'owner' | 'member';

export const ROLE_PERMISSIONS: Record<Role, readonly string[]> = {
  owner: [
    'org:admin',
    'org:delete',
    'members:manage',
    'projects:manage',
    'keys:manage',
    'jobs:enqueue',
    'jobs:read',
    'jobs:cancel',
    'jobs:retry',
    'queues:read',
    'workers:run',
    'schedules:read',
    'schedules:write',
  ],
  member: [
    'jobs:enqueue',
    'jobs:read',
    'jobs:cancel',
    'jobs:retry',
    'queues:read',
    'workers:run',
    'schedules:read',
  ],
};

export function hasRolePermission(role: Role, permission: string): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) {
    return false;
  }
  return permissions.includes(permission);
}
