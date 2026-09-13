/**
 * @joborc/api — Queues Controller
 * Thin HTTP adapter mapping queue requests -> use-cases -> responses. Zero business logic.
 * Strictly per /docs/04-backend/queue-service/api.md §12.1-§12.3
 */

import {
  CreateQueueUseCase,
  UpdateQueueUseCase,
  GetQueueQuery,
  ListQueuesQuery,
} from '@joborc/application-jobs';
import {
  CreateQueueRequest,
  UpdateQueueRequest,
  QueueDto,
  QueueListResponse,
} from '@joborc/contracts-jobs';
import { Principal } from '@joborc/contracts-identity';
import { resolveOrganizationId } from '../resolve-organization-id.js';

export class QueuesController {
  constructor(
    private createQueueUseCase: CreateQueueUseCase,
    private updateQueueUseCase: UpdateQueueUseCase,
    private getQueueQuery: GetQueueQuery,
    private listQueuesQuery: ListQueuesQuery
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

  async create(
    projectId: string,
    body: CreateQueueRequest,
    principal: Principal,
    organizationId?: string,
  ): Promise<QueueDto> {
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.createQueueUseCase.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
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
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.listQueuesQuery.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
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
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.getQueueQuery.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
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
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.updateQueueUseCase.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
      projectId,
      name: queueName,
      ...body,
    });
  }
}
