import { generateUuidV7 } from '@joborc/domain-identity';
import {
  OrganizationRepository,
  ProjectRepository,
  MembershipRepository,
  ApiKeyRepository,
  OutboxPort,
  Clock,
} from '../../ports/index.js';
import { IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

/**
 * Soft delete organization
 * Cascades soft delete to projects, memberships, and revokes all org API keys (ADR-ORG-004)
 */
export class SoftDeleteOrganizationCommand {
  constructor(
    private readonly orgRepo: OrganizationRepository,
    private readonly projectRepo: ProjectRepository,
    private readonly membershipRepo: MembershipRepository,
    private readonly apiKeyRepo: ApiKeyRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(organizationId: string): Promise<void> {
    const org = await this.orgRepo.getActive(organizationId);
    if (!org) {
      const err = new Error(`Organization not found: ${organizationId}`);
      (err as unknown as { code: string }).code = 'JOBORC-ORG-NOT-FOUND';
      throw err;
    }

    const now = this.clock.now();
    await this.orgRepo.softDelete(organizationId);
    await this.projectRepo.softDeleteAllForOrg(organizationId);
    await this.membershipRepo.softDeleteAllForOrg(organizationId);
    await this.apiKeyRepo.revokeAllForOrg(organizationId, now);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.ORGANIZATION_DELETED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: now.toISOString(),
      subject: organizationId,
      datacontenttype: 'application/json',
      data: { organizationId },
      joborc: { organizationId },
    });
  }
}
