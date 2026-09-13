import { SessionRepository } from '../../ports/index.js';
import { SessionMetaDto } from '@joborc/contracts-identity';

export class ListSessionsQuery {
  constructor(private readonly sessionRepo: SessionRepository) { }

  async execute(userId: string): Promise<SessionMetaDto[]> {
    const sessions = await this.sessionRepo.listActiveForUser(userId);
    return sessions.map((s) => ({
      id: s.id,
      userId: s.userId,
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      lastSeenAt: s.lastSeenAt?.toISOString(),
      userAgent: s.userAgent ?? undefined,
      ipInet: s.ipInet ?? undefined,
    }));
  }
}
