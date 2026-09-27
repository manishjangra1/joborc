/**
 * RBAC Role and Permissions definition
 * Strictly cited from /docs/01-engineering/10-security-standards.md §5 and /docs/04-backend/organizations/README.md §5.6
 * Extended for Admin Panel enterprise RBAC (admin, developer, viewer, billing).
 */

export const ROLES = [
  'owner',
  'admin',
  'developer',
  'member',
  'viewer',
  'billing',
] as const;

export type Role = (typeof ROLES)[number];

const WORKFLOW_PERMS = ['workflows:read', 'workflows:write'] as const;
const ALERT_PERMS = ['alerts:read', 'alerts:write'] as const;

export const ROLE_PERMISSIONS: Record<Role, readonly string[]> = {
  owner: [
    'org:admin',
    'org:delete',
    'members:manage',
    'roles:manage',
    'projects:manage',
    'keys:manage',
    'jobs:enqueue',
    'jobs:read',
    'jobs:cancel',
    'jobs:retry',
    'queues:read',
    'queues:write',
    'workers:run',
    'schedules:read',
    'schedules:write',
    'billing:read',
    'billing:manage',
    'notifications:read',
    'notifications:manage',
    'metrics:read',
    'audit:read',
    ...WORKFLOW_PERMS,
    ...ALERT_PERMS,
    'logs:read',
  ],
  admin: [
    'org:admin',
    'members:manage',
    'roles:manage',
    'projects:manage',
    'keys:manage',
    'jobs:enqueue',
    'jobs:read',
    'jobs:cancel',
    'jobs:retry',
    'queues:read',
    'queues:write',
    'workers:run',
    'schedules:read',
    'schedules:write',
    'notifications:read',
    'notifications:manage',
    'metrics:read',
    'audit:read',
    ...WORKFLOW_PERMS,
    ...ALERT_PERMS,
    'logs:read',
  ],
  developer: [
    'jobs:enqueue',
    'jobs:read',
    'jobs:cancel',
    'jobs:retry',
    'queues:read',
    'queues:write',
    'workers:run',
    'schedules:read',
    'schedules:write',
    'notifications:read',
    'metrics:read',
    'workflows:read',
    'workflows:write',
    'logs:read',
  ],
  member: [
    'jobs:enqueue',
    'jobs:read',
    'jobs:cancel',
    'jobs:retry',
    'queues:read',
    'workers:run',
    'schedules:read',
    'notifications:read',
    'metrics:read',
  ],
  viewer: [
    'jobs:read',
    'queues:read',
    'schedules:read',
    'metrics:read',
    'notifications:read',
    'audit:read',
    'logs:read',
    'workflows:read',
    'alerts:read',
  ],
  billing: ['billing:read', 'billing:manage', 'metrics:read'],
};

/** Permissions that always require an organizationId context (fail closed if missing). */
export const ORG_SCOPED_PERMISSIONS: ReadonlySet<string> = new Set(
  Object.values(ROLE_PERMISSIONS).flatMap((perms) => [...perms]),
);

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function hasRolePermission(role: Role, permission: string): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) {
    return false;
  }
  return permissions.includes(permission);
}

/** Role catalog entry for API and UI. */
export function listRoleCatalog(): ReadonlyArray<{ name: Role; permissions: readonly string[] }> {
  return ROLES.map((name) => ({ name, permissions: ROLE_PERMISSIONS[name] }));
}

/**
 * Ensures the actor role includes every permission granted by the target role.
 */
export function assertActorCanAssignRole(actorRole: Role, targetRole: Role): void {
  const actorPerms = new Set(ROLE_PERMISSIONS[actorRole]);
  for (const perm of ROLE_PERMISSIONS[targetRole]) {
    if (!actorPerms.has(perm)) {
      const err = new Error(
        `Role '${actorRole}' cannot assign role '${targetRole}' (missing permission '${perm}')`,
      );
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
  }
}

export interface RoleAssignmentOptions {
  /** Owner may be assigned only by TransferOwnershipCommand. */
  ownershipTransfer?: boolean;
}

/**
 * Canonical role-assignment policy for invite and change-role.
 * Owner assignment is allowed only during ownership transfer.
 * Otherwise the actor must hold every permission of the target role.
 */
export function assertRoleAssignmentAllowed(
  actorRole: Role,
  requestedRole: string,
  opts?: RoleAssignmentOptions,
): Role {
  if (!isRole(requestedRole)) {
    const err = new Error(`Unknown organization role '${requestedRole}'`);
    (err as unknown as { code: string }).code = 'JOBORC-ORG-INVALID-ROLE';
    throw err;
  }

  if (requestedRole === 'owner' && !opts?.ownershipTransfer) {
    const err = new Error('Cannot assign owner role except via transfer-ownership');
    (err as unknown as { code: string }).code = 'JOBORC-ORG-INVALID-ROLE';
    throw err;
  }

  if (!opts?.ownershipTransfer) {
    assertActorCanAssignRole(actorRole, requestedRole);
  }

  return requestedRole;
}
