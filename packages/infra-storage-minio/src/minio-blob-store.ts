import { S3BlobStore, type S3BlobStoreConfig } from '@joborc/infra-storage-s3';

export interface MinioBlobStoreConfig {
  readonly bucket: string;
  readonly endpoint: string;
  readonly accessKeyId?: string;
  readonly secretAccessKey?: string;
  readonly region?: string;
}

/**
 * MinIO BlobStore Adapter for local development and testcontainers per JOBORC-P4-STORAGE §44.
 */
export class MinioBlobStore extends S3BlobStore {
  constructor(config: MinioBlobStoreConfig) {
    const s3Config: S3BlobStoreConfig = {
      bucket: config.bucket,
      endpoint: config.endpoint,
      accessKeyId: config.accessKeyId ?? 'minioadmin',
      secretAccessKey: config.secretAccessKey ?? 'minioadmin',
      region: config.region ?? 'us-east-1',
      forcePathStyle: true,
    };
    super(s3Config);
  }
}
