import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  EnqueueJobUseCase,
  CancelJobUseCase,
  ReplayJobUseCase,
  CompleteJobUseCase,
  FailJobUseCase,
  ExtendLeaseUseCase,
  CreateQueueUseCase,
  UpdateQueueUseCase,
  GetJobQuery,
  ListJobsQuery,
  GetQueueQuery,
  ListQueuesQuery,
  ListDeadLettersQuery,
  ClockPort,
  IdGeneratorPort,
} from './index.js';
import {
  FakeJobRepository,
  FakeQueueRepository,
  FakeIdempotencyRepository,
  FakeAttemptRepository,
  FakeDeadLetterRepository,
  FakeUnitOfWorkFactory,
  FakeQueuePort,
} from './fakes/in-memory-fakes.js';
import {
  IdempotencyConflictError,
  JobStateConflictError,
  LeaseFenceConflictError,
} from '@joborc/domain-jobs';

class FixedClock implements ClockPort {
  public currentTime: Date;
  constructor(initial = new Date('2026-09-10T00:00:00.000Z')) {
    this.currentTime = initial;
  }
  now(): Date {
    return this.currentTime;
  }
  advance(ms: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + ms);
  }
}

class SequentialIdGenerator implements IdGeneratorPort {
  private counter = 0;
  constructor(private prefix = '018f8a2e-7c3b-7e11-9c1a-') { }
  generate(): string {
    this.counter++;
    const pad = this.counter.toString().padStart(12, '0');
    return `${this.prefix}${pad}`;
  }
}

