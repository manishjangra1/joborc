/**
 * DI Composition Root for apps/worker per JOBORC-P1-03 §9.5, ADR-P4-001, and JOBORC-P4-STORAGE §5.1.
 * Connects runner orchestration to application use-cases, GC workers, and persistence adapters.
 */
import {
  type BlobStorePort,
  type StorageConfigPort,
} from '@joborc/domain-storage';
import {
  OrphanGcUseCase,
  InMemoryOrphanLedger,
  InMemoryStorageEventEmitter,
} from '@joborc/application-storage';
import {
  ReclaimStalledLeasesUseCase,
  InMemoryConcurrencyPort,
} from '@joborc/application-workers';
import {
  JobsOutboxRelay,
  type JobRepository,
  type QueuePort,
  type UnitOfWorkFactory,
} from '@joborc/application-jobs';
import { createPgPool } from '@joborc/infra-identity-auth';
import {
  InMemoryJobRepository,
  InMemoryUnitOfWorkFactory,
  PgJobRepository,
  PgUnitOfWorkFactory,
  PgJobsOutboxStore,
} from '@joborc/infra-jobs-postgres';
import { InMemoryRedisQueuePort, RedisQueuePort } from '@joborc/infra-jobs-redis';
import { S3BlobStore, InMemoryBlobStore } from '@joborc/infra-storage-s3';
import { MinioBlobStore } from '@joborc/infra-storage-minio';
import { LeaseReclaimerRunner } from './lease-reclaimer-runner.js';
import { DelayedPromoter } from './promoters/delayed-promoter.js';
import {
  FireDueSchedulesUseCase,
  JobEnqueuePort,
  EnqueueJobSchedulePayload,
  EnqueueJobScheduleResult,
} from '@joborc/application-schedules';
import {
  InMemoryScheduleRepository,
  InMemoryScheduleRunRepository,
  InMemorySchedulerLeaderAdapter,
} from '@joborc/infra-schedules-postgres';
import { SchedulerLeaderManager } from './scheduler/leader.js';
import { SchedulerTickLoop } from './scheduler/tick-loop.js';
import {
  NotificationsUseCases,
  FakeWebhookEndpointRepository,
  FakeWebhookDeliveryRepository,
  FakeNotificationPreferenceRepository,
  FakeSecretResolver,
  FakeHttpClient,
  FakeEmailPort,
} from '@joborc/application-notifications';
import {
  MetricsUseCases,
  FakeUsageReadRepository,
  FakeTimelineRepository,
  FakeLogRefRepository,
  FakeRollupRepository,
  FakeExportRepository,
  FakeBlobStore as FakeMetricsBlobStore,
} from '@joborc/application-metrics';
import { WebhookDeliveryRunner } from './webhook-delivery-runner.js';
import { MetricsCompactorRunner } from './metrics-compactor-runner.js';

export interface StorageWorkerContainer {
  readonly blobStore: BlobStorePort;
  readonly orphanLedger: InMemoryOrphanLedger;
  readonly orphanGcUseCase: OrphanGcUseCase;
}

export interface SchedulerWorkerContainer {
  readonly delayedPromoter: DelayedPromoter;
  readonly leaderManager?: SchedulerLeaderManager;
  readonly tickLoop?: SchedulerTickLoop;
}

export interface WorkerRuntimeContainer {
  readonly jobRepository: JobRepository;
  readonly queuePort: QueuePort;
  readonly concurrencyPort: InMemoryConcurrencyPort;
  readonly uowFactory: UnitOfWorkFactory;
  readonly outboxRelay: JobsOutboxRelay;
  readonly reclaimStalledLeasesUseCase: ReclaimStalledLeasesUseCase;
  readonly leaseReclaimerRunner: LeaseReclaimerRunner;
}

export interface NotificationsWorkerContainer {
  readonly useCases: NotificationsUseCases;
  readonly deliveryRunner: WebhookDeliveryRunner;
}

export interface MetricsWorkerContainer {
  readonly useCases: MetricsUseCases;
  readonly compactorRunner: MetricsCompactorRunner;
}

export interface WorkerContainer {
  readonly concurrency: number;
  readonly storage: StorageWorkerContainer;
  readonly runtime: WorkerRuntimeContainer;
  readonly scheduler: SchedulerWorkerContainer;
  readonly notifications: NotificationsWorkerContainer;
  readonly metrics: MetricsWorkerContainer;
}

