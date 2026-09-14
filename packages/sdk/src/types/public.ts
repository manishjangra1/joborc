/**
 * @joborc/sdk — Public TypeScript types and interfaces (P7-02 / P7-03 / P7-10)
 */

export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'retrying' | 'cancelled';

/**
 * Handle returned from `jobs.enqueue(...)` (PC-01).
 */
export interface JobHandle {
  readonly id: string;
  readonly projectId: string;
  readonly queue: string;
  readonly jobType: string;
  readonly status: JobStatus;
  readonly createdAt: string;
  readonly priority?: number;
  readonly runAt?: string;
  readonly attemptCount?: number;
  readonly maxAttempts?: number;
  /** True when the server replayed an idempotent enqueue response */
  readonly idempotencyReplayed?: boolean;
}

/**
 * Full job representation returned from `jobs.get(id)`. Includes payload and attempt metadata.
 */
export interface Job extends JobHandle {
  readonly queueId?: string;
  readonly payload: unknown;
  readonly lastErrorCode?: string | null;
  readonly lastErrorMessage?: string | null;
  readonly updatedAt: string;
  readonly startedAt?: string | null;
  readonly finishedAt?: string | null;
  readonly version?: number;
}

/**
 * Summary representation returned from `jobs.list()`. Omits large payload bodies for bandwidth efficiency.
 */
export type JobSummary = Omit<Job, 'payload'>;

export interface CursorPage<T> {
  readonly data: T[];
  readonly nextCursor?: string | null;
}

export interface EnqueueOptions {
  /** Target queue name. Defaults to client defaultQueue or "default". */
  queue?: string;
  /** Job execution priority (e.g. 0 to 100). */
  priority?: number;
  /** Target execution time as an ISO string or Date. Mutually exclusive with `delaySeconds`. */
  runAt?: Date | string;
  /** Delay before the job becomes eligible to run in seconds. Mutually exclusive with `runAt`. */
  delaySeconds?: number;
  /** Maximum attempt retries on the server before marking job failed. */
  maxAttempts?: number;
  /** Visibility / lease timeout in seconds. */
  timeoutSeconds?: number;
  /** Custom business idempotency key. When omitted, SDK auto-generates a UUID (ADR-SDK-003). */
  idempotencyKey?: string;
  /** When true, explicitly omits the Idempotency-Key header (discouraged). */
  disableIdempotencyKey?: boolean;
  /** Application metadata string dictionary. */
  metadata?: Record<string, string>;
  /** Optional payload schema version identifier. */
  payloadSchemaVersion?: string;
}

export interface ListJobsParams {
  status?: JobStatus;
  queue?: string;
  jobType?: string;
  cursor?: string;
  limit?: number;
}

export interface ReplayOptions {
  /** When true, resets attempt counter back to 0 on the server. Default: false */
  resetAttempts?: boolean;
}

