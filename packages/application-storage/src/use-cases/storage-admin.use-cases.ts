import {
  type BlobStorePort,
  type OrphanLedgerPort,
  type KeyFactoryPort,
  BlobMissingError,
  StorageForbiddenError,
  StandardKeyFactory,
} from '@joborc/domain-storage';
import {
  type OrphanCandidateDto,
  type BlobObjectMetadataDto,
} from '@joborc/contracts-storage';
import { RetentionDeleteUseCase } from './retention-delete.use-case.js';
import { type StorageEventEmitterPort } from '../ports/event-emitter.port.js';

export interface StorageAdminUseCasesConfig {
  readonly blobStore: BlobStorePort;
  readonly orphanLedger: OrphanLedgerPort;
  readonly eventEmitter?: StorageEventEmitterPort;
  readonly keyFactory?: KeyFactoryPort;
}

/**
 * Administrative use-cases for storage operator endpoints per JOBORC-P4-STORAGE-API §7.
 */
export class StorageAdminUseCases {
  private readonly blobStore: BlobStorePort;
  private readonly orphanLedger: OrphanLedgerPort;
  private readonly retentionDeleteUseCase: RetentionDeleteUseCase;
  private readonly keyFactory: KeyFactoryPort;

  constructor(config: StorageAdminUseCasesConfig) {
    this.blobStore = config.blobStore;
    this.orphanLedger = config.orphanLedger;
    this.keyFactory = config.keyFactory ?? new StandardKeyFactory();
    this.retentionDeleteUseCase = new RetentionDeleteUseCase(
      config.blobStore,
      config.eventEmitter,
      this.keyFactory,
    );
  }

  async listOrphanCandidates(olderThan: Date, limit: number = 50): Promise<readonly OrphanCandidateDto[]> {
    const records = await this.orphanLedger.listUnlinkedCandidates(olderThan, limit);
    return records.map((r) => ({
      key: r.key,
      organization_id: r.organizationId,
      project_id: r.projectId,
      job_id: r.jobId,
      hash: r.hash,
      size: r.size,
      created_at: r.createdAt.toISOString(),
      linked_at: r.linkedAt ? r.linkedAt.toISOString() : null,
    }));
  }

  async getObjectMetadata(key: string, organizationId: string, projectId: string): Promise<BlobObjectMetadataDto> {
    if (!this.keyFactory.isKeyScopedToTenant(key, organizationId, projectId)) {
      throw new StorageForbiddenError(`Access to object denied: ${key}`);
    }

    const result = await this.blobStore.get(key);
    if (!result) {
      throw new BlobMissingError(key);
    }

    return {
      key,
      size: result.size,
      hash: result.hash,
      content_type: result.contentType,
    };
  }

  async operatorDeleteObject(key: string, organizationId: string, projectId: string): Promise<void> {
    await this.retentionDeleteUseCase.execute({
      organizationId,
      projectId,
      blobKey: key,
      reason: 'operator',
    });
  }
}