class SystemClock {
  now(): Date {
    return new Date();
  }
}

import { randomBytes } from 'node:crypto';

class UuidV7Generator {
  generate(): string {
    const bytes = randomBytes(16);
    const now = BigInt(Date.now());
    // 48-bit timestamp
    bytes[0] = Number((now >> 40n) & 0xffn);
    bytes[1] = Number((now >> 32n) & 0xffn);
    bytes[2] = Number((now >> 24n) & 0xffn);
    bytes[3] = Number((now >> 16n) & 0xffn);
    bytes[4] = Number((now >> 8n) & 0xffn);
    bytes[5] = Number(now & 0xffn);
    // Version 7
    bytes[6] = (bytes[6]! & 0x0f) | 0x70;
    // Variant (RFC 4122/9562)
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;

    const hex = bytes.toString('hex');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
}

export function createWorkerContainer(env: Record<string, string | undefined>): WorkerContainer {
  const parsed = Number.parseInt(env['WORKER_CONCURRENCY'] ?? '10', 10);
  const organizationId = env['JOBORC_ORG_ID'] ?? env['JOBORC_DEFAULT_ORG_ID'];
  const projectId = env['JOBORC_PROJECT_ID'] ?? env['JOBORC_DEFAULT_PROJECT_ID'];
  if (!organizationId?.trim() || !projectId?.trim()) {
    throw new Error(
      'Worker requires JOBORC_ORG_ID and JOBORC_PROJECT_ID (or JOBORC_DEFAULT_ORG_ID / JOBORC_DEFAULT_PROJECT_ID).',
    );
  }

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
      bucket: env['BLOB_BUCKET'] ?? 'joborc-payloads',
      region: env['AWS_REGION'] ?? 'us-east-1',
      endpoint: env['BLOB_ENDPOINT'],
      accessKeyId: env['AWS_ACCESS_KEY_ID'],
      secretAccessKey: env['AWS_SECRET_ACCESS_KEY'],
    });
  } else if (blobBackend === 'minio') {
    blobStore = new MinioBlobStore({
      bucket: env['BLOB_BUCKET'] ?? 'joborc-payloads',
      endpoint: env['BLOB_ENDPOINT'] ?? 'http://localhost:9000',
      accessKeyId: env['MINIO_ACCESS_KEY'] ?? 'minioadmin',
      secretAccessKey: env['MINIO_SECRET_KEY'] ?? 'minioadmin',
    });
  } else {
    blobStore = new InMemoryBlobStore();
  }

  const orphanGcUseCase = new OrphanGcUseCase(blobStore, orphanLedger, storageConfig, eventEmitter);

  if (env['NODE_ENV'] === 'production' && !env['DATABASE_URL']) {
    throw new Error('DATABASE_URL is required in production');
  }

  const pool = env['DATABASE_URL'] ? createPgPool(env['DATABASE_URL']) : undefined;

  // Worker Runtime wiring
  const clock = new SystemClock();
  const idGenerator = new UuidV7Generator();
  const jobRepository = pool ? new PgJobRepository(pool) : new InMemoryJobRepository();

  let uowFactory: UnitOfWorkFactory;
  let outboxStore: PgJobsOutboxStore | InMemoryUnitOfWorkFactory['globalOutbox'];
  if (pool) {
    uowFactory = new PgUnitOfWorkFactory(pool);
    outboxStore = new PgJobsOutboxStore(pool);
  } else {
    const inMemoryUowFactory = new InMemoryUnitOfWorkFactory();
    uowFactory = inMemoryUowFactory;
    outboxStore = inMemoryUowFactory.globalOutbox;
  }

  let queuePort: QueuePort;
  if (env['REDIS_URL']) {
    const redisPort = new RedisQueuePort(env['REDIS_URL']);
    void redisPort.connect();
    queuePort = redisPort;
  } else {
    queuePort = new InMemoryRedisQueuePort();
  }

  const outboxRelay = new JobsOutboxRelay(outboxStore, queuePort);
  const concurrencyPort = new InMemoryConcurrencyPort();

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

  // Scheduler wiring (Delayed MUST; Cron Feature-Flagged)
  const delayedPromoter = new DelayedPromoter(jobRepository, queuePort, clock);
  let leaderManager: SchedulerLeaderManager | undefined;
  let tickLoop: SchedulerTickLoop | undefined;

  const ffSchedules = env['JOBORC_FF_SCHEDULES'] === 'true';
  if (ffSchedules) {
    const scheduleRepo = new InMemoryScheduleRepository();
    const scheduleRunRepo = new InMemoryScheduleRunRepository();
    const leaderPort = new InMemorySchedulerLeaderAdapter();

    const jobEnqueuePort: JobEnqueuePort = {
      enqueue: async (cmd: EnqueueJobSchedulePayload): Promise<EnqueueJobScheduleResult> => {
        const jobId = idGenerator.generate();
        await jobRepository.insert({
          id: jobId,
          organizationId: cmd.organizationId,
          projectId: cmd.projectId,
          queueId: '018f0000-0000-7000-8000-000000000003',
          jobType: cmd.jobType,
          status: 'queued',
          priority: cmd.priority ?? 0,
          runAt: clock.now(),
          version: 1,
          attemptCount: 0,
          maxAttempts: 5,
          idempotencyKey: cmd.idempotencyKey,
          payloadStorage: 'inline',
          payloadInline: cmd.payload,
          payloadRef: null,
          payloadSha256: null,
          payloadBytes: 100,
          scheduledJobId: cmd.scheduledJobId ?? null,
          createdAt: clock.now(),
          updatedAt: clock.now(),
        });
        await queuePort.projectReady({
          organizationId: cmd.organizationId,
          projectId: cmd.projectId,
          queueId: '018f0000-0000-7000-8000-000000000003',
          jobId,
          priority: cmd.priority ?? 0,
          runAt: clock.now(),
        });
        return { jobId, isReplayed: false };
      },
    };

    const fireDueUseCase = new FireDueSchedulesUseCase(
      scheduleRepo,
      scheduleRunRepo,
      jobEnqueuePort,
      clock
    );

    leaderManager = new SchedulerLeaderManager(leaderPort);
    tickLoop = new SchedulerTickLoop(leaderManager, fireDueUseCase);
  }

  // Notifications Worker Wiring
  const notifEndpointRepo = new FakeWebhookEndpointRepository();
  const notifDeliveryRepo = new FakeWebhookDeliveryRepository();
  const notifPrefRepo = new FakeNotificationPreferenceRepository();
  const notifSecretResolver = new FakeSecretResolver();
  const notifHttpClient = new FakeHttpClient();
  const notifEmailPort = new FakeEmailPort();
  const notifOutbox = { publish: async () => { } };
  const notifAudit = { record: async () => { } };

  const notificationsUseCases = new NotificationsUseCases({
    endpointRepo: notifEndpointRepo,
    deliveryRepo: notifDeliveryRepo,
    preferenceRepo: notifPrefRepo,
    secretResolver: notifSecretResolver,
    httpClient: notifHttpClient,
    emailPort: notifEmailPort,
    outbox: notifOutbox,
    audit: notifAudit,
    clock: { now: () => clock.now() },
  });
  const deliveryRunner = new WebhookDeliveryRunner(notificationsUseCases);

  // Metrics Worker Wiring
  const metricsUsageRepo = new FakeUsageReadRepository();
  const metricsTimelineRepo = new FakeTimelineRepository();
  const metricsLogRefRepo = new FakeLogRefRepository();
  const metricsRollupRepo = new FakeRollupRepository();
  const metricsExportRepo = new FakeExportRepository();
  const metricsBlobStore = new FakeMetricsBlobStore();
  const metricsOutbox = { publish: async () => { } };

  const metricsUseCases = new MetricsUseCases({
    usageRepo: metricsUsageRepo,
    timelineRepo: metricsTimelineRepo,
    logRefRepo: metricsLogRefRepo,
    rollupRepo: metricsRollupRepo,
    exportRepo: metricsExportRepo,
    blobStore: metricsBlobStore,
    outbox: metricsOutbox,
    clock: { now: () => clock.now() },
  });
  const compactorRunner = new MetricsCompactorRunner(metricsUseCases);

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
      outboxRelay,
      reclaimStalledLeasesUseCase,
      leaseReclaimerRunner,
    },
    scheduler: {
      delayedPromoter,
      leaderManager,
      tickLoop,
    },
    notifications: {
      useCases: notificationsUseCases,
      deliveryRunner,
    },
    metrics: {
      useCases: metricsUseCases,
      compactorRunner,
    },
  };
}
