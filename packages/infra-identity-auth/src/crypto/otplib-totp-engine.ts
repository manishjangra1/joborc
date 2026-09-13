import { generateSecret, generateURI, verifySync } from 'otplib';
import { TotpEngine } from '@joborc/application-identity';

/**
 * TOTP engine backed by otplib v13 (RFC 6238).
 */
export class OtplibTotpEngine implements TotpEngine {
  generateSecret(): string {
    return generateSecret();
  }

  verify(secret: string, code: string): boolean {
    try {
      const result = verifySync({ secret, token: code.trim() });
      return Boolean(result && typeof result === 'object' && 'valid' in result && result.valid);
    } catch {
      return false;
    }
  }

  otpauthUrl(secret: string, accountName: string, issuer = 'JobOrc'): string {
    return generateURI({
      issuer,
      label: accountName,
      secret,
    });
  }
}
