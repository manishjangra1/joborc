import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { SecretsEncryptor } from '@joborc/application-identity';

/**
 * AES-256-GCM encryptor keyed by JOBORC_SECRETS_KEK (32+ byte string).
 * Ciphertext format: base64(iv || authTag || ciphertext)
 */
export class AesGcmSecretsEncryptor implements SecretsEncryptor {
  private readonly key: Buffer;

  constructor(kek: string) {
    if (!kek || kek.length < 32) {
      throw new Error('JOBORC_SECRETS_KEK must be at least 32 characters');
    }
    this.key = createHash('sha256').update(kek).digest();
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('base64');
  }

  decrypt(ciphertext: string): string {
    const buf = Buffer.from(ciphertext, 'base64');
    if (buf.length < 28) {
      throw new Error('Invalid ciphertext');
    }
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const encrypted = buf.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  }
}
