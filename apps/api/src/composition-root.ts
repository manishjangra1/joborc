/**
 * DI Composition Root for apps/api per JOBINN-P1-03 §9.4 and ADR-P4-001.
 * Wires concrete adapters to application ports.
 */
import {
  Argon2PasswordHasher,
  HmacApiKeyHasher,
  InMemoryUserRepository,
  InMemorySessionRepository,
  InMemoryMagicLinkRepository,
  InMemoryOrganizationRepository,
  InMemoryProjectRepository,
  InMemoryMembershipRepository,
  InMemoryInvitationRepository,
  InMemoryApiKeyRepository,
  InMemoryOutboxRepository,
  InMemoryEmailSender,
  SystemClock,
  InMemoryApiKeyCache,
  PostgresUserRepository,
  PostgresSessionRepository,
  PostgresOrganizationRepository,
  PostgresProjectRepository,
  PostgresMembershipRepository,
  PostgresApiKeyRepository,
  PostgresOutboxRepository,
  createPgPool,
} from '@jobinn/infra-identity-auth';
import {
  SignupUserCommand,
  LoginWithPasswordCommand,
  OAuthLoginCommand,
  RequestMagicLinkCommand,
  RedeemMagicLinkCommand,
  RevokeSessionCommand,
  RevokeAllSessionsCommand,
  ChangePasswordCommand,
  GetCurrentUserQuery,
  ListSessionsQuery,
  CreateOrganizationCommand,
  UpdateOrganizationCommand,
  SoftDeleteOrganizationCommand,
  CreateProjectCommand,
  UpdateProjectCommand,
  SoftDeleteProjectCommand,
  InviteMemberCommand,
  AcceptInvitationCommand,
  RevokeInvitationCommand,
  ChangeMemberRoleCommand,
  RemoveMemberCommand,
  TransferOwnershipCommand,
  GetOrganizationQuery,
  ListOrganizationsForUserQuery,
  ListProjectsQuery,
  ListMembersQuery,
  ListInvitationsQuery,
  CreateApiKeyCommand,
  RevokeApiKeyCommand,
  RotateApiKeyCommand,
  ListApiKeysQuery,
  GetApiKeyQuery,
  AuthenticateApiKeyService,
  AuthzPolicyEngine,
} from '@jobinn/application-identity';
import {
  type BlobStorePort,
  type StorageConfigPort,
  StandardKeyFactory,
} from '@jobinn/domain-storage';
import {
  PayloadRouterService,
  PutExternalizedUseCase,
  HydratePayloadUseCase,
  OrphanGcUseCase,
  StorageAdminUseCases,
  InMemoryOrphanLedger,
  InMemoryStorageEventEmitter,
} from '@jobinn/application-storage';
import { S3BlobStore, InMemoryBlobStore } from '@jobinn/infra-storage-s3';
import { MinioBlobStore } from '@jobinn/infra-storage-minio';
import {
  EnqueueJobUseCase,
  CancelJobUseCase,
  ReplayJobUseCase,
  CompleteJobUseCase,
  FailJobUseCase,
  ExtendLeaseUseCase,
  CreateQueueUseCase,
  UpdateQueueUseCase,
  GetJobQuery,
  ListJobsQuery,
  GetQueueQuery,
  ListQueuesQuery,
  ListDeadLettersQuery,
  JobsOutboxRelay,
  type JobRepository,
  type QueueRepository,
  type IdempotencyRepository,
  type AttemptRepository,
  type DeadLetterRepository,
  type QueuePort,
  type UnitOfWorkFactory,
} from '@jobinn/application-jobs';
import {
  InMemoryJobRepository,
  InMemoryQueueRepository,
  InMemoryIdempotencyRepository,
  InMemoryAttemptRepository,
  InMemoryDeadLetterRepository,
  InMemoryUnitOfWorkFactory,
  PgJobRepository,
  PgQueueRepository,
  PgIdempotencyRepository,
  PgAttemptRepository,
  PgDeadLetterRepository,
  PgUnitOfWorkFactory,
  PgJobsOutboxStore,
} from '@jobinn/infra-jobs-postgres';
import {
  InMemoryRedisQueuePort,
  RedisQueuePort,
  RedisWorkerPresenceRepository,
} from '@jobinn/infra-jobs-redis';
import {
  CreateScheduleUseCase,
  UpdateScheduleUseCase,
  PauseScheduleUseCase,
  ResumeScheduleUseCase,
  GetScheduleUseCase,
  ListSchedulesUseCase,
  ListScheduleRunsUseCase,
} from '@jobinn/application-schedules';
import {
  InMemoryScheduleRepository,
  InMemoryScheduleRunRepository,
} from '@jobinn/infra-schedules-postgres';
import { SchedulesController } from './control/schedules/index.js';
import { AuthController } from './control/auth/auth.controller.js';
import { OrganizationsController } from './control/organizations/organizations.controller.js';
import { ProjectsController } from './control/organizations/projects.controller.js';
import { MembersController } from './control/organizations/members.controller.js';
import { InvitationsController } from './control/organizations/invitations.controller.js';
import { ApiKeysController } from './control/api-keys/api-keys.controller.js';
import { StorageAdminController } from './control/storage/storage-admin.controller.js';
import { JobsController, QueuesController, DeadLetterController } from './control/jobs/index.js';
import { WorkerController } from './control/worker/index.js';
import {
  ClaimJobsUseCase,
  HeartbeatUseCase,
  CompleteJobWorkerUseCase,
  FailJobWorkerUseCase,
  ReclaimStalledLeasesUseCase,
  ListWorkersQuery,
  InMemoryWorkerPresenceRepository,
  InMemoryConcurrencyPort,
  type WorkerPresenceRepository,
} from '@jobinn/application-workers';
import { SessionAuthenticator } from './middleware/session.middleware.js';
import { ApiKeyAuthenticator } from './middleware/authenticate-api-key.middleware.js';
import { V1Router } from './routes/v1-router.js';
import {
  BillingUseCases,
  FakePlanRepository,
  FakeSubscriptionRepository,
  FakeSpendLimitRepository,
  FakeUsageRecordRepository,
  FakeInvoiceRepository,
  FakeEntitlementCache,
  FakeOutbox as FakeBillingOutbox,
  FakeAudit as FakeBillingAudit,
} from '@jobinn/application-billing';
import { QuotaExceededError, SpendLimitHitError } from '@jobinn/domain-billing';
import {
  NotificationsUseCases,
  FakeWebhookEndpointRepository,
  FakeWebhookDeliveryRepository,
  FakeNotificationPreferenceRepository,
  FakeSecretResolver,
  FakeHttpClient,
  FakeEmailPort,
} from '@jobinn/application-notifications';
import {
  MetricsUseCases,
  FakeUsageReadRepository,
  FakeTimelineRepository,
  FakeLogRefRepository,
  FakeRollupRepository,
  FakeExportRepository,
  FakeBlobStore as FakeMetricsBlobStore,
} from '@jobinn/application-metrics';
import { StripeBillingAdapter } from '@jobinn/infra-billing-stripe';
import { BillingController } from './control/billing/billing.controller.js';
import { NotificationsController } from './control/notifications/notifications.controller.js';
import { MetricsController } from './control/metrics/metrics.controller.js';

