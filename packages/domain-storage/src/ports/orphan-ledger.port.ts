/**
 * OrphanLedgerPort interface per JOBORC-P4-STORAGE §42 and P3-10.
 * Tracks put intents to reconcile orphans swept after 24h grace window.
 */

export interface BlobPutRecord {
  readonly key: string;
  readonly organizationId: string;
  readonly projectId: string;
  readonly jobId: string | null;
  readonly hash: string;
  readonly size: number;
  readonly createdAt: Date;
  readonly linkedAt: Date | null;
}

export interface OrphanLedgerPort {
  recordPut(record: BlobPutRecord): Promise<void>;
  markLinked(key: string, linkedAt?: Date): Promise<void>;
  listUnlinkedCandidates(olderThan: Date, limit: number): Promise<readonly BlobPutRecord[]>;
  deleteRecords(keys: readonly string[]): Promise<void>;
}
