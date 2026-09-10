/**
 * @jobinn/api — Dead Letter Controller
 * Thin HTTP adapter mapping DLQ requests -> use-cases -> responses. Zero business logic.
 * Strictly per /docs/04-backend/queue-service/api.md §12.9
 */

import { ListDeadLettersQuery } from '@jobinn/application-jobs';
import { DeadLetterListResponse } from '@jobinn/contracts-jobs';
import { Principal } from '@jobinn/contracts-identity';

export class DeadLetterController {
  constructor(private listDeadLettersQuery: ListDeadLettersQuery) {}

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

  async list(
    projectId: string,
    query: { cursor?: string; limit?: number },
    principal: Principal
  ): Promise<DeadLetterListResponse> {
    this.authorizeProjectAccess(projectId, principal, 'jobs:read');

    return this.listDeadLettersQuery.execute({
      organizationId: this.extractOrgId(principal),
      projectId,
      cursor: query.cursor,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }
}
