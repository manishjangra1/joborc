import { randomUUID } from 'node:crypto';
import {
  type BlobStorePort,
  type OrphanLedgerPort,
  type StorageConfigPort,
} from '@joborc/domain-storage';
import {
  STORAGE_EVENT_TYPES,
  type StorageOrphanSweepCompletedEventV1,
  type StorageBlobDeletedEventV1,
} from '@joborc/contracts-storage';
import { type StorageEventEmitterPort } from '../ports/event-emitter.port.js';

export interface OrphanGcSweepOptions {
  readonly now?: Date;
  readonly limit?: number;
  readonly dryRun?: boolean;
}

export interface OrphanGcSweepResult {
  readonly batchId: string;
  readonly evaluatedCount: number;
  readonly deletedCount: number;
  readonly dryRun: boolean;
  readonly deletedKeys: readonly string[];
}

/**
 * Use-case for reaping orphan blobs that were written to object store
 * but never referenced by a committed job row after the 24h grace period.
 * Per JOBORC-P4-STORAGE §8.4 and P3-10.
 */
export class OrphanGcUseCase {
  constructor(
    private readonly blobStore: BlobStorePort,
    private readonly orphanLedger: OrphanLedgerPort,
    private readonly config: StorageConfigPort,
    private readonly eventEmitter?: StorageEventEmitterPort,
  ) { }

  async sweep(opts?: OrphanGcSweepOptions): Promise<OrphanGcSweepResult> {
    const batchId = randomUUID();
    const now = opts?.now ?? new Date();
    const limit = opts?.limit ?? 100;
    const dryRun = opts?.dryRun ?? false;

    // Calculate cutoff threshold based on configured grace hours (default: 24h)
    const graceMs = this.config.blobGcGraceHours * 60 * 60 * 1000;
    const cutoffDate = new Date(now.getTime() - graceMs);

    // 1. Fetch candidate put intents older than grace period with no linked job pointer
    const candidates = await this.orphanLedger.listUnlinkedCandidates(cutoffDate, limit);
    const evaluatedCount = candidates.length;

    if (evaluatedCount === 0 || dryRun) {
      return {
        batchId,
        evaluatedCount,
        deletedCount: 0,
        dryRun,
        deletedKeys: [],
      };
    }

    const candidateKeys = candidates.map((c) => c.key);

    // 2. Delete objects from BlobStore
    const { deletedCount } = await this.blobStore.deleteMany(candidateKeys);

    // 3. Delete records from Orphan Ledger
    await this.orphanLedger.deleteRecords(candidateKeys);

    // 4. Emit storage integration events (never include payload bytes per SE-R02)
    if (this.eventEmitter) {
      for (const candidate of candidates) {
        await this.eventEmitter.emit<StorageBlobDeletedEventV1>({
          type: STORAGE_EVENT_TYPES.BLOB_DELETED_V1,
          organizationId: candidate.organizationId,
          projectId: candidate.projectId,
          data: {
            blob_key_id: candidate.key,
            reason: 'orphan',
          },
        });
      }

      await this.eventEmitter.emit<StorageOrphanSweepCompletedEventV1>({
        type: STORAGE_EVENT_TYPES.ORPHAN_SWEEP_COMPLETED_V1,
        data: {
          batch_id: batchId,
          deleted_count: deletedCount,
        },
      });
    }

    return {
      batchId,
      evaluatedCount,
      deletedCount,
      dryRun: false,
      deletedKeys: candidateKeys,
    };
  }
}
