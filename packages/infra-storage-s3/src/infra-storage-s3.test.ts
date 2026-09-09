import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { InMemoryBlobStore } from './in-memory-blob-store.js';
import { S3BlobStore } from './s3-blob-store.js';

describe('Infra Storage S3 & InMemory Adapters', () => {
  describe('InMemoryBlobStore', () => {
    it('supports put, get, exists, and delete lifecycle', async () => {
      const store = new InMemoryBlobStore();
      const key = 'org/1/proj/1/payloads/job_1/0';
      const bytes = new TextEncoder().encode('sample blob content');

      const putRes = await store.put(key, bytes, { contentType: 'text/plain' });
      assert.ok(putRes.etag);
      assert.equal(putRes.size, bytes.byteLength);

      const exists = await store.exists(key);
      assert.equal(exists, true);

      const getRes = await store.get(key);
      assert.ok(getRes);
      assert.deepEqual(getRes.bytes, bytes);
      assert.equal(getRes.contentType, 'text/plain');

      // Idempotent delete
      await store.delete(key);
      assert.equal(await store.exists(key), false);
      assert.equal(await store.get(key), null);

      // Repeat delete is safe (idempotent)
      await store.delete(key);
    });

    it('supports batch deleteMany', async () => {
      const store = new InMemoryBlobStore();
      const k1 = 'k1';
      const k2 = 'k2';
      const k3 = 'k3';

      await store.put(k1, new Uint8Array([1]));
      await store.put(k2, new Uint8Array([2]));

      const res = await store.deleteMany([k1, k2, k3]);
      assert.equal(res.deletedCount, 2);
      assert.equal(await store.exists(k1), false);
      assert.equal(await store.exists(k2), false);
    });

    it('generates presigned URLs', async () => {
      const store = new InMemoryBlobStore();
      const url = await store.presignGet('key1');
      assert.ok(url.includes('mock-blobstore.local'));
    });
  });

  describe('S3BlobStore Configuration', () => {
    it('initializes with custom endpoints and path style', () => {
      const s3 = new S3BlobStore({
        bucket: 'jobinn-test-bucket',
        endpoint: 'http://localhost:9000',
        forcePathStyle: true,
      });
      assert.ok(s3);
    });
  });
});
