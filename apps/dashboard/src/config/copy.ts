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
  metrics: {
    title: 'Metrics',
    description: 'Throughput, latency, and failure rates.',
  },
  schedules: {
    title: 'Scheduler',
    description: 'Cron schedules that enqueue recurring jobs.',
  },
  workflows: {
    title: 'Workflows',
    description: 'Multi-step job graphs and orchestration.',
  },
  logs: {
    title: 'Logs',
    description: 'Structured log explorer for jobs and workers.',
  },
  alerts: {
    title: 'Alerts',
    description: 'Rules and recent alert activity.',
  },
  integrations: {
    title: 'Integrations',
    description: 'Connect Slack, webhooks, and observability tools.',
  },
  settings: {
    title: 'Settings',
    description: 'Project preferences and configuration hub.',
  },
  apiKeys: {
    title: 'API keys',
    description: 'Create and revoke SDK credentials.',
  },
  billing: {
    title: 'Billing',
    description: 'Plan, usage, and invoices.',
  },
  organizations: {
    title: 'Team',
    description: 'Members, roles, and organization settings.',
  },
  audit: {
    title: 'Audit log',
    description: 'Security-relevant actions across the project.',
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
