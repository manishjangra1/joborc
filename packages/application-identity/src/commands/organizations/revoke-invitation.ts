import { generateUuidV7 } from '@joborc/domain-identity';
import { InvitationRepository, OutboxPort, Clock } from '../../ports/index.js';
import { IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

export class RevokeInvitationCommand {
  constructor(
    private readonly invitationRepo: InvitationRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(organizationId: string, invitationId: string): Promise<void> {
    await this.invitationRepo.revoke(organizationId, invitationId);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.INVITATION_REVOKED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: invitationId,
      datacontenttype: 'application/json',
      data: { invitationId, organizationId },
      joborc: { organizationId },
    });
  }
}
