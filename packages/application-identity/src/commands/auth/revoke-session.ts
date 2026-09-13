import { SessionRepository, OutboxPort, Clock } from '../../ports/index.js';
import { generateUuidV7 } from '@joborc/domain-identity';
import { IDENTITY_EVENT_TYPES } from '@joborc/contracts-identity';

export class RevokeSessionCommand {
  constructor(
    private readonly sessionRepo: SessionRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) { }

  async execute(sessionId: string, userId: string): Promise<void> {
    await this.sessionRepo.revoke(sessionId, userId);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.SESSION_REVOKED,
      specversion: '1.0',
      source: 'joborc/identity',
      time: this.clock.now().toISOString(),
      subject: sessionId,
      datacontenttype: 'application/json',
      data: { sessionId, userId },
      joborc: {},
    });
  }
}
