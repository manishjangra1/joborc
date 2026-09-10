import { pageCopy } from '@/config/copy';

export const apiKeysCopy = {
  page: {
    title: pageCopy.apiKeys.title,
    description: pageCopy.apiKeys.description,
  },
  actions: {
    refresh: 'Refresh',
    create: 'Create API key',
  },
  reveal: {
    title: 'Copy this API key now — it will not be displayed again.',
    copy: 'Copy',
    copied: 'Copied',
    dismiss: 'Dismiss',
  },
  empty: {
    title: 'No API keys',
    description: 'Create an API key to authenticate SDK clients for this project.',
  },
  gate: {
    orgTitle: 'Select an organization',
    projectTitle: 'Select a project',
    description: 'API keys require both an organization and a project.',
  },
  dialog: {
    title: 'Create API key',
    nameLabel: 'Name',
    namePlaceholder: 'SDK production',
    cancel: 'Cancel',
    submit: 'Create',
  },
  table: {
    name: 'Name',
    prefix: 'Prefix',
    scopes: 'Scopes',
    created: 'Created',
    lastUsed: 'Last used',
    actions: 'Actions',
    never: 'Never',
    rotate: 'Rotate',
    revoke: 'Revoke',
    rotateConfirm: 'Rotate this key? The previous secret will be revoked.',
    revokeConfirm: 'Revoke this API key? This cannot be undone.',
  },
} as const;

export const webhooksCopy = {
  page: {
    title: pageCopy.webhooks.title,
    description: pageCopy.webhooks.description,
  },
  actions: {
    refresh: 'Refresh',
    addEndpoint: 'Add endpoint',
    edit: 'Edit',
  },
  preferences: {
    title: 'Notification preferences',
    description: 'Email alerts for billing and job events.',
  },
  endpoints: {
    title: 'Endpoints',
    description: 'HTTPS endpoints that receive webhook deliveries.',
    empty: 'No webhook endpoints yet.',
  },
  deliveries: {
    title: 'Deliveries',
    descriptionSelect: 'Select an endpoint to inspect deliveries.',
    empty: 'No deliveries yet.',
    noneSelected: 'No endpoint selected.',
    replay: 'Replay',
  },
  reveal: {
    title: 'Copy this webhook secret now — it will not be shown again.',
    copy: 'Copy',
    copied: 'Copied',
    dismiss: 'Dismiss',
  },
  dialog: {
    title: 'Add webhook endpoint',
    editTitle: 'Edit webhook endpoint',
    urlLabel: 'URL',
    urlPlaceholder: 'https://example.com/webhooks/jobinn',
    descriptionLabel: 'Description',
    descriptionPlaceholder: 'Optional',
    filtersLabel: 'Event filters (comma-separated)',
    filtersPlaceholder: 'job.failed, invoice.finalized',
    cancel: 'Cancel',
    submit: 'Create',
    save: 'Save',
  },
  prefs: [
    { key: 'emailSpendLimit' as const, label: 'Spend limit alerts' },
    { key: 'emailUsageThreshold' as const, label: 'Usage threshold alerts' },
    { key: 'emailInvoiceFinalized' as const, label: 'Invoice finalized' },
    { key: 'emailJobFailed' as const, label: 'Job failed' },
  ],
} as const;

export const schedulesCopy = {
  page: {
    title: pageCopy.schedules.title,
    description: pageCopy.schedules.description,
  },
  actions: {
    refresh: 'Refresh',
    create: 'Create schedule',
    edit: 'Edit',
    pause: 'Pause',
    resume: 'Resume',
  },
  empty: {
    title: 'No schedules',
    description: 'Create a cron schedule to enqueue recurring jobs.',
  },
  detail: {
    title: 'Schedule',
    description: 'Edit fields, pause or resume, and inspect recent runs.',
  },
  runs: {
    title: 'Runs',
    descriptionSelect: 'Select a schedule to inspect runs.',
    empty: 'No runs for this schedule yet.',
  },
  dialog: {
    title: 'Create schedule',
    editTitle: 'Edit schedule',
    nameLabel: 'Name',
    namePlaceholder: 'daily-digest',
    cronLabel: 'Cron expression',
    cronPlaceholder: '0 * * * *',
    queueLabel: 'Queue',
    queuePlaceholder: 'default',
    jobTypeLabel: 'Job type',
    jobTypePlaceholder: 'scheduled.job',
    cancel: 'Cancel',
    submit: 'Create',
    save: 'Save',
  },
} as const;

export const metricsCopy = {
  page: {
    title: pageCopy.metrics.title,
    description: pageCopy.metrics.description,
  },
  actions: {
    refresh: 'Refresh',
  },
  usage: {
    title: 'Usage fields',
    description: 'No time series returned by the API. Showing scalar usage fields only.',
    empty: 'No usage dimensions returned.',
    field: 'Field',
    value: 'Value',
  },
  exports: {
    title: 'Exports',
    description: 'Organization-scoped metrics export jobs.',
    periodStart: 'Period start',
    periodEnd: 'Period end',
    granularity: 'Granularity',
    start: 'Start export',
    empty: 'No exports yet.',
    status: 'Status',
    period: 'Period',
    created: 'Created',
    download: 'Download',
    open: 'Open',
  },
  granularity: [
    { value: 'day', label: 'Day' },
    { value: 'hour', label: 'Hour' },
  ] as const,
} as const;
