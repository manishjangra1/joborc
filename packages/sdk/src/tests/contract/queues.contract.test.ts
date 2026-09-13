import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createJobOrc } from '../../client.js';

describe('Queues Resource Contract (P7-02 / P7-03 / P4-QS-API)', () => {
  const projectId = '018f3a74-9f88-7f91-88f1-5f0c5a2c4e11';
  const apiKey = 'jk_test_mock_key';

  it('performs create queue with POST /v1/projects/{projectId}/queues', async () => {
    let capturedBody: any;
    let capturedUrl = '';

    const mockFetch = (async (url: string, init?: RequestInit) => {
      capturedUrl = url;
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({
          id: 'q-1',
          projectId,
          name: 'high-priority',
          concurrencyLimit: 50,
          visibilityTimeoutSeconds: 120,
          defaultPriority: 10,
          isPaused: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }),
        { status: 201, headers: { 'content-type': 'application/json' } }
      );
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const queue = await client.queues.create({
      name: 'high-priority',
      concurrencyLimit: 50,
      visibilityTimeoutSeconds: 120,
    });

    assert.strictEqual(queue.name, 'high-priority');
    assert.strictEqual(queue.concurrencyLimit, 50);
    assert.strictEqual(capturedBody.name, 'high-priority');
    assert.strictEqual(capturedUrl, `http://localhost:8787/v1/projects/${projectId}/queues`);
  });

  it('performs update queue with PATCH /v1/projects/{projectId}/queues/{queueName}', async () => {
    let capturedMethod = '';
    let capturedBody: any;

    const mockFetch = (async (_url: string, init?: RequestInit) => {
      capturedMethod = init?.method ?? 'GET';
      capturedBody = init?.body ? JSON.parse(init.body as string) : undefined;
      return new Response(
        JSON.stringify({
          id: 'q-1',
          projectId,
          name: 'high-priority',
          isPaused: true,
          concurrencyLimit: 50,
          visibilityTimeoutSeconds: 120,
          defaultPriority: 10,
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

    const queue = await client.queues.update('high-priority', { isPaused: true });
    assert.strictEqual(queue.isPaused, true);
    assert.strictEqual(capturedMethod, 'PATCH');
    assert.strictEqual(capturedBody.isPaused, true);
  });
});
