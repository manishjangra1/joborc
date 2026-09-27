/**
 * UX-facing permission labels mirrored from server ROLE_PERMISSIONS.
 * Authorization remains server-side — these are for disabling/hiding UI only.
 */

export const PERMISSIONS = {
  orgAdmin: 'org:admin',
  orgDelete: 'org:delete',
  membersManage: 'members:manage',
  projectsManage: 'projects:manage',
  keysManage: 'keys:manage',
  jobsEnqueue: 'jobs:enqueue',
  jobsRead: 'jobs:read',
  jobsCancel: 'jobs:cancel',
  jobsRetry: 'jobs:retry',
  queuesRead: 'queues:read',
  queuesWrite: 'queues:write',
  workersRun: 'workers:run',
  schedulesRead: 'schedules:read',
  schedulesWrite: 'schedules:write',
  billingRead: 'billing:read',
  billingManage: 'billing:manage',
  notificationsRead: 'notifications:read',
  notificationsManage: 'notifications:manage',
  metricsRead: 'metrics:read',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Owner-only permissions for UX gating (must still enforce on server). */
export const OWNER_ONLY_PERMISSIONS: readonly Permission[] = [
  PERMISSIONS.orgAdmin,
  PERMISSIONS.orgDelete,
  PERMISSIONS.membersManage,
  PERMISSIONS.projectsManage,
  PERMISSIONS.keysManage,
  PERMISSIONS.queuesWrite,
  PERMISSIONS.schedulesWrite,
  PERMISSIONS.billingRead,
  PERMISSIONS.billingManage,
  PERMISSIONS.notificationsManage,
];
