import { AuditUseCases } from '@joborc/application-platform';
import type { AuthorizePort } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import { requireOrgPermission } from '../require-permission.js';

export interface AuditEventDto {
  id: string;
  eventType: string;
  occurredAt: string;
  organizationId: string;
  projectId?: string | null;
  actorType: string;
  actorId: string;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  result: string;
  requestId?: string | null;
  correlationId?: string | null;
  metadata: Record<string, unknown>;
}

export interface AuditListResponseDto {
  events: AuditEventDto[];
  nextCursor?: string | null;
}

export class AuditController {
  constructor(
    private readonly useCases: AuditUseCases,
    public readonly featureFlagEnabled: boolean,
    private readonly authz?: AuthorizePort,
  ) {}

  private checkFeatureFlag(): void {
    if (!this.featureFlagEnabled) {
      const err = new Error('Feature disabled');
      (err as unknown as { code: string }).code = 'JOBORC-FEATURE-DISABLED';
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
  }

  async list(
    organizationId: string,
    query: Record<string, string | undefined>,
    principal: Principal,
  ): Promise<AuditListResponseDto> {
    this.checkFeatureFlag();
    if (!this.authz) {
      const err = new Error('Authorization service not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    await requireOrgPermission(this.authz, principal, 'audit:read', organizationId);

    const limit = query.limit ? Number.parseInt(query.limit, 10) : undefined;
    const from = query.from ? new Date(query.from) : undefined;
    const to = query.to ? new Date(query.to) : undefined;
    if (from && Number.isNaN(from.getTime())) {
      const err = new Error('Invalid from timestamp');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-TIMESTAMP';
      throw err;
    }
    if (to && Number.isNaN(to.getTime())) {
      const err = new Error('Invalid to timestamp');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-TIMESTAMP';
      throw err;
    }

    const result = await this.useCases.list(organizationId, {
      limit,
      cursor: query.cursor,
      action: query.action,
      actorId: query.actorId,
      resourceType: query.resourceType,
      resourceId: query.resourceId,
      projectId: query.projectId,
      from,
      to,
    });

    return {
      events: result.events.map((e) => ({
        id: e.id,
        eventType: e.eventType,
        occurredAt: e.occurredAt.toISOString(),
        organizationId: e.organizationId,
        projectId: e.projectId,
        actorType: e.actorType,
        actorId: e.actorId,
        action: e.action,
        resourceType: e.resourceType,
        resourceId: e.resourceId,
        result: e.result ?? 'success',
        requestId: e.requestId,
        correlationId: e.correlationId,
        metadata: e.metadata ?? {},
      })),
      nextCursor: result.nextCursor,
    };
  }
}
