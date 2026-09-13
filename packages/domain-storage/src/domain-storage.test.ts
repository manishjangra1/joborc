import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PayloadBytes,
  TenantObjectKey,
  BlobRef,
  StandardKeyFactory,
  PayloadTooLargeError,
  BlobMissingError,
  StorageUnavailableError,
  StorageForbiddenError,
  InvalidBlobKeyError,
  HashMismatchError,
} from './index.js';

describe('Domain Storage — Value Objects & Entities', () => {
  describe('PayloadBytes', () => {
    it('creates from string and correctly converts to bytes and utf-8', () => {
      const text = '{"message":"hello world"}';
      const payload = PayloadBytes.fromString(text);

      assert.equal(payload.byteLength, Buffer.byteLength(text, 'utf-8'));
      assert.equal(payload.asUtf8(), text);
      assert.deepEqual(payload.asJson(), { message: 'hello world' });
    });

    it('calculates deterministic SHA-256 hash', () => {
      const payload1 = PayloadBytes.fromString('test-data-123');
      const payload2 = PayloadBytes.fromString('test-data-123');
      const payload3 = PayloadBytes.fromString('other-data');

      assert.equal(payload1.sha256Hex(), payload2.sha256Hex());
      assert.notEqual(payload1.sha256Hex(), payload3.sha256Hex());
      assert.equal(payload1.equals(payload2), true);
      assert.equal(payload1.equals(payload3), false);
    });

    it('creates from raw Uint8Array', () => {
      const bytes = new Uint8Array([1, 2, 3, 4, 5]);
      const payload = PayloadBytes.fromBytes(bytes);
      assert.equal(payload.byteLength, 5);
      assert.deepEqual(payload.asBytes(), bytes);
    });
  });

  describe('TenantObjectKey', () => {
    it('constructs server-side opaque tenant key format', () => {
      const key = TenantObjectKey.create({
        organizationId: 'org_01',
        projectId: 'proj_01',
        jobId: 'job_01',
        generation: 0,
      });

      assert.equal(key.rawKey, 'org/org_01/proj/proj_01/payloads/job_01/0');
      assert.equal(key.organizationId, 'org_01');
      assert.equal(key.projectId, 'proj_01');
      assert.equal(key.jobId, 'job_01');
      assert.equal(key.generation, 0);
    });

    it('parses valid key format and validates tenant match', () => {
      const raw = 'org/org_01/proj/proj_01/payloads/job_01/2';
      const parsed = TenantObjectKey.parse(raw);

      assert.equal(parsed.organizationId, 'org_01');
      assert.equal(parsed.projectId, 'proj_01');
      assert.equal(parsed.jobId, 'job_01');
      assert.equal(parsed.generation, 2);

      assert.equal(parsed.matchesTenant('org_01', 'proj_01'), true);
      assert.equal(parsed.matchesTenant('org_01', 'proj_02'), false);
      assert.equal(parsed.matchesTenant('org_02', 'proj_01'), false);
    });

    it('throws InvalidBlobKeyError on malformed key string', () => {
      assert.throws(() => TenantObjectKey.parse('invalid/path'), InvalidBlobKeyError);
      assert.throws(() => TenantObjectKey.parse('org/o1/proj/p1/other/j1/0'), InvalidBlobKeyError);
      assert.throws(() => TenantObjectKey.parse('org/o1/proj/p1/payloads/j1/invalid_gen'), InvalidBlobKeyError);
    });
  });

  describe('BlobRef', () => {
    it('holds key, hash, size and content type metadata', () => {
      const key = 'org/org_01/proj/proj_01/payloads/job_01/0';
      const ref = new BlobRef({
        key,
        hash: 'abcdef123456',
        size: 40960,
        contentType: 'application/json',
      });

      assert.equal(ref.key, key);
      assert.equal(ref.hash, 'abcdef123456');
      assert.equal(ref.size, 40960);
      assert.equal(ref.contentType, 'application/json');

      const json = ref.toJSON();
      assert.equal(json['key'], key);
      assert.equal(json['size'], 40960);
    });
  });

  describe('StandardKeyFactory', () => {
    it('creates key and verifies tenant ownership', () => {
      const factory = new StandardKeyFactory();
      const key = factory.createPayloadKey({
        organizationId: 'org_10',
        projectId: 'proj_20',
        jobId: 'job_30',
        generation: 1,
      });

      assert.equal(key, 'org/org_10/proj/proj_20/payloads/job_30/1');
      assert.equal(factory.isKeyScopedToTenant(key, 'org_10', 'proj_20'), true);
      assert.equal(factory.isKeyScopedToTenant(key, 'org_99', 'proj_20'), false);
      assert.equal(factory.isKeyScopedToTenant('invalid-key', 'org_10', 'proj_20'), false);
    });
  });

  describe('Domain Errors', () => {
    it('exposes correct JOBORC-* error codes and HTTP statuses', () => {
      const e1 = new PayloadTooLargeError(300000, 262144);
      assert.equal(e1.code, 'JOBORC-VALIDATION-PAYLOAD-TOO-LARGE');
      assert.equal(e1.httpStatus, 400);

      const e2 = new BlobMissingError('org/1/proj/1/payloads/j1/0');
      assert.equal(e2.code, 'JOBORC-STORAGE-BLOB-MISSING');
      assert.equal(e2.httpStatus, 404);

      const e3 = new StorageUnavailableError('connection timeout');
      assert.equal(e3.code, 'JOBORC-UNAVAILABLE');
      assert.equal(e3.httpStatus, 503);

      const e4 = new StorageForbiddenError();
      assert.equal(e4.code, 'JOBORC-FORBIDDEN');
      assert.equal(e4.httpStatus, 403);

      const e5 = new InvalidBlobKeyError('bad_key', 'reason');
      assert.equal(e5.code, 'JOBORC-VALIDATION-INVALID-KEY');
      assert.equal(e5.httpStatus, 400);

      const e6 = new HashMismatchError('expected', 'actual');
      assert.equal(e6.code, 'JOBORC-STORAGE-HASH-MISMATCH');
      assert.equal(e6.httpStatus, 400);
    });
  });
});
