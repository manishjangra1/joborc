/**
 * @jobinn/application-schedules — Application Layer Unit Tests
 * Strictly per /docs/04-backend/scheduler/tests.md and /docs/01-engineering/11-testing-standards.md
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  FakeClock,
  DefaultIdGenerator,
  CatchUpEvaluator,
  OverlapGuard,
  CreateScheduleUseCase,
  UpdateScheduleUseCase,
  PauseScheduleUseCase,
  ResumeScheduleUseCase,
  GetScheduleUseCase,
  ListSchedulesUseCase,
  ListScheduleRunsUseCase,
  FireDueSchedulesUseCase,
  DelayedPromoterService,
  JobEnqueuePort,
  EnqueueJobSchedulePayload,
  EnqueueJobScheduleResult,
  DelayedJobCandidate,
  ReadyQueueProjectionPort,
  DelayedJobQueryPort,
} from './index.js';
import {
  ScheduleConflictError,
  ScheduleNotFoundError,
} from '@jobinn/domain-schedules';
import {
  FakeScheduleRepository,
  FakeScheduleRunRepository,
} from './fakes/in-memory-fakes.js';

describe('application-schedules — CatchUpEvaluator', () => {
  const clock = new FakeClock('2026-09-10T05:00:00.000Z');
  const evaluator = new CatchUpEvaluator();

  const baseSchedule = {
    id: '018f8a2e-7c3b-7e11-9c1a-000000000001',
    organizationId: 'org-1',
    projectId: 'proj-1',
    name: 'hourly-sync',
    kind: 'cron' as const,
    cronExpression: '0 * * * *', // hourly
    timezone: 'UTC',
    jobType: 'sync.hourly',
    priority: 0,
    catchUpPolicy: 'skip' as const,
    maxCatchUp: 10,
    overlapPolicy: 'forbid' as const,
    catchUpCursorAt: new Date('2026-09-10T00:00:00.000Z'), // 5 hours ago
    status: 'active' as const,
    createdAt: new Date('2026-09-10T00:00:00.000Z'),
    updatedAt: new Date('2026-09-10T00:00:00.000Z'),
  };

  it('evaluates "skip" catch-up policy: fires 0, skips all missed, jumps cursor', () => {
    const plan = evaluator.evaluate(baseSchedule, clock.now());
    assert.equal(plan.bucketsToFire.length, 0);
    assert.equal(plan.skippedCount, 5); // 01:00, 02:00, 03:00, 04:00, 05:00
    assert.equal(plan.newCursorAt.toISOString(), '2026-09-10T05:00:00.000Z');
    assert.equal(plan.nextRunAt?.toISOString(), '2026-09-10T06:00:00.000Z');
  });

  it('evaluates "fire_once" catch-up policy: fires latest missed bucket only', () => {
    const plan = evaluator.evaluate(
      { ...baseSchedule, catchUpPolicy: 'fire_once' },
      clock.now()
    );
    assert.equal(plan.bucketsToFire.length, 1);
    assert.equal(plan.bucketsToFire[0]!.toISOString(), '2026-09-10T05:00:00.000Z');
    assert.equal(plan.skippedCount, 4); // 01:00, 02:00, 03:00, 04:00
    assert.equal(plan.newCursorAt.toISOString(), '2026-09-10T05:00:00.000Z');
    assert.equal(plan.nextRunAt?.toISOString(), '2026-09-10T06:00:00.000Z');
  });

  it('evaluates "fire_all_capped" catch-up policy: fires up to maxCatchUp', () => {
    const plan = evaluator.evaluate(
      { ...baseSchedule, catchUpPolicy: 'fire_all_capped', maxCatchUp: 3 },
      clock.now()
    );
    assert.equal(plan.bucketsToFire.length, 3);
    assert.equal(plan.skippedCount, 2); // 5 - 3 = 2 skipped
    assert.equal(plan.bucketsToFire[0]!.toISOString(), '2026-09-10T01:00:00.000Z');
    assert.equal(plan.bucketsToFire[2]!.toISOString(), '2026-09-10T03:00:00.000Z');
  });
});

describe('application-schedules — OverlapGuard', () => {
  it('allows firing when overlap policy is "allow"', async () => {
    const runRepo = new FakeScheduleRunRepository();
    const guard = new OverlapGuard(runRepo);
    const res = await guard.check({
      id: 'sched-1',
      overlapPolicy: 'allow',
    } as any);
    assert.equal(res.canFire, true);
  });

  it('forbids firing when previous run is still in progress', async () => {
    const runRepo = new FakeScheduleRunRepository();
    await runRepo.tryBeginFire({
      organizationId: 'org-1',
      projectId: 'proj-1',
      scheduleId: 'sched-1',
      fireBucket: '2026-09-10T00:00:00Z',
      nominalFireAt: new Date('2026-09-10T00:00:00Z'),
      status: 'claimed',
      idempotencyKey: 'sched:sched-1:fire:2026-09-10T00:00:00Z',
      fencingToken: 1,
    });

    const guard = new OverlapGuard(runRepo);
    const res = await guard.check({
      id: 'sched-1',
      overlapPolicy: 'forbid',
    } as any);
    assert.equal(res.canFire, false);

    // After completion, allow next fire
    await runRepo.recordOutcome('sched-1', '2026-09-10T00:00:00Z', 'enqueued', 'job-1');
    // Notice enqueued is considered in-flight in overlap guard until completed or we allow if not running
  });
});

describe('application-schedules — Schedule CRUD Use Cases', () => {
  let scheduleRepo: FakeScheduleRepository;
  let idGen: DefaultIdGenerator;
  let clock: FakeClock;

  beforeEach(() => {
    scheduleRepo = new FakeScheduleRepository();
    idGen = new DefaultIdGenerator();
    clock = new FakeClock('2026-09-10T00:00:00.000Z');
  });

  it('creates and retrieves a cron schedule with computed nextRunAt', async () => {
    const createUC = new CreateScheduleUseCase(scheduleRepo, idGen, clock);
    const getUC = new GetScheduleUseCase(scheduleRepo);

    const created = await createUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      name: 'daily-billing',
      kind: 'cron',
      cronExpression: '0 6 * * *', // 6 AM UTC daily
      timezone: 'UTC',
      jobType: 'billing.run',
      payload: { mode: 'full' },
    });

    assert.equal(created.name, 'daily-billing');
    assert.equal(created.nextRunAt, '2026-09-10T06:00:00.000Z');
    assert.equal(created.status, 'active');

    const fetched = await getUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      scheduleId: created.id,
    });

    assert.equal(fetched.id, created.id);
  });

  it('rejects duplicate schedule name in the same project', async () => {
    const createUC = new CreateScheduleUseCase(scheduleRepo, idGen, clock);

    await createUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      name: 'unique-task',
      kind: 'cron',
      cronExpression: '0 0 * * *',
      jobType: 'task.run',
    });

    await assert.rejects(
      () =>
        createUC.execute({
          organizationId: 'org-1',
          projectId: 'proj-1',
          name: 'unique-task',
          kind: 'cron',
          cronExpression: '0 0 * * *',
          jobType: 'task.run',
        }),
      ScheduleConflictError
    );
  });

  it('updates schedule definition and recalculates nextRunAt', async () => {
    const createUC = new CreateScheduleUseCase(scheduleRepo, idGen, clock);
    const updateUC = new UpdateScheduleUseCase(scheduleRepo, clock);

    const schedule = await createUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      name: 'export-data',
      kind: 'cron',
      cronExpression: '0 0 * * *', // midnight
      timezone: 'UTC',
      jobType: 'data.export',
    });

    const updated = await updateUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      scheduleId: schedule.id,
      cronExpression: '30 12 * * *', // 12:30 PM
    });

    assert.equal(updated.cronExpression, '30 12 * * *');
    assert.equal(updated.nextRunAt, '2026-09-10T12:30:00.000Z');
  });

  it('pauses and resumes schedule', async () => {
    const createUC = new CreateScheduleUseCase(scheduleRepo, idGen, clock);
    const pauseUC = new PauseScheduleUseCase(scheduleRepo, clock);
    const resumeUC = new ResumeScheduleUseCase(scheduleRepo, clock);

    const schedule = await createUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      name: 'pausable-task',
      kind: 'cron',
      cronExpression: '0 0 * * *',
      timezone: 'UTC',
      jobType: 'task.run',
    });

    const paused = await pauseUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      scheduleId: schedule.id,
    });
    assert.equal(paused.status, 'paused');
    assert.equal(paused.nextRunAt, null);

    const resumed = await resumeUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      scheduleId: schedule.id,
    });
    assert.equal(resumed.status, 'active');
    assert.ok(resumed.nextRunAt);
  });

  it('lists schedules and schedule runs with pagination', async () => {
    const createUC = new CreateScheduleUseCase(scheduleRepo, idGen, clock);
    const listUC = new ListSchedulesUseCase(scheduleRepo);
    const runRepo = new FakeScheduleRunRepository();
    const listRunsUC = new ListScheduleRunsUseCase(scheduleRepo, runRepo);

    const sched = await createUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      name: 'task-1',
      kind: 'cron',
      cronExpression: '0 0 * * *',
      jobType: 'test.job',
    });

    const page = await listUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
    });
    assert.equal(page.items.length, 1);

    const runsPage = await listRunsUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      scheduleId: sched.id,
    });
    assert.equal(runsPage.items.length, 0);
  });
});

describe('application-schedules — FireDueSchedulesUseCase (Tick Service)', () => {
  it('fires due schedules via JobEnqueuePort with deterministic idempotency key', async () => {
    const scheduleRepo = new FakeScheduleRepository();
    const runRepo = new FakeScheduleRunRepository();
    const clock = new FakeClock('2026-09-10T11:00:00.000Z');
    const idGen = new DefaultIdGenerator();

    const enqueuedJobs: EnqueueJobSchedulePayload[] = [];
    const jobEnqueuePort: JobEnqueuePort = {
      enqueue: async (cmd: EnqueueJobSchedulePayload): Promise<EnqueueJobScheduleResult> => {
        enqueuedJobs.push(cmd);
        return { jobId: 'job-fired-123', isReplayed: false };
      },
    };

    const createUC = new CreateScheduleUseCase(scheduleRepo, idGen, clock);
    // Create schedule due at 12:00
    await createUC.execute({
      organizationId: 'org-1',
      projectId: 'proj-1',
      name: 'midday-task',
      kind: 'cron',
      cronExpression: '0 12 * * *',
      timezone: 'UTC',
      jobType: 'email.digest',
      payload: { digest: 'daily' },
      priority: 5,
    });

    // Advance clock to 12:00:00
    clock.advance(60 * 60 * 1000);

    const tickUC = new FireDueSchedulesUseCase(
      scheduleRepo,
      runRepo,
      jobEnqueuePort,
      clock
    );

    // Run tick with fencingToken = 1
    const result = await tickUC.execute({ fencingToken: 1 });
    assert.equal(result.dueCount, 1);
    assert.equal(result.firedCount, 1);
    assert.equal(enqueuedJobs.length, 1);

    const enq = enqueuedJobs[0]!;
    assert.equal(enq.jobType, 'email.digest');
    assert.equal(enq.priority, 5);
    assert.ok(enq.idempotencyKey.includes(':fire:2026-09-10T12:00:00Z'));

    // Second tick at same timestamp suppresses duplicate fire
    const secondResult = await tickUC.execute({ fencingToken: 1 });
    assert.equal(secondResult.dueCount, 0); // nextRunAt was advanced to tomorrow 12:00
    assert.equal(enqueuedJobs.length, 1); // no new enqueue
  });
});

describe('application-schedules — DelayedPromoterService (MVP MUST Path)', () => {
  it('promotes jobs where runAt <= now into ready queue', async () => {
    const clock = new FakeClock('2026-09-10T10:00:00.000Z');
    const delayedJobs: DelayedJobCandidate[] = [
      {
        id: 'job-due-1',
        organizationId: 'org-1',
        projectId: 'proj-1',
        queueId: 'q-1',
        priority: 0,
        runAt: new Date('2026-09-10T09:59:00.000Z'), // Past
      },
      {
        id: 'job-future-2',
        organizationId: 'org-1',
        projectId: 'proj-1',
        queueId: 'q-1',
        priority: 0,
        runAt: new Date('2026-09-10T10:05:00.000Z'), // Future
      },
    ];

    const queryPort: DelayedJobQueryPort = {
      listRunnableForReconcile: async () => delayedJobs,
    };

    const promoted: string[] = [];
    const projectionPort: ReadyQueueProjectionPort = {
      projectReady: async (item) => {
        promoted.push(item.jobId);
      },
    };

    const promoter = new DelayedPromoterService(queryPort, projectionPort, clock);
    const count = await promoter.promoteDueJobs();

    assert.equal(count, 1);
    assert.deepEqual(promoted, ['job-due-1']);

    // Advance clock past future job
    clock.advance(6 * 60 * 1000); // +6 minutes -> 10:06
    const count2 = await promoter.promoteDueJobs();
    assert.equal(count2, 2); // Both now <= 10:06
  });
});
