import { SessionRepository, Clock } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';
import { createHash } from 'node:crypto';

export class SessionAuthenticator {
  constructor(
    private readonly sessionRepo: SessionRepository,
    private readonly clock?: Clock
  ) { }

  async authenticate(tokenOrCookie: string): Promise<Principal & { type: 'user' }> {
    const rawSecret = tokenOrCookie.trim().replace(/^Bearer\s+/i, '');
    if (!rawSecret.startsWith('jsess_')) {
      const err = new Error('Invalid session token format');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    const tokenHash = createHash('sha256').update(rawSecret).digest('hex');
    const session = await this.sessionRepo.getValidByTokenHash(tokenHash);
    if (!session) {
      const err = new Error('Session is invalid or expired');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-UNAUTHORIZED';
      throw err;
    }

    const now = this.clock ? this.clock.now() : new Date();
    // Best-effort touch last seen
    this.sessionRepo.touchLastSeen(session.id, now).catch(() => { });

    return {
      type: 'user',
      userId: session.userId,
      sessionId: session.id,
    };
  }
}
