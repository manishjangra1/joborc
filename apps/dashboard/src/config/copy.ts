export const pageCopy = {
  overview: {
    title: 'Overview',
    description: 'Project ops snapshot — health, throughput, and recent jobs.',
  },
  jobs: {
    title: 'Jobs',
    description: 'Browse and diagnose jobs across all queues.',
  },
  jobDetail: {
    title: 'Job detail',
    description: 'Attempts, payload, and lifecycle timeline.',
  },
  queues: {
    title: 'Queues',
    description: 'Depth, health, and throughput by queue.',
  },
  queueDetail: {
    title: 'Queue detail',
    description: 'Queue configuration and live depth.',
  },
  workers: {
    title: 'Workers',
    description: 'Connected workers and heartbeat status.',
  },
  workerDetail: {
    title: 'Worker detail',
    description: 'Concurrency, queues, and recent activity.',
  },
  deadLetter: {
    title: 'Dead letter',
    description: 'Jobs that exhausted retries and need attention.',
  },
  metrics: {
    title: 'Metrics',
    description: 'Usage summaries and export jobs for this project.',
  },
  schedules: {
    title: 'Scheduler',
    description: 'Cron schedules that enqueue recurring jobs.',
  },
  webhooks: {
    title: 'Webhooks',
    description: 'Notification preferences, endpoints, and delivery replay.',
  },
  settings: {
    title: 'Settings',
    description: 'Account security, theme, and configuration hub.',
  },
  apiKeys: {
    title: 'API keys',
    description: 'Create, rotate, and revoke SDK credentials.',
  },
  billing: {
    title: 'Billing',
    description: 'Plan, usage, spend limits, and invoices.',
  },
  organizations: {
    title: 'Team',
    description: 'Members, invitations, roles, and projects.',
  },
  login: {
    title: 'Sign in',
    description: 'Access your Jobinn dashboard.',
  },
  signup: {
    title: 'Create account',
    description: 'Start observing jobs in minutes.',
  },
  selectWorkspace: {
    title: 'Select workspace',
    description: 'Choose an organization and project to open the console.',
  },
  landing: {
    title: 'Jobinn',
    description: 'See every job. Diagnose every failure.',
  },
} as const;
