import { describe, it } from 'node:test';
import assert from 'node:assert';
import { createJobOrc } from '../../client.js';
import { JobOrcWorkerError } from '../../errors/worker-error.js';

describe('WorkerManager Integration Runtime (P7-10 / P7-09)', () => {
  const projectId = '018f3a74-9f88-7f91-88f1-5f0c5a2c4e11';
  const apiKey = 'jw_test_worker_key';

  it('claims job, dispatches to handler, and auto-completes on handler resolve', async () => {
    let claimed = false;
    let completed = false;
    let handlerExecuted = false;

    const mockFetch = (async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;

      if (path.endsWith('/worker/claim')) {
        if (!claimed) {
          claimed = true;
          return new Response(
            JSON.stringify({
              jobs: [
                {
                  id: 'job-wm-1',
                  queue: 'emails',
                  jobType: 'email.welcome',
                  attemptNumber: 1,
                  payload: { email: 'test@example.com' },
                  priority: 0,
                  leaseToken: 'lease-wm-1',
                  visibilityTimeoutSeconds: 30,
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          );
        }
        // Subsequent claim polls return empty
        return new Response(JSON.stringify({ jobs: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      if (path.endsWith('/worker/complete')) {
        const body = JSON.parse(init?.body as string);
        if (body.jobId === 'job-wm-1' && body.leaseToken === 'lease-wm-1') {
          completed = true;
        }
        return new Response(JSON.stringify({ id: 'job-wm-1', status: 'succeeded' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      return new Response('{}', { status: 200 });
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const worker = client.worker({
      concurrency: 1,
      waitSeconds: 0,
      handlers: {
        'email.welcome': async (payload: any, ctx) => {
          assert.strictEqual(payload.email, 'test@example.com');
          assert.strictEqual(ctx.jobId, 'job-wm-1');
          handlerExecuted = true;
        },
      },
    });

    await worker.start();
    assert.strictEqual(worker.running, true);

    // Wait for handler execution and completion
    for (let i = 0; i < 20; i++) {
      if (completed) break;
      await new Promise((r) => setTimeout(r, 20));
    }

    await worker.stop({ drainTimeoutMs: 1000 });
    assert.strictEqual(worker.running, false);

    assert.ok(handlerExecuted, 'Handler should have executed');
    assert.ok(completed, 'Job should have completed via /worker/complete');
  });

  it('fails job with retryable=false when handler throws JobOrcWorkerError non-retryable', async () => {
    let claimed = false;
    let failedWithRetryable: boolean | undefined;
    let failedErrorCode = '';

    const mockFetch = (async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;

      if (path.endsWith('/worker/claim')) {
        if (!claimed) {
          claimed = true;
          return new Response(
            JSON.stringify({
              jobs: [
                {
                  id: 'job-wm-2',
                  queue: 'billing',
                  jobType: 'billing.charge',
                  attemptNumber: 1,
                  payload: { orderId: '42' },
                  priority: 0,
                  leaseToken: 'lease-wm-2',
                  visibilityTimeoutSeconds: 30,
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ jobs: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      if (path.endsWith('/worker/fail')) {
        const body = JSON.parse(init?.body as string);
        failedWithRetryable = body.retryable;
        failedErrorCode = body.errorCode;
        return new Response(JSON.stringify({ id: 'job-wm-2', status: 'failed' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      return new Response('{}', { status: 200 });
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const worker = client.worker({
      concurrency: 1,
      waitSeconds: 0,
      handlers: {
        'billing.charge': async () => {
          throw new JobOrcWorkerError('CARD_STOLEN', 'Card is reported stolen', { retryable: false });
        },
      },
    });

    await worker.start();

    for (let i = 0; i < 20; i++) {
      if (failedWithRetryable !== undefined) break;
      await new Promise((r) => setTimeout(r, 20));
    }

    await worker.stop({ drainTimeoutMs: 1000 });

    assert.strictEqual(failedWithRetryable, false);
    assert.strictEqual(failedErrorCode, 'CARD_STOLEN');
  });

  it('fails job with unknown jobType when no handler is registered', async () => {
    let claimed = false;
    let failedErrorCode = '';

    const mockFetch = (async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;

      if (path.endsWith('/worker/claim')) {
        if (!claimed) {
          claimed = true;
          return new Response(
            JSON.stringify({
              jobs: [
                {
                  id: 'job-wm-3',
                  queue: 'default',
                  jobType: 'unregistered.type',
                  attemptNumber: 1,
                  payload: {},
                  priority: 0,
                  leaseToken: 'lease-wm-3',
                  visibilityTimeoutSeconds: 30,
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ jobs: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      if (path.endsWith('/worker/fail')) {
        const body = JSON.parse(init?.body as string);
        failedErrorCode = body.errorCode;
        return new Response(JSON.stringify({ id: 'job-wm-3', status: 'failed' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      return new Response('{}', { status: 200 });
    }) as any;

    const client = createJobOrc({
      apiKey,
      projectId,
      baseUrl: 'http://localhost:8787',
      fetch: mockFetch,
    });

    const worker = client.worker({
      concurrency: 1,
      waitSeconds: 0,
      handlers: {
        'some.other.type': async () => { },
      },
    });

    await worker.start();

    for (let i = 0; i < 20; i++) {
      if (failedErrorCode.length > 0) break;
      await new Promise((r) => setTimeout(r, 20));
    }

    await worker.stop({ drainTimeoutMs: 1000 });

    assert.strictEqual(failedErrorCode, 'JOBORC-WORKER-UNKNOWN_TYPE');
  });
});
