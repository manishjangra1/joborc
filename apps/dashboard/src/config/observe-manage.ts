import { pageCopy } from '@/config/copy';

export const apiKeysCopy = {
  page: {
    title: pageCopy.apiKeys.title,
    description: 'Manage credentials used to authenticate your applications with Jobinn.',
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
    description: 'Send Jobinn events to your systems and monitor delivery health.',
  },
  actions: {
    refresh: 'Refresh',
    addEndpoint: 'Add endpoint',
    emailAlerts: 'Email Alerts',
    edit: 'Edit',
    inspect: 'Inspect',
    rotate: 'Rotate secret',
  },
  summary: {
    endpoints: 'Endpoints',
    subscribedTopics: 'Subscribed Topics',
    deliveries24h: 'Deliveries (24h)',
    failed24h: 'Failed (24h)',
    successRate: 'Success Rate',
  },
  endpoints: {
    title: 'Endpoints',
    description: 'Destinations configured to receive Jobinn events.',
    emptyTitle: 'No webhook endpoints',
    emptyDescription: 'Connect Jobinn events to your external APIs and systems by creating your first endpoint.',
  },
  deliveries: {
    title: 'Recent Deliveries',
    description: 'Delivery attempts and inspection logs for this endpoint.',
    empty: 'No deliveries yet. Deliveries will appear here when Jobinn sends an event to this endpoint.',
    replay: 'Replay',
  },
  reveal: {
    title: 'Webhook signing secret generated',
    description: 'Copy your secret now. For security purposes, it will never be displayed in plaintext again.',
    copy: 'Copy secret',
    copied: 'Copied to clipboard',
    dismiss: 'I have saved my secret',
  },
  dialog: {
    title: 'Add webhook endpoint',
    editTitle: 'Edit webhook endpoint',
    urlLabel: 'Endpoint URL',
    urlPlaceholder: 'https://api.yourdomain.com/webhooks/jobinn',
    descriptionLabel: 'Description',
    descriptionPlaceholder: 'e.g. Production alerts service or billing integration',
    eventsLabel: 'Event Subscriptions',
    cancel: 'Cancel',
    submit: 'Create endpoint',
    save: 'Save changes',
  },
  prefs: [
    { key: 'emailJobFailed' as const, label: 'Job Execution Failures' },
    { key: 'emailSpendLimit' as const, label: 'Spend Limit Triggers' },
    { key: 'emailUsageThreshold' as const, label: 'Quota & Usage Thresholds' },
    { key: 'emailInvoiceFinalized' as const, label: 'Invoice Finalization' },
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
