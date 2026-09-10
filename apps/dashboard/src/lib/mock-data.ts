import type {
  AlertItem,
  ApiKey,
  AuditEvent,
  Integration,
  Job,
  JobAttempt,
  LogLine,
  MetricPoint,
  OverviewMetrics,
  Queue,
  Schedule,
  Worker,
  Workflow,
} from '@/types/models';

const now = Date.now();
const iso = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();

export const mockJobs: Job[] = [
  {
    id: 'job_01HQ8X2K9M4N7P',
    jobType: 'email.send',
    queue: 'default',
    status: 'succeeded',
    attempts: 1,
    maxAttempts: 3,
    createdAt: iso(12),
    updatedAt: iso(11),
    durationMs: 842,
    payload: { to: 'user@example.com', template: 'welcome' },
    workerId: 'wkr_edge_01',
  },
  {
    id: 'job_01HQ8X3L0N5P8Q',
    jobType: 'image.resize',
    queue: 'media',
    status: 'running',
    attempts: 1,
    maxAttempts: 5,
    createdAt: iso(3),
    updatedAt: iso(1),
    payload: { assetId: 'ast_9f2', width: 1280 },
    workerId: 'wkr_media_02',
  },
  {
    id: 'job_01HQ8X4M1P6Q9R',
    jobType: 'billing.invoice',
    queue: 'critical',
    status: 'failed',
    attempts: 3,
    maxAttempts: 3,
    createdAt: iso(45),
    updatedAt: iso(20),
    durationMs: 1204,
    errorMessage: 'Stripe API timeout after 30s',
    payload: { invoiceId: 'inv_4481' },
    workerId: 'wkr_edge_01',
  },
  {
    id: 'job_01HQ8X5N2Q7R0S',
    jobType: 'webhook.deliver',
    queue: 'default',
    status: 'retrying',
    attempts: 2,
    maxAttempts: 5,
    createdAt: iso(8),
    updatedAt: iso(2),
    errorMessage: 'HTTP 502 from endpoint',
    payload: { url: 'https://hooks.acme.test/events' },
  },
  {
    id: 'job_01HQ8X6P3R8S1T',
    jobType: 'report.generate',
    queue: 'batch',
    status: 'queued',
    attempts: 0,
    maxAttempts: 2,
    createdAt: iso(1),
    updatedAt: iso(1),
    payload: { reportId: 'rpt_weekly' },
  },
  {
    id: 'job_01HQ8X7Q4S9T2U',
    jobType: 'email.send',
    queue: 'default',
    status: 'cancelled',
    attempts: 0,
    maxAttempts: 3,
    createdAt: iso(90),
    updatedAt: iso(88),
    payload: { to: 'cancel@example.com' },
  },
];

export const mockJobAttempts: Record<string, JobAttempt[]> = {
  job_01HQ8X4M1P6Q9R: [
    {
      id: 'att_1',
      attempt: 1,
      status: 'failed',
      startedAt: iso(44),
      finishedAt: iso(43),
      durationMs: 30120,
      errorMessage: 'Stripe API timeout after 30s',
      workerId: 'wkr_edge_01',
    },
    {
      id: 'att_2',
      attempt: 2,
      status: 'failed',
      startedAt: iso(35),
      finishedAt: iso(34),
      durationMs: 30080,
      errorMessage: 'Stripe API timeout after 30s',
      workerId: 'wkr_edge_01',
    },
    {
      id: 'att_3',
      attempt: 3,
      status: 'failed',
      startedAt: iso(22),
      finishedAt: iso(20),
      durationMs: 1204,
      errorMessage: 'Stripe API timeout after 30s',
      workerId: 'wkr_edge_01',
    },
  ],
};

export const mockQueues: Queue[] = [
  {
    name: 'default',
    health: 'healthy',
    depth: 14,
    processing: 3,
    failed: 1,
    throughputPerMin: 42,
    paused: false,
    description: 'General purpose jobs',
  },
  {
    name: 'critical',
    health: 'degraded',
    depth: 6,
    processing: 1,
    failed: 4,
    throughputPerMin: 8,
    paused: false,
    description: 'Billing and auth-critical work',
  },
  {
    name: 'media',
    health: 'healthy',
    depth: 2,
    processing: 2,
    failed: 0,
    throughputPerMin: 11,
    paused: false,
  },
  {
    name: 'batch',
    health: 'paused',
    depth: 120,
    processing: 0,
    failed: 0,
    throughputPerMin: 0,
    paused: true,
    description: 'Nightly reports — paused for deploy',
  },
];

export const mockWorkers: Worker[] = [
  {
    id: 'wkr_edge_01',
    name: 'edge-01',
    status: 'online',
    concurrency: 8,
    activeJobs: 2,
    queues: ['default', 'critical'],
    lastHeartbeatAt: iso(0.2),
    version: '1.4.2',
    host: 'edge-01.us-east-1',
  },
  {
    id: 'wkr_media_02',
    name: 'media-02',
    status: 'online',
    concurrency: 4,
    activeJobs: 1,
    queues: ['media'],
    lastHeartbeatAt: iso(0.4),
    version: '1.4.2',
    host: 'media-02.us-east-1',
  },
  {
    id: 'wkr_batch_03',
    name: 'batch-03',
    status: 'draining',
    concurrency: 16,
    activeJobs: 0,
    queues: ['batch'],
    lastHeartbeatAt: iso(1),
    version: '1.4.1',
    host: 'batch-03.us-west-2',
  },
  {
    id: 'wkr_legacy_04',
    name: 'legacy-04',
    status: 'offline',
    concurrency: 4,
    activeJobs: 0,
    queues: ['default'],
    lastHeartbeatAt: iso(45),
    version: '1.3.0',
    host: 'legacy-04.us-east-1',
  },
];

