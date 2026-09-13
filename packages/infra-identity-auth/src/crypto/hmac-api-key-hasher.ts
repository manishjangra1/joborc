import { createHmac, timingSafeEqual } from 'node:crypto';
import { ApiKeyHasher } from '@joborc/application-identity';

/**
 * High-performance HMAC-SHA256 API Key hasher with pepper and constant-time verification.
 * Adheres to /docs/04-backend/api-keys/README.md §5.2 (ADR-KEY-001).
 */
export class HmacApiKeyHasher implements ApiKeyHasher {
  private readonly pepper: string;
  private readonly version = 'v1';

  constructor(pepper = 'joborc-default-pepper-key') {
    this.pepper = pepper;
  }

  async hash(secret: string): Promise<string> {
    const hmac = createHmac('sha256', this.pepper);
    hmac.update(secret);
    const digest = hmac.digest('hex');
    return `${this.version}:${digest}`;
  }

  async verify(secret: string, keyHash: string): Promise<boolean> {
    try {
      const parts = keyHash.split(':');
      if (parts.length !== 2 || parts[0] !== this.version) {
        return false;
      }
      const storedDigest = Buffer.from(parts[1], 'hex');
      const hmac = createHmac('sha256', this.pepper);
      hmac.update(secret);
      const computedDigest = hmac.digest();

      if (storedDigest.length !== computedDigest.length) {
        return false;
      }
      return timingSafeEqual(storedDigest, computedDigest);
    } catch {
      return false;
    }
  }
}
