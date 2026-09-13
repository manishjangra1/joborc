/**
 * @joborc/sdk — Client facade and factory (P7-01 / P7-03 / P7-10)
 */
import { JobOrcClientOptions, resolveConfig, ResolvedJobOrcConfig } from './config.js';
import { DefaultHttpTransport, HttpTransport } from './http/transport.js';
import { JobsResource } from './resources/jobs.js';
import { QueuesResource } from './resources/queues.js';
import { SchedulesResource } from './resources/schedules.js';
import { WorkersResource } from './resources/workers.js';
import {
  JobOrcClient,
  JobsClient,
  QueuesClient,
  SchedulesClient,
  WorkerConfig,
  WorkerManager,
  WorkersClient,
} from './types/public.js';
import { WorkerManagerImpl } from './worker/manager.js';

export class JobOrcClientImpl implements JobOrcClient {
  readonly jobs: JobsClient;
  readonly queues: QueuesClient;
  readonly schedules: SchedulesClient;
  readonly workers: WorkersClient;
  private readonly config: ResolvedJobOrcConfig;
  private readonly transport: HttpTransport;

  constructor(options?: JobOrcClientOptions) {
    this.config = resolveConfig(options);
    this.transport = new DefaultHttpTransport(this.config);

    this.jobs = new JobsResource(this.config, this.transport);
    this.queues = new QueuesResource(this.config, this.transport);
    this.schedules = new SchedulesResource(this.config, this.transport);
    this.workers = new WorkersResource(this.config, this.transport);
  }

  worker(config: WorkerConfig): WorkerManager {
    return new WorkerManagerImpl(this.config, config);
  }
}

/**
 * Creates and initializes a JobOrc API client.
 *
 * @example
 * ```ts
 * import { createJobOrc } from '@joborc/sdk';
 *
 * const joborc = createJobOrc({
 *   apiKey: process.env.JOBORC_API_KEY,
 *   projectId: process.env.JOBORC_PROJECT_ID,
 * });
 *
 * // Enqueue a job (PC-01 hero verb)
 * const job = await joborc.jobs.enqueue('email.send', { to: 'user@example.com' });
 * console.log('Job enqueued:', job.id);
 * ```
 */
export function createJobOrc(options?: JobOrcClientOptions): JobOrcClient {
  return new JobOrcClientImpl(options);
}
