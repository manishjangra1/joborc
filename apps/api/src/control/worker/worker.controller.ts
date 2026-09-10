/**
 * @jobinn/api — Worker Controller
 * Thin HTTP transport adapter mapping requests -> worker use-cases -> responses. Zero business logic.
 * Strictly per /docs/04-backend/worker-runtime/api.md and /docs/01-engineering/09-api-standards.md
 */

import {
  ClaimJobsUseCase,
  HeartbeatUseCase,
  CompleteJobWorkerUseCase,
  FailJobWorkerUseCase,
  ListWorkersQuery,
  ClaimJobsRequest,
  ClaimJobsResponse,
  HeartbeatRequest,
  HeartbeatResponse,
  CompleteJobRequest,
  FailJobRequest,
  ListWorkersResponse,
} from '@jobinn/application-workers';
import { Principal } from '@jobinn/contracts-identity';

export class WorkerController {
  constructor(
    private claimJobsUseCase: ClaimJobsUseCase,
    private heartbeatUseCase: HeartbeatUseCase,
    private completeJobUseCase: CompleteJobWorkerUseCase,
    private failJobUseCase: FailJobWorkerUseCase,
    private listWorkersQuery: ListWorkersQuery,
    private leaseSecret: string
  ) {}

  private extractOrgId(principal: Principal): string {
    if (principal.type === 'api_key') {
      return principal.organizationId;
    }
    return (principal as unknown as { organizationId?: string }).organizationId ?? 'default-org';
  }

  private authorizeProjectAccess(projectId: string, principal: Principal): void {
    if (principal.type === 'api_key') {
      if (principal.projectId !== projectId) {
        const err = new Error(`API key does not have access to project '${projectId}'`);
        (err as unknown as { code: string }).code = 'JOBINN-AUTH-FORBIDDEN';
        throw err;
      }
    }
  }

  async claim(
    projectId: string,
    body: ClaimJobsRequest,
    principal: Principal | null
  ): Promise<ClaimJobsResponse> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const organizationId = this.extractOrgId(principal);

    return this.claimJobsUseCase.execute({
      organizationId,
      projectId,
      request: body,
      leaseSecret: this.leaseSecret,
    });
  }

  async heartbeat(
    projectId: string,
    body: HeartbeatRequest,
    principal: Principal | null
  ): Promise<HeartbeatResponse> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const organizationId = this.extractOrgId(principal);

    return this.heartbeatUseCase.execute({
      organizationId,
      projectId,
      request: body,
      leaseSecret: this.leaseSecret,
    });
  }

  async complete(
    projectId: string,
    body: CompleteJobRequest,
    principal: Principal | null
  ): Promise<{ id: string; status: string }> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const organizationId = this.extractOrgId(principal);

    const res = await this.completeJobUseCase.execute({
      organizationId,
      projectId,
      request: body,
      leaseSecret: this.leaseSecret,
    });

    return {
      id: res.id,
      status: res.status,
    };
  }

  async fail(
    projectId: string,
    body: FailJobRequest,
    principal: Principal | null
  ): Promise<{ id: string; status: string }> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const organizationId = this.extractOrgId(principal);

    const res = await this.failJobUseCase.execute({
      organizationId,
      projectId,
      request: body,
      leaseSecret: this.leaseSecret,
    });

    return {
      id: res.id,
      status: res.status,
    };
  }

  async listWorkers(
    projectId: string,
    principal: Principal | null
  ): Promise<ListWorkersResponse> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBINN-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);

    return this.listWorkersQuery.execute({
      projectId,
    });
  }
}
