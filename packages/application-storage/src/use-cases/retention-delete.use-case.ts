import {
  type BlobStorePort,
  type KeyFactoryPort,
  StorageForbiddenError,
  StandardKeyFactory,
} from '@joborc/domain-storage';
import {
  STORAGE_EVENT_TYPES,
  type StorageBlobDeletedEventV1,
} from '@joborc/contracts-storage';
import { type StorageEventEmitterPort } from '../ports/event-emitter.port.js';

export interface RetentionDeleteParams {
  readonly organizationId: string;
  readonly projectId: string;
  readonly blobKey: string;
  readonly isLegalHoldActive?: boolean;
  readonly reason?: 'retention' | 'operator';
}

export interface RetentionDeleteResult {
  readonly deleted: boolean;
  readonly skippedDueToLegalHold: boolean;
  readonly key: string;
}

/**
 * Use-case for deleting externalized blobs when jobs are hard-deleted
 * per JOBORC-P3-10 and JOBORC-P4-STORAGE §8.3.
 */
export class RetentionDeleteUseCase {
  private readonly keyFactory: KeyFactoryPort;

  constructor(
    private readonly blobStore: BlobStorePort,
    private readonly eventEmitter?: StorageEventEmitterPort,
    keyFactory?: KeyFactoryPort,
  ) {
    this.keyFactory = keyFactory ?? new StandardKeyFactory();
  }

  async execute(params: RetentionDeleteParams): Promise<RetentionDeleteResult> {
    // 1. Verify tenant boundary
    if (!this.keyFactory.isKeyScopedToTenant(params.blobKey, params.organizationId, params.projectId)) {
      throw new StorageForbiddenError(`Cannot delete storage blob outside tenant boundary: ${params.blobKey}`);
    }

    // 2. Legal hold check (P3-10 RD-R06): blocks hard deletion
    if (params.isLegalHoldActive) {
      return {
        deleted: false,
        skippedDueToLegalHold: true,
        key: params.blobKey,
      };
    }

    // 3. Delete from BlobStore (idempotent)
    await this.blobStore.delete(params.blobKey);

    // 4. Emit storage blob deleted event (no bytes per SE-R02)
    if (this.eventEmitter) {
      await this.eventEmitter.emit<StorageBlobDeletedEventV1>({
        type: STORAGE_EVENT_TYPES.BLOB_DELETED_V1,
        organizationId: params.organizationId,
        projectId: params.projectId,
        data: {
          blob_key_id: params.blobKey,
          reason: params.reason ?? 'retention',
        },
      });
    }

    return {
      deleted: true,
      skippedDueToLegalHold: false,
      key: params.blobKey,
    };
  }
}