export interface StorageContainer {
  readonly blobStore: BlobStorePort;
  readonly orphanLedger: InMemoryOrphanLedger;
  readonly payloadRouter: PayloadRouterService;
  readonly putExternalizedUseCase: PutExternalizedUseCase;
  readonly hydratePayloadUseCase: HydratePayloadUseCase;
  readonly orphanGcUseCase: OrphanGcUseCase;
  readonly adminUseCases: StorageAdminUseCases;
  readonly adminController: StorageAdminController;
}

export interface JobsContainer {
  readonly jobRepository: JobRepository;
  readonly queueRepository: QueueRepository;
  readonly idempotencyRepository: IdempotencyRepository;
  readonly attemptRepository: AttemptRepository;
  readonly deadLetterRepository: DeadLetterRepository;
  readonly queuePort: QueuePort;
  readonly uowFactory: UnitOfWorkFactory;
  readonly outboxRelay: JobsOutboxRelay;
  readonly enqueueJobUseCase: EnqueueJobUseCase;
  readonly cancelJobUseCase: CancelJobUseCase;
  readonly replayJobUseCase: ReplayJobUseCase;
  readonly completeJobUseCase: CompleteJobUseCase;
  readonly failJobUseCase: FailJobUseCase;
  readonly extendLeaseUseCase: ExtendLeaseUseCase;
  readonly createQueueUseCase: CreateQueueUseCase;
  readonly updateQueueUseCase: UpdateQueueUseCase;
  readonly getJobQuery: GetJobQuery;
  readonly listJobsQuery: ListJobsQuery;
  readonly getQueueQuery: GetQueueQuery;
  readonly listQueuesQuery: ListQueuesQuery;
  readonly listDeadLettersQuery: ListDeadLettersQuery;
  readonly jobsController: JobsController;
  readonly queuesController: QueuesController;
  readonly deadLetterController: DeadLetterController;
}

