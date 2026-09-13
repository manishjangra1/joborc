/**
 * @joborc/api — Jobs Controller
 * Thin HTTP adapter mapping requests -> use-cases -> responses. Zero business logic.
 * Strictly per /docs/04-backend/queue-service/api.md and /docs/01-engineering/09-api-standards.md
 */

import {
  EnqueueJobUseCase,
  CancelJobUseCase,
  ReplayJobUseCase,
  GetJobQuery,
  ListJobsQuery,
} from '@joborc/application-jobs';
import {
  EnqueueJobRequest,
  ReplayJobRequest,
  JobDto,
  JobListResponse,
} from '@joborc/contracts-jobs';
import { Principal } from '@joborc/contracts-identity';
import { resolveOrganizationId } from '../resolve-organization-id.js';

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
    private listJobsQuery: ListJobsQuery
  ) { }

  private authorizeProjectAccess(projectId: string, principal: Principal, requiredScope?: string): void {
    if (principal.type === 'api_key') {
      if (principal.projectId !== projectId) {
        const err = new Error(`API key does not have access to project '${projectId}'`);
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
        throw err;
      }
      if (requiredScope && principal.scopes && !principal.scopes.includes(requiredScope) && !principal.scopes.includes('*')) {
        const err = new Error(`API key missing required scope '${requiredScope}'`);
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
        throw err;
      }
    }
  }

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

    this.authorizeProjectAccess(projectId, principal, 'jobs:enqueue');

    const result = await this.enqueueJobUseCase.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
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
    this.authorizeProjectAccess(projectId, principal, 'jobs:read');

    return this.listJobsQuery.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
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
    this.authorizeProjectAccess(projectId, principal, 'jobs:read');

    return this.getJobQuery.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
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
    this.authorizeProjectAccess(projectId, principal, 'jobs:cancel');

    return this.cancelJobUseCase.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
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
    this.authorizeProjectAccess(projectId, principal, 'jobs:retry');

    return this.replayJobUseCase.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
      projectId,
      jobId,
      resetAttempts: body?.resetAttempts,
    });
  }
}
