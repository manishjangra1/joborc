/**
 * AES-GCM secret resolver for webhook signing secrets at rest.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { SecretResolverPort } from '@joborc/application-notifications';

export class AesGcmSecretResolver implements SecretResolverPort {
  private readonly key: Buffer;

  constructor(kek: string) {
    this.key = createHash('sha256').update(kek).digest();
  }

  async encrypt(plaintext: string): Promise<string> {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${enc.toString('base64url')}`;
  }

  async decrypt(ciphertext: string): Promise<string> {
    if (!ciphertext.startsWith('v1:')) {
      // backward compat with FakeSecretResolver enc_ prefix
      if (ciphertext.startsWith('enc_')) {
        return Buffer.from(ciphertext.slice(4), 'base64').toString('utf8');
      }
      return ciphertext;
    }
    const [, ivB64, tagB64, dataB64] = ciphertext.split(':');
    const iv = Buffer.from(ivB64!, 'base64url');
    const tag = Buffer.from(tagB64!, 'base64url');
    const data = Buffer.from(dataB64!, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  }
}
