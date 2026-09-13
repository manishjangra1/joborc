import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FakeClock,
  SystemClock,
  SeededRng,
  DeterministicIdGenerator,
  OrganizationFactory,
  ProjectFactory,
  ApiKeyFactory,
  QueueFactory,
  JobFactory,
  AttemptFactory,
  TenantIsolationHelpers,
  FlakeQuarantineValidator,
  OpenApiContractValidator,
  JobStateAssertions,
  PostgresTestContainer,
  RedisTestContainer,
} from './index.js';

test('Testing Harness: FakeClock Deterministic Lease Expiration (No Sleep)', () => {
  const clock = new FakeClock('2026-01-01T12:00:00.000Z');
  assert.equal(clock.nowIso(), '2026-01-01T12:00:00.000Z');

  // Simulate a 30-second lease expiration check without real setTimeout / sleep
  const leaseGrantedAt = clock.now();
  const visibilityTimeoutMs = 30 * 1000;
  const leaseExpiresAt = new Date(leaseGrantedAt.getTime() + visibilityTimeoutMs);

  const isLeaseExpired = (now: Date) => now.getTime() >= leaseExpiresAt.getTime();

  assert.equal(isLeaseExpired(clock.now()), false, 'Lease should be active at t=0');

  // Advance clock by 15 seconds
  clock.advanceSeconds(15);
  assert.equal(isLeaseExpired(clock.now()), false, 'Lease should still be active at t=15s');

  // Advance clock past expiration
  clock.advanceSeconds(16);
  assert.equal(isLeaseExpired(clock.now()), true, 'Lease should be expired at t=31s');

  // Test advanceTo and reset
  clock.advanceTo('2026-01-01T13:00:00.000Z');
  assert.equal(clock.nowIso(), '2026-01-01T13:00:00.000Z');

  clock.reset();
  assert.equal(clock.nowIso(), '2026-01-01T12:00:00.000Z');
});

test('Testing Harness: SystemClock returns valid real-time values', () => {
  const clock = new SystemClock();
  assert.ok(clock.now() instanceof Date);
  assert.ok(clock.nowMillis() > 0);
  assert.ok(typeof clock.nowIso() === 'string');
});

test('Testing Harness: SeededRng Deterministic Random Generation', () => {
  const rng1 = new SeededRng(42);
  const rng2 = new SeededRng(42);

  const seq1 = [rng1.nextFloat(), rng1.nextFloat(), rng1.nextInt(1, 100)];
  const seq2 = [rng2.nextFloat(), rng2.nextFloat(), rng2.nextInt(1, 100)];

  assert.deepEqual(seq1, seq2, 'Identical seeds must produce identical sequences');

  const fruits = ['apple', 'banana', 'cherry', 'date'] as const;
  const choice1 = rng1.choice(fruits);
  rng1.reset();
  rng1.nextFloat();
  rng1.nextFloat();
  rng1.nextInt(1, 100);
  const choice2 = rng1.choice(fruits);

  assert.equal(choice1, choice2, 'Choice after reset must match');
});

test('Testing Harness: DeterministicIdGenerator produces valid UUIDv7 strings', () => {
  const idGen = new DeterministicIdGenerator(1767225600000);
  const id1 = idGen.nextId('job');
  const id2 = idGen.nextId('job');
  assert.equal(id1, 'job_000001');
  assert.equal(id2, 'job_000002');

  const uuid1 = idGen.nextUuidv7();
  const uuid2 = idGen.nextUuidv7();

  // Validate UUIDv7 RFC format (8-4-4-4-12) with version 7 and variant 8/9/a/b
  const uuidv7Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  assert.match(uuid1, uuidv7Regex, 'UUIDv7 must match standard pattern');
  assert.match(uuid2, uuidv7Regex, 'UUIDv7 must match standard pattern');
  assert.notEqual(uuid1, uuid2, 'Consecutive UUIDv7 IDs must be unique');
});

test('Testing Harness: Factories generate tenant-scoped fixtures (PC-07)', () => {
  const org = OrganizationFactory.create({ name: 'Acme Corp' });
  assert.equal(org.name, 'Acme Corp');
  assert.equal(org.slug, 'acme-corp');

  const project = ProjectFactory.create({ organizationId: org.id, name: 'Main API' });
  assert.equal(project.organizationId, org.id);

  const apiKey = ApiKeyFactory.create({ organizationId: org.id, projectId: project.id });
  assert.equal(apiKey.organizationId, org.id);
  assert.equal(apiKey.projectId, project.id);
  assert.ok(apiKey.keyPrefix.startsWith('jb_live_'));

  const queue = QueueFactory.create({ organizationId: org.id, projectId: project.id, concurrencyLimit: 5 });
  assert.equal(queue.organizationId, org.id);
  assert.equal(queue.projectId, project.id);
  assert.equal(queue.concurrencyLimit, 5);

  const job = JobFactory.create({ organizationId: org.id, projectId: project.id, queueId: queue.id, jobType: 'reports.generate' });
  assert.equal(job.organizationId, org.id);
  assert.equal(job.projectId, project.id);
  assert.equal(job.jobType, 'reports.generate');
  assert.equal(job.status, 'queued');

  const attempt = AttemptFactory.create({ organizationId: org.id, projectId: project.id, jobId: job.id, attemptNumber: 1 });
  assert.equal(attempt.organizationId, org.id);
  assert.equal(attempt.projectId, project.id);
  assert.equal(attempt.jobId, job.id);
  assert.equal(attempt.attemptNumber, 1);
});

