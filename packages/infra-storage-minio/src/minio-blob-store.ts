import { S3BlobStore, type S3BlobStoreConfig } from '@jobinn/infra-storage-s3';

export interface MinioBlobStoreConfig {
  readonly bucket: string;
  readonly endpoint?: string; // default: http://localhost:9000
  readonly accessKeyId?: string; // default: minioadmin
  readonly secretAccessKey?: string; // default: minioadmin
  readonly region?: string; // default: us-east-1
}

/**
 * MinIO BlobStore Adapter for local development and testcontainers per JOBINN-P4-STORAGE §44.
 */
export class MinioBlobStore extends S3BlobStore {
  constructor(config: MinioBlobStoreConfig) {
    const s3Config: S3BlobStoreConfig = {
      bucket: config.bucket,
      endpoint: config.endpoint ?? 'http://localhost:9000',
      accessKeyId: config.accessKeyId ?? 'minioadmin',
      secretAccessKey: config.secretAccessKey ?? 'minioadmin',
      region: config.region ?? 'us-east-1',
      forcePathStyle: true,
    };
    super(s3Config);
  }
}
