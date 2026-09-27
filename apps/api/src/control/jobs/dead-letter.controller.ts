/**
 * @joborc/api — Dead Letter Controller
 * Thin HTTP adapter. AuthZ via AuthorizePort.
 */

import { ListDeadLettersQuery } from '@joborc/application-jobs';
import type { AuthorizePort } from '@joborc/application-identity';
import { DeadLetterListResponse } from '@joborc/contracts-jobs';
import { Principal } from '@joborc/contracts-identity';
import { requireProjectPermission } from '../require-permission.js';

export class DeadLetterController {
  constructor(
    private listDeadLettersQuery: ListDeadLettersQuery,
    private authz: AuthorizePort,
  ) { }

  async list(
    projectId: string,
    query: { cursor?: string; limit?: number },
    principal: Principal,
    organizationId?: string,
  ): Promise<DeadLetterListResponse> {
    const orgId = await requireProjectPermission(
      this.authz,
      principal,
      'jobs:read',
      projectId,
      organizationId,
    );

    return this.listDeadLettersQuery.execute({
      organizationId: orgId,
      projectId,
      cursor: query.cursor,
      limit: query.limit ? Number(query.limit) : undefined,
    });
  }
}
