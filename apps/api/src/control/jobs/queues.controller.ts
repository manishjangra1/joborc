/**
 * @jobinn/api — Queues Controller
 * Thin HTTP adapter mapping queue requests -> use-cases -> responses. Zero business logic.
 * Strictly per /docs/04-backend/queue-service/api.md §12.1-§12.3
 */

import {
  CreateQueueUseCase,
  UpdateQueueUseCase,
  GetQueueQuery,
  ListQueuesQuery,
} from '@jobinn/application-jobs';
import {
  CreateQueueRequest,
  UpdateQueueRequest,
  QueueDto,
  QueueListResponse,
} from '@jobinn/contracts-jobs';
import { Principal } from '@jobinn/contracts-identity';

export class QueuesController {
  constructor(
    private createQueueUseCase: CreateQueueUseCase,
    private updateQueueUseCase: UpdateQueueUseCase,
    private getQueueQuery: GetQueueQuery,
    private listQueuesQuery: ListQueuesQuery
  ) {}

  private extractOrgId(principal: Principal): string {
    if (principal.type === 'api_key') {
      return principal.organizationId;
    }
    return (principal as unknown as { organizationId?: string }).organizationId ?? 'default-org';
  }

  private authorizeProjectAccess(projectId: string, principal: Principal, requiredScope?: string): void {
    if (principal.type === 'api_key') {
      if (principal.projectId !== projectId) {
        const err = new Error(`API key does not have access to project '${projectId}'`);
        (err as unknown as { code: string }).code = 'JOBINN-AUTH-FORBIDDEN';
        throw err;
      }
      if (requiredScope && principal.scopes && !principal.scopes.includes(requiredScope) && !principal.scopes.includes('*')) {
        const err = new Error(`API key missing required scope '${requiredScope}'`);
        (err as unknown as { code: string }).code = 'JOBINN-AUTH-FORBIDDEN';
        throw err;
      }
    }
  }

  async create(
    projectId: string,
    body: CreateQueueRequest,
    principal: Principal
  ): Promise<QueueDto> {
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.createQueueUseCase.execute({
      organizationId: this.extractOrgId(principal),
      projectId,
      ...body,
    });
  }

  async list(
    projectId: string,
    query: { cursor?: string; limit?: number },
    principal: Principal
  ): Promise<QueueListResponse> {
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.listQueuesQuery.execute({
      organizationId: this.extractOrgId(principal),
      projectId,
      cursor: query.cursor,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }

  async get(projectId: string, queueName: string, principal: Principal): Promise<QueueDto> {
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.getQueueQuery.execute({
      organizationId: this.extractOrgId(principal),
      projectId,
      name: queueName,
    });
  }

  async patch(
    projectId: string,
    queueName: string,
    body: UpdateQueueRequest,
    principal: Principal
  ): Promise<QueueDto> {
    this.authorizeProjectAccess(projectId, principal, 'queues:read');

    return this.updateQueueUseCase.execute({
      organizationId: this.extractOrgId(principal),
      projectId,
      name: queueName,
      ...body,
    });
  }
}