export interface WorkerContainer {
  readonly presenceRepository: WorkerPresenceRepository;
  readonly concurrencyPort: InMemoryConcurrencyPort;
  readonly claimJobsUseCase: ClaimJobsUseCase;
  readonly heartbeatUseCase: HeartbeatUseCase;
  readonly completeJobUseCase: CompleteJobWorkerUseCase;
  readonly failJobUseCase: FailJobWorkerUseCase;
  readonly reclaimStalledLeasesUseCase: ReclaimStalledLeasesUseCase;
  readonly listWorkersQuery: ListWorkersQuery;
  readonly workerController: WorkerController;
}

export interface BillingContainer {
  readonly planRepo: FakePlanRepository;
  readonly subscriptionRepo: FakeSubscriptionRepository;
  readonly spendLimitRepo: FakeSpendLimitRepository;
  readonly usageRecordRepo: FakeUsageRecordRepository;
  readonly invoiceRepo: FakeInvoiceRepository;
  readonly entitlementCache: FakeEntitlementCache;
  readonly outbox: FakeBillingOutbox;
  readonly audit: FakeBillingAudit;
  readonly stripePort: StripeBillingAdapter;
  readonly useCases: BillingUseCases;
  readonly controller: BillingController;
}

export interface NotificationsContainer {
  readonly endpointRepo: FakeWebhookEndpointRepository;
  readonly deliveryRepo: FakeWebhookDeliveryRepository;
  readonly preferenceRepo: FakeNotificationPreferenceRepository;
  readonly secretResolver: FakeSecretResolver;
  readonly httpClient: FakeHttpClient;
  readonly emailPort: FakeEmailPort;
  readonly useCases: NotificationsUseCases;
  readonly controller: NotificationsController;
}

export interface MetricsContainer {
  readonly usageRepo: FakeUsageReadRepository;
  readonly timelineRepo: FakeTimelineRepository;
  readonly logRefRepo: FakeLogRefRepository;
  readonly rollupRepo: FakeRollupRepository;
  readonly exportRepo: FakeExportRepository;
  readonly blobStore: FakeMetricsBlobStore;
  readonly useCases: MetricsUseCases;
  readonly controller: MetricsController;
}

