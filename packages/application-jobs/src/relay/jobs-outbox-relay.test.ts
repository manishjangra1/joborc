import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JobsOutboxRelay } from './jobs-outbox-relay.js';
import { JOB_EVENT_TYPES } from '@joborc/contracts-jobs';
import type { QueuePort } from '../ports/queue-port.js';

describe('JobsOutboxRelay — notification fan-out', () => {
  it('projects JOB_ENQUEUED and fans out all event types before markPublished', async () => {
    const published: string[] = [];
    const fanOutEvents: string[] = [];
    const projected: string[] = [];

    const store = {
      messages: [
        {
          id: 'evt_enq',
          organizationId: 'org_1',
          projectId: 'proj_1',
          eventType: JOB_EVENT_TYPES.JOB_ENQUEUED,
          payload: {
            jobId: 'job_1',
            queueId: 'q_1',
            priority: 0,
            runAt: '2026-09-12T12:00:00.000Z',
          },
          occurredAt: new Date('2026-09-12T12:00:00Z'),
        },
        {
          id: 'evt_fail',
          organizationId: 'org_1',
          projectId: 'proj_1',
          eventType: JOB_EVENT_TYPES.JOB_FAILED,
          payload: { jobId: 'job_1' },
          occurredAt: new Date('2026-09-12T12:01:00Z'),
        },
      ],
      async listUnpublished(limit: number) {
        return this.messages.filter((m) => !published.includes(m.id)).slice(0, limit);
      },
      async markPublished(id: string) {
        published.push(id);
      },
    };

    const queuePort = {
      projectReady: async (cmd: { jobId: string }) => {
        projected.push(cmd.jobId);
      },
    } as unknown as QueuePort;

    const relay = new JobsOutboxRelay(store, queuePort, async (event) => {
      fanOutEvents.push(event.eventType);
    });

    const n = await relay.tick(10);
    assert.equal(n, 2);
    assert.deepEqual(projected, ['job_1']);
    assert.deepEqual(fanOutEvents, [
      JOB_EVENT_TYPES.JOB_ENQUEUED,
      JOB_EVENT_TYPES.JOB_FAILED,
    ]);
    assert.deepEqual(published, ['evt_enq', 'evt_fail']);
  });

  it('does not markPublished when fan-out throws', async () => {
    const published: string[] = [];
    const store = {
      async listUnpublished() {
        return [
          {
            id: 'evt_1',
            organizationId: 'org_1',
            projectId: null,
            eventType: JOB_EVENT_TYPES.JOB_FAILED,
            payload: {},
          },
        ];
      },
      async markPublished(id: string) {
        published.push(id);
      },
    };
    const queuePort = { projectReady: async () => {} } as unknown as QueuePort;
    const relay = new JobsOutboxRelay(store, queuePort, async () => {
      throw new Error('ingress down');
    });

    await assert.rejects(() => relay.tick(10));
    assert.deepEqual(published, []);
  });
});
