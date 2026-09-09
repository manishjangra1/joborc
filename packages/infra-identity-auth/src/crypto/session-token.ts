import { randomBytes, createHash } from 'node:crypto';

/**
 * Session token generator and hasher
 * Cited from /docs/04-backend/auth/README.md (AUTH-R03, AUTH-R04)
 */
export class SessionTokenService {
  static generateSecret(): string {
    return `jsess_${randomBytes(32).toString('base64url')}`;
  }

  static hashSecret(secret: string): string {
    return createHash('sha256').update(secret).digest('hex');
  }
}
