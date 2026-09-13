import {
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
import { InMemoryBlobStore } from '@joborc/infra-storage-s3';

export interface FakeStorageBundle {
  readonly blobStore: InMemoryBlobStore;
  readonly orphanLedger: InMemoryOrphanLedger;
  readonly eventEmitter: InMemoryStorageEventEmitter;
  readonly keyFactory: StandardKeyFactory;
  readonly payloadRouter: PayloadRouterService;
  readonly putExternalizedUseCase: PutExternalizedUseCase;
  readonly hydratePayloadUseCase: HydratePayloadUseCase;
  readonly orphanGcUseCase: OrphanGcUseCase;
  readonly adminUseCases: StorageAdminUseCases;
  readonly config: StorageConfigPort;
}

export function createFakeStorageBundle(customConfig?: Partial<StorageConfigPort>): FakeStorageBundle {
  const config: StorageConfigPort = {
    payloadInlineThresholdBytes: customConfig?.payloadInlineThresholdBytes ?? 32768,
    payloadMaxBytes: customConfig?.payloadMaxBytes ?? 262144,
    blobGcGraceHours: customConfig?.blobGcGraceHours ?? 24,
  };

  const blobStore = new InMemoryBlobStore();
  const orphanLedger = new InMemoryOrphanLedger();
  const eventEmitter = new InMemoryStorageEventEmitter();
  const keyFactory = new StandardKeyFactory();

  const putExternalizedUseCase = new PutExternalizedUseCase(blobStore, orphanLedger, keyFactory);
  const payloadRouter = new PayloadRouterService(config, putExternalizedUseCase, keyFactory);
  const hydratePayloadUseCase = new HydratePayloadUseCase(blobStore, keyFactory);
  const orphanGcUseCase = new OrphanGcUseCase(blobStore, orphanLedger, config, eventEmitter);
  const adminUseCases = new StorageAdminUseCases({
    blobStore,
    orphanLedger,
    eventEmitter,
    keyFactory,
  });

  return {
    blobStore,
    orphanLedger,
    eventEmitter,
    keyFactory,
    payloadRouter,
    putExternalizedUseCase,
    hydratePayloadUseCase,
    orphanGcUseCase,
    adminUseCases,
    config,
  };
}
