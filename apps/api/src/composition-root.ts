/**
 * DI Composition Root for apps/api per JOBORC-P1-03 §9.4 and ADR-P4-001.
 * Wires concrete adapters to application ports.
 */
import { parseFeatureFlag, resolveAppBaseUrl, resolveBlobEndpoint } from '@joborc/config';
import {
  Argon2PasswordHasher,
  HmacApiKeyHasher,
  InMemoryUserRepository,
  InMemorySessionRepository,
  InMemoryMagicLinkRepository,
  InMemoryEmailVerificationRepository,
  InMemoryOAuthIdentityRepository,
  InMemoryTotpRepository,
  InMemoryRecoveryCodeRepository,
  InMemoryTotpPendingLoginStore,
  RedisTotpPendingLoginStore,
  InMemoryOrganizationRepository,
  InMemoryProjectRepository,
  InMemoryMembershipRepository,
  InMemoryInvitationRepository,
  InMemoryApiKeyRepository,
  InMemoryOutboxRepository,
  InMemoryEmailSender,
  SystemClock,
  InMemoryApiKeyCache,
  RedisApiKeyCache,
  SmtpIdentityEmailSender,
  PostgresUserRepository,
  PostgresSessionRepository,
  PostgresOrganizationRepository,
  PostgresProjectRepository,
  PostgresMembershipRepository,
  PostgresApiKeyRepository,
  PostgresOutboxRepository,
  PostgresInvitationRepository,
  PostgresMagicLinkRepository,
  PostgresEmailVerificationRepository,
  PostgresPasswordResetRepository,
  InMemoryPasswordResetRepository,
  PostgresOAuthIdentityRepository,
  PostgresTotpRepository,
  PostgresRecoveryCodeRepository,
  AesGcmSecretsEncryptor,
  OtplibTotpEngine,
  createPgPool,
} from '@joborc/infra-identity-auth';
import {
  SignupUserCommand,
  LoginWithPasswordCommand,
  OAuthLoginCommand,
  RequestMagicLinkCommand,
  RedeemMagicLinkCommand,
  RequestPasswordResetCommand,
  ResetPasswordCommand,
  RevokeSessionCommand,
  RevokeAllSessionsCommand,
  ChangePasswordCommand,
  VerifyEmailCommand,
  ResendEmailVerificationCommand,
  BeginTotpEnrollCommand,
  ConfirmTotpEnrollCommand,
  DisableTotpCommand,
  VerifyTotpLoginCommand,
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
  type ApiKeyCache,
  type EmailSender,
  type TotpPendingLoginStore,
} from '@joborc/application-identity';
import {
  type BlobStorePort,
  type OrphanLedgerPort,
  type StorageConfigPort,
  StandardKeyFactory,
} from '@joborc/domain-storage';
import {
  PayloadRouterService,
  PutExternalizedUseCase,
  HydratePayloadUseCase,
  OrphanGcUseCase,
  StorageAdminUseCases,
  InMemoryOrphanLedger,
  InMemoryStorageEventEmitter,
} from '@joborc/application-storage';
import { S3BlobStore, InMemoryBlobStore, PgOrphanLedger } from '@joborc/infra-storage-s3';
import { MinioBlobStore } from '@joborc/infra-storage-minio';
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
} from '@joborc/application-jobs';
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
} from '@joborc/infra-jobs-postgres';
import {
  InMemoryRedisQueuePort,
  RedisQueuePort,
  RedisWorkerPresenceRepository,
  RedisConcurrencyPort,
  RedisRealtimeHub,
} from '@joborc/infra-jobs-redis';
import {
  AuditUseCases,
  RealtimePublishUseCase,
  FakeAuditRepository,
  InMemoryRealtimeHub,
  InMemoryWorkflowRepository,
  InMemoryAlertRepository,
  WorkflowUseCases,
  AlertUseCases,
  integrationEventToPlatformEnvelope,
  auditActionForIntegrationEvent,
  safeAuditMetadata,
  auditActorFromMetadata,
  auditResourceFromEvent,
  type RealtimeHubPort,
  type AlertMetricsProbe,
} from '@joborc/application-platform';
import { loadPlatformRuntimeConfig } from '@joborc/config';
import { JOB_EVENT_TYPES } from '@joborc/contracts-jobs';
import { AuditingOutbox } from './control/platform/auditing-outbox.js';
import { PgAuditRepository, PgWorkflowRepository, PgAlertRepository } from '@joborc/infra-platform-postgres';
import {
  CreateScheduleUseCase,
  UpdateScheduleUseCase,
  PauseScheduleUseCase,
  ResumeScheduleUseCase,
  GetScheduleUseCase,
  ListSchedulesUseCase,
  ListScheduleRunsUseCase,
} from '@joborc/application-schedules';
import {
  InMemoryScheduleRepository,
  InMemoryScheduleRunRepository,
  PgScheduleRepository,
  PgScheduleRunRepository,
} from '@joborc/infra-schedules-postgres';
import { AttemptBackedTimelineRepository } from './adapters/attempt-backed-timeline.repository.js';
import { SchedulesController } from './control/schedules/index.js';
import { AuthController } from './control/auth/auth.controller.js';
import { OrganizationsController } from './control/organizations/organizations.controller.js';
import { ProjectsController } from './control/organizations/projects.controller.js';
import { MembersController } from './control/organizations/members.controller.js';
import { RolesController } from './control/organizations/roles.controller.js';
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
  type ConcurrencyPort,
} from '@joborc/application-workers';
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
  InMemoryPlanChangeIdempotencyStore,
  type PlanRepository,
  type SubscriptionRepository,
  type SpendLimitRepository,
  type UsageRecordRepository,
  type InvoiceRepository,
  type EntitlementCachePort,
  type OutboxPort as BillingOutboxPort,
  type AuditPort as BillingAuditPort,
  type PlanChangeIdempotencyPort,
} from '@joborc/application-billing';
import {
  PgPlanRepository,
  PgSubscriptionRepository,
  PgSpendLimitRepository,
  PgUsageRecordRepository,
  PgInvoiceRepository,
  RedisEntitlementCache,
  PgPlanChangeIdempotencyStore,
} from '@joborc/infra-billing-postgres';
import { QuotaExceededError, SpendLimitHitError } from '@joborc/domain-billing';
import {
  NotificationsUseCases,
  FakeWebhookEndpointRepository,
  FakeWebhookDeliveryRepository,
  FakeNotificationPreferenceRepository,
  FakeSecretResolver,
  FakeHttpClient,
  FakeEmailPort,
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
  MetricsLifecycleWriter,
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
import { PaddleBillingAdapter } from '@joborc/infra-billing-paddle';
import { BillingController } from './control/billing/billing.controller.js';
import { NotificationsController } from './control/notifications/notifications.controller.js';
import { MetricsController } from './control/metrics/metrics.controller.js';
import { AuditController, RealtimeSseHandler, WorkflowsController, AlertsController } from './control/platform/index.js';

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

export interface StorageContainer {
  readonly blobStore: BlobStorePort;
  readonly orphanLedger: OrphanLedgerPort;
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
  readonly concurrencyPort: ConcurrencyPort;
  readonly claimJobsUseCase: ClaimJobsUseCase;
  readonly heartbeatUseCase: HeartbeatUseCase;
  readonly completeJobUseCase: CompleteJobWorkerUseCase;
  readonly failJobUseCase: FailJobWorkerUseCase;
  readonly reclaimStalledLeasesUseCase: ReclaimStalledLeasesUseCase;
  readonly listWorkersQuery: ListWorkersQuery;
  readonly workerController: WorkerController;
}

export interface BillingContainer {
  readonly planRepo: PlanRepository;
  readonly subscriptionRepo: SubscriptionRepository;
  readonly spendLimitRepo: SpendLimitRepository;
  readonly usageRecordRepo: UsageRecordRepository;
  readonly invoiceRepo: InvoiceRepository;
  readonly entitlementCache: EntitlementCachePort;
  readonly outbox: BillingOutboxPort;
  readonly audit: BillingAuditPort;
  readonly paddlePort: PaddleBillingAdapter;
  readonly useCases: BillingUseCases;
  readonly controller: BillingController;
}

export interface NotificationsContainer {
  readonly endpointRepo: WebhookEndpointRepository;
  readonly deliveryRepo: WebhookDeliveryRepository;
  readonly preferenceRepo: NotificationPreferenceRepository;
  readonly secretResolver: SecretResolverPort;
  readonly httpClient: HttpClientPort;
  readonly emailPort: EmailPort;
  readonly useCases: NotificationsUseCases;
  readonly controller: NotificationsController;
}

export interface MetricsContainer {
  readonly usageRepo: UsageReadRepository;
  readonly timelineRepo: TimelineRepository;
  readonly logRefRepo: LogRefRepository;
  readonly rollupRepo: RollupRepository;
  readonly exportRepo: ExportRepository;
  readonly blobStore: MetricsBlobStorePort;
  readonly useCases: MetricsUseCases;
  readonly controller: MetricsController;
}

export interface PlatformContainer {
  readonly auditUseCases: AuditUseCases;
  readonly realtimeHub: RealtimeHubPort;
  readonly auditController: AuditController;
  readonly realtimeSseHandler: RealtimeSseHandler;
  readonly ffAuditEnabled: boolean;
  readonly ffRealtimeEnabled: boolean;
  readonly ffWorkflowsEnabled: boolean;
  readonly ffAlertsEnabled: boolean;
  readonly workflowsController: WorkflowsController;
  readonly alertsController: AlertsController;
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
  readonly platform: PlatformContainer;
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
 * Fail-fast production ship checks for API.
 * Triggered by NODE_ENV=production or JOBORC_ENV=production.
 *
 * Paddle note: outside production, empty / test_* API keys enable
 * PaddleBillingAdapter fake-mode (local/sandbox without live credentials).
 */
function assertApiProductionShipEnv(env: Record<string, string | undefined>): void {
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
  if (!env['JOBORC_OPERATOR_TOKEN']?.trim() || env['JOBORC_OPERATOR_TOKEN'].length < 16) {
    throw new Error(
      'JOBORC_OPERATOR_TOKEN is required in production (>=16 chars) for /v1/internal/* operator routes',
    );
  }

  const realtimeEnabled = parseFeatureFlag(env['JOBORC_FF_REALTIME'], false);
  if (realtimeEnabled && !env['REDIS_URL']?.trim()) {
    throw new Error(
      'REDIS_URL is required in production when JOBORC_FF_REALTIME=true. ' +
        'Process-local realtime is not multi-instance production support.',
    );
  }

  const paddleApiKey = env['PADDLE_API_KEY']?.trim() ?? '';
  const paddleWebhookSecret = env['PADDLE_WEBHOOK_SECRET']?.trim() ?? '';
  if (
    !paddleApiKey ||
    !paddleWebhookSecret ||
    paddleApiKey.startsWith('test_') ||
    paddleApiKey.includes('mock')
  ) {
    throw new Error(
      'PADDLE_API_KEY and PADDLE_WEBHOOK_SECRET are required in production (non-mock). ' +
        'For local/sandbox without live Paddle, omit NODE_ENV/JOBORC_ENV=production and use ' +
        'empty or test_* PADDLE_API_KEY to enable fake-mode checkout/webhooks.',
    );
  }
}

export function createApiContainer(env: Record<string, string | undefined>): ApiContainer {
  // 1. Adapters & Infrastructure
  const clock = new SystemClock();
  const passwordHasher = new Argon2PasswordHasher();
  const isProduction = isProductionEnv(env);
  const isTest = env['NODE_ENV'] === 'test';

  assertApiProductionShipEnv(env);

  const pepper = requireProductionSecret(env, 'JOBORC_PEPPER_SECRET', 32, ['API_KEY_PEPPER']);
  const apiKeyHasher = new HmacApiKeyHasher(pepper);
  const idGenerator = new UuidV7Generator();

  const pool = env['DATABASE_URL'] ? createPgPool(env['DATABASE_URL']) : undefined;

  let apiKeyCache: ApiKeyCache;
  if (env['REDIS_URL']) {
    const redisCache = new RedisApiKeyCache(env['REDIS_URL']);
    void redisCache.connect();
    apiKeyCache = redisCache;
  } else {
    apiKeyCache = new InMemoryApiKeyCache();
  }

  const smtpConfig = smtpConfigFromEnv(env);

  const appBaseUrl = resolveAppBaseUrl(env) ?? '';

  let emailSender: EmailSender;
  if (smtpConfig) {
    const emailTheme =
      env['EMAIL_THEME'] === 'dark' || env['EMAIL_THEME'] === 'light'
        ? env['EMAIL_THEME']
        : undefined;
    emailSender = new SmtpIdentityEmailSender({
      ...smtpConfig,
      appBaseUrl,
      emailTheme,
    });
  } else {
    emailSender = new InMemoryEmailSender();
  }

  const userRepo = pool ? new PostgresUserRepository(pool) : new InMemoryUserRepository();
  const sessionRepo = pool ? new PostgresSessionRepository(pool) : new InMemorySessionRepository();
  const magicLinkRepo = pool
    ? new PostgresMagicLinkRepository(pool)
    : new InMemoryMagicLinkRepository();
  const emailVerificationRepo = pool
    ? new PostgresEmailVerificationRepository(pool)
    : new InMemoryEmailVerificationRepository();
  const passwordResetRepo = pool
    ? new PostgresPasswordResetRepository(pool)
    : new InMemoryPasswordResetRepository();
  const oauthIdentityRepo = pool
    ? new PostgresOAuthIdentityRepository(pool)
    : new InMemoryOAuthIdentityRepository();
  const totpRepo = pool ? new PostgresTotpRepository(pool) : new InMemoryTotpRepository();
  const recoveryCodeRepo = pool
    ? new PostgresRecoveryCodeRepository(pool)
    : new InMemoryRecoveryCodeRepository();
  let pendingTotpStore: TotpPendingLoginStore;
  if (env['REDIS_URL']) {
    const redisPending = new RedisTotpPendingLoginStore(env['REDIS_URL']);
    void redisPending.connect();
    pendingTotpStore = redisPending;
  } else {
    pendingTotpStore = new InMemoryTotpPendingLoginStore();
  }
  const secretsKek = requireProductionSecret(env, 'JOBORC_SECRETS_KEK');
  const secretsEncryptor = new AesGcmSecretsEncryptor(secretsKek);
  const totpEngine = new OtplibTotpEngine();
  const membershipRepo = pool ? new PostgresMembershipRepository(pool) : new InMemoryMembershipRepository();
  const orgRepo = pool
    ? new PostgresOrganizationRepository(pool)
    : new InMemoryOrganizationRepository(membershipRepo);
  const projectRepo = pool ? new PostgresProjectRepository(pool) : new InMemoryProjectRepository();
  const invitationRepo = pool
    ? new PostgresInvitationRepository(pool)
    : new InMemoryInvitationRepository();
  const apiKeyRepo = pool ? new PostgresApiKeyRepository(pool) : new InMemoryApiKeyRepository();
  const identityOutboxStore = pool ? new PostgresOutboxRepository(pool) : new InMemoryOutboxRepository();
  const ffAuditEnabled = parseFeatureFlag(env['JOBORC_FF_AUDIT'], false);
  const ffRealtimeEnabled = parseFeatureFlag(env['JOBORC_FF_REALTIME'], false);
  const ffWorkflowsEnabled = parseFeatureFlag(env['JOBORC_FF_WORKFLOWS'], false);
  const ffAlertsEnabled = parseFeatureFlag(env['JOBORC_FF_ALERTS'], false);
  const platformRuntime = loadPlatformRuntimeConfig(env);
  const auditRepository = pool ? new PgAuditRepository(pool) : new FakeAuditRepository();
  const auditUseCases = new AuditUseCases(auditRepository);
  const outbox = new AuditingOutbox(identityOutboxStore, auditUseCases);

  // 2. Core services & Policy Engine
  const authzPolicyEngine = new AuthzPolicyEngine(membershipRepo);
  const authenticateApiKey = new AuthenticateApiKeyService(apiKeyRepo, apiKeyHasher, apiKeyCache, clock);

  // 3. Auth Use-Cases
  const emailVerificationTtlSeconds = Number.parseInt(
    env['JOBORC_EMAIL_VERIFICATION_TTL_SECONDS'] ?? `${24 * 60 * 60}`,
    10,
  );
  const emailVerifyTtl =
    Number.isFinite(emailVerificationTtlSeconds) && emailVerificationTtlSeconds > 0
      ? emailVerificationTtlSeconds
      : 24 * 60 * 60;

  const signupCmd = new SignupUserCommand(
    userRepo,
    sessionRepo,
    passwordHasher,
    outbox,
    clock,
    emailVerificationRepo,
    emailSender,
    appBaseUrl,
    30 * 24 * 60 * 60,
    emailVerifyTtl,
  );
  const loginCmd = new LoginWithPasswordCommand(
    userRepo,
    sessionRepo,
    passwordHasher,
    outbox,
    clock,
    totpRepo,
    pendingTotpStore,
  );
  const oauthLoginCmd = new OAuthLoginCommand(
    userRepo,
    sessionRepo,
    outbox,
    clock,
    oauthIdentityRepo,
    totpRepo,
    pendingTotpStore,
  );
  const verifyEmailCmd = new VerifyEmailCommand(userRepo, emailVerificationRepo, clock);
  const resendEmailVerificationCmd = new ResendEmailVerificationCommand(
    userRepo,
    emailVerificationRepo,
    emailSender,
    clock,
    appBaseUrl,
    emailVerifyTtl,
  );
  const requestMagicLinkCmd = new RequestMagicLinkCommand(
    userRepo,
    magicLinkRepo,
    emailSender,
    clock,
    appBaseUrl,
  );
  const redeemMagicLinkCmd = new RedeemMagicLinkCommand(
    userRepo,
    sessionRepo,
    magicLinkRepo,
    outbox,
    clock,
    totpRepo,
    pendingTotpStore,
  );
  const revokeSessionCmd = new RevokeSessionCommand(sessionRepo, outbox, clock);
  const revokeAllSessionsCmd = new RevokeAllSessionsCommand(sessionRepo, outbox, clock);
  const changePasswordCmd = new ChangePasswordCommand(userRepo, passwordHasher);
  const passwordResetTtlSeconds = Number.parseInt(
    env['JOBORC_PASSWORD_RESET_TTL_SECONDS'] ?? `${30 * 60}`,
    10,
  );
  const requestPasswordResetCmd = new RequestPasswordResetCommand(
    userRepo,
    passwordResetRepo,
    emailSender,
    clock,
    appBaseUrl,
    Number.isFinite(passwordResetTtlSeconds) && passwordResetTtlSeconds > 0
      ? passwordResetTtlSeconds
      : 30 * 60,
  );
  const resetPasswordCmd = new ResetPasswordCommand(
    userRepo,
    passwordResetRepo,
    sessionRepo,
    passwordHasher,
    outbox,
    clock,
  );
  const beginTotpEnrollCmd = new BeginTotpEnrollCommand(
    userRepo,
    totpRepo,
    secretsEncryptor,
    totpEngine,
  );
  const confirmTotpEnrollCmd = new ConfirmTotpEnrollCommand(
    totpRepo,
    recoveryCodeRepo,
    secretsEncryptor,
    totpEngine,
    clock,
  );
  const disableTotpCmd = new DisableTotpCommand(
    totpRepo,
    recoveryCodeRepo,
    secretsEncryptor,
    totpEngine,
  );
  const verifyTotpLoginCmd = new VerifyTotpLoginCommand(
    userRepo,
    sessionRepo,
    totpRepo,
    recoveryCodeRepo,
    pendingTotpStore,
    secretsEncryptor,
    totpEngine,
    outbox,
    clock,
  );
  const meQuery = new GetCurrentUserQuery(userRepo, totpRepo);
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
    clock,
    appBaseUrl,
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

  // 6. Storage Container Wiring (per JOBORC-P4-STORAGE and P2-12)
  const storageConfig: StorageConfigPort = {
    payloadInlineThresholdBytes: Number.parseInt(env['PAYLOAD_INLINE_THRESHOLD_BYTES'] ?? '32768', 10),
    payloadMaxBytes: Number.parseInt(env['PAYLOAD_MAX_BYTES'] ?? '262144', 10),
    blobGcGraceHours: Number.parseInt(env['BLOB_GC_GRACE_HOURS'] ?? '24', 10),
  };

  const keyFactory = new StandardKeyFactory();
  const orphanLedger: OrphanLedgerPort = pool
    ? new PgOrphanLedger(pool)
    : new InMemoryOrphanLedger();
  const storageEventEmitter = new InMemoryStorageEventEmitter();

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
    const minioEndpoint = resolveBlobEndpoint(env);
    if (!minioEndpoint) {
      throw new Error('BLOB_ENDPOINT is required when BLOB_BACKEND=minio');
    }
    blobStore = new MinioBlobStore({
      bucket: env['BLOB_BUCKET'] ?? 'joborc-payloads',
      endpoint: minioEndpoint,
      accessKeyId: env['MINIO_ACCESS_KEY'] ?? 'minioadmin',
      secretAccessKey: env['MINIO_SECRET_KEY'] ?? 'minioadmin',
    }) as unknown as BlobStorePort;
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

  // 6.45 Realtime hub. Audit use cases are constructed with the identity outbox.
  let realtimeHub: RealtimeHubPort = new InMemoryRealtimeHub();
  if (env['REDIS_URL']?.trim()) {
    const redisRealtimeHub = new RedisRealtimeHub(env['REDIS_URL']);
    void redisRealtimeHub.connect();
    realtimeHub = redisRealtimeHub;
  } else if (ffRealtimeEnabled) {
    console.warn(
      '[joborc-api] JOBORC_FF_REALTIME=true without REDIS_URL. Realtime is process-local and is not multi-instance production support.',
    );
  }
  const realtimePublishUseCase = new RealtimePublishUseCase(realtimeHub);
  const billingAudit: BillingAuditPort = {
    record: async (audit) => {
      await auditUseCases.record({
        organizationId: audit.organizationId,
        action: audit.action,
        actor: audit.actorId
          ? { type: 'user', id: audit.actorId }
          : { type: 'system', id: 'billing' },
        metadata: audit.details,
      });
    },
  };

  // 6.5 Billing Container Wiring
  const billingPlanRepo: PlanRepository = pool
    ? new PgPlanRepository(pool)
    : new FakePlanRepository();
  const billingSubRepo: SubscriptionRepository = pool
    ? new PgSubscriptionRepository(pool)
    : new FakeSubscriptionRepository();
  const billingSpendLimitRepo: SpendLimitRepository = pool
    ? new PgSpendLimitRepository(pool)
    : new FakeSpendLimitRepository();
  const billingUsageRepo: UsageRecordRepository = pool
    ? new PgUsageRecordRepository(pool)
    : new FakeUsageRecordRepository();
  const billingInvoiceRepo: InvoiceRepository = pool
    ? new PgInvoiceRepository(pool)
    : new FakeInvoiceRepository();

  let billingEntitlementCache: EntitlementCachePort;
  if (env['REDIS_URL']) {
    const redisEntitlement = new RedisEntitlementCache(env['REDIS_URL']);
    void redisEntitlement.connect();
    billingEntitlementCache = redisEntitlement;
  } else {
    billingEntitlementCache = new FakeEntitlementCache();
  }

  const billingOutbox = new FakeBillingOutbox();
  const billingClock = { now: () => clock.now() };
  const paddleEnv =
    env['PADDLE_ENV'] === 'production' ? 'production' : 'sandbox';
  // Fake-mode (sandbox/local only): empty or test_* key → no live Paddle HTTP calls.
  const paddleApiKey =
    env['PADDLE_API_KEY'] ?? (isProduction ? '' : 'test_mock');
  const paddleWebhookSecret =
    env['PADDLE_WEBHOOK_SECRET'] ??
    (isProduction ? '' : 'whsec_test_mock');
  const paddleBillingAdapter = new PaddleBillingAdapter({
    apiKey: paddleApiKey,
    webhookSecret: paddleWebhookSecret,
    env: paddleEnv,
    clientToken: env['PADDLE_CLIENT_TOKEN'],
    customerPortalUrlTemplate: env['PADDLE_CUSTOMER_PORTAL_URL'],
    priceIds: {
      pro_month: env['PADDLE_PRICE_PRO_MONTH'] ?? '',
      pro_year: env['PADDLE_PRICE_PRO_YEAR'] ?? '',
      team_month: env['PADDLE_PRICE_TEAM_MONTH'] ?? '',
      team_year: env['PADDLE_PRICE_TEAM_YEAR'] ?? '',
    },
  });

  const billingUseCases = new BillingUseCases({
    planRepo: billingPlanRepo,
    subscriptionRepo: billingSubRepo,
    spendLimitRepo: billingSpendLimitRepo,
    usageRecordRepo: billingUsageRepo,
    invoiceRepo: billingInvoiceRepo,
    entitlementCache: billingEntitlementCache,
    paddlePort: paddleBillingAdapter,
    outbox: billingOutbox,
    audit: billingAudit,
    clock: billingClock,
    planChangeIdempotency: pool
      ? new PgPlanChangeIdempotencyStore(pool)
      : new InMemoryPlanChangeIdempotencyStore(),
  });
  const billingController = new BillingController(billingUseCases, userRepo, authzPolicyEngine);

  const billing: BillingContainer = {
    planRepo: billingPlanRepo,
    subscriptionRepo: billingSubRepo,
    spendLimitRepo: billingSpendLimitRepo,
    usageRecordRepo: billingUsageRepo,
    invoiceRepo: billingInvoiceRepo,
    entitlementCache: billingEntitlementCache,
    outbox: billingOutbox,
    audit: billingAudit,
    paddlePort: paddleBillingAdapter,
    useCases: billingUseCases,
    controller: billingController,
  };

  // 6.6 Notifications Container Wiring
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
    // JOBORC_SECRETS_KEK already validated via requireProductionSecret in production.
    if (env['JOBORC_SECRETS_KEK']) {
      notifSecretResolver = new AesGcmSecretResolver(env['JOBORC_SECRETS_KEK']);
    } else {
      console.warn(
        '[joborc-api] JOBORC_SECRETS_KEK unset with DATABASE_URL; using FakeSecretResolver (local only)',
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

  let notifEmailPort: EmailPort;
  if (smtpConfig) {
    notifEmailPort = new SmtpEmailAdapter(smtpConfig);
  } else {
    notifEmailPort = new FakeEmailPort();
  }

  const notifOutbox = {
    publish: async (ev: { eventType: string; organizationId: string; data: Record<string, unknown> }) => {
      await billingOutbox.publish(ev);
    },
  };
  const notifAudit = {
    record: async (aud: { action: string; organizationId: string; actorId?: string; details: Record<string, unknown> }) => {
      await billingAudit.record(aud);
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
    allowHttpForTesting: allowHttpWebhooks,
    appBaseUrl,
  });
  const notificationsController = new NotificationsController(notificationsUseCases, authzPolicyEngine);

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

  // 6.7 Metrics Container Wiring (timeline bound after attempt repo below)
  const metricsUsageRepo: UsageReadRepository = pool
    ? new PgUsageReadRepository(pool)
    : new FakeUsageReadRepository();
  const durableTimelineRepo: TimelineRepository | undefined = pool
    ? new PgTimelineRepository(pool)
    : undefined;
  let metricsTimelineRepo: TimelineRepository = durableTimelineRepo ?? new FakeTimelineRepository();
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
  const metricsOutbox = {
    publish: async (ev: { eventType: string; organizationId: string; data: Record<string, unknown> }) => {
      await billingOutbox.publish(ev);
    },
  };

  let metricsUseCases = new MetricsUseCases({
    usageRepo: metricsUsageRepo,
    timelineRepo: metricsTimelineRepo,
    logRefRepo: metricsLogRefRepo,
    rollupRepo: metricsRollupRepo,
    exportRepo: metricsExportRepo,
    blobStore: metricsBlobStore,
    outbox: metricsOutbox,
    clock: billingClock,
  });
  let metricsController = new MetricsController(metricsUseCases, authzPolicyEngine);

  let metrics: MetricsContainer = {
    usageRepo: metricsUsageRepo,
    timelineRepo: metricsTimelineRepo,
    logRefRepo: metricsLogRefRepo,
    rollupRepo: metricsRollupRepo,
    exportRepo: metricsExportRepo,
    blobStore: metricsBlobStore,
    useCases: metricsUseCases,
    controller: metricsController,
  };

  // 7. Jobs Container Wiring (per JOBORC-P4-QS-00 and P2-06)
  const jobRepository = pool ? new PgJobRepository(pool) : new InMemoryJobRepository();
  const queueRepository = pool ? new PgQueueRepository(pool) : new InMemoryQueueRepository();
  const idempotencyRepository = pool
    ? new PgIdempotencyRepository(pool)
    : new InMemoryIdempotencyRepository();
  const attemptRepository = pool ? new PgAttemptRepository(pool) : new InMemoryAttemptRepository();
  metricsTimelineRepo = new AttemptBackedTimelineRepository(
    attemptRepository,
    durableTimelineRepo,
  );
  metricsUseCases = new MetricsUseCases({
    usageRepo: metricsUsageRepo,
    timelineRepo: metricsTimelineRepo,
    logRefRepo: metricsLogRefRepo,
    rollupRepo: metricsRollupRepo,
    exportRepo: metricsExportRepo,
    blobStore: metricsBlobStore,
    outbox: metricsOutbox,
    clock: billingClock,
  });
  metricsController = new MetricsController(metricsUseCases, authzPolicyEngine);
  metrics = {
    usageRepo: metricsUsageRepo,
    timelineRepo: metricsTimelineRepo,
    logRefRepo: metricsLogRefRepo,
    rollupRepo: metricsRollupRepo,
    exportRepo: metricsExportRepo,
    blobStore: metricsBlobStore,
    useCases: metricsUseCases,
    controller: metricsController,
  };

  const metricsLifecycleWriter = new MetricsLifecycleWriter({
    metrics: metricsUseCases,
    usageRepo: metricsUsageRepo,
    billing: billingUseCases,
  });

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

  let workflowUseCasesForOutbox: WorkflowUseCases | undefined;
  const jobTerminalEventTypes = new Set<string>([
    JOB_EVENT_TYPES.JOB_SUCCEEDED,
    JOB_EVENT_TYPES.JOB_FAILED,
    JOB_EVENT_TYPES.JOB_CANCELLED,
  ]);

  const outboxRelay = new JobsOutboxRelay(outboxStore, queuePort, async (event) => {
    await notificationsUseCases.processIntegrationEvent(event);
    const data = event.data as Record<string, unknown>;
    const action = auditActionForIntegrationEvent(event.eventType, data);
    if (action) {
      await auditUseCases.record({
        id: event.eventId,
        eventType: event.eventType,
        occurredAt: event.occurredAt ?? new Date(),
        organizationId: event.organizationId,
        projectId: event.projectId ?? null,
        actor: auditActorFromMetadata(data),
        action,
        resource: auditResourceFromEvent(event.eventType, undefined, data),
        metadata: safeAuditMetadata(data),
      });
    }
    if (ffRealtimeEnabled) {
      await realtimePublishUseCase.publishToOrg(
        event.organizationId,
        integrationEventToPlatformEnvelope(event),
      );
    }
    if (
      workflowUseCasesForOutbox &&
      jobTerminalEventTypes.has(event.eventType) &&
      event.projectId
    ) {
      const jobId = data.jobId != null ? String(data.jobId) : undefined;
      if (jobId) {
        const status =
          event.eventType === JOB_EVENT_TYPES.JOB_SUCCEEDED
            ? 'succeeded'
            : event.eventType === JOB_EVENT_TYPES.JOB_CANCELLED
              ? 'cancelled'
              : 'failed';
        await workflowUseCasesForOutbox.onJobTerminal({
          organizationId: event.organizationId,
          projectId: event.projectId,
          jobId,
          status,
          error: data.error != null ? String(data.error) : undefined,
        });
      }
    }
  });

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
        if (decision.code === 'JOBORC-SPEND-LIMIT-HIT') {
          throw new SpendLimitHitError(0, 0);
        }
        throw new QuotaExceededError('executions', 0);
      }
    },
    queuePort,
    metricsLifecycleWriter,
  );
  const cancelJobUseCase = new CancelJobUseCase(
    jobRepository,
    queueRepository,
    queuePort,
    jobsUowFactory,
    idGenerator,
    clock,
    metricsLifecycleWriter,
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
    clock,
    metricsLifecycleWriter,
  );
  const failJobUseCase = new FailJobUseCase(
    jobRepository,
    queueRepository,
    attemptRepository,
    deadLetterRepository,
    queuePort,
    jobsUowFactory,
    idGenerator,
    clock,
    metricsLifecycleWriter,
  );
  const extendLeaseUseCase = new ExtendLeaseUseCase(queuePort);
  const createQueueUseCase = new CreateQueueUseCase(queueRepository, jobsUowFactory, idGenerator, clock);
  const updateQueueUseCase = new UpdateQueueUseCase(queueRepository, jobsUowFactory, idGenerator, clock);
  const getJobQuery = new GetJobQuery(jobRepository, queueRepository, blobStore as any);
  const listJobsQuery = new ListJobsQuery(jobRepository, queueRepository);
  const getQueueQuery = new GetQueueQuery(queueRepository);
  const listQueuesQuery = new ListQueuesQuery(queueRepository);
  const listDeadLettersQuery = new ListDeadLettersQuery(deadLetterRepository, jobRepository);

  const workflowRepository = pool
    ? new PgWorkflowRepository(pool, platformRuntime.workflows.maxSteps)
    : new InMemoryWorkflowRepository();
  const alertRepository = pool ? new PgAlertRepository(pool) : new InMemoryAlertRepository();

  const workflowUseCases = new WorkflowUseCases(
    workflowRepository,
    {
      enqueue: async (input) => {
        const result = await enqueueJobUseCase.execute({
          organizationId: input.organizationId,
          projectId: input.projectId,
          queueName: input.queueName,
          jobType: input.jobType,
          payload: input.payload,
          maxAttempts: input.maxAttempts,
          timeoutSeconds: input.timeoutSeconds,
          idempotencyKey: input.idempotencyKey,
        });
        return { jobId: result.job.id };
      },
    },
    {
      maxSteps: platformRuntime.workflows.maxSteps,
      maxConcurrent: platformRuntime.workflows.maxConcurrentExecutionsPerProject,
    },
    async (input) => {
      await auditUseCases.record({
        organizationId: input.organizationId,
        projectId: input.projectId,
        action: input.action,
        resource: input.resource,
        metadata: input.metadata,
        actor: { type: 'system', id: 'workflows' },
      });
    },
    ffRealtimeEnabled
      ? async (organizationId, envelope) => {
          await realtimePublishUseCase.publishToOrg(organizationId, envelope);
        }
      : undefined,
  );
  workflowUseCasesForOutbox = workflowUseCases;

  const alertMetricsProbe: AlertMetricsProbe = {
    countFailures: async (organizationId, projectId, windowSeconds) => {
      const periodEnd = new Date();
      const periodStart = new Date(periodEnd.getTime() - windowSeconds * 1000);
      const summary = await metricsUseCases.getUsageSummary({
        organizationId,
        projectId: projectId ?? undefined,
        periodStart,
        periodEnd,
        granularity: 'hour',
      });
      const dims = summary.dimensions as Record<string, number | undefined>;
      return Number(dims.failures ?? 0);
    },
    countExecutions: async (organizationId, projectId, windowSeconds) => {
      const periodEnd = new Date();
      const periodStart = new Date(periodEnd.getTime() - windowSeconds * 1000);
      const summary = await metricsUseCases.getUsageSummary({
        organizationId,
        projectId: projectId ?? undefined,
        periodStart,
        periodEnd,
        granularity: 'hour',
      });
      return Number(summary.dimensions.executions ?? 0);
    },
    countDeadLetters: async (organizationId, projectId) => {
      if (!projectId) return 0;
      const listed = await listDeadLettersQuery.execute({
        organizationId,
        projectId,
        limit: 200,
      });
      return listed.data.length;
    },
  };

  const alertUseCases = new AlertUseCases(
    alertRepository,
    alertMetricsProbe,
    undefined,
    async (input) => {
      await auditUseCases.record({
        organizationId: input.organizationId,
        projectId: input.projectId,
        action: input.action,
        resource: input.resource,
        metadata: input.metadata,
        actor: { type: 'system', id: 'alerts' },
      });
    },
    ffRealtimeEnabled
      ? async (organizationId, envelope) => {
          await realtimePublishUseCase.publishToOrg(organizationId, envelope);
        }
      : undefined,
  );

  const jobsController = new JobsController(
    enqueueJobUseCase,
    cancelJobUseCase,
    replayJobUseCase,
    getJobQuery,
    listJobsQuery,
    authzPolicyEngine,
  );
  const queuesController = new QueuesController(
    createQueueUseCase,
    updateQueueUseCase,
    getQueueQuery,
    listQueuesQuery,
    authzPolicyEngine,
  );
  const deadLetterController = new DeadLetterController(listDeadLettersQuery, authzPolicyEngine);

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
  const leaseSecret = requireProductionSecret(env, 'JOBORC_LEASE_SECRET');
  let workerPresenceRepo: WorkerPresenceRepository;
  if (env['REDIS_URL']) {
    const redisPresence = new RedisWorkerPresenceRepository(env['REDIS_URL']);
    void redisPresence.connect();
    workerPresenceRepo = redisPresence;
  } else {
    workerPresenceRepo = new InMemoryWorkerPresenceRepository();
  }

  let workerConcurrencyPort: ConcurrencyPort;
  if (env['REDIS_URL']) {
    const redisConcurrency = new RedisConcurrencyPort(env['REDIS_URL']);
    void redisConcurrency.connect();
    workerConcurrencyPort = redisConcurrency;
  } else {
    workerConcurrencyPort = new InMemoryConcurrencyPort();
  }

  const claimJobsUseCase = new ClaimJobsUseCase(
    jobRepository,
    queueRepository,
    attemptRepository,
    queuePort,
    workerConcurrencyPort,
    workerPresenceRepo,
    jobsUowFactory,
    idGenerator,
    clock,
    metricsLifecycleWriter,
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
    clock,
    metricsLifecycleWriter,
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
    clock,
    metricsLifecycleWriter,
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
    leaseSecret,
    authzPolicyEngine,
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
    oauthLoginCmd,
    verifyEmailCmd,
    resendEmailVerificationCmd,
    beginTotpEnrollCmd,
    confirmTotpEnrollCmd,
    disableTotpCmd,
    verifyTotpLoginCmd,
    requestPasswordResetCmd,
    resetPasswordCmd,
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
    authzPolicyEngine,
  );

  const rolesController = new RolesController(authzPolicyEngine);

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

  // 8.5 Schedules Use Cases & Controller (Feature-Flagged; Postgres when DATABASE_URL set)
  const ffSchedulesEnabled = parseFeatureFlag(env['JOBORC_FF_SCHEDULES'], true);
  const scheduleRepo = pool ? new PgScheduleRepository(pool) : new InMemoryScheduleRepository();
  const scheduleRunRepo = pool
    ? new PgScheduleRunRepository(pool)
    : new InMemoryScheduleRunRepository();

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
    ffSchedulesEnabled,
    authzPolicyEngine,
    {
      record: async (input) => {
        await auditUseCases.record({
          organizationId: input.organizationId,
          projectId: input.projectId,
          action: input.action,
          actor: input.actorId ? { type: 'user', id: input.actorId } : { type: 'system', id: 'schedules' },
          resource: { type: 'schedule', id: input.resourceId },
          metadata: input.metadata,
        });
      },
    },
  );

  // 10. Middlewares & Router
  const sessionAuth = new SessionAuthenticator(sessionRepo, clock);
  const apiKeyAuth = new ApiKeyAuthenticator(authenticateApiKey);
  const auditController = new AuditController(auditUseCases, ffAuditEnabled, authzPolicyEngine);
  const workflowsController = new WorkflowsController(
    workflowUseCases,
    ffWorkflowsEnabled,
    authzPolicyEngine,
  );
  const alertsController = new AlertsController(
    alertUseCases,
    ffAlertsEnabled,
    authzPolicyEngine,
  );
  const realtimeSseHandler = new RealtimeSseHandler(
    ffRealtimeEnabled,
    realtimeHub,
    authzPolicyEngine,
    sessionAuth,
    apiKeyAuth,
    platformRuntime.realtime,
  );
  const platform: PlatformContainer = {
    auditUseCases,
    realtimeHub,
    auditController,
    realtimeSseHandler,
    ffAuditEnabled,
    ffRealtimeEnabled,
    ffWorkflowsEnabled,
    ffAlertsEnabled,
    workflowsController,
    alertsController,
  };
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
    metricsController,
    rolesController,
    auditController,
    realtimeSseHandler,
    workflowsController,
    alertsController,
    { env },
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
    platform,
  };
}

export const buildApiContainer = createApiContainer;

