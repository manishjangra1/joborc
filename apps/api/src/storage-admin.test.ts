import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { StorageAdminController } from './control/storage/storage-admin.controller.js';
import {
  StorageAdminUseCases,
  OrphanGcUseCase,
  InMemoryOrphanLedger,
} from '@joborc/application-storage';
import { InMemoryBlobStore } from '@joborc/infra-storage-s3';
import { V1Router, HttpRequest } from './routes/v1-router.js';

const OPERATOR_TOKEN = 'test-operator-token';

describe('Storage Admin API Routes', () => {
  let blobStore: InMemoryBlobStore;
  let orphanLedger: InMemoryOrphanLedger;
  let adminController: StorageAdminController;
  let router: V1Router;

  beforeEach(() => {
    blobStore = new InMemoryBlobStore();
    orphanLedger = new InMemoryOrphanLedger();

    const adminUseCases = new StorageAdminUseCases({
      blobStore,
      orphanLedger,
    });

    const orphanGcUseCase = new OrphanGcUseCase(blobStore, orphanLedger, {
      payloadInlineThresholdBytes: 32768,
      payloadMaxBytes: 262144,
      blobGcGraceHours: 24,
    });

    adminController = new StorageAdminController(adminUseCases, orphanGcUseCase);

    // Mock dummy controllers for auth
    const mockCtrl = {} as any;
    router = new V1Router(
      mockCtrl,
      mockCtrl,
      mockCtrl,
      mockCtrl,
      mockCtrl,
      mockCtrl,
      mockCtrl,
      mockCtrl,
      adminController,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { env: { JOBORC_OPERATOR_TOKEN: OPERATOR_TOKEN } },
    );
  });

  it('rejects storage admin without operator token', async () => {
    const req: HttpRequest = {
      method: 'GET',
      path: '/v1/internal/storage/orphans',
      headers: {},
      query: {},
    };
    const res = await router.handleRequest(req);
    assert.equal(res.status, 401);
  });

  it('GET /v1/internal/storage/orphans lists orphan candidates', async () => {
    await orphanLedger.recordPut({
      key: 'org/1/proj/1/payloads/j1/0',
      organizationId: '1',
      projectId: '1',
      jobId: 'j1',
      hash: 'h',
      size: 10,
      createdAt: new Date('2026-09-01T00:00:00Z'),
      linkedAt: null,
    });

    const req: HttpRequest = {
      method: 'GET',
      path: '/v1/internal/storage/orphans',
      headers: { 'x-joborc-operator-token': OPERATOR_TOKEN },
      query: { older_than: new Date().toISOString() },
    };

    const res = await router.handleRequest(req);
    assert.equal(res.status, 200);
    const body = res.body as Array<any>;
    assert.equal(body.length, 1);
    assert.equal(body[0].key, 'org/1/proj/1/payloads/j1/0');
  });

  it('POST /v1/internal/storage/orphans/sweep executes sweep batch', async () => {
    const key = 'org/1/proj/1/payloads/j_old/0';
    await blobStore.put(key, new Uint8Array([1, 2, 3]));
    await orphanLedger.recordPut({
      key,
      organizationId: '1',
      projectId: '1',
      jobId: 'j_old',
      hash: 'h',
      size: 3,
      createdAt: new Date('2026-09-01T00:00:00Z'),
      linkedAt: null,
    });

    const req: HttpRequest = {
      method: 'POST',
      path: '/v1/internal/storage/orphans/sweep',
      headers: {
        'Idempotency-Key': 'sweep-batch-1',
        'x-joborc-operator-token': OPERATOR_TOKEN,
      },
      body: { limit: 10, dry_run: false },
    };

    const res = await router.handleRequest(req);
    assert.equal(res.status, 200);
    const body = res.body as any;
    assert.equal(body.deleted_count, 1);
    assert.equal(await blobStore.exists(key), false);
  });

  it('rejects storage object GET/DELETE without tenant headers', async () => {
    const key = 'org/org_10/proj/proj_20/payloads/j_meta/0';
    await blobStore.put(key, new TextEncoder().encode('x'));

    const getRes = await router.handleRequest({
      method: 'GET',
      path: `/v1/internal/storage/objects/${encodeURIComponent(key)}`,
      headers: { 'x-joborc-operator-token': OPERATOR_TOKEN },
    });
    assert.ok(getRes.status === 400 || getRes.status === 422);

    const delRes = await router.handleRequest({
      method: 'DELETE',
      path: `/v1/internal/storage/objects/${encodeURIComponent(key)}`,
      headers: { 'x-joborc-operator-token': OPERATOR_TOKEN },
    });
    assert.ok(delRes.status === 400 || delRes.status === 422);
  });

  it('GET and DELETE /v1/internal/storage/objects/{key} metadata and operator delete', async () => {
    const key = 'org/org_10/proj/proj_20/payloads/j_meta/0';
    await blobStore.put(key, new TextEncoder().encode('sample metadata payload'), { contentType: 'application/json' });

    // GET metadata
    const getReq: HttpRequest = {
      method: 'GET',
      path: `/v1/internal/storage/objects/${encodeURIComponent(key)}`,
      headers: {
        'x-organization-id': 'org_10',
        'x-project-id': 'proj_20',
        'x-joborc-operator-token': OPERATOR_TOKEN,
      },
    };

    const getRes = await router.handleRequest(getReq);
    assert.equal(getRes.status, 200);
    const meta = getRes.body as any;
    assert.equal(meta.key, key);
    assert.equal(meta.content_type, 'application/json');

    // DELETE object
    const delReq: HttpRequest = {
      method: 'DELETE',
      path: `/v1/internal/storage/objects/${encodeURIComponent(key)}`,
      headers: {
        'x-organization-id': 'org_10',
        'x-project-id': 'proj_20',
        'x-joborc-operator-token': OPERATOR_TOKEN,
      },
    };

    const delRes = await router.handleRequest(delReq);
    assert.equal(delRes.status, 204);
    assert.equal(await blobStore.exists(key), false);
  });
});
