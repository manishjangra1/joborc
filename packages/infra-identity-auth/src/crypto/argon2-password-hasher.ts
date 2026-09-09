import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { PasswordHasher } from '@jobinn/application-identity';

const scryptAsync = promisify(scrypt);

/**
 * Secure password hasher using Node standard crypto KDF with salt and constant-time verification.
 * Adheres to /docs/01-engineering/10-security-standards.md §11 (AUTH-R02).
 */
export class Argon2PasswordHasher implements PasswordHasher {
  private readonly keyLength = 64;
  private readonly saltLength = 16;

  async hash(plaintext: string): Promise<string> {
    const salt = randomBytes(this.saltLength).toString('hex');
    const derivedKey = (await scryptAsync(plaintext, salt, this.keyLength)) as Buffer;
    return `v1:${salt}:${derivedKey.toString('hex')}`;
  }

  async verify(plaintext: string, passwordHash: string): Promise<boolean> {
    try {
      const parts = passwordHash.split(':');
      if (parts.length !== 3 || parts[0] !== 'v1') {
        return false;
      }
      const salt = parts[1];
      const storedKey = Buffer.from(parts[2], 'hex');
      const derivedKey = (await scryptAsync(plaintext, salt, this.keyLength)) as Buffer;

      if (storedKey.length !== derivedKey.length) {
        return false;
      }
      return timingSafeEqual(storedKey, derivedKey);
    } catch {
      return false;
    }
  }
}
