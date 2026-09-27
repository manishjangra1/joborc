import type { AuthorizePort } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import { PgAlertRepository } from '@joborc/infra-platform-postgres';
import { requireProjectPermission } from '../require-permission.js';

export class AlertsController {
  constructor(
    private readonly repository: PgAlertRepository,
    public readonly featureFlagEnabled: boolean,
    private readonly authz: AuthorizePort,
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
    projectId: string,
    organizationId: string,
    principal: Principal,
  ): Promise<{ data: unknown[] }> {
    this.checkFeatureFlag();
    await requireProjectPermission(
      this.authz,
      principal,
      'alerts:read',
      projectId,
      organizationId,
    );
    const data = await this.repository.listByProject(organizationId, projectId);
    return { data };
  }
}
