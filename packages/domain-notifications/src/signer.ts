/**
 * @joborc/domain-notifications — HMAC-SHA256 Signer
 * Complies with /docs/01-engineering/09-api-standards.md §12.6 and /docs/04-backend/notifications/README.md §5.2
 */

import { createHmac, timingSafeEqual } from 'node:crypto';

export class HmacSigner {
  /**
   * Generates HMAC-SHA256 signature for payload
   */
  static sign(secret: string, timestampSeconds: number, rawBody: string): string {
    const signedPayload = `${timestampSeconds}.${rawBody}`;
    return createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');
  }

  /**
   * Formats the JobOrc-Signature header value, allowing multiple v1 signatures during secret rotation
   */
  static formatHeader(signatures: string[]): string {
    return signatures.map((sig) => `v1=${sig}`).join(',');
  }

  /**
   * Verifies an incoming JobOrc-Signature header against active secret(s) and tolerance window
   */
  static verify(
    secretOrSecrets: string | string[],
    headerSignature: string,
    timestampSeconds: number,
    rawBody: string,
    toleranceSeconds = 300,
    currentTimestampSeconds = Math.floor(Date.now() / 1000)
  ): boolean {
    // 1. Check timestamp skew tolerance
    if (Math.abs(currentTimestampSeconds - timestampSeconds) > toleranceSeconds) {
      return false;
    }

    const secrets = Array.isArray(secretOrSecrets) ? secretOrSecrets : [secretOrSecrets];
    const incomingSignatures = headerSignature
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.startsWith('v1='))
      .map((s) => s.slice(3));

    if (incomingSignatures.length === 0) {
      return false;
    }

    // 2. Check if ANY incoming signature matches ANY active secret
    for (const secret of secrets) {
      if (!secret) continue;
      const expectedSig = this.sign(secret, timestampSeconds, rawBody);
      const expectedBuffer = Buffer.from(expectedSig, 'hex');

      for (const incomingSig of incomingSignatures) {
        const incomingBuffer = Buffer.from(incomingSig, 'hex');
        if (
          incomingBuffer.length === expectedBuffer.length &&
          timingSafeEqual(incomingBuffer, expectedBuffer)
        ) {
          return true;
        }
      }
    }

    return false;
  }
}
