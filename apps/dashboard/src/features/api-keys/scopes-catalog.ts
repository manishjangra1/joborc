import { ApiKeyScopeDef, ScopeCategoryGroup } from './types';

export const API_KEY_SCOPES: ApiKeyScopeDef[] = [
  // Jobs
  {
    id: 'jobs:enqueue',
    label: 'Enqueue jobs',
    description: 'Submit and trigger new background jobs across project queues',
    category: 'Jobs',
  },
  {
    id: 'jobs:read',
    label: 'Read jobs',
    description: 'Inspect job status, logs, execution timelines, and payloads',
    category: 'Jobs',
  },
  {
    id: 'jobs:cancel',
    label: 'Cancel jobs',
    description: 'Abort currently executing, pending, or delayed jobs',
    category: 'Jobs',
  },
  {
    id: 'jobs:retry',
    label: 'Retry jobs',
    description: 'Re-enqueue failed executions or dead-letter queue items',
    category: 'Jobs',
  },

  // Queues
  {
    id: 'queues:read',
    label: 'Read queues',
    description: 'Inspect queue depth, throughput rates, and latency metrics',
    category: 'Queues',
  },

  // Workers
  {
    id: 'workers:run',
    label: 'Run workers',
    description: 'Connect worker processes, heartbeat, and poll jobs to execute',
    category: 'Workers',
  },

  // Schedules
  {
    id: 'schedules:read',
    label: 'Read schedules',
    description: 'View scheduled recurring cron expressions and upcoming runs',
    category: 'Schedules',
  },
  {
    id: 'schedules:write',
    label: 'Manage schedules',
    description: 'Create, update, pause, or remove automated cron schedules',
    category: 'Schedules',
  },
];

export const SCOPE_CATEGORIES: ScopeCategoryGroup[] = [
  {
    category: 'Jobs',
    description: 'Core job lifecycle execution, inspection, and error handling',
    scopes: API_KEY_SCOPES.filter((s) => s.category === 'Jobs'),
  },
  {
    category: 'Queues',
    description: 'Queue monitoring, depth inspection, and traffic rates',
    scopes: API_KEY_SCOPES.filter((s) => s.category === 'Queues'),
  },
  {
    category: 'Workers',
    description: 'Worker runtime connections and workload processing',
    scopes: API_KEY_SCOPES.filter((s) => s.category === 'Workers'),
  },
  {
    category: 'Schedules',
    description: 'Cron scheduling and recurring job automation triggers',
    scopes: API_KEY_SCOPES.filter((s) => s.category === 'Schedules'),
  },
];

export const SCOPE_PRESETS = [
  {
    id: 'full',
    label: 'Full Access',
    description: 'All permissions across jobs, queues, workers, and schedules',
    scopes: API_KEY_SCOPES.map((s) => s.id),
  },
  {
    id: 'worker',
    label: 'Worker Runtime',
    description: 'Standard permissions required for background worker nodes',
    scopes: ['jobs:read', 'jobs:enqueue', 'queues:read', 'workers:run'],
  },
  {
    id: 'readonly',
    label: 'Read Only',
    description: 'Monitoring and observability without mutation privileges',
    scopes: ['jobs:read', 'queues:read', 'schedules:read'],
  },
  {
    id: 'producer',
    label: 'Job Producer',
    description: 'Permissions needed to submit jobs and inspect their progress',
    scopes: ['jobs:enqueue', 'jobs:read', 'queues:read'],
  },
];

export function getScopeDef(scopeId: string): ApiKeyScopeDef | undefined {
  return API_KEY_SCOPES.find((s) => s.id === scopeId);
}
