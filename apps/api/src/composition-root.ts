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
} from '@jobinn/infra-identity-auth';
import {
  SignupUserCommand,
  LoginWithPasswordCommand,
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

import { AuthController } from './control/auth/auth.controller.js';
import { OrganizationsController } from './control/organizations/organizations.controller.js';
import { ProjectsController } from './control/organizations/projects.controller.js';
import { MembersController } from './control/organizations/members.controller.js';
import { InvitationsController } from './control/organizations/invitations.controller.js';
import { ApiKeysController } from './control/api-keys/api-keys.controller.js';
import { StorageAdminController } from './control/storage/storage-admin.controller.js';
import { SessionAuthenticator } from './middleware/session.middleware.js';
import { ApiKeyAuthenticator } from './middleware/authenticate-api-key.middleware.js';
import { V1Router } from './routes/v1-router.js';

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
}

export function createApiContainer(env: Record<string, string | undefined>): ApiContainer {
  // 1. Adapters & Infrastructure
  const clock = new SystemClock();
  const passwordHasher = new Argon2PasswordHasher();
  const apiKeyHasher = new HmacApiKeyHasher(env['JOBINN_PEPPER_SECRET'] ?? 'jobinn-default-pepper-key');
  const apiKeyCache = new InMemoryApiKeyCache();
  const emailSender = new InMemoryEmailSender();
  const outbox = new InMemoryOutboxRepository();

  const userRepo = new InMemoryUserRepository();
  const sessionRepo = new InMemorySessionRepository();
  const magicLinkRepo = new InMemoryMagicLinkRepository();
  const membershipRepo = new InMemoryMembershipRepository();
  const orgRepo = new InMemoryOrganizationRepository(membershipRepo);
  const projectRepo = new InMemoryProjectRepository();
  const invitationRepo = new InMemoryInvitationRepository();
  const apiKeyRepo = new InMemoryApiKeyRepository();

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
    orgRepo,
    projectRepo,
    membershipRepo
  );
  const loginCmd = new LoginWithPasswordCommand(userRepo, sessionRepo, passwordHasher, outbox, clock);
  const requestMagicLinkCmd = new RequestMagicLinkCommand(userRepo, magicLinkRepo, emailSender, clock);
  const redeemMagicLinkCmd = new RedeemMagicLinkCommand(userRepo, sessionRepo, magicLinkRepo, outbox, clock);
  const revokeSessionCmd = new RevokeSessionCommand(sessionRepo, outbox, clock);
  const revokeAllSessionsCmd = new RevokeAllSessionsCommand(sessionRepo, outbox, clock);
  const changePasswordCmd = new ChangePasswordCommand(userRepo, passwordHasher);
  const meQuery = new GetCurrentUserQuery(userRepo);
  const listSessionsQuery = new ListSessionsQuery(sessionRepo);

  // 4. Organizations Use-Cases
  const createOrgCmd = new CreateOrganizationCommand(orgRepo, projectRepo, membershipRepo, outbox, clock);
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

  // 7. Controllers
  const authController = new AuthController(
    signupCmd,
    loginCmd,
    requestMagicLinkCmd,
    redeemMagicLinkCmd,
    revokeSessionCmd,
    revokeAllSessionsCmd,
    changePasswordCmd,
    meQuery,
    listSessionsQuery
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

  // 8. Middlewares & Router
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
    storageAdminController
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
  };
}
