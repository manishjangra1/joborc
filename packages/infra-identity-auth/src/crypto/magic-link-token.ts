import { randomBytes, createHash } from 'node:crypto';

/**
 * Magic link token generator and hasher
 * Cited from /docs/04-backend/auth/README.md (AUTH-R06)
 */
export class MagicLinkTokenService {
  static generateSecret(): string {
    return `jml_${randomBytes(32).toString('base64url')}`;
  }

  static hashSecret(secret: string): string {
    return createHash('sha256').update(secret).digest('hex');
  }
}
