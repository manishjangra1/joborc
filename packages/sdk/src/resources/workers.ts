/**
 * @joborc/sdk — Workers Resource (P7-02 / P7-03)
 */
import { ResolvedJobOrcConfig } from '../config.js';
import { JobOrcValidationError } from '../errors/types.js';
import { HttpTransport } from '../http/transport.js';
import {
  ClaimRequest,
  ClaimResponse,
  WorkerPresence,
  WorkersClient,
} from '../types/public.js';

export class WorkersResource implements WorkersClient {
  constructor(
    private readonly config: ResolvedJobOrcConfig,
    private readonly transport: HttpTransport
  ) { }

  async claim(input: ClaimRequest): Promise<ClaimResponse> {
    if (!input?.workerId || typeof input.workerId !== 'string' || input.workerId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: workerId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_WORKER_ID',
      });
    }

    const waitSeconds = Math.min(Math.max(input.waitSeconds ?? 0, 0), 25);

    const response = await this.transport.request<ClaimResponse>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/worker/claim`,
      body: {
        workerId: input.workerId.trim(),
        queues: input.queues,
        limit: input.limit ?? 1,
        waitSeconds,
      },
      // Timeout needs to accommodate long-poll waitSeconds + buffer
      timeoutMs: waitSeconds > 0 ? (waitSeconds + 5) * 1000 : this.config.timeoutMs,
      idempotent: false,
    });

    return response.data;
  }

  async heartbeat(input: { leaseToken: string }): Promise<{ ok: true; expiresAt: string }> {
    if (!input?.leaseToken || typeof input.leaseToken !== 'string' || input.leaseToken.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: leaseToken must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_LEASE_TOKEN',
      });
    }

    const response = await this.transport.request<{ ok: true; expiresAt: string }>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/worker/heartbeat`,
      body: {
        leaseToken: input.leaseToken.trim(),
      },
      idempotent: false,
    });

    return response.data;
  }

  async complete(input: { jobId: string; leaseToken: string }): Promise<{ id: string; status: 'succeeded' }> {
    if (!input?.jobId || typeof input.jobId !== 'string' || input.jobId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: jobId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_JOB_ID',
      });
    }

    if (!input?.leaseToken || typeof input.leaseToken !== 'string' || input.leaseToken.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: leaseToken must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_LEASE_TOKEN',
      });
    }

    const response = await this.transport.request<{ id: string; status: 'succeeded' }>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/worker/complete`,
      body: {
        jobId: input.jobId.trim(),
        leaseToken: input.leaseToken.trim(),
      },
      idempotent: false,
    });

    return response.data;
  }

  async fail(input: {
    jobId: string;
    leaseToken: string;
    errorCode: string;
    errorMessage: string;
    retryable?: boolean;
  }): Promise<{ id: string; status: 'retrying' | 'failed' }> {
    if (!input?.jobId || typeof input.jobId !== 'string' || input.jobId.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: jobId must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_JOB_ID',
      });
    }

    if (!input?.leaseToken || typeof input.leaseToken !== 'string' || input.leaseToken.trim().length === 0) {
      throw new JobOrcValidationError('JOBORC: leaseToken must be a non-empty string.', {
        code: 'JOBORC-VALIDATION-INVALID_LEASE_TOKEN',
      });
    }

    const response = await this.transport.request<{ id: string; status: 'retrying' | 'failed' }>({
      method: 'POST',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/worker/fail`,
      body: {
        jobId: input.jobId.trim(),
        leaseToken: input.leaseToken.trim(),
        errorCode: input.errorCode || 'JOBORC-WORKER-HANDLER',
        errorMessage: (input.errorMessage || 'Handler execution failed').slice(0, 1024),
        retryable: input.retryable ?? true,
      },
      idempotent: false,
    });

    return response.data;
  }

  async list(): Promise<WorkerPresence[]> {
    const response = await this.transport.request<WorkerPresence[]>({
      method: 'GET',
      path: `/v1/projects/${encodeURIComponent(this.config.projectId)}/workers`,
      idempotent: true,
    });

    return response.data;
  }
}
