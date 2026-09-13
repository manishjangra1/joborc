import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createJobOrc } from '../../client.js';

describe('Workers Resource Contract (P7-02 / P7-03 / P4-WR-API)', () => {
  const projectId = '018f3a74-9f88-7f91-88f1-5f0c5a2c4e11';
  const apiKey = 'jw_test_worker_key';

  it('performs claim with POST /v1/projects/{projectId}/worker/claim', async () => {
    let capturedBody: any;

    const mockFetch = (async (_url: string, init?: RequestInit) => {
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({
          jobs: [
            {
              id: 'job-1',
              queue: 'emails',
              jobType: 'email.send',
              attemptNumber: 1,
              payload: { to: 'a@b.c' },
              priority: 0,
              leaseToken: 'lease-token-abc',
              visibilityTimeoutSeconds: 30,
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const res = await client.workers.claim({
      workerId: 'worker-1',
      queues: ['emails'],
      limit: 1,
      waitSeconds: 20,
    });

    assert.strictEqual(res.jobs.length, 1);
    assert.strictEqual(res.jobs[0].leaseToken, 'lease-token-abc');
    assert.strictEqual(capturedBody.workerId, 'worker-1');
    assert.strictEqual(capturedBody.waitSeconds, 20);
  });

  it('performs heartbeat with POST .../worker/heartbeat', async () => {
    let capturedBody: any;

    const mockFetch = (async (_url: string, init?: RequestInit) => {
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({ ok: true, expiresAt: new Date(Date.now() + 30000).toISOString() }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const res = await client.workers.heartbeat({ leaseToken: 'lease-token-abc' });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(capturedBody.leaseToken, 'lease-token-abc');
  });

  it('performs complete with POST .../worker/complete', async () => {
    let capturedBody: any;

    const mockFetch = (async (_url: string, init?: RequestInit) => {
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({ id: 'job-1', status: 'succeeded' }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const res = await client.workers.complete({ jobId: 'job-1', leaseToken: 'lease-token-abc' });
    assert.strictEqual(res.status, 'succeeded');
    assert.strictEqual(capturedBody.jobId, 'job-1');
    assert.strictEqual(capturedBody.leaseToken, 'lease-token-abc');
  });

  it('performs fail with POST .../worker/fail', async () => {
    let capturedBody: any;

    const mockFetch = (async (_url: string, init?: RequestInit) => {
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({ id: 'job-1', status: 'retrying' }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const res = await client.workers.fail({
      jobId: 'job-1',
      leaseToken: 'lease-token-abc',
      errorCode: 'JOBORC-CUSTOM-ERROR',
      errorMessage: 'Network timeout',
      retryable: true,
    });

    assert.strictEqual(res.status, 'retrying');
    assert.strictEqual(capturedBody.errorCode, 'JOBORC-CUSTOM-ERROR');
    assert.strictEqual(capturedBody.retryable, true);
  });
});
