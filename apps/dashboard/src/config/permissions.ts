/**
 * UX-facing permission labels mirrored from server ROLE_PERMISSIONS.
 * Authorization remains server-side — these are for disabling/hiding UI only.
 */

export const PERMISSIONS = {
  orgAdmin: 'org:admin',
  orgDelete: 'org:delete',
  membersManage: 'members:manage',
  rolesManage: 'roles:manage',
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
  auditRead: 'audit:read',
  workflowsRead: 'workflows:read',
  workflowsWrite: 'workflows:write',
  alertsRead: 'alerts:read',
  alertsWrite: 'alerts:write',
  logsRead: 'logs:read',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Owner-only permissions for UX gating (must still enforce on server). */
export const OWNER_ONLY_PERMISSIONS: readonly Permission[] = [
  PERMISSIONS.orgAdmin,
  PERMISSIONS.orgDelete,
  PERMISSIONS.membersManage,
  PERMISSIONS.rolesManage,
  PERMISSIONS.projectsManage,
  PERMISSIONS.keysManage,
  PERMISSIONS.queuesWrite,
  PERMISSIONS.schedulesWrite,
  PERMISSIONS.billingRead,
  PERMISSIONS.billingManage,
  PERMISSIONS.notificationsManage,
];
