import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { ServerResponse } from 'node:http';
import { createApiContainer } from './composition-root.js';
import { orgRealtimeChannel } from '@joborc/application-platform';
import { PLATFORM_EVENT_TYPES } from '@joborc/contracts-platform';

function mockResponse() {
  const chunks: string[] = [];
  let status = 0;
  const res = {
    headersSent: false,
    writeHead(code: number) {
      status = code;
      res.headersSent = true;
    },
    write(chunk: string) {
      chunks.push(String(chunk));
      return true;
    },
    end() {
      res.headersSent = true;
    },
    on() {
      return res;
    },
  };
  return {
    res: res as unknown as ServerResponse,
    chunks,
    status: () => status,
  };
}

describe('realtime SSE', () => {
  it('delivers unnamed message events and signals a replay gap', async () => {
    const container = createApiContainer({
      NODE_ENV: 'test',
      JOBORC_PEPPER_SECRET: 'test-pepper-secret-key-12345678901234567890',
      JOBORC_FF_REALTIME: 'true',
    });
    const signup = await container.router.handleRequest({
      method: 'POST',
      path: '/v1/auth/signup',
      headers: {},
      body: { email: `sse-${Date.now()}@example.com`, password: 'Password123!', name: 'SSE' },
    });
    const body = signup.body as { sessionToken: string; user: { id: string } };
    const org = await container.orgsController.create(
      { name: 'SSE Org', slug: `sse-org-${Date.now()}` },
      { type: 'user', userId: body.user.id, sessionId: body.sessionToken },
    );

    const denied = mockResponse();
    await container.platform.realtimeSseHandler.stream(
      {
        method: 'GET',
        path: '/v1/realtime/events',
        headers: {},
        query: { organizationId: org.id },
      },
      denied.res,
    );
    assert.equal(denied.status(), 401);

    const channel = orgRealtimeChannel(org.id);
    await container.platform.realtimeHub.publish(channel, {
      eventId: 'evt-old',
      eventType: 'joborc.jobs.job.cancelled.v1',
      occurredAt: new Date().toISOString(),
      organizationId: org.id,
      payload: { jobId: 'job-1', status: 'cancelled' },
      schemaVersion: 1,
    });

    const live = mockResponse();
    await container.platform.realtimeSseHandler.stream(
      {
        method: 'GET',
        path: '/v1/realtime/events',
        headers: {
          authorization: `Bearer ${body.sessionToken}`,
          'last-event-id': 'missing-event',
        },
        query: { organizationId: org.id },
      },
      live.res,
    );
    const text = live.chunks.join('');
    assert.match(text, /connected/);
    assert.equal(text.includes('\nevent:'), false);
    assert.match(text, new RegExp(PLATFORM_EVENT_TYPES.REALTIME_GAP));

    await container.platform.realtimeHub.publish(channel, {
      eventId: 'evt-new',
      eventType: 'joborc.queues.queue.paused.v1',
      occurredAt: new Date().toISOString(),
      organizationId: org.id,
      payload: { queueId: 'q1' },
      schemaVersion: 1,
    });
    const after = live.chunks.join('');
    assert.match(after, /evt-new/);
    assert.match(after, /queue.paused/);
  });
});
