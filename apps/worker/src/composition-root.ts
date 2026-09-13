/**
 * DI Composition Root for apps/worker per JOBORC-P1-03 §9.5, ADR-P4-001, and JOBORC-P4-STORAGE §5.1.
 * Connects runner orchestration to application use-cases, GC workers, and persistence adapters.
 */
import {
  type BlobStorePort,
  type OrphanLedgerPort,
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
  type ConcurrencyPort,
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
import {
  InMemoryRedisQueuePort,
  RedisQueuePort,
  RedisConcurrencyPort,
} from '@joborc/infra-jobs-redis';
import { S3BlobStore, InMemoryBlobStore, PgOrphanLedger } from '@joborc/infra-storage-s3';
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
  PgScheduleRepository,
  PgScheduleRunRepository,
  PgSchedulerLeaderAdapter,
} from '@joborc/infra-schedules-postgres';
import { SchedulerLeaderManager } from './scheduler/leader.js';
import { SchedulerTickLoop } from './scheduler/tick-loop.js';
import {
  NotificationsUseCases,
  FakeWebhookEndpointRepository,
  FakeWebhookDeliveryRepository,
  FakeNotificationPreferenceRepository,
  FakeSecretResolver,
  FakeEmailPort,
  FakeHttpClient,
  type WebhookEndpointRepository,
  type WebhookDeliveryRepository,
  type NotificationPreferenceRepository,
  type SecretResolverPort,
  type HttpClientPort,
  type EmailPort,
} from '@joborc/application-notifications';
import {
  PgWebhookEndpointRepository,
  PgWebhookDeliveryRepository,
  PgNotificationPreferenceRepository,
  AesGcmSecretResolver,
} from '@joborc/infra-notifications-postgres';
import { OutboundWebhookHttpClient } from '@joborc/infra-notifications-http';
import {
  SmtpEmailAdapter,
  smtpConfigFromEnv,
} from '@joborc/infra-notifications-email';
import {
  MetricsUseCases,
  FakeUsageReadRepository,
  FakeTimelineRepository,
  FakeLogRefRepository,
  FakeRollupRepository,
  FakeExportRepository,
  FakeBlobStore as FakeMetricsBlobStore,
  type UsageReadRepository,
  type TimelineRepository,
  type LogRefRepository,
  type RollupRepository,
  type ExportRepository,
  type BlobStorePort as MetricsBlobStorePort,
} from '@joborc/application-metrics';
import {
  PgUsageReadRepository,
  PgTimelineRepository,
  PgLogRefRepository,
  PgRollupRepository,
  PgExportRepository,
} from '@joborc/infra-metrics-postgres';
import { WebhookDeliveryRunner } from './webhook-delivery-runner.js';
import { MetricsCompactorRunner } from './metrics-compactor-runner.js';
import { MetricsExportRunner } from './metrics-export-runner.js';

/** Adapts domain BlobStorePort to metrics export BlobStorePort. */
class MetricsBlobStoreAdapter implements MetricsBlobStorePort {
  constructor(private readonly store: BlobStorePort) {}

  async putObject(
    key: string,
    data: Buffer | string,
    contentType?: string,
  ): Promise<{ blobKey: string; byteSize: number }> {
    const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const result = await this.store.put(key, bytes, contentType ? { contentType } : undefined);
    return { blobKey: key, byteSize: result.size };
  }

  async getPresignedDownloadUrl(key: string, ttlSeconds = 3600): Promise<string> {
    if (this.store.presignGet) {
      return this.store.presignGet(key, { expiresInSeconds: ttlSeconds });
    }
    return `https://storage.joborc.local/downloads/${key}`;
  }
}

