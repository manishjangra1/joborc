import { pageCopy } from '@/config/copy';

export const apiKeysCopy = {
  page: {
    title: pageCopy.apiKeys.title,
    description: 'Manage credentials used to authenticate your applications with JobOrc.',
  },
  actions: {
    refresh: 'Refresh',
    create: 'Create API key',
    rotate: 'Rotate key',
    revoke: 'Revoke key',
  },
  summary: {
    activeKeys: 'Active Keys',
    totalCredentials: 'Total Credentials',
    used30d: 'Used (30d)',
    revoked: 'Revoked',
    cleanPosture: 'Clean security posture',
    activeSdkTraffic: 'Active SDK traffic',
    machineApiKeys: 'Machine API keys',
  },
  reveal: {
    title: 'Copy this API key now — it will not be displayed again.',
    copy: 'Copy',
    copied: 'Copied',
    dismiss: 'Dismiss',
    createdTitle: 'API key created successfully',
    createdDescription:
      'Store this secret in your environment configuration (.env) or secrets manager. You will not be able to view it again after dismissing.',
    rotatedTitle: 'API key rotated successfully',
    rotatedDescription:
      'Your new API key secret is ready. The previous credential has been revoked immediately per rotation security policy.',
  },
  empty: {
    title: 'No API keys',
    description: 'Create an API key to authenticate SDK clients for this project.',
    noMatchTitle: 'No API keys match your filter',
    noMatchDescription: 'Try adjusting your search query or status filter.',
    resetFilters: 'Reset filters',
  },
  gate: {
    orgTitle: 'Select an organization',
    projectTitle: 'Select a project',
    description: 'API keys require both an organization and a project.',
  },
  dialog: {
    title: 'Create API key',
    createDescription: 'Generate a credential to authenticate external applications and workers.',
    nameLabel: 'Key name',
    namePlaceholder: 'e.g. Production Worker Fleet or CI Job Enqueuer',
    nameHint: 'A descriptive label to identify this credential across your organization.',
    environment: 'Environment',
    liveKey: 'Live Key',
    liveKeyPrefix: 'jk_live_...',
    liveKeyDesc: 'Production jobs, queues, and runtimes',
    testKey: 'Test Key',
    testKeyPrefix: 'jk_test_...',
    testKeyDesc: 'Staging, CI pipelines, and local tests',
    scopesLabel: 'Scopes & Permissions',
    presetsLabel: 'Presets:',
    cancel: 'Cancel',
    submit: 'Create API key',
    generating: 'Generating…',
    requiredNameError: 'Please provide a name for this API key.',
    requiredScopesError: 'At least one scope permission must be selected.',
    failedCreateError: 'Failed to create API key.',
  },
  detail: {
    credentialMetadata: 'Credential Metadata',
    keyPrefix: 'Key Prefix',
    internalId: 'Internal ID',
    created: 'Created',
    lastUsed: 'Last Used',
    never: 'Never',
    revoked: 'Revoked',
    assignedScopes: 'Assigned Scopes',
    permissions: 'permissions',
    noScopesAssigned: 'No scopes assigned',
    developerAuth: 'Developer Authentication',
    developerAuthDesc:
      'Authenticate HTTP API or Worker SDK requests by passing your key in the Bearer token header:',
  },
  rotateDialog: {
    title: 'Rotate API key',
    warningTitle: 'Are you sure you want to rotate this key?',
    warningDesc:
      'Rotating creates a new secret key for {name} and immediately revokes the existing credential.',
    targetKey: 'Target Key',
    currentPrefix: 'Current Prefix',
    scopesPreserved: 'Scopes Preserved',
    immediateInvalidation: 'Immediate Invalidation',
    immediateInvalidationDesc:
      'Any applications, background worker fleets, or CI scripts relying on the current credential must be updated immediately with the new secret to prevent authentication interruptions.',
    oneTimeSecretNotice:
      'The new plaintext secret will be presented to you once immediately following rotation.',
    cancel: 'Cancel',
    confirm: 'Rotate key now',
    rotating: 'Rotating key...',
  },
  revokeDialog: {
    title: 'Revoke API key',
    dangerTitle: 'Revoke this credential permanently?',
    dangerDesc:
      'This action cannot be undone. All future requests authenticated with this key will fail immediately with 401 Unauthorized.',
    targetKey: 'Key Name',
    currentPrefix: 'Key Prefix',
    keyId: 'Key ID',
    warningNotice:
      'Make sure no active worker processes, microservices, or scheduled tasks depend on this credential before proceeding.',
    cancel: 'Cancel',
    confirm: 'Revoke key',
    revoking: 'Revoking key...',
  },
  columns: {
    name: 'Name',
    prefix: 'Key Prefix',
    scopes: 'Scopes',
    created: 'Created',
    lastUsed: 'Last Used',
    status: 'Status',
    actions: 'Actions',
  },
  table: {
    never: 'Never',
    rotate: 'Rotate',
    revoke: 'Revoke',
    revoked: 'Revoked',
    copyPrefix: 'Copy key prefix',
    copyId: 'Copy key ID',
  },
} as const;

