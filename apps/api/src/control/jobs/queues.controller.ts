/**
 * @joborc/api — Queues Controller
 * Thin HTTP adapter. AuthZ via AuthorizePort.
 */

import {
  CreateQueueUseCase,
  UpdateQueueUseCase,
  GetQueueQuery,
  ListQueuesQuery,
} from '@joborc/application-jobs';
import type { AuthorizePort } from '@joborc/application-identity';
import {
  CreateQueueRequest,
  UpdateQueueRequest,
  QueueDto,
  QueueListResponse,
} from '@joborc/contracts-jobs';
import { Principal } from '@joborc/contracts-identity';
import { requireProjectPermission } from '../require-permission.js';

export class QueuesController {
  constructor(
    private createQueueUseCase: CreateQueueUseCase,
    private updateQueueUseCase: UpdateQueueUseCase,
    private getQueueQuery: GetQueueQuery,
    private listQueuesQuery: ListQueuesQuery,
    private authz: AuthorizePort,
  ) { }

  async create(
    projectId: string,
    body: CreateQueueRequest,
    principal: Principal,
    organizationId?: string,
  ): Promise<QueueDto> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'queues:write',
      projectId,
      organizationId,
    );

    return this.createQueueUseCase.execute({
      organizationId: orgId,
      projectId,
      ...body,
    });
  }

  async list(
    projectId: string,
    query: { cursor?: string; limit?: number },
    principal: Principal,
    organizationId?: string,
  ): Promise<QueueListResponse> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'queues:read',
      projectId,
      organizationId,
    );

    return this.listQueuesQuery.execute({
      organizationId: orgId,
      projectId,
      cursor: query.cursor,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }

  async get(
    projectId: string,
    queueName: string,
    principal: Principal,
    organizationId?: string,
  ): Promise<QueueDto> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'queues:read',
      projectId,
      organizationId,
    );

    return this.getQueueQuery.execute({
      organizationId: orgId,
      projectId,
      name: queueName,
    });
  }

  async patch(
    projectId: string,
    queueName: string,
    body: UpdateQueueRequest,
    principal: Principal,
    organizationId?: string,
  ): Promise<QueueDto> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'queues:write',
      projectId,
      organizationId,
    );

    return this.updateQueueUseCase.execute({
      organizationId: orgId,
      projectId,
      name: queueName,
      ...body,
    });
  }
}