export interface StorageWorkerContainer {
  readonly blobStore: BlobStorePort;
  readonly orphanLedger: OrphanLedgerPort;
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
  readonly concurrencyPort: ConcurrencyPort;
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
  readonly exportRunner: MetricsExportRunner;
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

function isProductionEnv(env: Record<string, string | undefined>): boolean {
  return env['NODE_ENV'] === 'production' || env['JOBORC_ENV'] === 'production';
}

function requireProductionSecret(
  env: Record<string, string | undefined>,
  key: string,
  minLength = 32,
  alternateKeys: string[] = [],
): string {
  const value = env[key] ?? alternateKeys.map((k) => env[k]).find((v) => !!v);
  if (isProductionEnv(env)) {
    if (!value || value.length < minLength || value.includes('dev_') || value.includes('default')) {
      throw new Error(
        `${key} must be set to a strong secret (>=${minLength} chars) in production`,
      );
    }
  }
  return value ?? `joborc-dev-${key.toLowerCase().replace(/_/g, '-')}-placeholder-32c`;
}

/**
 * Fail-fast production ship checks for worker.
 * Triggered by NODE_ENV=production or JOBORC_ENV=production.
 * Peppers / JOBORC_SECRETS_KEK are enforced via requireProductionSecret below.
 * Paddle + JOBORC_OPERATOR_TOKEN are API-only (billing webhooks / operator routes).
 */
function assertWorkerProductionShipEnv(env: Record<string, string | undefined>): void {
  if (!isProductionEnv(env)) return;

  if (!env['DATABASE_URL']?.trim()) {
    throw new Error('DATABASE_URL is required in production');
  }
  if (!env['REDIS_URL']?.trim()) {
    throw new Error('REDIS_URL is required in production');
  }
  if (!env['SMTP_HOST']?.trim() || !env['SMTP_FROM']?.trim()) {
    throw new Error('SMTP_HOST and SMTP_FROM are required in production');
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

  const isProduction = isProductionEnv(env);
  const isTest = env['NODE_ENV'] === 'test';

  assertWorkerProductionShipEnv(env);
  requireProductionSecret(env, 'JOBORC_PEPPER_SECRET', 32, ['API_KEY_PEPPER']);
  requireProductionSecret(env, 'JOBORC_LEASE_SECRET');
  requireProductionSecret(env, 'JOBORC_SECRETS_KEK');

  const pool = env['DATABASE_URL'] ? createPgPool(env['DATABASE_URL']) : undefined;

  // Storage GC worker wiring
  const storageConfig: StorageConfigPort = {
    payloadInlineThresholdBytes: Number.parseInt(env['PAYLOAD_INLINE_THRESHOLD_BYTES'] ?? '32768', 10),
    payloadMaxBytes: Number.parseInt(env['PAYLOAD_MAX_BYTES'] ?? '262144', 10),
    blobGcGraceHours: Number.parseInt(env['BLOB_GC_GRACE_HOURS'] ?? '24', 10),
  };

  const orphanLedger: OrphanLedgerPort = pool
    ? new PgOrphanLedger(pool)
    : new InMemoryOrphanLedger();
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
    }) as unknown as BlobStorePort;
  } else if (blobBackend === 'minio') {
    blobStore = new MinioBlobStore({
      bucket: env['BLOB_BUCKET'] ?? 'joborc-payloads',
      endpoint: env['BLOB_ENDPOINT'] ?? 'http://localhost:9000',
      accessKeyId: env['MINIO_ACCESS_KEY'] ?? 'minioadmin',
      secretAccessKey: env['MINIO_SECRET_KEY'] ?? 'minioadmin',
    }) as unknown as BlobStorePort;
  } else {
    blobStore = new InMemoryBlobStore();
  }

  const orphanGcUseCase = new OrphanGcUseCase(blobStore, orphanLedger, storageConfig, eventEmitter);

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

  // JobsOutboxRelay is constructed after notifications so fan-out can enqueue deliveries.
  let outboxRelay!: JobsOutboxRelay;

  let concurrencyPort: ConcurrencyPort;
  if (env['REDIS_URL']) {
    const redisConcurrency = new RedisConcurrencyPort(env['REDIS_URL']);
    void redisConcurrency.connect();
    concurrencyPort = redisConcurrency;
  } else {
    concurrencyPort = new InMemoryConcurrencyPort();
  }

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

  // Scheduler wiring (Delayed MUST; Cron enabled unless explicitly disabled)
  const delayedPromoter = new DelayedPromoter(jobRepository, queuePort, clock);
  let leaderManager: SchedulerLeaderManager | undefined;
  let tickLoop: SchedulerTickLoop | undefined;

  const ffSchedules = env['JOBORC_FF_SCHEDULES'] !== 'false';
  if (ffSchedules) {
    const scheduleRepo = pool ? new PgScheduleRepository(pool) : new InMemoryScheduleRepository();
    const scheduleRunRepo = pool
      ? new PgScheduleRunRepository(pool)
      : new InMemoryScheduleRunRepository();
    const leaderPort = pool
      ? new PgSchedulerLeaderAdapter(pool)
      : new InMemorySchedulerLeaderAdapter();

    const jobEnqueuePort: JobEnqueuePort = {
      enqueue: async (cmd: EnqueueJobSchedulePayload): Promise<EnqueueJobScheduleResult> => {
        const jobId = idGenerator.generate();
        // Resolve/create a default queue id via known placeholder only when no queue provided —
        // prefer looking up by queue name from schedule payload in a follow-up.
        const queueId = '018f0000-0000-7000-8000-000000000003';
        await jobRepository.insert({
          id: jobId,
          organizationId: cmd.organizationId,
          projectId: cmd.projectId,
          queueId,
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
          queueId,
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
  const smtpConfig = smtpConfigFromEnv(env);

  const notifEndpointRepo: WebhookEndpointRepository = pool
    ? new PgWebhookEndpointRepository(pool)
    : new FakeWebhookEndpointRepository();
  const notifDeliveryRepo: WebhookDeliveryRepository = pool
    ? new PgWebhookDeliveryRepository(pool)
    : new FakeWebhookDeliveryRepository();
  const notifPrefRepo: NotificationPreferenceRepository = pool
    ? new PgNotificationPreferenceRepository(pool)
    : new FakeNotificationPreferenceRepository();

  let notifSecretResolver: SecretResolverPort;
  if (pool) {
    if (env['JOBORC_SECRETS_KEK']) {
      notifSecretResolver = new AesGcmSecretResolver(env['JOBORC_SECRETS_KEK']);
    } else {
      console.warn(
        '[joborc-worker] JOBORC_SECRETS_KEK unset with DATABASE_URL; using FakeSecretResolver (local only)',
      );
      notifSecretResolver = new FakeSecretResolver();
    }
  } else {
    notifSecretResolver = new FakeSecretResolver();
  }

  // HTTP webhooks are a non-production escape hatch only (never in production).
  const allowHttpWebhooks =
    !isProduction && env['JOBORC_ALLOW_HTTP_WEBHOOKS'] === 'true';
  const notifHttpClient: HttpClientPort =
    isTest || env['JOBORC_WEBHOOK_HTTP_CLIENT'] === 'fake'
      ? new FakeHttpClient()
      : new OutboundWebhookHttpClient(allowHttpWebhooks);

  const notifEmailPort: EmailPort = smtpConfig
    ? new SmtpEmailAdapter(smtpConfig)
    : new FakeEmailPort();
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
    allowHttpForTesting: allowHttpWebhooks,
  });
  const deliveryRunner = new WebhookDeliveryRunner(notificationsUseCases);

  outboxRelay = new JobsOutboxRelay(outboxStore, queuePort, async (event) => {
    await notificationsUseCases.processIntegrationEvent(event);
  });

  // Metrics Worker Wiring
  const metricsUsageRepo: UsageReadRepository = pool
    ? new PgUsageReadRepository(pool)
    : new FakeUsageReadRepository();
  const metricsTimelineRepo: TimelineRepository = pool
    ? new PgTimelineRepository(pool)
    : new FakeTimelineRepository();
  const metricsLogRefRepo: LogRefRepository = pool
    ? new PgLogRefRepository(pool)
    : new FakeLogRefRepository();
  const metricsRollupRepo: RollupRepository = pool
    ? new PgRollupRepository(pool)
    : new FakeRollupRepository();
  const metricsExportRepo: ExportRepository = pool
    ? new PgExportRepository(pool)
    : new FakeExportRepository();
  const metricsBlobStore: MetricsBlobStorePort =
    blobBackend === 's3' || blobBackend === 'minio'
      ? new MetricsBlobStoreAdapter(blobStore)
      : new FakeMetricsBlobStore();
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
  const compactorIntervalMs = Number.parseInt(env['METRICS_COMPACTOR_INTERVAL_MS'] ?? '60000', 10);
  const exportIntervalMs = Number.parseInt(env['METRICS_EXPORT_INTERVAL_MS'] ?? '15000', 10);
  const compactorRunner = new MetricsCompactorRunner(metricsUseCases, {
    intervalMs: Number.isNaN(compactorIntervalMs) ? 60000 : compactorIntervalMs,
  });
  const exportRunner = new MetricsExportRunner(metricsUseCases, {
    intervalMs: Number.isNaN(exportIntervalMs) ? 15000 : exportIntervalMs,
  });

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
      exportRunner,
    },
  };
}
