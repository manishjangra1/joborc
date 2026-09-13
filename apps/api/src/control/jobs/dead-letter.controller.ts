/**
 * @joborc/api — Dead Letter Controller
 * Thin HTTP adapter mapping DLQ requests -> use-cases -> responses. Zero business logic.
 * Strictly per /docs/04-backend/queue-service/api.md §12.9
 */

import { ListDeadLettersQuery } from '@joborc/application-jobs';
import { DeadLetterListResponse } from '@joborc/contracts-jobs';
import { Principal } from '@joborc/contracts-identity';
import { resolveOrganizationId } from '../resolve-organization-id.js';

export class DeadLetterController {
  constructor(private listDeadLettersQuery: ListDeadLettersQuery) { }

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

  async list(
    projectId: string,
    query: { cursor?: string; limit?: number },
    principal: Principal,
    organizationId?: string,
  ): Promise<DeadLetterListResponse> {
    this.authorizeProjectAccess(projectId, principal, 'jobs:read');

    return this.listDeadLettersQuery.execute({
      organizationId: resolveOrganizationId(principal, organizationId),
      projectId,
      cursor: query.cursor,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }
}