export const mockOverviewMetrics: OverviewMetrics = {
  jobsPerMin: 61,
  queueCount: 4,
  failures: 5,
  workersOnline: 2,
  avgRuntimeMs: 912,
};

export const mockThroughput: MetricPoint[] = Array.from({ length: 24 }, (_, i) => ({
  t: `${String(i).padStart(2, '0')}:00`,
  throughput: 40 + Math.round(Math.sin(i / 3) * 18) + (i % 5),
  failures: Math.max(0, Math.round(Math.cos(i / 2) * 3) + (i % 4 === 0 ? 4 : 1)),
}));

export const mockAlerts: AlertItem[] = [
  {
    id: 'al_1',
    severity: 'danger',
    title: 'critical queue failures',
    message: 'Failure rate > 20% over 15m',
    createdAt: iso(18),
  },
  {
    id: 'al_2',
    severity: 'warning',
    title: 'Worker offline',
    message: 'legacy-04 missed heartbeats',
    createdAt: iso(40),
  },
  {
    id: 'al_3',
    severity: 'info',
    title: 'batch paused',
    message: 'Queue batch paused by deploy window',
    createdAt: iso(60),
  },
];

export const mockApiKeys: ApiKey[] = [
  {
    id: 'key_1',
    name: 'SDK production',
    prefix: 'jk_live_8f2a',
    createdAt: iso(60 * 24 * 12),
    lastUsedAt: iso(5),
    scopes: ['jobs:write', 'jobs:read'],
    revoked: false,
  },
  {
    id: 'key_2',
    name: 'CI staging',
    prefix: 'jk_test_1c9b',
    createdAt: iso(60 * 24 * 30),
    lastUsedAt: iso(120),
    scopes: ['jobs:write'],
    revoked: false,
  },
  {
    id: 'key_3',
    name: 'Old webhook',
    prefix: 'jk_live_00aa',
    createdAt: iso(60 * 24 * 90),
    scopes: ['jobs:read'],
    revoked: true,
  },
];

export const mockSchedules: Schedule[] = [
  {
    id: 'sch_1',
    name: 'Weekly report',
    cron: '0 9 * * 1',
    queue: 'batch',
    jobType: 'report.generate',
    enabled: true,
    nextRunAt: iso(-60 * 24),
  },
  {
    id: 'sch_2',
    name: 'Hourly cleanup',
    cron: '15 * * * *',
    queue: 'default',
    jobType: 'cleanup.stale',
    enabled: true,
    nextRunAt: iso(-45),
  },
];

export const mockWorkflows: Workflow[] = [
  {
    id: 'wf_1',
    name: 'Onboarding sequence',
    status: 'active',
    steps: 4,
    updatedAt: iso(200),
  },
  {
    id: 'wf_2',
    name: 'Invoice → notify',
    status: 'draft',
    steps: 3,
    updatedAt: iso(400),
  },
];

export const mockIntegrations: Integration[] = [
  {
    id: 'int_slack',
    name: 'Slack',
    category: 'Notifications',
    connected: true,
    description: 'Post failure alerts to a channel.',
  },
  {
    id: 'int_webhook',
    name: 'Webhooks',
    category: 'Events',
    connected: true,
    description: 'Forward job lifecycle events outbound.',
  },
  {
    id: 'int_datadog',
    name: 'Datadog',
    category: 'Observability',
    connected: false,
    description: 'Export metrics to Datadog.',
  },
  {
    id: 'int_pagerduty',
    name: 'PagerDuty',
    category: 'Incident',
    connected: false,
    description: 'Page on critical queue failure rules.',
  },
];

export const mockAudit: AuditEvent[] = [
  {
    id: 'aud_1',
    actor: 'manish@jobinn.dev',
    action: 'api_key.create',
    resource: 'key_1',
    createdAt: iso(60 * 24 * 12),
  },
  {
    id: 'aud_2',
    actor: 'manish@jobinn.dev',
    action: 'queue.pause',
    resource: 'batch',
    createdAt: iso(60),
  },
  {
    id: 'aud_3',
    actor: 'ci@jobinn.dev',
    action: 'job.replay',
    resource: 'job_01HQ8X4M1P6Q9R',
    createdAt: iso(25),
  },
];

export const mockLogs: LogLine[] = [
  {
    id: 'log_1',
    level: 'info',
    message: 'Worker edge-01 claimed job_01HQ8X3L0N5P8Q',
    source: 'worker',
    createdAt: iso(1),
  },
  {
    id: 'log_2',
    level: 'error',
    message: 'Stripe API timeout after 30s',
    source: 'job',
    createdAt: iso(20),
  },
  {
    id: 'log_3',
    level: 'warn',
    message: 'legacy-04 heartbeat missed',
    source: 'control',
    createdAt: iso(40),
  },
];

/** Simulates a short network delay for skeleton UX demos. */
export async function withMockDelay<T>(data: T, ms = 280): Promise<T> {
  await new Promise((r) => setTimeout(r, ms));
  return data;
}

export function getJobById(id: string): Job | undefined {
  return mockJobs.find((j) => j.id === id);
}

export function getQueueByName(name: string): Queue | undefined {
  return mockQueues.find((q) => q.name === name);
}

export function getWorkerById(id: string): Worker | undefined {
  return mockWorkers.find((w) => w.id === id);
}
