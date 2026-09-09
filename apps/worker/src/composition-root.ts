/**
 * DI Composition Root for apps/worker per JOBINN-P1-03 §9.5, ADR-P4-001, and JOBINN-P4-STORAGE §5.1.
 * Connects runner orchestration to application use-cases, GC workers, and persistence adapters.
 */
import {
  type BlobStorePort,
  type StorageConfigPort,
} from '@jobinn/domain-storage';
import {
  OrphanGcUseCase,
  InMemoryOrphanLedger,
  InMemoryStorageEventEmitter,
} from '@jobinn/application-storage';
import { S3BlobStore, InMemoryBlobStore } from '@jobinn/infra-storage-s3';
import { MinioBlobStore } from '@jobinn/infra-storage-minio';

export interface StorageWorkerContainer {
  readonly blobStore: BlobStorePort;
  readonly orphanLedger: InMemoryOrphanLedger;
  readonly orphanGcUseCase: OrphanGcUseCase;
}

export interface WorkerContainer {
  readonly concurrency: number;
  readonly storage: StorageWorkerContainer;
}

export function createWorkerContainer(env: Record<string, string | undefined>): WorkerContainer {
  const parsed = Number.parseInt(env['WORKER_CONCURRENCY'] ?? '10', 10);

  // Storage GC worker wiring
  const storageConfig: StorageConfigPort = {
    payloadInlineThresholdBytes: Number.parseInt(env['PAYLOAD_INLINE_THRESHOLD_BYTES'] ?? '32768', 10),
    payloadMaxBytes: Number.parseInt(env['PAYLOAD_MAX_BYTES'] ?? '262144', 10),
    blobGcGraceHours: Number.parseInt(env['BLOB_GC_GRACE_HOURS'] ?? '24', 10),
  };

  const orphanLedger = new InMemoryOrphanLedger();
  const eventEmitter = new InMemoryStorageEventEmitter();

  let blobStore: BlobStorePort;
  const blobBackend = env['BLOB_BACKEND'] ?? 'in-memory';
  if (blobBackend === 's3') {
    blobStore = new S3BlobStore({
      bucket: env['BLOB_BUCKET'] ?? 'jobinn-payloads',
      region: env['AWS_REGION'] ?? 'us-east-1',
      endpoint: env['BLOB_ENDPOINT'],
      accessKeyId: env['AWS_ACCESS_KEY_ID'],
      secretAccessKey: env['AWS_SECRET_ACCESS_KEY'],
    });
  } else if (blobBackend === 'minio') {
    blobStore = new MinioBlobStore({
      bucket: env['BLOB_BUCKET'] ?? 'jobinn-payloads',
      endpoint: env['BLOB_ENDPOINT'] ?? 'http://localhost:9000',
      accessKeyId: env['MINIO_ACCESS_KEY'] ?? 'minioadmin',
      secretAccessKey: env['MINIO_SECRET_KEY'] ?? 'minioadmin',
    });
  } else {
    blobStore = new InMemoryBlobStore();
  }

  const orphanGcUseCase = new OrphanGcUseCase(blobStore, orphanLedger, storageConfig, eventEmitter);

  return {
    concurrency: Number.isNaN(parsed) ? 10 : parsed,
    storage: {
      blobStore,
      orphanLedger,
      orphanGcUseCase,
    },
  };
}
