import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  Job,
  Queue,
  RetryPolicyService,
  JobStateConflictError,
  PayloadTooLargeError,
  ValidationError,
} from './index.js';

describe('domain-jobs — Domain Tests', () => {
  describe('Queue Aggregate', () => {
    it('creates a valid queue aggregate', () => {
      const q = Queue.create({
        id: '018f8a2e-7c3b-7e11-9c1a-111122223333',
        organizationId: '018f8a2e-7c3b-7e11-9c1a-org11111111',
        projectId: '018f8a2e-7c3b-7e11-9c1a-proj1111111',
        name: 'email-delivery',
        concurrencyLimit: 25,
        defaultPriority: 5,
        visibilityTimeoutSeconds: 60,
      });

      assert.equal(q.name, 'email-delivery');
      assert.equal(q.concurrencyLimit, 25);
      assert.equal(q.defaultPriority, 5);
      assert.equal(q.visibilityTimeoutSeconds, 60);
      assert.equal(q.isPaused, false);
    });

    it('rejects invalid queue names', () => {
      assert.throws(
        () =>
          Queue.create({
            id: '018f8a2e-7c3b-7e11-9c1a-111122223333',
            organizationId: 'org1',
            projectId: 'proj1',
            name: 'INVALID_NAME!',
            concurrencyLimit: 10,
            defaultPriority: 0,
            visibilityTimeoutSeconds: 30,
          }),
        ValidationError
      );
    });
  });

  describe('Job Aggregate State Machine & Concurrency', () => {
    it('U1: executes legal lifecycle transitions and CAS bumps version', () => {
      const job = Job.create({
        id: '018f8a2e-7c3b-7e11-9c1a-111122223333',
        organizationId: 'org1',
        projectId: 'proj1',
        queueId: 'q1',
        jobType: 'email.send',
        payloadStorage: 'inline',
        payloadBytes: 128,
        payloadInline: { to: 'user@example.com' },
        maxAttempts: 3,
      });

      assert.equal(job.status, 'queued');
      assert.equal(job.version, 1);
      assert.equal(job.attemptCount, 0);

      // Claim (queued -> running)
      job.claim('worker-1');
      assert.equal(job.status, 'running');
      assert.equal(job.version, 2);
      assert.equal(job.attemptCount, 1);
      assert.equal(job.lockedByWorkerId, 'worker-1');

      // Complete (running -> succeeded)
      job.complete();
      assert.equal(job.status, 'succeeded');
      assert.equal(job.version, 3);
      assert.equal(job.lockedByWorkerId, null);
    });

    it('U2: throws JobStateConflictError on illegal transitions', () => {
      const job = Job.create({
        id: '018f8a2e-7c3b-7e11-9c1a-111122223333',
        organizationId: 'org1',
        projectId: 'proj1',
        queueId: 'q1',
        jobType: 'email.send',
        payloadStorage: 'inline',
        payloadBytes: 128,
        payloadInline: { test: true },
      });

      // Cannot complete while queued
      assert.throws(() => job.complete(), JobStateConflictError);

      // Cannot replay while queued
      assert.throws(() => job.replay(), JobStateConflictError);
    });

    it('handles failRetryable and replay from failed', () => {
      const job = Job.create({
        id: '018f8a2e-7c3b-7e11-9c1a-111122223333',
        organizationId: 'org1',
        projectId: 'proj1',
        queueId: 'q1',
        jobType: 'email.send',
        payloadStorage: 'inline',
        payloadBytes: 128,
        payloadInline: { test: true },
      });

      job.claim('worker-1');
      const nextRunAt = new Date(Date.now() + 30000);
      job.failRetryable(nextRunAt, 'JOBORC-JOB-TIMEOUT', 'Operation timed out');

      assert.equal(job.status, 'retrying');
      assert.equal(job.runAt, nextRunAt);
      assert.equal(job.lastErrorCode, 'JOBORC-JOB-TIMEOUT');

      // Promote to queued when due
      job.promoteToQueued();
      assert.equal(job.status, 'queued');

      // Claim and fail terminal
      job.claim('worker-2');
      job.failTerminal('JOBORC-JOB-PERMANENT', 'Permanent fail');
      assert.equal(job.status, 'failed');

      // Replay
      job.replay({ resetAttempts: true });
      assert.equal(job.status, 'queued');
      assert.equal(job.attemptCount, 0);
    });

    it('enforces payload size validation and XOR storage mode', () => {
      assert.throws(
        () =>
          Job.create({
            id: 'job1',
            organizationId: 'org1',
            projectId: 'proj1',
            queueId: 'q1',
            jobType: 'large.job',
            payloadStorage: 'inline',
            payloadBytes: 300000, // > 256 KiB
            payloadInline: { data: 'huge' },
          }),
        PayloadTooLargeError
      );

      assert.throws(
        () =>
          Job.create({
            id: 'job2',
            organizationId: 'org1',
            projectId: 'proj1',
            queueId: 'q1',
            jobType: 'invalid.storage',
            payloadStorage: 'inline',
            payloadBytes: 100,
            payloadInline: null,
          }),
        ValidationError
      );
    });
  });

  describe('U3: Retry Policy Service', () => {
    it('calculates exponential backoff monotonically and classifies terminal states', () => {
      const now = new Date('2026-09-10T00:00:00Z');

      const attempt1 = RetryPolicyService.evaluate(1, 3, now, false, {
        initialBackoffSeconds: 2,
        jitterFactor: 0,
      });
      assert.equal(attempt1.shouldRetry, true);
      assert.equal(attempt1.backoffSeconds, 2);

      const attempt2 = RetryPolicyService.evaluate(2, 3, now, false, {
        initialBackoffSeconds: 2,
        jitterFactor: 0,
      });
      assert.equal(attempt2.shouldRetry, true);
      assert.equal(attempt2.backoffSeconds, 4);

      // Attempt 3: reached maxAttempts -> terminal
      const attempt3 = RetryPolicyService.evaluate(3, 3, now, false, {
        initialBackoffSeconds: 2,
        jitterFactor: 0,
      });
      assert.equal(attempt3.shouldRetry, false);
      assert.equal(attempt3.reason, 'ATTEMPTS_EXHAUSTED');

      // Explicit non-retryable
      const nonRetryable = RetryPolicyService.evaluate(1, 3, now, true);
      assert.equal(nonRetryable.shouldRetry, false);
      assert.equal(nonRetryable.reason, 'NON_RETRYABLE_ERROR');
    });
  });
});
