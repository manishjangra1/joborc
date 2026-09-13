/**
 * @joborc/sdk — Jobs Resource (PC-01 / P7-02 / P7-03)
 */
import { ResolvedJobOrcConfig } from '../config.js';
import { JobOrcValidationError } from '../errors/types.js';
import { ensureIdempotencyKey } from '../http/idempotency.js';
import { HttpTransport } from '../http/transport.js';
import {
  CursorPage,
  EnqueueOptions,
  Job,
  JobHandle,
  JobsClient,
  JobSummary,
  ListJobsParams,
  ReplayOptions,
} from '../types/public.js';

export class JobsResource implements JobsClient {
  constructor(
    private readonly config: ResolvedJobOrcConfig,
    private readonly transport: HttpTransport
  ) { }

  async enqueue<TPayload = unknown>(
    jobType: string,
    payload: TPayload,
    options?: EnqueueOptions
  ): Promise<JobHandle> {
    if (!jobType || typeof jobType !== 'string' || jobType.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: jobType must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_JOB_TYPE',
      });
    }

    if (options?.runAt !== undefined && options?.delaySeconds !== undefined) {
      throw new JobOrcValidationError(
        'JOBORC: `runAt` and `delaySeconds` are mutually exclusive. Specify only one.',
        { code: 'JOBORC-VALIDATION-MUTUALLY_EXCLUSIVE_DELAY' }
      );
    }

    const autoIdem = options?.disableIdempotencyKey ? false : this.config.autoIdempotencyKey;
    const idempotencyKey = ensureIdempotencyKey(options?.idempotencyKey, autoIdem);

    const runAtFormatted =
      options?.runAt instanceof Date
        ? options.runAt.toISOString()
        : typeof options?.runAt === 'string'
          ? options.runAt
          : undefined;

    const requestBody = {
      queue: options?.queue ?? this.config.defaultQueue,
      jobType: jobType.trim(),
      payload,
      priority: options?.priority,
      runAt: runAtFormatted,
      delaySeconds: options?.delaySeconds,
      maxAttempts: options?.maxAttempts,
      timeoutSeconds: options?.timeoutSeconds,
      metadata: options?.metadata,
    };

    const response = await this.transport.request<JobHandle>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/jobs`,
      body: requestBody,
      idempotencyKey,
      idempotent: typeof idempotencyKey === 'string',
    });

    return {
      ...response.data,
      idempotencyReplayed: response.idempotencyReplayed,
    };
  }

  async get(jobId: string): Promise<Job> {
    if (!jobId || typeof jobId !== 'string' || jobId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: jobId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_JOB_ID',
      });
    }

    const response = await this.transport.request<Job>({
      method: 'GET',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/jobs/${encodeURIComponent(jobId.trim())}`,
      idempotent: true,
    });

    return response.data;
  }

  async list(params?: ListJobsParams): Promise<CursorPage<JobSummary>> {
    const query = new URLSearchParams();

    if (params?.status) query.set('status', params.status);
    if (params?.queue) query.set('queue', params.queue);
    if (params?.jobType) query.set('jobType', params.jobType);
    if (params?.cursor) query.set('cursor', params.cursor);
    if (params?.limit !== undefined) query.set('limit', String(params.limit));

    const queryString = query.toString();
    const path = `/v1/projects/${encodeURIComponent(this.config.projectId)}/jobs${queryString ? `?${queryString}` : ''
      }`;

    const response = await this.transport.request<CursorPage<JobSummary>>({
      method: 'GET',
      path,
      idempotent: true,
    });

    return response.data;
  }

  async cancel(jobId: string): Promise<Job> {
    if (!jobId || typeof jobId !== 'string' || jobId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: jobId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_JOB_ID',
      });
    }

    const response = await this.transport.request<Job>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/jobs/${encodeURIComponent(
        jobId.trim()
      )}/cancel`,
      idempotent: false,
    });

    return response.data;
  }

  async replay(jobId: string, options?: ReplayOptions): Promise<Job> {
    if (!jobId || typeof jobId !== 'string' || jobId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: jobId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_JOB_ID',
      });
    }

    const response = await this.transport.request<Job>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/jobs/${encodeURIComponent(
        jobId.trim()
      )}/replay`,
      body: {
        resetAttempts: options?.resetAttempts ?? false,
      },
      idempotent: false,
    });

    return response.data;
  }
}
