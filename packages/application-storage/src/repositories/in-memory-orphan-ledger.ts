import { type OrphanLedgerPort, type BlobPutRecord } from '@jobinn/domain-storage';

/**
 * In-memory implementation of OrphanLedgerPort for tests and lightweight runtime.
 */
export class InMemoryOrphanLedger implements OrphanLedgerPort {
  private readonly records = new Map<string, BlobPutRecord>();

  async recordPut(record: BlobPutRecord): Promise<void> {
    this.records.set(record.key, { ...record });
  }

  async markLinked(key: string, linkedAt: Date = new Date()): Promise<void> {
    const existing = this.records.get(key);
    if (existing) {
      this.records.set(key, {
        ...existing,
        linkedAt,
      });
    }
  }

  async listUnlinkedCandidates(olderThan: Date, limit: number): Promise<readonly BlobPutRecord[]> {
    const candidates: BlobPutRecord[] = [];
    for (const record of this.records.values()) {
      if (record.linkedAt === null && record.createdAt < olderThan) {
        candidates.push({ ...record });
        if (candidates.length >= limit) {
          break;
        }
      }
    }
    return candidates;
  }

  async deleteRecords(keys: readonly string[]): Promise<void> {
    for (const key of keys) {
      this.records.delete(key);
    }
  }

  // Inspection helper for testing
  clear(): void {
    this.records.clear();
  }

  get(key: string): BlobPutRecord | undefined {
    return this.records.get(key);
  }
}
