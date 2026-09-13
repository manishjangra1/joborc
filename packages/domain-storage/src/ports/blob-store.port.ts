/**
 * BlobStore Port interface per JOBORC-P4-STORAGE §12.1.
 * Provides vendor-agnostic object storage primitives for S3 / MinIO.
 */

export interface BlobPutOptions {
  readonly contentType?: string;
  readonly expectedHash?: string;
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface BlobPutResult {
  readonly etag?: string;
  readonly hash: string;
  readonly size: number;
}

export interface BlobGetResult {
  readonly bytes: Uint8Array;
  readonly contentType?: string;
  readonly size: number;
  readonly hash?: string;
}

export interface BlobDeleteManyResult {
  readonly deletedCount: number;
}

export interface PresignOptions {
  readonly expiresInSeconds?: number;
}

export interface BlobStorePort {
  put(key: string, bytes: Uint8Array, opts?: BlobPutOptions): Promise<BlobPutResult>;
  get(key: string): Promise<BlobGetResult | null>;
  delete(key: string): Promise<void>;
  deleteMany(keys: readonly string[]): Promise<BlobDeleteManyResult>;
  exists(key: string): Promise<boolean>;
  presignGet?(key: string, opts?: PresignOptions): Promise<string>;
  presignPut?(key: string, opts?: PresignOptions): Promise<string>;
}
