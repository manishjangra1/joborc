/**
 * @joborc/api — Worker Controller
 * Thin HTTP transport adapter. AuthZ via AuthorizePort.
 * Claim/heartbeat/complete/fail require workers:run; list requires jobs:read.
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
import type { AuthorizePort } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import { requireProjectPermission } from '../require-permission.js';

export class WorkerController {
  constructor(
    private claimJobsUseCase: ClaimJobsUseCase,
    private heartbeatUseCase: HeartbeatUseCase,
    private completeJobUseCase: CompleteJobWorkerUseCase,
    private failJobUseCase: FailJobWorkerUseCase,
    private listWorkersQuery: ListWorkersQuery,
    private leaseSecret: string,
    private authz: AuthorizePort,
  ) { }

  private requirePrincipal(principal: Principal | null): Principal {
    if (!principal) {
      const err = new Error('Authentication required');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }
    return principal;
  }

  async claim(
    projectId: string,
    body: ClaimJobsRequest,
    principal: Principal | null,
    organizationId?: string,
  ): Promise<ClaimJobsResponse> {
    const p = this.requirePrincipal(principal);
    const orgId = await requireProjectPermission(
      this.authz,
      p,
      'workers:run',
      projectId,
      organizationId,
    );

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
    const p = this.requirePrincipal(principal);
    const orgId = await requireProjectPermission(
      this.authz,
      p,
      'workers:run',
      projectId,
      organizationId,
    );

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
    const p = this.requirePrincipal(principal);
    const orgId = await requireProjectPermission(
      this.authz,
      p,
      'workers:run',
      projectId,
      organizationId,
    );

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
    const p = this.requirePrincipal(principal);
    const orgId = await requireProjectPermission(
      this.authz,
      p,
      'workers:run',
      projectId,
      organizationId,
    );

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
    const p = this.requirePrincipal(principal);
    const orgId = await requireProjectPermission(
      this.authz,
      p,
      'jobs:read',
      projectId,
      organizationId,
    );

    return this.listWorkersQuery.execute({
      organizationId: orgId,
      projectId,
    });
  }
}