export interface Queue {
  readonly id: string;
  readonly projectId: string;
  readonly name: string;
  readonly description?: string | null;
  readonly concurrencyLimit: number;
  readonly defaultPriority: number;
  readonly visibilityTimeoutSeconds: number;
  readonly rateLimitPerSecond?: number | null;
  readonly isPaused: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateQueueInput {
  name: string;
  description?: string;
  concurrencyLimit?: number;
  visibilityTimeoutSeconds?: number;
  defaultPriority?: number;
  rateLimitPerSecond?: number;
}

export interface UpdateQueueInput {
  description?: string | null;
  concurrencyLimit?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
  isPaused?: boolean;
}

export interface Schedule {
  readonly id: string;
  readonly projectId: string;
  readonly name: string;
  readonly cron?: string;
  readonly cronExpression?: string | null;
  readonly timezone?: string;
  readonly jobType: string;
  readonly payload?: unknown;
  readonly queue?: string;
  readonly status?: 'active' | 'paused' | 'archived';
  readonly isPaused?: boolean;
  readonly nextRunAt?: string | null;
  readonly lastRunAt?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateScheduleInput {
  name: string;
  cron?: string;
  cronExpression?: string;
  kind?: 'cron' | 'one_shot';
  timezone?: string;
  jobType: string;
  payload?: unknown;
  queue?: string;
}

export interface UpdateScheduleInput {
  cron?: string;
  timezone?: string;
  payload?: unknown;
  queue?: string;
  isPaused?: boolean;
}

export interface ScheduleRun {
  readonly id: string;
  readonly scheduleId: string;
  readonly jobId?: string;
  readonly scheduledFor: string;
  readonly status: string;
  readonly createdAt: string;
}

export interface WorkerPresence {
  readonly workerId: string;
  readonly hostname?: string;
  readonly activeJobsCount?: number;
  readonly lastHeartbeatAt: string;
}

export interface ClaimRequest {
  workerId: string;
  queues?: string[];
  limit?: number;
  waitSeconds?: number;
}

export interface ClaimedJob {
  readonly id: string;
  readonly queue: string;
  readonly jobType: string;
  readonly attemptNumber: number;
  readonly payload: unknown;
  readonly priority: number;
  readonly leaseToken: string;
  readonly visibilityTimeoutSeconds: number;
  readonly traceparent?: string;
}

export interface ClaimResponse {
  readonly jobs: ClaimedJob[];
}

export interface JobContext {
  readonly jobId: string;
  readonly queue: string;
  readonly jobType: string;
  readonly attemptNumber: number;
  readonly leaseToken: string;
  readonly visibilityTimeoutSeconds: number;
  readonly signal: AbortSignal;
  readonly traceparent?: string;
  /** Heartbeat helper to extend visibility lease */
  heartbeat: () => Promise<void>;
  /** Logger helper scoped to the job */
  log: (msg: string, fields?: Record<string, unknown>) => void;
}

export type JobHandler<TPayload = unknown, TResult = unknown> = (
  payload: TPayload,
  ctx: JobContext
) => Promise<TResult | void>;

export interface WorkerConfig {
  /** Queues to pull jobs from. Defaults to all or default queue. */
  queues?: string[];
  /** Maximum number of concurrent jobs to process simultaneously in this worker. Default: 1 */
  concurrency?: number;
  /** Registered job handlers keyed by jobType. */
  handlers: Record<string, JobHandler<any, any>>;
  /** Worker-specific API key override (e.g. `jw_...`). Falls back to client API key. */
  apiKey?: string;
  /** Unique worker identifier. Auto-generated if omitted (hostname:pid:uuid). */
  workerId?: string;
  /** Long-poll wait time in seconds for claim calls (max 25s). Default: 20 */
  waitSeconds?: number;
  /** Maximum jobs claimed per poll. Default: min(concurrency, 32) */
  claimLimit?: number;
  /** Interval in milliseconds between background heartbeats. Defaults to half visibilityTimeout. */
  heartbeatIntervalMs?: number;
  /** Error listener callback. */
  onError?: (err: unknown, job?: ClaimedJob) => void;
}

export interface WorkerManager {
  /** Starts the background worker claim loop. */
  start(): Promise<void>;
  /** Stops claiming and drains in-flight jobs up to `drainTimeoutMs`. */
  stop(options?: { drainTimeoutMs?: number }): Promise<void>;
  /** Whether the worker is currently active and pulling jobs. */
  readonly running: boolean;
}

export interface JobsClient {
  /**
   * Enqueue a new job onto JobOrc (PC-01).
   * @param jobType The type/name identifier of the job (e.g. "email.send")
   * @param payload The JSON-serializable payload data
   * @param options Enqueue options including delay, priority, queue, idempotencyKey
   */
  enqueue<TPayload = unknown>(
    jobType: string,
    payload: TPayload,
    options?: EnqueueOptions
  ): Promise<JobHandle>;

  /** Fetch full details and payload of a job by ID. */
  get(jobId: string): Promise<Job>;

  /** List jobs with cursor pagination and optional filters. */
  list(params?: ListJobsParams): Promise<CursorPage<JobSummary>>;

  /** Cancel a queued or running job. */
  cancel(jobId: string): Promise<Job>;

  /** Replay a failed or cancelled job. */
  replay(jobId: string, options?: ReplayOptions): Promise<Job>;
}

export interface QueuesClient {
  create(input: CreateQueueInput): Promise<Queue>;
  get(queueName: string): Promise<Queue>;
  list(params?: { cursor?: string; limit?: number }): Promise<CursorPage<Queue>>;
  update(queueName: string, patch: UpdateQueueInput): Promise<Queue>;
}

export interface SchedulesClient {
  create(input: CreateScheduleInput, options?: { idempotencyKey?: string }): Promise<Schedule>;
  get(scheduleId: string): Promise<Schedule>;
  list(params?: { cursor?: string; limit?: number }): Promise<CursorPage<Schedule>>;
  update(scheduleId: string, patch: UpdateScheduleInput): Promise<Schedule>;
  pause(scheduleId: string): Promise<Schedule>;
  resume(scheduleId: string): Promise<Schedule>;
  listRuns(scheduleId: string, params?: { cursor?: string; limit?: number }): Promise<CursorPage<ScheduleRun>>;
}

export interface WorkersClient {
  claim(input: ClaimRequest): Promise<ClaimResponse>;
  heartbeat(input: { leaseToken: string }): Promise<{ ok: true; expiresAt: string }>;
  complete(input: { jobId: string; leaseToken: string }): Promise<{ id: string; status: 'succeeded' }>;
  fail(input: {
    jobId: string;
    leaseToken: string;
    errorCode: string;
    errorMessage: string;
    retryable?: boolean;
  }): Promise<{ id: string; status: 'retrying' | 'failed' }>;
  list(): Promise<WorkerPresence[]>;
}

export interface JobOrcClient {
  readonly jobs: JobsClient;
  readonly queues: QueuesClient;
  readonly schedules: SchedulesClient;
  readonly workers: WorkersClient;
  /** Factory to create a Node.js WorkerManager instance. */
  worker(config: WorkerConfig): WorkerManager;
}
