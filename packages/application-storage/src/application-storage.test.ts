import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  type StorageConfigPort,
  PayloadBytes,
  PayloadTooLargeError,
  BlobMissingError,
  StorageForbiddenError,
  StandardKeyFactory,
} from '@joborc/domain-storage';
import {
  PayloadRouterService,
  PutExternalizedUseCase,
  HydratePayloadUseCase,
  OrphanGcUseCase,
  RetentionDeleteUseCase,
  StorageAdminUseCases,
  InMemoryOrphanLedger,
  InMemoryStorageEventEmitter,
} from './index.js';

// In-memory fake BlobStore for application testing
class MockBlobStore {
  readonly stored = new Map<string, { bytes: Uint8Array; contentType?: string; hash: string; size: number }>();
  readonly deletedKeys: string[] = [];

  async put(key: string, bytes: Uint8Array, opts?: { contentType?: string }): Promise<{ etag: string; hash: string; size: number }> {
    const p = PayloadBytes.fromBytes(bytes);
    this.stored.set(key, {
      bytes,
      contentType: opts?.contentType,
      hash: p.sha256Hex(),
      size: p.byteLength,
    });
    return { etag: `"${p.sha256Hex().slice(0, 16)}"`, hash: p.sha256Hex(), size: p.byteLength };
  }

  async get(key: string): Promise<{ bytes: Uint8Array; contentType?: string; size: number; hash: string } | null> {
    const item = this.stored.get(key);
    if (!item) return null;
    return { ...item };
  }

  async delete(key: string): Promise<void> {
    this.stored.delete(key);
    this.deletedKeys.push(key);
  }

  async deleteMany(keys: readonly string[]): Promise<{ deletedCount: number }> {
    let count = 0;
    for (const key of keys) {
      if (this.stored.has(key)) {
        this.stored.delete(key);
        this.deletedKeys.push(key);
        count++;
      }
    }
    return { deletedCount: count };
  }

  async exists(key: string): Promise<boolean> {
    return this.stored.has(key);
  }
}

