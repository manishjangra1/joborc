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
  failed: number;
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
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt?: string;
  scopes: string[];
  revoked: boolean;
}

export interface MetricPoint {
  t: string;
  throughput: number;
  failures: number;
}

export interface OverviewMetrics {
  jobsPerMin: number;
  queueCount: number;
  failures: number;
  workersOnline: number;
  avgRuntimeMs: number;
}

export interface AlertItem {
  id: string;
  severity: 'info' | 'warning' | 'danger';
  title: string;
  message: string;
  createdAt: string;
}

export interface Schedule {
  id: string;
  name: string;
  cron: string;
  queue: string;
  jobType: string;
  enabled: boolean;
  nextRunAt: string;
}

export interface Workflow {
  id: string;
  name: string;
  status: 'active' | 'draft' | 'paused';
  steps: number;
  updatedAt: string;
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
