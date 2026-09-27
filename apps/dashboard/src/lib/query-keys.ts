/**
 * TanStack Query key factories — always include tenant/user identity where scoped.
 */

export const queryKeys = {
  auth: {
    me: (userId?: string | null) => ['auth', 'me', userId ?? 'anonymous'] as const,
    sessions: (userId: string) => ['auth-sessions', userId] as const,
  },
  jobs: {
    all: (orgId: string, projectId: string) => ['jobs', orgId, projectId] as const,
    list: (orgId: string, projectId: string, filters?: Record<string, unknown>) =>
      ['jobs', orgId, projectId, filters ?? {}] as const,
    detail: (orgId: string, projectId: string, jobId: string) =>
      ['job', orgId, projectId, jobId] as const,
    timeline: (orgId: string, projectId: string, jobId: string) =>
      ['job-timeline', orgId, projectId, jobId] as const,
    logs: (orgId: string, projectId: string, jobId: string) =>
      ['job-logs', orgId, projectId, jobId] as const,
  },
  queues: {
    all: (orgId: string, projectId: string) => ['queues', orgId, projectId] as const,
    detail: (orgId: string, projectId: string, name: string) =>
      ['queue', orgId, projectId, name] as const,
    /** Prefix for invalidating all queue detail queries in a project. */
    detailPrefix: (orgId: string, projectId: string) => ['queue', orgId, projectId] as const,
  },
  workers: {
    all: (orgId: string, projectId: string) => ['workers', orgId, projectId] as const,
    detail: (orgId: string, projectId: string, workerId: string) =>
      ['worker', orgId, projectId, workerId] as const,
  },
  deadLetter: {
    all: (orgId: string, projectId: string) => ['dead-letter', orgId, projectId] as const,
  },
  schedules: {
    all: (orgId: string, projectId: string) => ['schedules', orgId, projectId] as const,
    detail: (orgId: string, projectId: string, scheduleId: string) =>
      ['schedule', orgId, projectId, scheduleId] as const,
    runs: (orgId: string, projectId: string, scheduleId: string) =>
      ['schedule-runs', orgId, projectId, scheduleId] as const,
  },
  metrics: {
    usage: (orgId: string, projectId: string) => ['metrics-usage', orgId, projectId] as const,
    usageFiltered: (
      orgId: string,
      projectId: string,
      filters: { periodStart: string; periodEnd: string; granularity: string },
    ) =>
      [
        'metrics-usage',
        orgId,
        projectId,
        filters.periodStart,
        filters.periodEnd,
        filters.granularity,
      ] as const,
    orgUsage: (orgId: string) => ['metrics-org-usage', orgId] as const,
    exports: (orgId: string) => ['metrics-exports', orgId] as const,
    exportsPoll: (orgId: string, exportIds: readonly string[]) =>
      ['metrics-exports-poll', orgId, exportIds] as const,
  },
  webhooks: {
    endpoints: (orgId: string) => ['webhook-endpoints', orgId] as const,
    endpoint: (orgId: string, endpointId: string) =>
      ['webhook-endpoint', orgId, endpointId] as const,
    deliveries: (orgId: string, endpointId: string) =>
      ['webhook-deliveries', orgId, endpointId] as const,
    preferences: (orgId: string) => ['notification-preferences', orgId] as const,
  },
  apiKeys: {
    all: (orgId: string, projectId: string) => ['api-keys', orgId, projectId] as const,
  },
  team: {
    members: (orgId: string) => ['org-members', orgId] as const,
    invitations: (orgId: string) => ['org-invitations', orgId] as const,
    projects: (orgId: string) => ['org-projects', orgId] as const,
    roles: (orgId: string) => ['org-roles', orgId] as const,
  },
  audit: {
    list: (orgId: string, filters?: Record<string, unknown>) =>
      ['audit-log', orgId, filters ?? {}] as const,
  },
  workflows: {
    all: (orgId: string, projectId: string) => ['workflows', orgId, projectId] as const,
    executions: (orgId: string, projectId: string, workflowId: string) =>
      ['workflow-executions', orgId, projectId, workflowId] as const,
  },
  alerts: {
    all: (orgId: string, projectId: string) => ['alerts', orgId, projectId] as const,
  },
  logs: {
    explorer: (orgId: string, projectId: string, jobId: string) =>
      ['logs-explorer', orgId, projectId, jobId] as const,
  },
  billing: {
    catalog: () => ['billing-pricing-catalog'] as const,
    accountOrgs: (orgIdsKey: string) => ['billing-account-orgs', orgIdsKey] as const,
    subscription: (orgId: string) => ['billing-account-subscription', orgId] as const,
    subscriptionAll: () => ['billing-account-subscription'] as const,
    usage: (orgId: string) => ['billing-account-usage', orgId] as const,
    usageAll: () => ['billing-account-usage'] as const,
    invoices: (orgId: string) => ['billing-account-invoices', orgId] as const,
    invoicesAll: () => ['billing-account-invoices'] as const,
    accountOrgsAll: () => ['billing-account-orgs'] as const,
  },
} as const;
