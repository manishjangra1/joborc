import { EmailSender, Clock, ApiKeyCache } from '@joborc/application-identity';
import { Principal } from '@joborc/contracts-identity';

export class InMemoryEmailSender implements EmailSender {
  public sentMagicLinks: Array<{ email: string; magicLinkUrl: string }> = [];
  public sentInvitations: Array<{ email: string; orgName: string; inviteUrl: string }> = [];
  public sentEmailVerifications: Array<{ email: string; verifyUrl: string }> = [];
  public sentPasswordResets: Array<{ email: string; resetUrl: string }> = [];

  async sendMagicLink(email: string, magicLinkUrl: string): Promise<void> {
    this.sentMagicLinks.push({ email, magicLinkUrl });
  }

  async sendInvitation(email: string, orgName: string, inviteUrl: string): Promise<void> {
    this.sentInvitations.push({ email, orgName, inviteUrl });
  }

  async sendEmailVerification(email: string, verifyUrl: string): Promise<void> {
    this.sentEmailVerifications.push({ email, verifyUrl });
  }

  async sendPasswordReset(email: string, resetUrl: string): Promise<void> {
    this.sentPasswordResets.push({ email, resetUrl });
  }

  clear(): void {
    this.sentMagicLinks = [];
    this.sentInvitations = [];
    this.sentEmailVerifications = [];
    this.sentPasswordResets = [];
  }
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}

export class InMemoryApiKeyCache implements ApiKeyCache {
  private cache: Map<string, { principal: Principal & { type: 'api_key' }; expiresAt: number }> = new Map();

  async get(keyPrefixOrId: string): Promise<(Principal & { type: 'api_key' }) | null> {
    const entry = this.cache.get(keyPrefixOrId);
    if (!entry) {
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(keyPrefixOrId);
      return null;
    }
    return entry.principal;
  }

  async set(keyPrefixOrId: string, principal: Principal & { type: 'api_key' }, ttlSeconds: number): Promise<void> {
    this.cache.set(keyPrefixOrId, {
      principal,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async delete(keyPrefixOrId: string): Promise<void> {
    this.cache.delete(keyPrefixOrId);
  }

  clear(): void {
    this.cache.clear();
  }
}
