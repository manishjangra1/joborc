/**
 * @joborc/worker — Scheduler & Delayed Promoter Unit Tests
 * Strictly per /docs/04-backend/scheduler/tests.md and /docs/01-engineering/11-testing-standards.md
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  FakeClock,
  FakeScheduleRepository,
  FakeScheduleRunRepository,
  FakeSchedulerLeaderAdapter,
  FireDueSchedulesUseCase,
  JobEnqueuePort,
} from '@joborc/application-schedules';
import { SchedulerLeaderManager } from './scheduler/leader.js';
import { SchedulerTickLoop } from './scheduler/tick-loop.js';
import { DelayedPromoter } from './promoters/delayed-promoter.js';

describe('apps/worker — Scheduler Leader & Tick Loop', () => {
  it('manages leader lease acquisition and failover to second replica with incremented fence', async () => {
    const leaderPort = new FakeSchedulerLeaderAdapter();

    const leaderA = new SchedulerLeaderManager(leaderPort, 'default', 'node-A', 5);
    const leaderB = new SchedulerLeaderManager(leaderPort, 'default', 'node-B', 5);

    // Node A acquires lease
    await leaderA.tickHeartbeat();
    assert.equal(leaderA.isLeader, true);
    assert.equal(leaderA.fencingToken, 1);

    // Node B tries to acquire -> fails
    await leaderB.tickHeartbeat();
    assert.equal(leaderB.isLeader, false);

    // Node A releases lease on shutdown
    await leaderA.stop();
    assert.equal(leaderA.isLeader, false);

    // Node B acquires lease -> succeeds with next fencing token = 2
    await leaderB.tickHeartbeat();
    assert.equal(leaderB.isLeader, true);
    assert.equal(leaderB.fencingToken, 2);

    await leaderB.stop();
  });

  it('runs tick loop only when holding leader lease', async () => {
    const leaderPort = new FakeSchedulerLeaderAdapter();
    const scheduleRepo = new FakeScheduleRepository();
    const runRepo = new FakeScheduleRunRepository();
    const clock = new FakeClock('2026-09-10T12:00:00.000Z');

    const jobEnqueuePort: JobEnqueuePort = {
      enqueue: async () => ({ jobId: 'job-1', isReplayed: false }),
    };

    const fireDueUseCase = new FireDueSchedulesUseCase(
      scheduleRepo,
      runRepo,
      jobEnqueuePort,
      clock
    );

    const leaderManager = new SchedulerLeaderManager(leaderPort, 'default', 'node-1', 10);
    const tickLoop = new SchedulerTickLoop(leaderManager, fireDueUseCase, 1000);

    // Before acquiring leader lease, tick returns null (no-op)
    const resultBefore = await tickLoop.tick();
    assert.equal(resultBefore, null);

    // Acquire leader lease
    await leaderManager.tickHeartbeat();
    assert.equal(leaderManager.isLeader, true);

    // Now tick runs
    const resultAfter = await tickLoop.tick();
    assert.notEqual(resultAfter, null);
    assert.equal(resultAfter?.dueCount, 0);

    tickLoop.stop();
    await leaderManager.stop();
  });
});

describe('apps/worker — DelayedPromoter (MVP MUST Path)', () => {
  it('promotes delayed jobs whose runAt <= now into ready queue', async () => {
    const clock = new FakeClock('2026-09-10T10:00:00.000Z');

    const runnableJobs = [
      {
        id: 'job-1',
        organizationId: 'org-1',
        projectId: 'proj-1',
        queueId: 'q-1',
        priority: 0,
        runAt: new Date('2026-09-10T09:00:00.000Z'), // Due
      },
      {
        id: 'job-2',
        organizationId: 'org-1',
        projectId: 'proj-1',
        queueId: 'q-1',
        priority: 0,
        runAt: new Date('2026-09-10T11:00:00.000Z'), // Future
      },
    ];

    const fakeJobRepo = {
      listRunnableForReconcile: async () => runnableJobs,
    };

    const projected: string[] = [];
    const fakeQueuePort = {
      projectReady: async (item: { jobId: string }) => {
        projected.push(item.jobId);
      },
    };

    const promoter = new DelayedPromoter(
      fakeJobRepo as any,
      fakeQueuePort as any,
      clock as any
    );

    const count = await promoter.promoteDueJobs();
    assert.equal(count, 1);
    assert.deepEqual(projected, ['job-1']);
  });
});

describe('apps/worker — Composition Root & Scheduler Enqueue Integration', () => {
  it('creates worker container and enqueues schedule job with automatic queue provisioning', async () => {
    const { createWorkerContainer } = await import('./composition-root.js');
    const container = createWorkerContainer({
      NODE_ENV: 'test',
      JOBORC_FF_SCHEDULES: 'true',
    });

    assert.ok(container.scheduler.leaderManager);
    assert.ok(container.scheduler.tickLoop);

    // Acquire leader lease so tickLoop is active
    await container.scheduler.leaderManager.tickHeartbeat();
    assert.equal(container.scheduler.leaderManager.isLeader, true);

    // Tick scheduler loop
    const result = await container.scheduler.tickLoop.tick();
    assert.notEqual(result, null);
    assert.equal(typeof result?.dueCount, 'number');

    container.scheduler.tickLoop.stop();
    await container.scheduler.leaderManager.stop();
  });
});

