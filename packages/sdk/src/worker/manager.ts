/**
 * @joborc/sdk — Node.js WorkerManager Runtime (P7-01 / P7-10 / P4-WR-API)
 */
import { hostname } from 'node:os';
import { randomUUID } from 'node:crypto';
import { ResolvedJobOrcConfig } from '../config.js';
import { JobOrcValidationError } from '../errors/types.js';
import { JobOrcWorkerError } from '../errors/worker-error.js';
import { DefaultHttpTransport } from '../http/transport.js';
import { WorkersResource } from '../resources/workers.js';
import {
  ClaimedJob,
  JobContext,
  WorkerConfig,
  WorkerManager,
  WorkersClient,
} from '../types/public.js';
import { HeartbeatTracker } from './heartbeat.js';

export class WorkerManagerImpl implements WorkerManager {
  private isRunning = false;
  private inFlightCount = 0;
  private readonly inFlightJobs = new Map<string, { abortController: AbortController; promise: Promise<void> }>();
  private readonly workersClient: WorkersClient;
  private readonly workerId: string;
  private readonly concurrency: number;
  private readonly waitSeconds: number;
  private readonly claimLimit: number;
  private readonly heartbeatIntervalMs?: number;
  private slotResolvers: Array<() => void> = [];
  private loopPromise?: Promise<void>;
  private loopAbortController?: AbortController;

  constructor(
    private readonly config: ResolvedJobOrcConfig,
    private readonly workerConfig: WorkerConfig
  ) {
    if (!workerConfig.handlers || Object.keys(workerConfig.handlers).length === 0) {
      throw new JobOrcValidationError('JOBORC: WorkerConfig must provide at least one handler in `handlers`.', {
        code: 'JOBORC-VALIDATION-MISSING_WORKER_HANDLERS',
      });
    }

    this.concurrency = Math.max(workerConfig.concurrency ?? 1, 1);
    this.claimLimit = Math.min(Math.max(workerConfig.claimLimit ?? this.concurrency, 1), 32);
    this.waitSeconds = Math.min(Math.max(workerConfig.waitSeconds ?? 20, 0), 25);
    this.heartbeatIntervalMs = workerConfig.heartbeatIntervalMs;

    this.workerId =
      workerConfig.workerId ??
      `${hostname() || 'worker'}:${typeof process !== 'undefined' ? process.pid : '1'}:${randomUUID().slice(0, 8)}`;

    // Create a dedicated workers client if apiKey is overridden
    if (workerConfig.apiKey && workerConfig.apiKey !== config.apiKey) {
      const workerResolvedConfig = {
        ...config,
        apiKey: workerConfig.apiKey,
      };
      const transport = new DefaultHttpTransport(workerResolvedConfig);
      this.workersClient = new WorkersResource(workerResolvedConfig, transport);
    } else {
      const transport = new DefaultHttpTransport(config);
      this.workersClient = new WorkersResource(config, transport);
    }
  }

  get running(): boolean {
    return this.isRunning;
  }

  async start(): Promise<void> {
    if (this.isRunning) return;

    this.isRunning = true;
    this.loopAbortController = new AbortController();
    this.loopPromise = this.runLoop(this.loopAbortController.signal);
  }

  async stop(options?: { drainTimeoutMs?: number }): Promise<void> {
    if (!this.isRunning) return;

    this.isRunning = false;

    // Abort the polling wait
    if (this.loopAbortController) {
      this.loopAbortController.abort();
      this.loopAbortController = undefined;
    }

    // Wake up any slot waiters so loop can exit
    this.notifySlotAvailable();

    const drainTimeoutMs = options?.drainTimeoutMs ?? 30000;

    // Wait for in-flight jobs to finish or deadline
    if (this.inFlightJobs.size > 0) {
      const promises = Array.from(this.inFlightJobs.values()).map((item) => item.promise);

      const timeoutPromise = new Promise<void>((resolve) => {
        const t = setTimeout(() => {
          // Abort remaining in-flight tasks after deadline
          for (const item of this.inFlightJobs.values()) {
            item.abortController.abort(new Error(`Drain timeout exceeded (${drainTimeoutMs}ms)`));
          }
          resolve();
        }, drainTimeoutMs);
        if (typeof t.unref === 'function') t.unref();
      });

      await Promise.race([Promise.allSettled(promises), timeoutPromise]);
    }

    if (this.loopPromise) {
      await Promise.race([this.loopPromise.catch(() => { }), Promise.resolve()]);
      this.loopPromise = undefined;
    }
  }

