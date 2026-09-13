import {
  type BlobStorePort,
  type BlobPutOptions,
  type BlobPutResult,
  type BlobGetResult,
  type BlobDeleteManyResult,
  type PresignOptions,
  PayloadBytes,
} from '@joborc/domain-storage';

export interface StoredBlobItem {
  readonly bytes: Uint8Array;
  readonly hash: string;
  readonly size: number;
  readonly contentType?: string;
  readonly metadata?: Record<string, string>;
  readonly createdAt: Date;
}

/**
 * High-fidelity in-memory BlobStore adapter for testing and local fakes.
 */
export class InMemoryBlobStore implements BlobStorePort {
  private readonly blobs = new Map<string, StoredBlobItem>();

  async put(key: string, bytes: Uint8Array, opts?: BlobPutOptions): Promise<BlobPutResult> {
    const payload = PayloadBytes.fromBytes(bytes);
    const hash = payload.sha256Hex();
    const size = payload.byteLength;

    const item: StoredBlobItem = {
      bytes: payload.asBytes(),
      hash,
      size,
      contentType: opts?.contentType ?? 'application/octet-stream',
      metadata: opts?.metadata ? { ...opts.metadata } : undefined,
      createdAt: new Date(),
    };

    this.blobs.set(key, item);

    return {
      etag: `"${hash.slice(0, 32)}"`,
      hash,
      size,
    };
  }

  async get(key: string): Promise<BlobGetResult | null> {
    const item = this.blobs.get(key);
    if (!item) {
      return null;
    }
    return {
      bytes: new Uint8Array(item.bytes),
      contentType: item.contentType,
      size: item.size,
      hash: item.hash,
    };
  }

  async delete(key: string): Promise<void> {
    // Idempotent delete: missing key is a success
    this.blobs.delete(key);
  }

  async deleteMany(keys: readonly string[]): Promise<BlobDeleteManyResult> {
    let count = 0;
    for (const key of keys) {
      if (this.blobs.has(key)) {
        this.blobs.delete(key);
        count++;
      }
    }
    return { deletedCount: count };
  }

  async exists(key: string): Promise<boolean> {
    return this.blobs.has(key);
  }

  async presignGet(key: string, _opts?: PresignOptions): Promise<string> {
    return `https://mock-blobstore.local/get/${encodeURIComponent(key)}?token=mock`;
  }

  async presignPut(key: string, _opts?: PresignOptions): Promise<string> {
    return `https://mock-blobstore.local/put/${encodeURIComponent(key)}?token=mock`;
  }

  // Test inspection helper
  clear(): void {
    this.blobs.clear();
  }

  size(): number {
    return this.blobs.size;
  }
}
