import { SessionRepository, OutboxPort, Clock } from '../../ports/index.js';
import { generateUuidV7 } from '@jobinn/domain-identity';
import { IDENTITY_EVENT_TYPES } from '@jobinn/contracts-identity';

export class RevokeAllSessionsCommand {
  constructor(
    private readonly sessionRepo: SessionRepository,
    private readonly outbox: OutboxPort,
    private readonly clock: Clock
  ) {}

  async execute(userId: string): Promise<number> {
    const revokedCount = await this.sessionRepo.revokeAllForUser(userId);

    await this.outbox.append({
      id: generateUuidV7(),
      type: IDENTITY_EVENT_TYPES.SESSION_REVOKED,
      specversion: '1.0',
      source: 'jobinn/identity',
      time: this.clock.now().toISOString(),
      subject: userId,
      datacontenttype: 'application/json',
      data: { userId, count: revokedCount },
      jobinn: {},
    });

    return revokedCount;
  }
}
