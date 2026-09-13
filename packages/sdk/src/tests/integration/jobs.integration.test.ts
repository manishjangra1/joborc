import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createJobOrc } from '../../client.js';
import { RateLimitError, ConflictError } from '../../errors/types.js';

describe('Jobs Integration & Transport Retries (P7-05 / P7-09)', () => {
  const projectId = '018f3a74-9f88-7f91-88f1-5f0c5a2c4e11';
  const apiKey = 'jk_test_mock_key';

  it('retries on 503 Service Unavailable with identical Idempotency-Key and succeeds on attempt 2', async () => {
    let attempt = 0;
    const capturedKeys: string[] = [];

    const mockFetch = (async (_url: string, init?: RequestInit) => {
      attempt++;
      const headers = new Headers(init?.headers);
      capturedKeys.push(headers.get('idempotency-key')!);

      if (attempt === 1) {
        return new Response(
          JSON.stringify({ code: 'JOBORC-SERVICE-UNAVAILABLE', status: 503, detail: 'Queue temporary down' }),
          { status: 503, headers: { 'content-type': 'application/problem+json' } }
        );
      }

      return new Response(
        JSON.stringify({
          id: 'job-retry-success-1',
          projectId,
          queue: 'default',
          jobType: 'test.retry',
          status: 'queued',
          createdAt: new Date().toISOString(),
        }),
        { status: 201, headers: { 'content-type': 'application/json', 'idempotency-replayed': 'true' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const handle = await client.jobs.enqueue('test.retry', { data: 123 });
    assert.strictEqual(handle.id, 'job-retry-success-1');
    assert.strictEqual(handle.idempotencyReplayed, true);
    assert.strictEqual(attempt, 2);
    assert.strictEqual(capturedKeys.length, 2);
    // Same idempotency key used across retries of the same logical call (ADR-P7-RID-001)
    assert.strictEqual(capturedKeys[0], capturedKeys[1]);
  });

  it('throws RateLimitError when 429 occurs and retries are exhausted', async () => {
    const mockFetch = (async () => {
      return new Response(
        JSON.stringify({
          code: 'JOBORC-RATE_LIMIT-PROJECT',
          status: 429,
          detail: 'Too many requests',
        }),
        {
          status: 429,
          headers: { 'content-type': 'application/problem+json', 'retry-after': '1' },
        }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      maxTransportRetries: 0, // Disable retries to immediately catch 429
      fetch: mockFetch,
    });

    await assert.rejects(
      () => client.jobs.enqueue('test.ratelimit', {}),
      (err) => err instanceof RateLimitError && err.status === 429 && err.retryAfterSeconds === 1
    );
  });

  it('throws ConflictError on 409 idempotency fingerprint conflict without retrying', async () => {
    let callCount = 0;

    const mockFetch = (async () => {
      callCount++;
      return new Response(
        JSON.stringify({
          code: 'JOBORC-CONFLICT-IDEMPOTENCY_FINGERPRINT',
          status: 409,
          detail: 'Payload does not match original idempotency key payload',
        }),
        { status: 409, headers: { 'content-type': 'application/problem+json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    await assert.rejects(
      () => client.jobs.enqueue('test.conflict', {}),
      (err) => err instanceof ConflictError && err.status === 409
    );

    assert.strictEqual(callCount, 1); // 409 is non-retryable
  });
});
