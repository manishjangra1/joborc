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
import {
  ReclaimStalledLeasesUseCase,
  InMemoryConcurrencyPort,
} from '@jobinn/application-workers';
import {
  InMemoryJobRepository,
  InMemoryUnitOfWorkFactory,
} from '@jobinn/infra-jobs-postgres';
import { InMemoryRedisQueuePort } from '@jobinn/infra-jobs-redis';
import { S3BlobStore, InMemoryBlobStore } from '@jobinn/infra-storage-s3';
import { MinioBlobStore } from '@jobinn/infra-storage-minio';
import { LeaseReclaimerRunner } from './lease-reclaimer-runner.js';

export interface StorageWorkerContainer {
  readonly blobStore: BlobStorePort;
  readonly orphanLedger: InMemoryOrphanLedger;
  readonly orphanGcUseCase: OrphanGcUseCase;
}

export interface WorkerRuntimeContainer {
  readonly jobRepository: InMemoryJobRepository;
  readonly queuePort: InMemoryRedisQueuePort;
  readonly concurrencyPort: InMemoryConcurrencyPort;
  readonly uowFactory: InMemoryUnitOfWorkFactory;
  readonly reclaimStalledLeasesUseCase: ReclaimStalledLeasesUseCase;
  readonly leaseReclaimerRunner: LeaseReclaimerRunner;
}

export interface WorkerContainer {
  readonly concurrency: number;
  readonly storage: StorageWorkerContainer;
  readonly runtime: WorkerRuntimeContainer;
}

class SystemClock {
  now(): Date {
    return new Date();
  }
}

class UuidV7Generator {
  private counter = 0;
  generate(): string {
    this.counter++;
    const pad = this.counter.toString().padStart(12, '0');
    return `018f8a2e-7c3b-7e11-9c1a-${pad}`;
  }
}

export function createWorkerContainer(env: Record<string, string | undefined>): WorkerContainer {
  const parsed = Number.parseInt(env['WORKER_CONCURRENCY'] ?? '10', 10);
  const organizationId = env['JOBINN_DEFAULT_ORG_ID'] ?? '018f0000-0000-7000-8000-000000000001';
  const projectId = env['JOBINN_DEFAULT_PROJECT_ID'] ?? '018f0000-0000-7000-8000-000000000002';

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

  // Worker Runtime wiring
  const clock = new SystemClock();
  const idGenerator = new UuidV7Generator();
  const jobRepository = new InMemoryJobRepository();
  const queuePort = new InMemoryRedisQueuePort();
  const concurrencyPort = new InMemoryConcurrencyPort();
  const uowFactory = new InMemoryUnitOfWorkFactory();

  const reclaimStalledLeasesUseCase = new ReclaimStalledLeasesUseCase(
    jobRepository,
    queuePort,
    concurrencyPort,
    uowFactory,
    idGenerator,
    clock
  );

  const leaseReclaimerRunner = new LeaseReclaimerRunner(
    reclaimStalledLeasesUseCase,
    organizationId,
    projectId,
    {
      intervalMs: Number.parseInt(env['LEASE_RECLAIM_INTERVAL_MS'] ?? '15000', 10),
      visibilityTimeoutSeconds: Number.parseInt(env['VISIBILITY_TIMEOUT_SECONDS'] ?? '30', 10),
    }
  );

  return {
    concurrency: Number.isNaN(parsed) ? 10 : parsed,
    storage: {
      blobStore,
      orphanLedger,
      orphanGcUseCase,
    },
    runtime: {
      jobRepository,
      queuePort,
      concurrencyPort,
      uowFactory,
      reclaimStalledLeasesUseCase,
      leaseReclaimerRunner,
    },
  };
}