test('Testing Harness: TenantIsolationHelpers and PC-07 negative assertion', async () => {
  const pair = TenantIsolationHelpers.createTenantPair();
  assert.notEqual(pair.tenantA.organizationId, pair.tenantB.organizationId);
  assert.notEqual(pair.tenantA.projectId, pair.tenantB.projectId);

  // Assert isolation helper succeeds when operation returns null for foreign tenant
  await TenantIsolationHelpers.assertIsolation(async () => null, 'null_or_undefined');
  await TenantIsolationHelpers.assertIsolation(async () => [], 'empty_array');

  // Assert cross tenant HTTP status helper
  TenantIsolationHelpers.verifyCrossTenantStatus(404);

  // Anti-pattern 403 must throw
  assert.throws(() => {
    TenantIsolationHelpers.verifyCrossTenantStatus(403);
  }, /Anti-pattern detected: returned 403 Forbidden/);
});

test('Testing Harness: FlakeQuarantineValidator enforces <=48h SLA & security rules', () => {
  const now = new Date('2026-09-10T12:00:00.000Z');

  // 1. Valid recent manifest
  const validManifest = {
    version: '1.0.0',
    quarantinedTests: [
      {
        testFile: 'packages/domain-jobs/tests/retry.test.ts',
        testName: 'retry backoff edge case',
        issueUrl: 'https://github.com/joborc/joborc/issues/101',
        owner: '@staff-dev',
        quarantinedAt: '2026-09-09T18:00:00.000Z', // 18 hours old (<= 48h)
      },
    ],
  };

  const validResult = FlakeQuarantineValidator.validateManifest(validManifest, now);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.expiredCount, 0);

  // 2. Expired manifest (>48h)
  const expiredManifest = {
    version: '1.0.0',
    quarantinedTests: [
      {
        testFile: 'apps/api/tests/old.test.ts',
        testName: 'old stale flaky test',
        issueUrl: 'https://github.com/joborc/joborc/issues/99',
        owner: '@staff-dev',
        quarantinedAt: '2026-09-07T10:00:00.000Z', // 74 hours old (> 48h)
      },
    ],
  };

  const expiredResult = FlakeQuarantineValidator.validateManifest(expiredManifest, now);
  assert.equal(expiredResult.valid, false);
  assert.equal(expiredResult.expiredCount, 1);
  assert.match(expiredResult.errors[0], /EXPIRED: Quarantined for/);

  // 3. Unauthorized security test quarantine
  const securityViolationManifest = {
    version: '1.0.0',
    quarantinedTests: [
      {
        testFile: 'apps/api/tests/tenancy.test.ts',
        testName: 'cross tenant isolation check',
        issueUrl: 'https://github.com/joborc/joborc/issues/105',
        owner: '@sec-dev',
        quarantinedAt: '2026-09-10T08:00:00.000Z',
        isSecurityOrTenancy: true,
        securityExceptionApprovedBy: null,
      },
    ],
  };

  const secResult = FlakeQuarantineValidator.validateManifest(securityViolationManifest, now);
  assert.equal(secResult.valid, false);
  assert.equal(secResult.unauthorizedSecurityCount, 1);
  assert.match(secResult.errors[0], /SECURITY\/TENANCY VIOLATION/);
});

test('Testing Harness: OpenApiContractValidator Problem+JSON and Job validation', () => {
  const validProblem = {
    type: 'https://api.joborc.com/errors/conflict-idempotency',
    title: 'Idempotency Conflict',
    status: 409,
    code: 'JOBORC-CONFLICT-IDEMPOTENCY',
    detail: 'A different payload was already enqueued with this Idempotency-Key',
  };

  OpenApiContractValidator.validateProblemDetails(validProblem, 409, 'JOBORC-CONFLICT-IDEMPOTENCY');

  // Invalid problem code format (missing JOBORC- prefix)
  const invalidProblem = {
    type: 'https://api.joborc.com/errors/bad-request',
    title: 'Bad Request',
    status: 400,
    code: 'ERR-BAD-INPUT',
  };

  assert.throws(() => {
    OpenApiContractValidator.validateProblemDetails(invalidProblem);
  }, /must follow 'JOBORC-\*' format/);

  // Validate job response schema
  const jobProps = JobFactory.createProps();
  OpenApiContractValidator.validateJobResponse(jobProps);
});

test('Testing Harness: JobStateAssertions and Testcontainers config helpers', () => {
  const job = JobFactory.create();
  JobStateAssertions.assertStatus(job, 'queued');
  JobStateAssertions.assertAttemptCount(job, 0);
  JobStateAssertions.assertFenceToken(5, 5);

  const pgConfig = PostgresTestContainer.getConnectionConfig();
  assert.ok(pgConfig.connectionString);
  const truncSql = PostgresTestContainer.getTruncateSql();
  assert.ok(truncSql.includes('TRUNCATE TABLE'));

  const redisConfig = RedisTestContainer.getConnectionConfig();
  assert.ok(redisConfig.url);
  assert.equal(RedisTestContainer.getFlushCommand(), 'FLUSHDB');
});
