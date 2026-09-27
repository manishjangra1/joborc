import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createJobOrc } from '../../client.js';
import { JobOrcValidationError } from '../../errors/types.js';

describe('Jobs Resource Contract (P7-02 / P7-03 / P4-QS-API)', () => {
  const projectId = '018f3a74-9f88-7f91-88f1-5f0c5a2c4e11';
  const apiKey = 'jk_test_mock_key';

  it('performs enqueue with valid POST shape and Idempotency-Key header', async () => {
    let capturedRequest: { url: string; method: string; headers: Headers; body: any } | undefined;

    const mockFetch = (async (url: string, init?: RequestInit) => {
      capturedRequest = {
        url,
        method: init?.method ?? 'GET',
        headers: new Headers(init?.headers),
        body: init?.body ? JSON.parse(init.body as string) : undefined,
      };

      const responseBody = {
        id: '018f3a74-9f88-7f91-88f1-5f0c5a2c4e22',
        projectId,
        queue: 'emails',
        jobType: 'email.send',
        status: 'queued',
        priority: 10,
        runAt: new Date(Date.now() + 5000).toISOString(),
        attemptCount: 0,
        maxAttempts: 3,
        createdAt: new Date().toISOString(),
      };

      return new Response(JSON.stringify(responseBody), {
        status: 201,
        headers: {
          'content-type': 'application/json',
          'idempotency-replayed': 'false',
        },
      });
    }) as typeof globalThis.fetch;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const handle = await client.jobs.enqueue(
      'email.send',
      { to: 'user@example.com', subject: 'Welcome' },
      {
        queue: 'emails',
        priority: 10,
        delaySeconds: 5,
        idempotencyKey: 'idem-key-123',
      }
    );

    assert.strictEqual(handle.id, '018f3a74-9f88-7f91-88f1-5f0c5a2c4e22');
    assert.strictEqual(handle.jobType, 'email.send');
    assert.strictEqual(handle.queue, 'emails');
    assert.strictEqual(handle.status, 'queued');
    assert.strictEqual(handle.idempotencyReplayed, false);

    assert.ok(capturedRequest);
    assert.strictEqual(capturedRequest.method, 'POST');
    assert.strictEqual(capturedRequest.url, `http://localhost:8787/v1/projects/${projectId}/jobs`);
    assert.strictEqual(capturedRequest.headers.get('authorization'), `Bearer ${apiKey}`);
    assert.strictEqual(capturedRequest.headers.get('idempotency-key'), 'idem-key-123');
    assert.strictEqual(capturedRequest.body.jobType, 'email.send');
    assert.strictEqual(capturedRequest.body.payload.to, 'user@example.com');
  });

  it('rejects mutually exclusive runAt and delaySeconds client-side', async () => {
    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: (async () => new Response('{}')) as any,
    });

    await assert.rejects(
      () =>
        client.jobs.enqueue(
          'email.send',
          { to: 'user@example.com' },
          {
            runAt: new Date(),
            delaySeconds: 10,
          }
        ),
      (err) => err instanceof JobOrcValidationError && err.code === 'JOBORC-VALIDATION-MUTUALLY_EXCLUSIVE_DELAY'
    );
  });

  it('performs get(id) with GET /v1/projects/{projectId}/jobs/{id}', async () => {
    let capturedUrl = '';

    const mockFetch = (async (url: string) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({
          id: 'job-123',
          projectId,
          queue: 'default',
          jobType: 'sync.data',
          status: 'succeeded',
          payload: { count: 42 },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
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

    const job = await client.jobs.get('job-123');
    assert.strictEqual(job.id, 'job-123');
    assert.strictEqual((job.payload as any).count, 42);
    assert.strictEqual(capturedUrl, `http://localhost:8787/v1/projects/${projectId}/jobs/job-123`);
  });

  it('performs list() with query parameters', async () => {
    let capturedUrl = '';

    const mockFetch = (async (url: string) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({
          data: [{ id: 'job-1', queue: 'default', jobType: 'test', status: 'queued' }],
          nextCursor: 'cursor-next-456',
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

    const page = await client.jobs.list({
      status: 'queued',
      queue: 'default',
      limit: 25,
      cursor: 'cur-1',
    });

    assert.strictEqual(page.data.length, 1);
    assert.strictEqual(page.nextCursor, 'cursor-next-456');
    assert.ok(capturedUrl.includes('status=queued'));
    assert.ok(capturedUrl.includes('queue=default'));
    assert.ok(capturedUrl.includes('limit=25'));
    assert.ok(capturedUrl.includes('cursor=cur-1'));
  });

  it('performs cancel(id) with POST .../jobs/{id}/cancel', async () => {
    let capturedMethod = '';
    let capturedUrl = '';

    const mockFetch = (async (url: string, init?: RequestInit) => {
      capturedUrl = url;
      capturedMethod = init?.method ?? 'GET';
      return new Response(
        JSON.stringify({ id: 'job-cancel-1', status: 'cancelled' }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const job = await client.jobs.cancel('job-cancel-1');
    assert.strictEqual(job.status, 'cancelled');
    assert.strictEqual(capturedMethod, 'POST');
    assert.strictEqual(capturedUrl, `http://localhost:8787/v1/projects/${projectId}/jobs/job-cancel-1/cancel`);
  });

  it('performs replay(id) with POST .../jobs/{id}/replay', async () => {
    let capturedBody: any;
    let capturedUrl = '';

    const mockFetch = (async (url: string, init?: RequestInit) => {
      capturedUrl = url;
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({ id: 'job-replay-1', status: 'queued' }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const job = await client.jobs.replay('job-replay-1', { resetAttempts: true });
    assert.strictEqual(job.status, 'queued');
    assert.strictEqual(capturedBody.resetAttempts, true);
    assert.strictEqual(capturedUrl, `http://localhost:8787/v1/projects/${projectId}/jobs/job-replay-1/replay`);
  });

  it('uses key-scoped /v1/jobs when projectId is omitted', async () => {
    let capturedUrl = '';

    const mockFetch = (async (url: string) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({
          id: 'job-key-scoped',
          projectId: 'inferred-from-key',
          queue: 'default',
          jobType: 'email.send',
          status: 'queued',
          createdAt: new Date().toISOString(),
        }),
        { status: 201, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof globalThis.fetch;

    const client = createJobOrc({
      apiKey,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    await client.jobs.enqueue('email.send', { to: 'a@b.com' });
    assert.strictEqual(capturedUrl, 'http://localhost:8787/v1/jobs');
  });
});