  private async runLoop(signal: AbortSignal): Promise<void> {
    while (this.isRunning && !signal.aborted) {
      // 1. Wait for available concurrency slots
      while (this.inFlightCount >= this.concurrency && this.isRunning && !signal.aborted) {
        await this.waitForSlot(signal);
      }

      if (!this.isRunning || signal.aborted) break;

      const availableSlots = this.concurrency - this.inFlightCount;
      const limit = Math.min(availableSlots, this.claimLimit);

      let claimedJobs: ClaimedJob[] = [];
      try {
        const claimRes = await this.workersClient.claim({
          workerId: this.workerId,
          queues: this.workerConfig.queues,
          limit,
          waitSeconds: this.waitSeconds,
        });
        claimedJobs = claimRes.jobs ?? [];
      } catch (err: unknown) {
        if (!this.isRunning || signal.aborted) break;
        this.workerConfig.onError?.(err);
        // On error, sleep a small backoff before polling again
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }

      // If no jobs were returned and waitSeconds was 0, pause briefly to avoid CPU spin
      if (claimedJobs.length === 0 && this.waitSeconds === 0) {
        await new Promise((r) => setTimeout(r, 10));
      }

      // 2. Dispatch claimed jobs
      for (const job of claimedJobs) {
        if (!this.isRunning) break;
        this.inFlightCount++;
        const jobAbortController = new AbortController();

        const jobPromise = this.processJob(job, jobAbortController.signal).finally(() => {
          this.inFlightJobs.delete(job.id);
          this.inFlightCount = Math.max(0, this.inFlightCount - 1);
          this.notifySlotAvailable();
        });

        this.inFlightJobs.set(job.id, {
          abortController: jobAbortController,
          promise: jobPromise,
        });
      }
    }
  }

  private async processJob(job: ClaimedJob, signal: AbortSignal): Promise<void> {
    const handler = this.workerConfig.handlers[job.jobType];

    // Case: No handler registered -> fail non-retryable
    if (!handler) {
      try {
        await this.workersClient.fail({
          jobId: job.id,
          leaseToken: job.leaseToken,
          errorCode: 'JOBORC-WORKER-UNKNOWN_TYPE',
          errorMessage: `No handler registered for jobType "${job.jobType}".`,
          retryable: false,
        });
      } catch (err: unknown) {
        this.workerConfig.onError?.(err, job);
      }
      return;
    }

    // Start background heartbeat
    const intervalMs =
      this.heartbeatIntervalMs ??
      Math.max(2000, Math.round(((job.visibilityTimeoutSeconds || 30) * 1000) / 2));

    const tracker = new HeartbeatTracker(this.workersClient, job.leaseToken, intervalMs, (err) => {
      this.workerConfig.onError?.(err, job);
    });
    tracker.start();

    const ctx: JobContext = {
      jobId: job.id,
      queue: job.queue,
      jobType: job.jobType,
      attemptNumber: job.attemptNumber,
      leaseToken: job.leaseToken,
      visibilityTimeoutSeconds: job.visibilityTimeoutSeconds,
      signal,
      traceparent: job.traceparent,
      heartbeat: async () => {
        await this.workersClient.heartbeat({ leaseToken: job.leaseToken });
      },
      log: (_msg: string, _fields?: Record<string, unknown>) => {
        // Scoped job logger
      },
    };

    try {
      await handler(job.payload, ctx);
      tracker.stop();

      // Complete job
      await this.workersClient.complete({
        jobId: job.id,
        leaseToken: job.leaseToken,
      });
    } catch (err: unknown) {
      tracker.stop();

      let errorCode = 'JOBORC-WORKER-HANDLER';
      let errorMessage = 'Handler execution failed';
      let retryable = true; // Default retryable per ADR-P7-ERR-002

      if (err instanceof JobOrcWorkerError) {
        errorCode = err.code;
        errorMessage = err.message;
        retryable = err.retryable;
      } else if (err instanceof Error) {
        errorMessage = err.message;
      } else if (typeof err === 'string') {
        errorMessage = err;
      }

      try {
        await this.workersClient.fail({
          jobId: job.id,
          leaseToken: job.leaseToken,
          errorCode,
          errorMessage,
          retryable,
        });
      } catch (failErr: unknown) {
        this.workerConfig.onError?.(failErr, job);
      }

      this.workerConfig.onError?.(err, job);
    }
  }

  private waitForSlot(signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const resolver = () => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      };

      const onAbort = () => {
        this.slotResolvers = this.slotResolvers.filter((r) => r !== resolver);
        resolve();
      };

      signal.addEventListener('abort', onAbort, { once: true });
      this.slotResolvers.push(resolver);
    });
  }

  private notifySlotAvailable(): void {
    const nextResolver = this.slotResolvers.shift();
    if (nextResolver) {
      nextResolver();
    }
  }
}
