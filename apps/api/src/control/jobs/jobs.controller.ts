/**
 * @joborc/api — Jobs Controller
 * Thin HTTP adapter mapping requests -> use-cases -> responses. Zero business logic.
 * AuthZ via AuthorizePort (user membership + API key scopes).
 */

import {
  EnqueueJobUseCase,
  CancelJobUseCase,
  ReplayJobUseCase,
  GetJobQuery,
  ListJobsQuery,
} from '@joborc/application-jobs';
import type { AuthorizePort } from '@joborc/application-identity';
import {
  EnqueueJobRequest,
  ReplayJobRequest,
  JobDto,
  JobListResponse,
} from '@joborc/contracts-jobs';
import { Principal } from '@joborc/contracts-identity';
import { requireProjectPermission } from '../require-permission.js';

export interface EnqueueJobHttpResponse {
  job: JobDto;
  isReplayed: boolean;
}

export class JobsController {
  constructor(
    private enqueueJobUseCase: EnqueueJobUseCase,
    private cancelJobUseCase: CancelJobUseCase,
    private replayJobUseCase: ReplayJobUseCase,
    private getJobQuery: GetJobQuery,
    private listJobsQuery: ListJobsQuery,
    private authz: AuthorizePort,
  ) { }

  async enqueue(
    projectId: string,
    body: EnqueueJobRequest,
    idempotencyKey: string | undefined,
    principal: Principal,
    traceparent?: string,
    organizationId?: string,
  ): Promise<EnqueueJobHttpResponse> {
    if (!idempotencyKey || idempotencyKey.trim() === '') {
      const err = new Error('Idempotency-Key header is required for job enqueue');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-IDEMPOTENCY_KEY';
      throw err;
    }

    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'jobs:enqueue',
      projectId,
      organizationId,
    );

    const result = await this.enqueueJobUseCase.execute({
      organizationId: orgId,
      projectId,
      queueName: body.queue,
      jobType: body.jobType,
      payload: body.payload,
      priority: body.priority,
      runAt: body.runAt,
      delaySeconds: body.delaySeconds,
      maxAttempts: body.maxAttempts,
      timeoutSeconds: body.timeoutSeconds,
      idempotencyKey: idempotencyKey.trim(),
      traceparent,
    });

    return result;
  }

  async list(
    projectId: string,
    query: {
      status?: any;
      queue?: string;
      jobType?: string;
      cursor?: string;
      limit?: number;
    },
    principal: Principal,
    organizationId?: string,
  ): Promise<JobListResponse> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'jobs:read',
      projectId,
      organizationId,
    );

    return this.listJobsQuery.execute({
      organizationId: orgId,
      projectId,
      status: query.status,
      queue: query.queue,
      jobType: query.jobType,
      cursor: query.cursor,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }

  async get(
    projectId: string,
    jobId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<JobDto> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'jobs:read',
      projectId,
      organizationId,
    );

    return this.getJobQuery.execute({
      organizationId: orgId,
      projectId,
      jobId,
    });
  }

  async cancel(
    projectId: string,
    jobId: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<JobDto> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'jobs:cancel',
      projectId,
      organizationId,
    );

    return this.cancelJobUseCase.execute({
      organizationId: orgId,
      projectId,
      jobId,
    });
  }

  async replay(
    projectId: string,
    jobId: string,
    body: ReplayJobRequest | undefined,
    principal: Principal,
    organizationId?: string,
  ): Promise<JobDto> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'jobs:retry',
      projectId,
      organizationId,
    );

    return this.replayJobUseCase.execute({
      organizationId: orgId,
      projectId,
      jobId,
      resetAttempts: body?.resetAttempts,
    });
  }
}
