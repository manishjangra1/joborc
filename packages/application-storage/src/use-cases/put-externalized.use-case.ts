import {
  type BlobStorePort,
  type KeyFactoryPort,
  type OrphanLedgerPort,
  PayloadBytes,
  BlobRef,
  StandardKeyFactory,
} from '@jobinn/domain-storage';

export interface PutExternalizedParams {
  readonly organizationId: string;
  readonly projectId: string;
  readonly jobId: string;
  readonly payload: PayloadBytes | Uint8Array;
  readonly generation?: number;
  readonly contentType?: string;
}

/**
 * Use-case for externalizing large payloads to S3/MinIO before Postgres commit.
 * Enforces Put-then-PG contract (ADR-STO-002).
 */
export class PutExternalizedUseCase {
  private readonly keyFactory: KeyFactoryPort;

  constructor(
    private readonly blobStore: BlobStorePort,
    private readonly orphanLedger?: OrphanLedgerPort,
    keyFactory?: KeyFactoryPort,
  ) {
    this.keyFactory = keyFactory ?? new StandardKeyFactory();
  }

  async execute(params: PutExternalizedParams): Promise<BlobRef> {
    const payload =
      params.payload instanceof PayloadBytes ? params.payload : PayloadBytes.fromBytes(params.payload);

    const key = this.keyFactory.createPayloadKey({
      organizationId: params.organizationId,
      projectId: params.projectId,
      jobId: params.jobId,
      generation: params.generation ?? 0,
    });

    const hash = payload.sha256Hex();
    const size = payload.byteLength;
    const contentType = params.contentType ?? 'application/json';

    // 1. Put object to BlobStore (S3/MinIO)
    await this.blobStore.put(key, payload.asBytes(), {
      contentType,
      expectedHash: hash,
    });

    // 2. Record put intent in Orphan Ledger (for 24h grace reconciliation if PG commit fails)
    if (this.orphanLedger) {
      await this.orphanLedger.recordPut({
        key,
        organizationId: params.organizationId,
        projectId: params.projectId,
        jobId: params.jobId,
        hash,
        size,
        createdAt: new Date(),
        linkedAt: null,
      });
    }

    return new BlobRef({
      key,
      hash,
      size,
      contentType,
    });
  }
}
