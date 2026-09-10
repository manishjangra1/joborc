export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export interface Job {
  id: string;
  projectId?: string;
  jobType: string;
  queue: string;
  queueId?: string;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  updatedAt: string;
  startedAt?: string | null;
  finishedAt?: string | null;
  errorMessage?: string | null;
  errorCode?: string | null;
  payload?: unknown;
  workerId?: string | null;
  priority?: number;
  runAt?: string;
}

export interface JobTimelineEvent {
  id: string;
  jobId: string;
  attemptId?: string | null;
  eventType: string;
  occurredAt: string;
  attrs: Record<string, unknown>;
  requestId?: string | null;
  traceId?: string | null;
}

export interface JobLogRef {
  id: string;
  jobId: string;
  attemptId?: string | null;
  blobKey: string;
  contentType: string;
  byteSize: number;
  contentSha256?: string | null;
  compression?: string | null;
  createdAt: string;
}

export interface Queue {
  id: string;
  projectId: string;
  name: string;
  description?: string | null;
  concurrencyLimit: number;
  defaultPriority: number;
  visibilityTimeoutSeconds: number;
  rateLimitPerSecond?: number | null;
  isPaused: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Worker {
  id: string;
  projectId: string;
  queues: string[];
  version?: string;
  startedAt: string;
  lastHeartbeatAt: string;
  lastClaimAt: string;
  activeJobCount: number;
}

export interface Schedule {
  id: string;
  name: string;
  cron: string;
  queue?: string;
  jobType: string;
  enabled: boolean;
  nextRunAt?: string;
  lastRunAt?: string;
  isPaused?: boolean;
}

export interface DeadLetterJob {
  id: string;
  projectId: string;
  jobId: string;
  queueId: string;
  reasonCode: string;
  reasonDetail?: string | null;
  lastAttemptId?: string | null;
  deadLetteredAt: string;
  redrivenAt?: string | null;
  createdAt: string;
  jobType?: string;
  status?: string;
  attemptCount?: number;
}

export interface MetricsUsage {
  organizationId: string;
  projectId?: string | null;
  periodStart: string;
  periodEnd: string;
  granularity: 'hour' | 'day';
  dimensions: {
    executions: number;
    computeBuckets?: {
      le1s: number;
      le10s: number;
      le60s: number;
      le15m: number;
      gt15m: number;
    };
    [key: string]: unknown;
  };
  series?: Record<string, Array<{ bucketStart: string; quantity: number }>>;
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

/** Chart point for metrics series derived from the usage API (not fabricated). */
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