describe('Application Storage — Services & Use Cases', () => {
  const config: StorageConfigPort = {
    payloadInlineThresholdBytes: 32768, // 32 KiB
    payloadMaxBytes: 262144, // 256 KiB
    blobGcGraceHours: 24,
  };

  let blobStore: MockBlobStore;
  let orphanLedger: InMemoryOrphanLedger;
  let eventEmitter: InMemoryStorageEventEmitter;
  let keyFactory: StandardKeyFactory;
  let putUseCase: PutExternalizedUseCase;
  let router: PayloadRouterService;

  beforeEach(() => {
    blobStore = new MockBlobStore();
    orphanLedger = new InMemoryOrphanLedger();
    eventEmitter = new InMemoryStorageEventEmitter();
    keyFactory = new StandardKeyFactory();
    putUseCase = new PutExternalizedUseCase(blobStore as any, orphanLedger, keyFactory);
    router = new PayloadRouterService(config, putUseCase, keyFactory);
  });

  describe('PayloadRouterService', () => {
    it('routes small payload (<= 32 KiB) to inline storage mode', () => {
      const smallBytes = new Uint8Array(1024); // 1 KiB
      const decision = router.decide(smallBytes);

      assert.equal(decision.mode, 'inline');
      assert.equal(decision.size, 1024);
      assert.equal(router.shouldExternalize(smallBytes), false);
    });

    it('routes payload at exactly threshold boundary (32768 bytes) to inline', () => {
      const exactThresholdBytes = new Uint8Array(32768);
      const decision = router.decide(exactThresholdBytes);

      assert.equal(decision.mode, 'inline');
      assert.equal(router.shouldExternalize(exactThresholdBytes), false);
    });

    it('routes payload > threshold (32769 bytes) to object storage mode', () => {
      const externalizedBytes = new Uint8Array(32769);
      const decision = router.decide(externalizedBytes);

      assert.equal(decision.mode, 'object');
      assert.equal(router.shouldExternalize(externalizedBytes), true);
    });

    it('rejects payload > maxBytes (262145 bytes) with PayloadTooLargeError', () => {
      const oversizedBytes = new Uint8Array(262145);
      assert.throws(() => router.validateSize(oversizedBytes), PayloadTooLargeError);
      assert.throws(() => router.decide(oversizedBytes), PayloadTooLargeError);
    });

    it('routeAndPersist stores inline for small payload without calling BlobStore', async () => {
      const result = await router.routeAndPersist({
        organizationId: 'org_1',
        projectId: 'proj_1',
        jobId: 'job_1',
        payload: { task: 'send_email' },
      });

      assert.equal(result.storage, 'inline');
      assert.ok(result.inlineText);
      assert.equal(result.ref, undefined);
      assert.equal(blobStore.stored.size, 0);
    });

    it('routeAndPersist externalizes large payload to BlobStore and returns BlobRef pointer', async () => {
      const largeData = 'x'.repeat(40000); // 40 KiB
      const result = await router.routeAndPersist({
        organizationId: 'org_1',
        projectId: 'proj_1',
        jobId: 'job_1',
        payload: largeData,
      });

      assert.equal(result.storage, 'object');
      assert.ok(result.ref);
      assert.equal(result.ref.key, 'org/org_1/proj/proj_1/payloads/job_1/0');
      assert.equal(result.ref.size, 40000);
      assert.equal(blobStore.stored.size, 1);
      assert.ok(blobStore.stored.has(result.ref.key));
    });
  });

  describe('PutExternalizedUseCase & Put-then-PG Contract', () => {
    it('puts object to BlobStore and logs put intent in OrphanLedger', async () => {
      const payload = PayloadBytes.fromString('test externalized payload content');
      const ref = await putUseCase.execute({
        organizationId: 'org_1',
        projectId: 'proj_1',
        jobId: 'job_99',
        payload,
      });

      assert.equal(ref.key, 'org/org_1/proj/proj_1/payloads/job_99/0');
      assert.equal(ref.hash, payload.sha256Hex());

      const ledgerRecord = orphanLedger.get(ref.key);
      assert.ok(ledgerRecord);
      assert.equal(ledgerRecord.key, ref.key);
      assert.equal(ledgerRecord.organizationId, 'org_1');
      assert.equal(ledgerRecord.linkedAt, null);
    });
  });

  describe('HydratePayloadUseCase', () => {
    it('hydrates payload from inline string/bytes', async () => {
      const hydrator = new HydratePayloadUseCase(blobStore as any, keyFactory);

      const res1 = await hydrator.execute({
        organizationId: 'org_1',
        projectId: 'proj_1',
        payloadInline: '{"hello":"world"}',
      });
      assert.deepEqual(res1.asJson(), { hello: 'world' });

      const res2 = await hydrator.execute({
        organizationId: 'org_1',
        projectId: 'proj_1',
        payloadInline: new Uint8Array([1, 2, 3]),
      });
      assert.deepEqual(res2.asBytes(), new Uint8Array([1, 2, 3]));
    });

    it('hydrates payload from BlobStore for externalized ref key', async () => {
      const hydrator = new HydratePayloadUseCase(blobStore as any, keyFactory);
      const key = 'org/org_1/proj/proj_1/payloads/job_1/0';
      await blobStore.put(key, new TextEncoder().encode('large-payload-body'));

      const hydrated = await hydrator.execute({
        organizationId: 'org_1',
        projectId: 'proj_1',
        payloadRefKey: key,
      });

      assert.equal(hydrated.asUtf8(), 'large-payload-body');
    });

    it('enforces tenant boundary on hydration (PC-07)', async () => {
      const hydrator = new HydratePayloadUseCase(blobStore as any, keyFactory);
      const key = 'org/org_A/proj/proj_A/payloads/job_1/0';
      await blobStore.put(key, new TextEncoder().encode('secret-data'));

      // Tenant B tries to read Tenant A's blob
      await assert.rejects(
        () =>
          hydrator.execute({
            organizationId: 'org_B',
            projectId: 'proj_B',
            payloadRefKey: key,
          }),
        StorageForbiddenError,
      );
    });

    it('throws BlobMissingError when externalized blob is missing', async () => {
      const hydrator = new HydratePayloadUseCase(blobStore as any, keyFactory);
      const key = 'org/org_1/proj/proj_1/payloads/job_1/0';

      await assert.rejects(
        () =>
          hydrator.execute({
            organizationId: 'org_1',
            projectId: 'proj_1',
            payloadRefKey: key,
          }),
        BlobMissingError,
      );
    });
  });

  describe('OrphanGcUseCase', () => {
    it('sweeps unlinked candidate older than grace (24h) and emits events without payload bytes', async () => {
      const gc = new OrphanGcUseCase(blobStore as any, orphanLedger, config, eventEmitter);

      const now = new Date('2026-09-10T12:00:00Z');
      const oldTime = new Date('2026-09-09T10:00:00Z'); // 26 hours ago (> 24h grace)
      const recentTime = new Date('2026-09-10T11:00:00Z'); // 1 hour ago (< 24h grace)

      // 1. Orphan candidate older than grace (should be deleted)
      const orphanKey = 'org/org_1/proj/proj_1/payloads/job_old/0';
      await blobStore.put(orphanKey, new Uint8Array([1, 2, 3]));
      await orphanLedger.recordPut({
        key: orphanKey,
        organizationId: 'org_1',
        projectId: 'proj_1',
        jobId: 'job_old',
        hash: 'h1',
        size: 3,
        createdAt: oldTime,
        linkedAt: null,
      });

      // 2. Recent put intent (within grace, should NOT be deleted)
      const recentKey = 'org/org_1/proj/proj_1/payloads/job_recent/0';
      await blobStore.put(recentKey, new Uint8Array([4, 5, 6]));
      await orphanLedger.recordPut({
        key: recentKey,
        organizationId: 'org_1',
        projectId: 'proj_1',
        jobId: 'job_recent',
        hash: 'h2',
        size: 3,
        createdAt: recentTime,
        linkedAt: null,
      });

      // 3. Linked blob (linked by job, should NOT be deleted)
      const linkedKey = 'org/org_1/proj/proj_1/payloads/job_linked/0';
      await blobStore.put(linkedKey, new Uint8Array([7, 8, 9]));
      await orphanLedger.recordPut({
        key: linkedKey,
        organizationId: 'org_1',
        projectId: 'proj_1',
        jobId: 'job_linked',
        hash: 'h3',
        size: 3,
        createdAt: oldTime,
        linkedAt: new Date('2026-09-09T10:01:00Z'),
      });

      // Execute sweep
      const sweepResult = await gc.sweep({ now });

      assert.equal(sweepResult.evaluatedCount, 1);
      assert.equal(sweepResult.deletedCount, 1);
      assert.deepEqual(sweepResult.deletedKeys, [orphanKey]);

      // Verify blob deletions
      assert.equal(blobStore.stored.has(orphanKey), false);
      assert.equal(blobStore.stored.has(recentKey), true);
      assert.equal(blobStore.stored.has(linkedKey), true);

      // Verify event emission without payload bytes (SE-R02)
      assert.equal(eventEmitter.emitted.length, 2);
      const deleteEvent = eventEmitter.emitted.find((e) => e.type === 'joborc.storage.blob.deleted.v1');
      assert.ok(deleteEvent);
      assert.deepEqual(deleteEvent.data, {
        blob_key_id: orphanKey,
        reason: 'orphan',
      });
      // Ensure no raw bytes field exists in event data
      assert.equal('bytes' in (deleteEvent.data as any), false);
      assert.equal('payload' in (deleteEvent.data as any), false);
    });

    it('dry run evaluates candidates without deleting them', async () => {
      const gc = new OrphanGcUseCase(blobStore as any, orphanLedger, config, eventEmitter);
      const now = new Date('2026-09-10T12:00:00Z');
      const oldTime = new Date('2026-09-09T10:00:00Z');

      const orphanKey = 'org/org_1/proj/proj_1/payloads/job_orphan/0';
      await blobStore.put(orphanKey, new Uint8Array([1]));
      await orphanLedger.recordPut({
        key: orphanKey,
        organizationId: 'org_1',
        projectId: 'proj_1',
        jobId: 'job_orphan',
        hash: 'h',
        size: 1,
        createdAt: oldTime,
        linkedAt: null,
      });

      const res = await gc.sweep({ now, dryRun: true });
      assert.equal(res.dryRun, true);
      assert.equal(res.evaluatedCount, 1);
      assert.equal(res.deletedCount, 0);
      assert.equal(blobStore.stored.has(orphanKey), true);
    });
  });

  describe('RetentionDeleteUseCase', () => {
    it('deletes blob on job retention hard-delete', async () => {
      const retention = new RetentionDeleteUseCase(blobStore as any, eventEmitter, keyFactory);
      const key = 'org/org_1/proj/proj_1/payloads/job_expired/0';
      await blobStore.put(key, new Uint8Array([1, 2, 3]));

      const result = await retention.execute({
        organizationId: 'org_1',
        projectId: 'proj_1',
        blobKey: key,
        reason: 'retention',
      });

      assert.equal(result.deleted, true);
      assert.equal(result.skippedDueToLegalHold, false);
      assert.equal(blobStore.stored.has(key), false);
    });

    it('skips deletion when legal hold is active (P3-10 RD-R06)', async () => {
      const retention = new RetentionDeleteUseCase(blobStore as any, eventEmitter, keyFactory);
      const key = 'org/org_1/proj/proj_1/payloads/job_held/0';
      await blobStore.put(key, new Uint8Array([1, 2, 3]));

      const result = await retention.execute({
        organizationId: 'org_1',
        projectId: 'proj_1',
        blobKey: key,
        isLegalHoldActive: true,
      });

      assert.equal(result.deleted, false);
      assert.equal(result.skippedDueToLegalHold, true);
      assert.equal(blobStore.stored.has(key), true);
    });
  });

  describe('StorageAdminUseCases', () => {
    it('inspects object metadata with operator tenant context', async () => {
      const admin = new StorageAdminUseCases({
        blobStore: blobStore as any,
        orphanLedger,
        eventEmitter,
        keyFactory,
      });

      const key = 'org/org_1/proj/proj_1/payloads/job_meta/0';
      await blobStore.put(key, new TextEncoder().encode('content'), { contentType: 'application/json' });

      const meta = await admin.getObjectMetadata(key, 'org_1', 'proj_1');
      assert.equal(meta.key, key);
      assert.equal(meta.size, 7);
      assert.equal(meta.content_type, 'application/json');
    });
  });
});
