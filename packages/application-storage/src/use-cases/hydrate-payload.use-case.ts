import {
  type BlobStorePort,
  type KeyFactoryPort,
  PayloadBytes,
  BlobMissingError,
  StorageForbiddenError,
  StandardKeyFactory,
} from '@jobinn/domain-storage';

export interface HydratePayloadParams {
  readonly organizationId: string;
  readonly projectId: string;
  readonly payloadInline?: string | Uint8Array | null;
  readonly payloadRefKey?: string | null;
}

/**
 * Use-case to hydrate job payloads from either inline Postgres column or object storage.
 * Enforces tenant security (PC-07 / STO-G5) and fails soft with BlobMissingError.
 */
export class HydratePayloadUseCase {
  private readonly keyFactory: KeyFactoryPort;

  constructor(
    private readonly blobStore: BlobStorePort,
    keyFactory?: KeyFactoryPort,
  ) {
    this.keyFactory = keyFactory ?? new StandardKeyFactory();
  }

  async execute(params: HydratePayloadParams): Promise<PayloadBytes> {
    // 1. If inline payload is available, return immediately
    if (params.payloadInline !== undefined && params.payloadInline !== null) {
      if (typeof params.payloadInline === 'string') {
        return PayloadBytes.fromString(params.payloadInline);
      }
      return PayloadBytes.fromBytes(params.payloadInline);
    }

    // 2. If object ref key is specified, retrieve from BlobStore
    if (params.payloadRefKey) {
      const key = params.payloadRefKey;

      // Verify key is scoped to requesting tenant
      if (!this.keyFactory.isKeyScopedToTenant(key, params.organizationId, params.projectId)) {
        throw new StorageForbiddenError(`Cannot access payload outside tenant boundary: ${key}`);
      }

      const result = await this.blobStore.get(key);
      if (!result) {
        throw new BlobMissingError(key);
      }

      return PayloadBytes.fromBytes(result.bytes);
    }

    // No payload attached
    return PayloadBytes.fromBytes(new Uint8Array(0));
  }
}
