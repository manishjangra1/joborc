import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  WorkerIdentity,
  LeaseToken,
  ConcurrencyBudget,
  WorkerLeaseInvalidError,
  WorkerLeaseFenceError,
  WorkerInvalidRequestError,
} from '@joborc/domain-workers';
import {
  FakeJobRepository,
  FakeQueueRepository,
  FakeAttemptRepository,
  FakeDeadLetterRepository,
  FakeUnitOfWorkFactory,
} from '@joborc/application-jobs';
import { InMemoryRedisQueuePort } from '@joborc/infra-jobs-redis';
import {
  ClaimJobsUseCase,
  HeartbeatUseCase,
  CompleteJobWorkerUseCase,
  FailJobWorkerUseCase,
  ReclaimStalledLeasesUseCase,
  HttpDeliverJobUseCase,
  ListWorkersQuery,
  InMemoryWorkerPresenceRepository,
  InMemoryConcurrencyPort,
  FakeHttpDeliveryClient,
  DefaultHttpDeliverySigner,
} from './index.js';

class TestClock {
  private current = new Date('2026-09-10T12:00:00.000Z');
  now(): Date {
    return new Date(this.current.getTime());
  }
  advanceMs(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

class TestIdGenerator {
  private count = 0;
  generate(): string {
    this.count++;
    return `018f0000-0000-7000-8000-${this.count.toString().padStart(12, '0')}`;
  }
}

describe('Worker Runtime — Domain and Application Tests', () => {
  const LEASE_SECRET = 'super-secure-joborc-lease-secret-key-12345';
  const DELIVERY_SECRET = 'delivery-secret-key-67890';
  const ORG_ID = '018f0000-0000-7000-8000-000000000001';
  const PROJECT_ID = '018f0000-0000-7000-8000-000000000002';

  let clock: TestClock;
  let idGen: TestIdGenerator;
  let jobRepo: FakeJobRepository;
  let queueRepo: FakeQueueRepository;
  let attemptRepo: FakeAttemptRepository;
  let deadLetterRepo: FakeDeadLetterRepository;
  let queuePort: InMemoryRedisQueuePort;
  let presenceRepo: InMemoryWorkerPresenceRepository;
  let concurrencyPort: InMemoryConcurrencyPort;
  let uowFactory: FakeUnitOfWorkFactory;

  let claimUseCase: ClaimJobsUseCase;
  let heartbeatUseCase: HeartbeatUseCase;
  let completeUseCase: CompleteJobWorkerUseCase;
  let failUseCase: FailJobWorkerUseCase;
  let reclaimUseCase: ReclaimStalledLeasesUseCase;
  let listWorkersQuery: ListWorkersQuery;
  let httpDeliveryUseCase: HttpDeliverJobUseCase;
  let httpClient: FakeHttpDeliveryClient;

  beforeEach(async () => {
    clock = new TestClock();
    idGen = new TestIdGenerator();
    jobRepo = new FakeJobRepository();
    queueRepo = new FakeQueueRepository();
    attemptRepo = new FakeAttemptRepository();
    deadLetterRepo = new FakeDeadLetterRepository();
    queuePort = new InMemoryRedisQueuePort(clock);
    presenceRepo = new InMemoryWorkerPresenceRepository();
    concurrencyPort = new InMemoryConcurrencyPort();
    uowFactory = new FakeUnitOfWorkFactory();

    claimUseCase = new ClaimJobsUseCase(
      jobRepo,
      queueRepo,
      attemptRepo,
      queuePort,
      concurrencyPort,
      presenceRepo,
      uowFactory,
      idGen,
      clock
    );

    heartbeatUseCase = new HeartbeatUseCase(queuePort, presenceRepo, clock);

    completeUseCase = new CompleteJobWorkerUseCase(
      jobRepo,
      queueRepo,
      attemptRepo,
      queuePort,
      concurrencyPort,
      presenceRepo,
      uowFactory,
      idGen,
      clock
    );

    failUseCase = new FailJobWorkerUseCase(
      jobRepo,
      queueRepo,
      attemptRepo,
      deadLetterRepo,
      queuePort,
      concurrencyPort,
      presenceRepo,
      uowFactory,
      idGen,
      clock
    );

    reclaimUseCase = new ReclaimStalledLeasesUseCase(
      jobRepo,
      queuePort,
      concurrencyPort,
      uowFactory,
      idGen,
      clock
    );

    listWorkersQuery = new ListWorkersQuery(presenceRepo);

    httpClient = new FakeHttpDeliveryClient();
    httpDeliveryUseCase = new HttpDeliverJobUseCase(
      new DefaultHttpDeliverySigner(),
      httpClient,
      completeUseCase,
      failUseCase,
      idGen
    );

    // Seed a default queue
    await queueRepo.insert({
      id: '018f0000-0000-7000-8000-000000000010',
      organizationId: ORG_ID,
      projectId: PROJECT_ID,
      name: 'default',
      concurrencyLimit: 10,
      defaultPriority: 0,
      visibilityTimeoutSeconds: 30,
      rateLimitPerSecond: 100,
      isPaused: false,
      createdAt: clock.now(),
      updatedAt: clock.now(),
    });
  });

  describe('Domain Unit Tests', () => {
    it('validates WorkerIdentity bounds', () => {
      assert.throws(() => new WorkerIdentity(''), WorkerInvalidRequestError);
      assert.throws(() => new WorkerIdentity('a'.repeat(129)), WorkerInvalidRequestError);
      const valid = new WorkerIdentity('worker-host:1234:01J7ABC');
      assert.equal(valid.value, 'worker-host:1234:01J7ABC');
    });

    it('creates, signs, and parses LeaseToken with HMAC verification', () => {
      const token = LeaseToken.create(
        {
          jobId: 'job-123',
          projectId: PROJECT_ID,
          workerId: 'worker-1',
          fence: 1,
          visibilityTimeoutSeconds: 30,
        },
        LEASE_SECRET,
        1000
      );

      const parsed = LeaseToken.parse(token.raw, LEASE_SECRET);
      assert.equal(parsed.claims.jobId, 'job-123');
      assert.equal(parsed.claims.fence, 1);
      assert.equal(parsed.claims.exp, 1030);

      // Tampered token should throw WorkerLeaseInvalidError
      const tampered = token.raw.slice(0, -3) + 'xyz';
      assert.throws(() => LeaseToken.parse(tampered, LEASE_SECRET), WorkerLeaseInvalidError);

      // Wrong secret should throw WorkerLeaseInvalidError
      assert.throws(() => LeaseToken.parse(token.raw, 'wrong-secret'), WorkerLeaseInvalidError);
    });

    it('tracks ConcurrencyBudget slots correctly', () => {
      const budget = new ConcurrencyBudget(2);
      assert.equal(budget.available, 2);
      assert.equal(budget.tryAcquire(2), true);
      assert.equal(budget.available, 0);
      assert.equal(budget.tryAcquire(1), false);

      budget.release(1);
      assert.equal(budget.available, 1);
      assert.equal(budget.tryAcquire(1), true);
    });
  });

  describe('North-Star Claim -> Heartbeat -> Complete Lifecycle', () => {
    async function seedJob(jobId: string, priority = 0) {
      await jobRepo.insert({
        id: jobId,
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        queueId: '018f0000-0000-7000-8000-000000000010',
        jobType: 'email.send',
        status: 'queued',
        priority,
        runAt: clock.now(),
        attemptCount: 0,
        maxAttempts: 3,
        payloadStorage: 'inline',
        payloadInline: { to: 'user@example.com' },
        payloadRef: null,
        payloadBytes: 25,
        payloadSha256: 'abc',
        timeoutSeconds: 60,
        lockedByWorkerId: null,
        lockFencedAt: null,
        lastErrorCode: null,
        lastErrorMessage: null,
        scheduledJobId: null,
        traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
        version: 1,
        createdAt: clock.now(),
        updatedAt: clock.now(),
        startedAt: null,
        finishedAt: null,
      });

      await queuePort.projectReady({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        queueId: '018f0000-0000-7000-8000-000000000010',
        jobId,
        priority,
        runAt: clock.now(),
      });
    }

    it('successfully completes claim -> heartbeat -> complete flow', async () => {
      await seedJob('job-001');

      // 1. Claim
      const claimRes = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: {
          workerId: 'worker-1',
          queues: ['default'],
          limit: 1,
          waitSeconds: 0,
        },
        leaseSecret: LEASE_SECRET,
      });

      assert.equal(claimRes.jobs.length, 1);
      const claimed = claimRes.jobs[0]!;
      assert.equal(claimed.id, 'job-001');
      assert.equal(claimed.attemptNumber, 1);
      assert.ok(claimed.leaseToken);

      // Verify Job status in DB is running
      const runningJob = await jobRepo.get({ organizationId: ORG_ID, projectId: PROJECT_ID }, 'job-001');
      assert.equal(runningJob?.status, 'running');
      assert.equal(runningJob?.lockedByWorkerId, 'worker-1');

      // 2. Heartbeat
      const hbRes = await heartbeatUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { leaseToken: claimed.leaseToken },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(hbRes.ok, true);

      // 3. Complete
      const compRes = await completeUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { leaseToken: claimed.leaseToken },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(compRes.id, 'job-001');
      assert.equal(compRes.status, 'succeeded');

      // Verify DB status
      const completedJob = await jobRepo.get({ organizationId: ORG_ID, projectId: PROJECT_ID }, 'job-001');
      assert.equal(completedJob?.status, 'succeeded');

      // 4. Idempotent complete
      const secondComp = await completeUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { leaseToken: claimed.leaseToken },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(secondComp.status, 'succeeded');
    });

    it('rejects complete on lease fence conflict (INV-07)', async () => {
      await seedJob('job-002');

      const claimRes = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-1', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      const token1 = claimRes.jobs[0]!.leaseToken;

      // Simulate lease expiry and second claim with new fence
      const job2 = await jobRepo.get({ organizationId: ORG_ID, projectId: PROJECT_ID }, 'job-002');
      await jobRepo.casUpdate({ organizationId: ORG_ID, projectId: PROJECT_ID }, 'job-002', job2!.version, {
        status: 'queued',
        lockedByWorkerId: null,
        lockFencedAt: null,
      });

      await queuePort.remove({ organizationId: ORG_ID, projectId: PROJECT_ID }, '018f0000-0000-7000-8000-000000000010', 'job-002');
      await queuePort.projectReady({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        queueId: '018f0000-0000-7000-8000-000000000010',
        jobId: 'job-002',
        priority: 0,
        runAt: clock.now(),
      });

      const claimRes2 = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-2', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      const token2 = claimRes2.jobs[0]!.leaseToken;
      assert.notEqual(token1, token2);

      // Old worker trying to complete with token1 should fail with WorkerLeaseFenceError
      await assert.rejects(
        completeUseCase.execute({
          organizationId: ORG_ID,
          projectId: PROJECT_ID,
          request: { leaseToken: token1 },
          leaseSecret: LEASE_SECRET,
        }),
        WorkerLeaseFenceError
      );

      // New worker completes successfully
      const compRes2 = await completeUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { leaseToken: token2 },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(compRes2.status, 'succeeded');
    });

    it('handles fail retryable and terminal DLQ transitions via Jobs policy', async () => {
      await seedJob('job-003');

      // Attempt 1 -> Fail retryable
      const claim1 = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-1', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      const fail1 = await failUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: {
          leaseToken: claim1.jobs[0]!.leaseToken,
          errorCode: 'ERR_TIMEOUT',
          errorMessage: 'Gateway timed out',
          retryable: true,
        },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(fail1.status, 'retrying');

      // Advance clock past retry delay and reclaim for attempt 2
      clock.advanceMs(2000);
      await queuePort.projectReady({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        queueId: '018f0000-0000-7000-8000-000000000010',
        jobId: 'job-003',
        priority: 0,
        runAt: clock.now(),
      });

      const claim2 = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-1', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(claim2.jobs[0]!.attemptNumber, 2);

      // Fail attempt 2 -> retryable
      const fail2 = await failUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: {
          leaseToken: claim2.jobs[0]!.leaseToken,
          errorCode: 'ERR_TIMEOUT',
          errorMessage: 'Gateway timed out again',
          retryable: true,
        },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(fail2.status, 'retrying');

      // Advance clock and claim attempt 3 (maxAttempts = 3)
      clock.advanceMs(5000);
      await queuePort.projectReady({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        queueId: '018f0000-0000-7000-8000-000000000010',
        jobId: 'job-003',
        priority: 0,
        runAt: clock.now(),
      });

      const claim3 = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-1', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(claim3.jobs[0]!.attemptNumber, 3);

      // Fail attempt 3 -> should exhaust attempts and transition to terminal DLQ (failed)
      const fail3 = await failUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: {
          leaseToken: claim3.jobs[0]!.leaseToken,
          errorCode: 'ERR_PERMANENT',
          errorMessage: 'Cannot connect to SMTP server',
          retryable: true,
        },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(fail3.status, 'failed');

      // Verify dead letter repository
      const dlqPage = await deadLetterRepo.list({ organizationId: ORG_ID, projectId: PROJECT_ID });
      assert.equal(dlqPage.data.length, 1);
      assert.equal(dlqPage.data[0]!.jobId, 'job-003');
    });

    it('reclaims stalled leases when visibility timeout expires without heartbeats', async () => {
      await seedJob('job-stalled');

      await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-stalled', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      // Advance clock by 35 seconds (exceeding VT 30s)
      clock.advanceMs(35000);

      const reclaimRes = await reclaimUseCase.execute({
        visibilityTimeoutSeconds: 30,
      });

      assert.equal(reclaimRes.reclaimed, 1);

      // Advance clock past retry backoff delay
      clock.advanceMs(2000);

      // Stalled job should be retried and available to claim again
      const claimAgain = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-new', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });
      assert.equal(claimAgain.jobs.length, 1);
      assert.equal(claimAgain.jobs[0]!.id, 'job-stalled');
    });

    it('reclaims stalled leases across all tenants in one platform tick', async () => {
      const ORG_B = '018f0000-0000-7000-8000-0000000000b1';
      const PROJECT_B = '018f0000-0000-7000-8000-0000000000b2';
      const QUEUE_B = '018f0000-0000-7000-8000-0000000000b3';

      await queueRepo.insert({
        id: QUEUE_B,
        organizationId: ORG_B,
        projectId: PROJECT_B,
        name: 'default',
        concurrencyLimit: 10,
        defaultPriority: 0,
        visibilityTimeoutSeconds: 30,
        rateLimitPerSecond: 100,
        isPaused: false,
        createdAt: clock.now(),
        updatedAt: clock.now(),
      });

      await seedJob('job-tenant-a');
      await jobRepo.insert({
        id: 'job-tenant-b',
        organizationId: ORG_B,
        projectId: PROJECT_B,
        queueId: QUEUE_B,
        jobType: 'email.send',
        status: 'queued',
        priority: 0,
        runAt: clock.now(),
        attemptCount: 0,
        maxAttempts: 3,
        payloadStorage: 'inline',
        payloadInline: { to: 'other@example.com' },
        payloadRef: null,
        payloadBytes: 25,
        payloadSha256: 'abc',
        timeoutSeconds: 60,
        lockedByWorkerId: null,
        lockFencedAt: null,
        lastErrorCode: null,
        lastErrorMessage: null,
        scheduledJobId: null,
        traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
        version: 1,
        createdAt: clock.now(),
        updatedAt: clock.now(),
        startedAt: null,
        finishedAt: null,
      });
      await queuePort.projectReady({
        organizationId: ORG_B,
        projectId: PROJECT_B,
        queueId: QUEUE_B,
        jobId: 'job-tenant-b',
        priority: 0,
        runAt: clock.now(),
      });

      await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-a', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });
      await claimUseCase.execute({
        organizationId: ORG_B,
        projectId: PROJECT_B,
        request: { workerId: 'worker-b', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      clock.advanceMs(35000);

      const reclaimRes = await reclaimUseCase.execute({ visibilityTimeoutSeconds: 30 });
      assert.equal(reclaimRes.scanned, 2);
      assert.equal(reclaimRes.reclaimed, 2);
    });

    it('lists active worker presence records', async () => {
      await seedJob('job-presence');

      await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'worker-presence-1', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      const listRes = await listWorkersQuery.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
      });
      assert.equal(listRes.workers.length, 1);
      assert.equal(listRes.workers[0]!.workerId, 'worker-presence-1');
      assert.equal(listRes.workers[0]!.activeJobCount, 1);
    });

    it('executes signed HTTP delivery with SSRF checks and status mapping', async () => {
      await seedJob('job-http-1');
      const claimRes = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'platform-delivery', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      const jobItem = claimRes.jobs[0]!;

      // 1. Successful 200 delivery -> completed
      httpClient.setHandler(async (req) => {
        assert.ok(req.headers['X-JobOrc-Signature']);
        assert.ok(req.headers['X-JobOrc-Timestamp']);
        return {
          statusCode: 200,
          headers: {},
          body: { received: true },
        };
      });

      const result200 = await httpDeliveryUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        destinationUrl: 'https://api.customer.com/webhook',
        deliverySecret: DELIVERY_SECRET,
        leaseSecret: LEASE_SECRET,
        job: jobItem,
      });
      assert.equal(result200.delivered, true);
      assert.equal(result200.finalStatus, 'succeeded');

      // 2. SSRF block test
      await seedJob('job-ssrf');
      const claimSsrf = await claimUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        request: { workerId: 'platform-delivery', limit: 1 },
        leaseSecret: LEASE_SECRET,
      });

      // SSRF target blocked -> fails job
      const ssrfRes = await httpDeliveryUseCase.execute({
        organizationId: ORG_ID,
        projectId: PROJECT_ID,
        destinationUrl: 'https://169.254.169.254/latest/meta-data',
        deliverySecret: DELIVERY_SECRET,
        leaseSecret: LEASE_SECRET,
        job: claimSsrf.jobs[0]!,
      });
      assert.equal(ssrfRes.delivered, false);
    });
  });
});