export const webhooksCopy = {
  page: {
    title: pageCopy.webhooks.title,
    description: 'Send JobOrc events to your systems and monitor delivery health.',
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
    description: 'Destinations configured to receive JobOrc events.',
    emptyTitle: 'No webhook endpoints',
    emptyDescription: 'Connect JobOrc events to your external APIs and systems by creating your first endpoint.',
  },
  deliveries: {
    title: 'Recent Deliveries',
    description: 'Delivery attempts and inspection logs for this endpoint.',
    empty: 'No deliveries yet. Deliveries will appear here when JobOrc sends an event to this endpoint.',
    replay: 'Replay',
  },
  columns: {
    url: 'Endpoint URL',
    events: 'Subscribed Events',
    status: 'Status',
    created: 'Created',
    actions: 'Actions',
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
    urlPlaceholder: 'https://api.yourdomain.com/webhooks/joborc',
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
  columns: {
    name: 'Schedule Name',
    cron: 'Cron Expression',
    queueType: 'Queue / Type',
    status: 'Status',
    nextRun: 'Next Run',
    lastFired: 'Last Fired',
    actions: 'Actions',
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

export const auditCopy = {
  page: {
    title: 'Audit log',
    description: 'Organization-scoped activity and compliance events.',
  },
  actions: {
    refresh: 'Refresh',
    nextPage: 'Next page',
  },
  filters: {
    action: 'Action',
    actionPlaceholder: 'Filter by action…',
  },
  empty: {
    title: 'No audit events',
    description: 'No events have been recorded for this organization yet.',
  },
  columns: {
    action: 'Action',
    actor: 'Actor',
    time: 'Time',
  },
} as const;

export const workflowsCopy = {
  page: {
    title: 'Workflows',
    description: 'Durable workflow definitions with manual trigger. Steps run as JobOrc jobs.',
  },
  actions: {
    refresh: 'Refresh',
    create: 'Create draft',
    publish: 'Publish',
    trigger: 'Trigger',
  },
  empty: {
    title: 'No workflows yet',
    description: 'Create a draft with at least one job step, publish it, then trigger an execution.',
  },
  dialog: {
    title: 'Create workflow draft',
    nameLabel: 'Name',
    namePlaceholder: 'example-workflow',
    jobTypeLabel: 'First step job type',
    jobTypePlaceholder: 'example.task',
    cancel: 'Cancel',
    submit: 'Create draft',
  },
  columns: {
    name: 'Name',
    status: 'Status',
    version: 'Version',
    trigger: 'Trigger',
    actions: 'Actions',
  },
  executions: {
    title: 'Executions',
    empty: 'No executions yet. Publish and trigger a workflow to see runs here.',
    select: 'Select a workflow to inspect executions.',
  },
} as const;

export const alertsCopy = {
  page: {
    title: 'Alerts',
    description: 'Rules evaluated from usage and dead-letter metrics (job_failures, job_executions, dlq_depth).',
  },
  actions: {
    refresh: 'Refresh',
    create: 'Create rule',
    enable: 'Enable',
    disable: 'Disable',
  },
  empty: {
    title: 'No alert rules',
    description: 'Create a rule backed by JobOrc metrics. Arbitrary expressions are not supported.',
  },
  dialog: {
    title: 'Create alert rule',
    nameLabel: 'Name',
    namePlaceholder: 'failure-spike',
    conditionLabel: 'Condition',
    thresholdLabel: 'Threshold',
    cancel: 'Cancel',
    submit: 'Create rule',
  },
  conditions: [
    { value: 'job_failures', label: 'Job failures in window' },
    { value: 'job_executions', label: 'Job executions in window' },
    { value: 'dlq_depth', label: 'Dead-letter depth' },
  ] as const,
  columns: {
    name: 'Name',
    condition: 'Condition',
    threshold: 'Threshold',
    severity: 'Severity',
    state: 'State',
    actions: 'Actions',
  },
} as const;

export const logsCopy = {
  page: {
    title: 'Job log references',
    description:
      'Object references for a single job, plus short-lived signed download URLs when blob storage is configured.',
  },
  actions: {
    load: 'Load references',
  },
  filters: {
    jobId: 'Job ID',
    jobIdPlaceholder: 'job_…',
  },
  empty: {
    promptTitle: 'Enter a job ID',
    promptDescription: 'References are loaded from the job logs API for the active project.',
    title: 'No log references',
    description: 'This job has no stored log object references in the active project.',
  },
  columns: {
    objectKey: 'Object key',
    type: 'Type',
    bytes: 'Bytes',
    created: 'Created',
    access: 'Access',
  },
  access: 'Signed URL',
} as const;

export const billingCopy = {
  page: {
    title: pageCopy.billing.title,
    description: 'Plans, usage, quotas, and invoices for your billing account.',
  },
  actions: {
    refresh: 'Refresh',
    syncing: 'Syncing…',
    spendLimit: 'Spend limit',
    changePlan: 'Change plan',
    manageBilling: 'Manage billing',
    upgrade: 'Upgrade',
    downgrade: 'Downgrade',
    contactSales: 'Contact sales',
    compareFeatures: 'Compare all features',
    hideFeatures: 'Hide feature matrix',
  },
  summary: {
    currentSubscription: 'Current Subscription',
    activeStatus: 'Active',
    overageAllowed: 'Overage allowed',
    billingCycle: 'Billing cycle',
    resetsIn: 'Resets in',
    spendLimit: 'Spend limit',
    uncapped: 'Uncapped',
  },
  quotas: {
    title: 'Usage & Quotas',
    description: 'Aggregated consumption across all organizations and projects in your billing account.',
    jobExecutions: 'Job Executions',
    executionsSub: 'Metered units billed per run attempt. Resets at cycle close.',
    consumed: 'consumed',
    remaining: 'remaining',
    overageExecutions: 'overage executions',
    unlimited: 'Unlimited',
    quotaReached: 'Quota reached',
  },
  plans: {
    title: 'Subscription Plans',
    description: 'Choose the execution capacity and infrastructure features for your workload.',
    currentPlanBadge: 'Current plan',
    activePlanButton: 'Active plan',
    categories: {
      coreLimits: 'Core Limits',
      capabilities: 'Capabilities',
      teamEnterprise: 'Team & Enterprise',
    },
  },
  orgs: {
    title: 'Organizations in Billing',
    description: 'Workspaces and projects sharing this billing subscription and resource quotas.',
    manageTeam: 'Manage team',
    empty: 'No organizations found under this billing account.',
  },
  invoices: {
    title: 'Invoice History',
    description: 'Billing statements and receipts for your account.',
    emptyTitle: 'No invoices yet',
    emptyDescription: 'Invoices will appear here once your billing account has a billable transaction or cycle close.',
    receipt: 'Receipt',
    headers: {
      invoice: 'Invoice',
      period: 'Period',
      date: 'Date',
      amount: 'Amount',
      status: 'Status',
      action: 'Action',
    },
  },
  dialog: {
    upgradeTitle: 'Upgrade to',
    downgradeTitle: 'Downgrade to',
    spendLimitTitle: 'Spend Limit & Overage Controls',
    monthlyCapLabel: 'Monthly Spend Cap (USD)',
    monthlyCapPlaceholder: 'e.g. 100 (leave empty for uncapped)',
    monthlyCapHint: 'Sets the maximum billable overage allowed in a single billing period.',
    enforcementModeLabel: 'Cap Enforcement Mode',
    alertOnlyLabel: 'Alert only — send notifications without dropping jobs',
    hardStopLabel: 'Hard stop — halt job enqueueing once cap is reached',
    overageLabel: 'Allow execution overage',
    overageHint: 'When enabled, jobs continue processing beyond included plan capacity at standard metered rates.',
    cancel: 'Cancel',
    confirmUpgrade: 'Confirm upgrade',
    confirmDowngrade: 'Confirm downgrade',
    continueCheckout: 'Continue to checkout',
    openingCheckout: 'Opening checkout…',
    saveSettings: 'Save settings',
    applying: 'Applying change…',
    saving: 'Saving…',
  },
} as const;