describe('application-jobs — Application Use Cases Tests', () => {
  let jobRepo: FakeJobRepository;
  let queueRepo: FakeQueueRepository;
  let idempotencyRepo: FakeIdempotencyRepository;
  let attemptRepo: FakeAttemptRepository;
  let deadLetterRepo: FakeDeadLetterRepository;
  let uowFactory: FakeUnitOfWorkFactory;
  let queuePort: FakeQueuePort;
  let clock: FixedClock;
  let idGen: SequentialIdGenerator;

  let enqueueJob: EnqueueJobUseCase;
  let cancelJob: CancelJobUseCase;
  let replayJob: ReplayJobUseCase;
  let completeJob: CompleteJobUseCase;
  let failJob: FailJobUseCase;
  let extendLease: ExtendLeaseUseCase;
  let createQueue: CreateQueueUseCase;
  let updateQueue: UpdateQueueUseCase;
  let getJob: GetJobQuery;
  let listJobs: ListJobsQuery;
  let getQueue: GetQueueQuery;
  let listQueues: ListQueuesQuery;
  let listDeadLetters: ListDeadLettersQuery;

  const tenant = {
    organizationId: '018f8a2e-7c3b-7e11-9c1a-org11111111',
    projectId: '018f8a2e-7c3b-7e11-9c1a-proj1111111',
  };

  beforeEach(() => {
    jobRepo = new FakeJobRepository();
    queueRepo = new FakeQueueRepository();
    idempotencyRepo = new FakeIdempotencyRepository();
    attemptRepo = new FakeAttemptRepository();
    deadLetterRepo = new FakeDeadLetterRepository();
    uowFactory = new FakeUnitOfWorkFactory();
    queuePort = new FakeQueuePort();
    clock = new FixedClock();
    idGen = new SequentialIdGenerator();

    enqueueJob = new EnqueueJobUseCase(
      jobRepo,
      queueRepo,
      idempotencyRepo,
      uowFactory,
      idGen,
      clock
    );

    cancelJob = new CancelJobUseCase(
      jobRepo,
      queueRepo,
      queuePort,
      uowFactory,
      idGen,
      clock
    );

    replayJob = new ReplayJobUseCase(
      jobRepo,
      queueRepo,
      deadLetterRepo,
      uowFactory,
      idGen,
      clock
    );

    completeJob = new CompleteJobUseCase(
      jobRepo,
      queueRepo,
      attemptRepo,
      queuePort,
      uowFactory,
      idGen,
      clock
    );

    failJob = new FailJobUseCase(
      jobRepo,
      queueRepo,
      attemptRepo,
      deadLetterRepo,
      queuePort,
      uowFactory,
      idGen,
      clock
    );

    extendLease = new ExtendLeaseUseCase(queuePort);
    createQueue = new CreateQueueUseCase(queueRepo, uowFactory, idGen, clock);
    updateQueue = new UpdateQueueUseCase(queueRepo, uowFactory, idGen, clock);
    getJob = new GetJobQuery(jobRepo, queueRepo);
    listJobs = new ListJobsQuery(jobRepo, queueRepo);
    getQueue = new GetQueueQuery(queueRepo);
    listQueues = new ListQueuesQuery(queueRepo);
    listDeadLetters = new ListDeadLettersQuery(deadLetterRepo, jobRepo);
  });

  it('A1 & A4: Enqueue creates job and auto-provisions default queue with outbox event', async () => {
    const res = await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'email.send',
      payload: { to: 'alice@example.com' },
      idempotencyKey: 'idem-key-1',
    });

    assert.equal(res.isReplayed, false);
    assert.equal(res.job.jobType, 'email.send');
    assert.equal(res.job.queue, 'default');
    assert.equal(res.job.status, 'queued');

    // Verify row in repository
    const stored = await jobRepo.get(tenant, res.job.id);
    assert.ok(stored);
    assert.equal(stored.jobType, 'email.send');

    // Verify outbox message emitted
    const outbox = uowFactory.globalOutbox.messages;
    assert.equal(outbox.length, 1);
    assert.equal(outbox[0]?.type, 'joborc.jobs.job.enqueued.v1');
    assert.equal(outbox[0]?.subject, res.job.id);
  });

  it('A2: Idempotent replay with same key and body returns same job ID and isReplayed = true', async () => {
    const first = await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'email.send',
      payload: { to: 'alice@example.com' },
      idempotencyKey: 'idem-key-dup',
    });

    const second = await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'email.send',
      payload: { to: 'alice@example.com' },
      idempotencyKey: 'idem-key-dup',
    });

    assert.equal(first.isReplayed, false);
    assert.equal(second.isReplayed, true);
    assert.equal(first.job.id, second.job.id);

    // No duplicate outbox message for replay
    assert.equal(uowFactory.globalOutbox.messages.length, 1);
  });

  it('A3: Idempotent mismatch with same key but different body throws IdempotencyConflictError (409)', async () => {
    await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'email.send',
      payload: { to: 'alice@example.com' },
      idempotencyKey: 'idem-key-conflict',
    });

    await assert.rejects(
      () =>
        enqueueJob.execute({
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          jobType: 'email.send',
          payload: { to: 'bob@example.com' }, // Different body
          idempotencyKey: 'idem-key-conflict',
        }),
      IdempotencyConflictError
    );
  });

  it('A5: Cancel queued job marks cancelled and removes from queue', async () => {
    const enq = await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'invoice.generate',
      payload: { invoiceId: 42 },
      idempotencyKey: 'cancel-test',
    });

    const cancelled = await cancelJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobId: enq.job.id,
    });

    assert.equal(cancelled.status, 'cancelled');

    const stored = await jobRepo.get(tenant, enq.job.id);
    assert.equal(stored?.status, 'cancelled');

    // Cannot cancel again
    await assert.rejects(
      () =>
        cancelJob.execute({
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          jobId: enq.job.id,
        }),
      JobStateConflictError
    );
  });

  it('A6 & A7: Complete job with valid lease token succeeds; invalid lease token throws LeaseFenceConflictError', async () => {
    const enq = await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'sync.data',
      payload: {},
      idempotencyKey: 'complete-test',
    });

    // Project ready to Redis
    await queuePort.projectReady({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      queueId: enq.job.queueId,
      jobId: enq.job.id,
      priority: 0,
      runAt: new Date(enq.job.runAt),
    });

    // Worker leases job
    const [leased] = await queuePort.lease({
      scope: tenant,
      queueId: enq.job.queueId,
      workerId: 'worker-1',
      maxMessages: 1,
      visibilityTimeoutSeconds: 30,
    });
    assert.ok(leased);

    // Update job row to running
    await jobRepo.casUpdate(tenant, enq.job.id, 1, {
      status: 'running',
      lockedByWorkerId: 'worker-1',
    });

    // Stale lease token attempt throws
    await assert.rejects(
      () =>
        completeJob.execute({
          organizationId: tenant.organizationId,
          projectId: tenant.projectId,
          jobId: enq.job.id,
          leaseToken: 'invalid-stale-token',
        }),
      LeaseFenceConflictError
    );

    // Valid lease token completes successfully
    const completed = await completeJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobId: enq.job.id,
      leaseToken: leased.leaseToken,
    });

    assert.equal(completed.status, 'succeeded');
  });

  it('A8: Fail job retryable sets status to retrying and schedules nextRunAt', async () => {
    const enq = await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'web.fetch',
      payload: { url: 'https://example.com' },
      maxAttempts: 3,
      idempotencyKey: 'fail-retry-test',
    });

    await queuePort.projectReady({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      queueId: enq.job.queueId,
      jobId: enq.job.id,
      priority: 0,
      runAt: new Date(enq.job.runAt),
    });

    const [leased] = await queuePort.lease({
      scope: tenant,
      queueId: enq.job.queueId,
      workerId: 'worker-1',
      maxMessages: 1,
      visibilityTimeoutSeconds: 30,
    });

    await jobRepo.casUpdate(tenant, enq.job.id, 1, {
      status: 'running',
      attemptCount: 1,
    });

    const failed = await failJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobId: enq.job.id,
      leaseToken: leased!.leaseToken,
      errorCode: 'JOBORC-JOB-TIMEOUT',
      errorMessage: 'Gateway timed out',
    });

    assert.equal(failed.status, 'retrying');
    assert.equal(failed.lastErrorCode, 'JOBORC-JOB-TIMEOUT');
    assert.ok(new Date(failed.runAt).getTime() > clock.now().getTime());
  });

  it('A9: Fail job when maxAttempts exhausted marks status=failed and inserts dead_letter_jobs', async () => {
    const enq = await enqueueJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobType: 'critical.op',
      payload: {},
      maxAttempts: 1, // Only 1 attempt allowed
      idempotencyKey: 'dlq-test',
    });

    await queuePort.projectReady({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      queueId: enq.job.queueId,
      jobId: enq.job.id,
      priority: 0,
      runAt: new Date(enq.job.runAt),
    });

    const [leased] = await queuePort.lease({
      scope: tenant,
      queueId: enq.job.queueId,
      workerId: 'worker-1',
      maxMessages: 1,
      visibilityTimeoutSeconds: 30,
    });

    await jobRepo.casUpdate(tenant, enq.job.id, 1, {
      status: 'running',
      attemptCount: 1,
    });

    const terminalFailed = await failJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobId: enq.job.id,
      leaseToken: leased!.leaseToken,
      errorCode: 'JOBORC-JOB-HANDLER_FAILED',
      errorMessage: 'Unhandled exception',
    });

    assert.equal(terminalFailed.status, 'failed');

    // Verify DLQ row exists
    const dlq = await deadLetterRepo.getByJobId(tenant, enq.job.id);
    assert.ok(dlq);
    assert.equal(dlq.reasonCode, 'ATTEMPTS_EXHAUSTED');

    // Verify DLQ list query
    const dlqList = await listDeadLetters.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
    });
    assert.equal(dlqList.data.length, 1);
    assert.equal(dlqList.data[0]?.jobId, enq.job.id);

    // Replay job from DLQ (A10)
    const replayed = await replayJob.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      jobId: enq.job.id,
      resetAttempts: true,
    });

    assert.equal(replayed.status, 'queued');
    assert.equal(replayed.attemptCount, 0);

    // DLQ record marked redriven
    const dlqAfterReplay = await listDeadLetters.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
    });
    assert.equal(dlqAfterReplay.data.length, 0); // Active DLQ list excludes redriven
  });

  it('Queue CRUD & pagination queries work seamlessly', async () => {
    const q1 = await createQueue.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      name: 'high-priority',
      concurrencyLimit: 50,
      visibilityTimeoutSeconds: 120,
    });

    assert.equal(q1.name, 'high-priority');
    assert.equal(q1.concurrencyLimit, 50);

    const fetchedQ = await getQueue.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      name: 'high-priority',
    });
    assert.equal(fetchedQ.concurrencyLimit, 50);

    const updatedQ = await updateQueue.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
      name: 'high-priority',
      concurrencyLimit: 100,
      isPaused: true,
    });
    assert.equal(updatedQ.concurrencyLimit, 100);
    assert.equal(updatedQ.isPaused, true);

    const qList = await listQueues.execute({
      organizationId: tenant.organizationId,
      projectId: tenant.projectId,
    });
    assert.ok(qList.data.length >= 1);
  });
});
