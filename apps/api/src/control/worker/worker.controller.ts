/**
 * @joborc/api — Worker Controller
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
} from '@joborc/application-workers';
import { Principal } from '@joborc/contracts-identity';
import { resolveOrganizationId } from '../resolve-organization-id.js';

export class WorkerController {
  constructor(
    private claimJobsUseCase: ClaimJobsUseCase,
    private heartbeatUseCase: HeartbeatUseCase,
    private completeJobUseCase: CompleteJobWorkerUseCase,
    private failJobUseCase: FailJobWorkerUseCase,
    private listWorkersQuery: ListWorkersQuery,
    private leaseSecret: string
  ) { }

  private authorizeProjectAccess(projectId: string, principal: Principal): void {
    if (principal.type === 'api_key') {
      if (principal.projectId !== projectId) {
        const err = new Error(`API key does not have access to project '${projectId}'`);
        (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
        throw err;
      }
    }
  }

  async claim(
    projectId: string,
    body: ClaimJobsRequest,
    principal: Principal | null,
    organizationId?: string,
  ): Promise<ClaimJobsResponse> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const orgId = resolveOrganizationId(principal, organizationId);

    return this.claimJobsUseCase.execute({
      organizationId: orgId,
      projectId,
      request: body,
      leaseSecret: this.leaseSecret,
    });
  }

  async heartbeat(
    projectId: string,
    body: HeartbeatRequest,
    principal: Principal | null,
    organizationId?: string,
  ): Promise<HeartbeatResponse> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const orgId = resolveOrganizationId(principal, organizationId);

    return this.heartbeatUseCase.execute({
      organizationId: orgId,
      projectId,
      request: body,
      leaseSecret: this.leaseSecret,
    });
  }

  async complete(
    projectId: string,
    body: CompleteJobRequest,
    principal: Principal | null,
    organizationId?: string,
  ): Promise<{ id: string; status: string }> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const orgId = resolveOrganizationId(principal, organizationId);

    const res = await this.completeJobUseCase.execute({
      organizationId: orgId,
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
    principal: Principal | null,
    organizationId?: string,
  ): Promise<{ id: string; status: string }> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const orgId = resolveOrganizationId(principal, organizationId);

    const res = await this.failJobUseCase.execute({
      organizationId: orgId,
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
    principal: Principal | null,
    organizationId?: string,
  ): Promise<ListWorkersResponse> {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    this.authorizeProjectAccess(projectId, principal);
    const orgId = resolveOrganizationId(principal, organizationId);

    return this.listWorkersQuery.execute({
      organizationId: orgId,
      projectId,
    });
  }
}
