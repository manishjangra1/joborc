import { TotpPendingLoginStore, TotpPendingLoginRecord } from '@joborc/application-identity';

/**
 * In-memory pending TOTP login challenge store (short TTL).
 */
export class InMemoryTotpPendingLoginStore implements TotpPendingLoginStore {
  private entries = new Map<string, TotpPendingLoginRecord>();

  async put(tokenHash: string, userId: string, expiresAt: Date): Promise<void> {
    this.entries.set(tokenHash, { userId, expiresAt });
  }

  async consumeValid(tokenHash: string): Promise<TotpPendingLoginRecord | null> {
    const entry = this.entries.get(tokenHash);
    if (!entry) return null;
    this.entries.delete(tokenHash);
    if (entry.expiresAt.getTime() <= Date.now()) return null;
    return { ...entry };
  }

  clear(): void {
    this.entries.clear();
  }
}