export interface ApiContainer {
  readonly environment: string;
  readonly router: V1Router;
  readonly authController: AuthController;
  readonly orgsController: OrganizationsController;
  readonly projectsController: ProjectsController;
  readonly membersController: MembersController;
  readonly invitationsController: InvitationsController;
  readonly apiKeysController: ApiKeysController;
  readonly authenticateApiKey: AuthenticateApiKeyService;
  readonly authzPolicyEngine: AuthzPolicyEngine;
  readonly storage: StorageContainer;
  readonly jobs: JobsContainer;
  readonly worker: WorkerContainer;
  readonly billing: BillingContainer;
  readonly notifications: NotificationsContainer;
  readonly metrics: MetricsContainer;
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

export function createApiContainer(env: Record<string, string | undefined>): ApiContainer {
  // 1. Adapters & Infrastructure
  const clock = new SystemClock();
  const passwordHasher = new Argon2PasswordHasher();
  const apiKeyHasher = new HmacApiKeyHasher(env['JOBINN_PEPPER_SECRET'] ?? 'jobinn-default-pepper-key');
  const apiKeyCache = new InMemoryApiKeyCache();
  const emailSender = new InMemoryEmailSender();
  const idGenerator = new UuidV7Generator();

  const pool = env['DATABASE_URL'] ? createPgPool(env['DATABASE_URL']) : undefined;

  if (env['NODE_ENV'] === 'production' && !env['DATABASE_URL']) {
    throw new Error('DATABASE_URL is required in production');
  }

  const userRepo = pool ? new PostgresUserRepository(pool) : new InMemoryUserRepository();
  const sessionRepo = pool ? new PostgresSessionRepository(pool) : new InMemorySessionRepository();
  const magicLinkRepo = new InMemoryMagicLinkRepository();
  const membershipRepo = pool ? new PostgresMembershipRepository(pool) : new InMemoryMembershipRepository();
  const orgRepo = pool
    ? new PostgresOrganizationRepository(pool)
    : new InMemoryOrganizationRepository(membershipRepo);
  const projectRepo = pool ? new PostgresProjectRepository(pool) : new InMemoryProjectRepository();
  const invitationRepo = new InMemoryInvitationRepository();
  const apiKeyRepo = pool ? new PostgresApiKeyRepository(pool) : new InMemoryApiKeyRepository();
  const outbox = pool ? new PostgresOutboxRepository(pool) : new InMemoryOutboxRepository();

  // 2. Core services & Policy Engine
  const authzPolicyEngine = new AuthzPolicyEngine(membershipRepo);
  const authenticateApiKey = new AuthenticateApiKeyService(apiKeyRepo, apiKeyHasher, apiKeyCache, clock);

  // 3. Auth Use-Cases
  const signupCmd = new SignupUserCommand(
    userRepo,
    sessionRepo,
    passwordHasher,
    outbox,
    clock,
  );
  const loginCmd = new LoginWithPasswordCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
  const oauthLoginCmd = new OAuthLoginCommand(userRepo, sessionRepo, outbox, clock);
  const requestMagicLinkCmd = new RequestMagicLinkCommand(userRepo, magicLinkRepo, emailSender, clock);
  const redeemMagicLinkCmd = new RedeemMagicLinkCommand(userRepo, sessionRepo, magicLinkRepo, outbox, clock);
  const revokeSessionCmd = new RevokeSessionCommand(sessionRepo, outbox, clock);
  const revokeAllSessionsCmd = new RevokeAllSessionsCommand(sessionRepo, outbox, clock);
  const changePasswordCmd = new ChangePasswordCommand(userRepo, passwordHasher);
  const meQuery = new GetCurrentUserQuery(userRepo);
  const listSessionsQuery = new ListSessionsQuery(sessionRepo);

  // 4. Organizations Use-Cases
  const createOrgCmd = new CreateOrganizationCommand(orgRepo, membershipRepo, outbox, clock);
  const updateOrgCmd = new UpdateOrganizationCommand(orgRepo, outbox, clock);
  const deleteOrgCmd = new SoftDeleteOrganizationCommand(
    orgRepo,
    projectRepo,
    membershipRepo,
    apiKeyRepo,
    outbox,
    clock
  );
  const createProjectCmd = new CreateProjectCommand(projectRepo, outbox, clock);
  const updateProjectCmd = new UpdateProjectCommand(projectRepo, outbox, clock);
  const deleteProjectCmd = new SoftDeleteProjectCommand(projectRepo, apiKeyRepo, outbox, clock);

  const inviteMemberCmd = new InviteMemberCommand(
    invitationRepo,
    membershipRepo,
    orgRepo,
    emailSender,
    outbox,
    clock
  );
  const acceptInvitationCmd = new AcceptInvitationCommand(invitationRepo, membershipRepo, userRepo, outbox, clock);
  const revokeInvitationCmd = new RevokeInvitationCommand(invitationRepo, outbox, clock);
  const changeRoleCmd = new ChangeMemberRoleCommand(membershipRepo, outbox, clock);
  const removeMemberCmd = new RemoveMemberCommand(membershipRepo, outbox, clock);
  const transferOwnershipCmd = new TransferOwnershipCommand(membershipRepo, changeRoleCmd);

  const getOrgQuery = new GetOrganizationQuery(orgRepo);
  const listOrgsQuery = new ListOrganizationsForUserQuery(orgRepo);
  const listProjectsQuery = new ListProjectsQuery(projectRepo);
  const listMembersQuery = new ListMembersQuery(membershipRepo);
  const listInvitationsQuery = new ListInvitationsQuery(invitationRepo);

  // 5. API Keys Use-Cases
  const createApiKeyCmd = new CreateApiKeyCommand(apiKeyRepo, projectRepo, apiKeyHasher, outbox, clock);
  const revokeApiKeyCmd = new RevokeApiKeyCommand(apiKeyRepo, apiKeyCache, outbox, clock);
  const rotateApiKeyCmd = new RotateApiKeyCommand(apiKeyRepo, createApiKeyCmd, revokeApiKeyCmd);
  const listApiKeysQuery = new ListApiKeysQuery(apiKeyRepo);
  const getApiKeyQuery = new GetApiKeyQuery(apiKeyRepo);

  // 6. Storage Container Wiring (per JOBINN-P4-STORAGE and P2-12)
  const storageConfig: StorageConfigPort = {
    payloadInlineThresholdBytes: Number.parseInt(env['PAYLOAD_INLINE_THRESHOLD_BYTES'] ?? '32768', 10),
    payloadMaxBytes: Number.parseInt(env['PAYLOAD_MAX_BYTES'] ?? '262144', 10),
    blobGcGraceHours: Number.parseInt(env['BLOB_GC_GRACE_HOURS'] ?? '24', 10),
  };

  const keyFactory = new StandardKeyFactory();
  const orphanLedger = new InMemoryOrphanLedger();
  const storageEventEmitter = new InMemoryStorageEventEmitter();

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

  const putExternalizedUseCase = new PutExternalizedUseCase(blobStore, orphanLedger, keyFactory);
  const payloadRouter = new PayloadRouterService(storageConfig, putExternalizedUseCase, keyFactory);
  const hydratePayloadUseCase = new HydratePayloadUseCase(blobStore, keyFactory);
  const orphanGcUseCase = new OrphanGcUseCase(blobStore, orphanLedger, storageConfig, storageEventEmitter);
  const adminUseCases = new StorageAdminUseCases({
    blobStore,
    orphanLedger,
    eventEmitter: storageEventEmitter,
    keyFactory,
  });
  const storageAdminController = new StorageAdminController(adminUseCases, orphanGcUseCase);

  const storage: StorageContainer = {
    blobStore,
    orphanLedger,
    payloadRouter,
    putExternalizedUseCase,
    hydratePayloadUseCase,
    orphanGcUseCase,
    adminUseCases,
    adminController: storageAdminController,
  };

  // 6.5 Billing Container Wiring
  const billingPlanRepo = new FakePlanRepository();
  const billingSubRepo = new FakeSubscriptionRepository();
  const billingSpendLimitRepo = new FakeSpendLimitRepository();
  const billingUsageRepo = new FakeUsageRecordRepository();
  const billingInvoiceRepo = new FakeInvoiceRepository();
  const billingEntitlementCache = new FakeEntitlementCache();
  const billingOutbox = new FakeBillingOutbox();
  const billingAudit = new FakeBillingAudit();
  const billingClock = { now: () => clock.now() };
  const stripeBillingAdapter = new StripeBillingAdapter('whsec_test_mock', 'sk_test_mock');

  const billingUseCases = new BillingUseCases({
    planRepo: billingPlanRepo,
    subscriptionRepo: billingSubRepo,
    spendLimitRepo: billingSpendLimitRepo,
    usageRecordRepo: billingUsageRepo,
    invoiceRepo: billingInvoiceRepo,
    entitlementCache: billingEntitlementCache,
    stripePort: stripeBillingAdapter,
    outbox: billingOutbox,
    audit: billingAudit,
    clock: billingClock,
  });
  const billingController = new BillingController(billingUseCases);

  const billing: BillingContainer = {
    planRepo: billingPlanRepo,
    subscriptionRepo: billingSubRepo,
    spendLimitRepo: billingSpendLimitRepo,
    usageRecordRepo: billingUsageRepo,
    invoiceRepo: billingInvoiceRepo,
    entitlementCache: billingEntitlementCache,
    outbox: billingOutbox,
    audit: billingAudit,
    stripePort: stripeBillingAdapter,
    useCases: billingUseCases,
    controller: billingController,
  };

  // 6.6 Notifications Container Wiring
  const notifEndpointRepo = new FakeWebhookEndpointRepository();
  const notifDeliveryRepo = new FakeWebhookDeliveryRepository();
  const notifPrefRepo = new FakeNotificationPreferenceRepository();
  const notifSecretResolver = new FakeSecretResolver();
  const notifHttpClient = new FakeHttpClient();
  const notifEmailPort = new FakeEmailPort();
  const notifOutbox = {
    publish: async (ev: { eventType: string; organizationId: string; data: Record<string, unknown> }) => {
      billingOutbox.published.push(ev);
    },
  };
  const notifAudit = {
    record: async (aud: { action: string; organizationId: string; actorId?: string; details: Record<string, unknown> }) => {
      billingAudit.recorded.push(aud);
    },
  };

  const notificationsUseCases = new NotificationsUseCases({
    endpointRepo: notifEndpointRepo,
    deliveryRepo: notifDeliveryRepo,
    preferenceRepo: notifPrefRepo,
    secretResolver: notifSecretResolver,
    httpClient: notifHttpClient,
    emailPort: notifEmailPort,
    outbox: notifOutbox,
    audit: notifAudit,
    clock: billingClock,
    allowHttpForTesting: true,
  });
  const notificationsController = new NotificationsController(notificationsUseCases);

  const notifications: NotificationsContainer = {
    endpointRepo: notifEndpointRepo,
    deliveryRepo: notifDeliveryRepo,
    preferenceRepo: notifPrefRepo,
    secretResolver: notifSecretResolver,
    httpClient: notifHttpClient,
    emailPort: notifEmailPort,
    useCases: notificationsUseCases,
    controller: notificationsController,
  };

  // 6.7 Metrics Container Wiring
  const metricsUsageRepo = new FakeUsageReadRepository();
  const metricsTimelineRepo = new FakeTimelineRepository();
  const metricsLogRefRepo = new FakeLogRefRepository();
  const metricsRollupRepo = new FakeRollupRepository();
  const metricsExportRepo = new FakeExportRepository();
  const metricsBlobStore = new FakeMetricsBlobStore();
  const metricsOutbox = {
    publish: async (ev: { eventType: string; organizationId: string; data: Record<string, unknown> }) => {
      billingOutbox.published.push(ev);
    },
  };

  const metricsUseCases = new MetricsUseCases({
    usageRepo: metricsUsageRepo,
    timelineRepo: metricsTimelineRepo,
    logRefRepo: metricsLogRefRepo,
    rollupRepo: metricsRollupRepo,
    exportRepo: metricsExportRepo,
    blobStore: metricsBlobStore,
    outbox: metricsOutbox,
    clock: billingClock,
  });
  const metricsController = new MetricsController(metricsUseCases);

  const metrics: MetricsContainer = {
    usageRepo: metricsUsageRepo,
    timelineRepo: metricsTimelineRepo,
    logRefRepo: metricsLogRefRepo,
    rollupRepo: metricsRollupRepo,
    exportRepo: metricsExportRepo,
    blobStore: metricsBlobStore,
    useCases: metricsUseCases,
    controller: metricsController,
  };

  // 7. Jobs Container Wiring (per JOBINN-P4-QS-00 and P2-06)
  const jobRepository = pool ? new PgJobRepository(pool) : new InMemoryJobRepository();
  const queueRepository = pool ? new PgQueueRepository(pool) : new InMemoryQueueRepository();
  const idempotencyRepository = pool
    ? new PgIdempotencyRepository(pool)
    : new InMemoryIdempotencyRepository();
  const attemptRepository = pool ? new PgAttemptRepository(pool) : new InMemoryAttemptRepository();
  const deadLetterRepository = pool
    ? new PgDeadLetterRepository(pool)
    : new InMemoryDeadLetterRepository();

  let jobsUowFactory: UnitOfWorkFactory;
  let outboxStore: PgJobsOutboxStore | InMemoryUnitOfWorkFactory['globalOutbox'];
  if (pool) {
    jobsUowFactory = new PgUnitOfWorkFactory(pool);
    outboxStore = new PgJobsOutboxStore(pool);
  } else {
    const inMemoryUowFactory = new InMemoryUnitOfWorkFactory();
    jobsUowFactory = inMemoryUowFactory;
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

  const enqueueJobUseCase = new EnqueueJobUseCase(
    jobRepository,
    queueRepository,
    idempotencyRepository,
    jobsUowFactory,
    idGenerator,
    clock,
    blobStore as any,
    storageConfig.payloadInlineThresholdBytes,
    storageConfig.payloadMaxBytes,
    async (orgId: string) => {
      const decision = await billingUseCases.authorizeEnqueue(orgId);
      if (!decision.allowed) {
        if (decision.code === 'JOBINN-SPEND-LIMIT-HIT') {
          throw new SpendLimitHitError(0, 0);
        }
        throw new QuotaExceededError('executions', 0);
      }
    },
    queuePort,
  );
  const cancelJobUseCase = new CancelJobUseCase(
    jobRepository,
    queueRepository,
    queuePort,
    jobsUowFactory,
    idGenerator,
    clock
  );
  const replayJobUseCase = new ReplayJobUseCase(
    jobRepository,
    queueRepository,
    deadLetterRepository,
    jobsUowFactory,
    idGenerator,
    clock
  );
  const completeJobUseCase = new CompleteJobUseCase(
    jobRepository,
    queueRepository,
    attemptRepository,
    queuePort,
    jobsUowFactory,
    idGenerator,
    clock
  );
  const failJobUseCase = new FailJobUseCase(
    jobRepository,
    queueRepository,
    attemptRepository,
    deadLetterRepository,
    queuePort,
    jobsUowFactory,
    idGenerator,
    clock
  );
  const extendLeaseUseCase = new ExtendLeaseUseCase(queuePort);
  const createQueueUseCase = new CreateQueueUseCase(queueRepository, jobsUowFactory, idGenerator, clock);
  const updateQueueUseCase = new UpdateQueueUseCase(queueRepository, jobsUowFactory, idGenerator, clock);
  const getJobQuery = new GetJobQuery(jobRepository, queueRepository, blobStore as any);
  const listJobsQuery = new ListJobsQuery(jobRepository, queueRepository);
  const getQueueQuery = new GetQueueQuery(queueRepository);
  const listQueuesQuery = new ListQueuesQuery(queueRepository);
  const listDeadLettersQuery = new ListDeadLettersQuery(deadLetterRepository, jobRepository);

  const jobsController = new JobsController(
    enqueueJobUseCase,
    cancelJobUseCase,
    replayJobUseCase,
    getJobQuery,
    listJobsQuery
  );
  const queuesController = new QueuesController(
    createQueueUseCase,
    updateQueueUseCase,
    getQueueQuery,
    listQueuesQuery
  );
  const deadLetterController = new DeadLetterController(listDeadLettersQuery);

  const jobs: JobsContainer = {
    jobRepository,
    queueRepository,
    idempotencyRepository,
    attemptRepository,
    deadLetterRepository,
    queuePort,
    uowFactory: jobsUowFactory,
    outboxRelay,
    enqueueJobUseCase,
    cancelJobUseCase,
    replayJobUseCase,
    completeJobUseCase,
    failJobUseCase,
    extendLeaseUseCase,
    createQueueUseCase,
    updateQueueUseCase,
    getJobQuery,
    listJobsQuery,
    getQueueQuery,
    listQueuesQuery,
    listDeadLettersQuery,
    jobsController,
    queuesController,
    deadLetterController,
  };

  // 8. Worker Runtime Use Cases & Controller
  const leaseSecret = env['JOBINN_LEASE_SECRET'] ?? 'jobinn-default-lease-secret-key-12345';
  let workerPresenceRepo: WorkerPresenceRepository;
  if (env['REDIS_URL']) {
    const redisPresence = new RedisWorkerPresenceRepository(env['REDIS_URL']);
    void redisPresence.connect();
    workerPresenceRepo = redisPresence;
  } else {
    workerPresenceRepo = new InMemoryWorkerPresenceRepository();
  }
  const workerConcurrencyPort = new InMemoryConcurrencyPort();

  const claimJobsUseCase = new ClaimJobsUseCase(
    jobRepository,
    queueRepository,
    attemptRepository,
    queuePort,
    workerConcurrencyPort,
    workerPresenceRepo,
    jobsUowFactory,
    idGenerator,
    clock
  );

  const heartbeatUseCase = new HeartbeatUseCase(
    queuePort,
    workerPresenceRepo,
    clock,
    jobRepository,
    jobsUowFactory
  );

  const completeJobWorkerUseCase = new CompleteJobWorkerUseCase(
    jobRepository,
    queueRepository,
    attemptRepository,
    queuePort,
    workerConcurrencyPort,
    workerPresenceRepo,
    jobsUowFactory,
    idGenerator,
    clock
  );

  const failJobWorkerUseCase = new FailJobWorkerUseCase(
    jobRepository,
    queueRepository,
    attemptRepository,
    deadLetterRepository,
    queuePort,
    workerConcurrencyPort,
    workerPresenceRepo,
    jobsUowFactory,
    idGenerator,
    clock
  );

  const reclaimStalledLeasesUseCase = new ReclaimStalledLeasesUseCase(
    jobRepository,
    queuePort,
    workerConcurrencyPort,
    jobsUowFactory,
    idGenerator,
    clock
  );

  const listWorkersQuery = new ListWorkersQuery(workerPresenceRepo);

  const workerController = new WorkerController(
    claimJobsUseCase,
    heartbeatUseCase,
    completeJobWorkerUseCase,
    failJobWorkerUseCase,
    listWorkersQuery,
    leaseSecret
  );

  const worker: WorkerContainer = {
    presenceRepository: workerPresenceRepo,
    concurrencyPort: workerConcurrencyPort,
    claimJobsUseCase,
    heartbeatUseCase,
    completeJobUseCase: completeJobWorkerUseCase,
    failJobUseCase: failJobWorkerUseCase,
    reclaimStalledLeasesUseCase,
    listWorkersQuery,
    workerController,
  };

  // 9. Auth & Identity Controllers
  const authController = new AuthController(
    signupCmd,
    loginCmd,
    requestMagicLinkCmd,
    redeemMagicLinkCmd,
    revokeSessionCmd,
    revokeAllSessionsCmd,
    changePasswordCmd,
    meQuery,
    listSessionsQuery,
    oauthLoginCmd
  );

  const orgsController = new OrganizationsController(
    createOrgCmd,
    updateOrgCmd,
    deleteOrgCmd,
    getOrgQuery,
    listOrgsQuery,
    authzPolicyEngine
  );

  const projectsController = new ProjectsController(
    createProjectCmd,
    updateProjectCmd,
    deleteProjectCmd,
    listProjectsQuery,
    projectRepo,
    authzPolicyEngine
  );

  const membersController = new MembersController(
    listMembersQuery,
    changeRoleCmd,
    removeMemberCmd,
    transferOwnershipCmd,
    authzPolicyEngine
  );

  const invitationsController = new InvitationsController(
    inviteMemberCmd,
    acceptInvitationCmd,
    revokeInvitationCmd,
    listInvitationsQuery,
    authzPolicyEngine
  );

  const apiKeysController = new ApiKeysController(
    createApiKeyCmd,
    revokeApiKeyCmd,
    rotateApiKeyCmd,
    listApiKeysQuery,
    getApiKeyQuery,
    authzPolicyEngine
  );

  // 8.5 Schedules Use Cases & Controller (Feature-Flagged)
  const ffSchedulesEnabled = env['JOBINN_FF_SCHEDULES'] === 'true';
  const scheduleRepo = new InMemoryScheduleRepository();
  const scheduleRunRepo = new InMemoryScheduleRunRepository();

  const createScheduleUseCase = new CreateScheduleUseCase(scheduleRepo, idGenerator, clock);
  const updateScheduleUseCase = new UpdateScheduleUseCase(scheduleRepo, clock);
  const pauseScheduleUseCase = new PauseScheduleUseCase(scheduleRepo, clock);
  const resumeScheduleUseCase = new ResumeScheduleUseCase(scheduleRepo, clock);
  const getScheduleUseCase = new GetScheduleUseCase(scheduleRepo);
  const listSchedulesUseCase = new ListSchedulesUseCase(scheduleRepo);
  const listScheduleRunsUseCase = new ListScheduleRunsUseCase(scheduleRepo, scheduleRunRepo);

  const schedulesController = new SchedulesController(
    createScheduleUseCase,
    updateScheduleUseCase,
    pauseScheduleUseCase,
    resumeScheduleUseCase,
    getScheduleUseCase,
    listSchedulesUseCase,
    listScheduleRunsUseCase,
    ffSchedulesEnabled
  );

  // 10. Middlewares & Router
  const sessionAuth = new SessionAuthenticator(sessionRepo, clock);
  const apiKeyAuth = new ApiKeyAuthenticator(authenticateApiKey);
  const router = new V1Router(
    authController,
    orgsController,
    projectsController,
    membersController,
    invitationsController,
    apiKeysController,
    sessionAuth,
    apiKeyAuth,
    storageAdminController,
    jobsController,
    queuesController,
    deadLetterController,
    workerController,
    schedulesController,
    billingController,
    notificationsController,
    metricsController
  );

  return {
    environment: env['NODE_ENV'] ?? 'development',
    router,
    authController,
    orgsController,
    projectsController,
    membersController,
    invitationsController,
    apiKeysController,
    authenticateApiKey,
    authzPolicyEngine,
    storage,
    jobs,
    worker,
    billing,
    notifications,
    metrics,
  };
}

export const buildApiContainer = createApiContainer;

