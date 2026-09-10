export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export type WorkerStatus = 'online' | 'offline' | 'draining';

export type QueueHealth = 'healthy' | 'degraded' | 'paused';

export interface Job {
  id: string;
  jobType: string;
  queue: string;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt: string;
  durationMs?: number;
  errorMessage?: string;
  payload?: Record<string, unknown>;
  workerId?: string;
  projectId?: string;
}

export interface JobAttempt {
  id: string;
  attempt: number;
  status: JobStatus;
  startedAt: string;
  finishedAt?: string;
  durationMs?: number;
  errorMessage?: string;
  workerId?: string;
}

export interface Queue {
  name: string;
  health: QueueHealth;
  depth: number;
  processing: number;
  delayed?: number;
  failed: number;
  retrying?: number;
  workersCount?: number;
  avgRuntimeMs?: number;
  throughputPerMin: number;
  paused: boolean;
  description?: string;
}

export interface Worker {
  id: string;
  name: string;
  status: WorkerStatus;
  concurrency: number;
  activeJobs: number;
  queues: string[];
  lastHeartbeatAt: string;
  version?: string;
  host?: string;
  region?: string;
  cpuUsage?: number;
  memoryUsage?: number;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt?: string;
  scopes: string[];
  revoked: boolean;
  projectId?: string;
}

export interface MetricPoint {
  t: string;
  throughput: number;
  failures: number;
  latencyP50?: number;
  latencyP95?: number;
  latencyP99?: number;
  queueDepth?: number;
  concurrency?: number;
}

export interface OverviewMetrics {
  jobsPerMin: number;
  queueCount: number;
  failures: number;
  workersOnline: number;
  avgRuntimeMs: number;
  totalJobsToday?: number;
  uptimePercentage?: number;
  retryRate?: number;
  p95LatencyMs?: number;
  successRate?: number;
}

export type AlertCategory =
  | 'queue'
  | 'worker'
  | 'api'
  | 'scheduler'
  | 'infrastructure'
  | 'authentication';

export interface AlertItem {
  id: string;
  severity: 'info' | 'warning' | 'danger';
  category?: AlertCategory;
  title: string;
  message: string;
  createdAt: string;
  acknowledged?: boolean;
  affectedResource?: string;
  rootCause?: string;
}

export interface Schedule {
  id: string;
  name: string;
  cron: string;
  queue: string;
  jobType: string;
  enabled: boolean;
  nextRunAt: string;
  lastRunStatus?: 'succeeded' | 'failed';
}

export interface WorkflowStep {
  name: string;
  status: 'succeeded' | 'running' | 'failed' | 'queued';
  durationMs?: number;
}

export interface Workflow {
  id: string;
  name: string;
  status: 'active' | 'draft' | 'paused' | 'degraded';
  steps: number;
  stepDetails?: WorkflowStep[];
  updatedAt: string;
  runsToday?: number;
  successRate?: number;
  activeJobs?: number;
}

export interface Deployment {
  id: string;
  version: string;
  commitHash: string;
  commitMessage: string;
  branch: string;
  author: string;
  deployedAt: string;
  status: 'live' | 'canary' | 'rolling_back' | 'failed';
  canaryPercentage?: number;
  workersUpdated: number;
  totalWorkers: number;
}

export interface ApiUsageMetric {
  category: string;
  requests24h: number;
  errorRate: number;
  avgLatencyMs: number;
  trend: string;
}

export interface Integration {
  id: string;
  name: string;
  category: string;
  connected: boolean;
  description: string;
}

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  resource: string;
  createdAt: string;
}

export interface LogLine {
  id: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  source: string;
  createdAt: string;
}

