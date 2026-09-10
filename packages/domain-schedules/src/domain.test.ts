/**
 * @jobinn/domain-schedules — Domain Unit Tests
 * Strictly per /docs/04-backend/scheduler/tests.md and /docs/01-engineering/11-testing-standards.md
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CronExpression,
  Schedule,
  toFireBucket,
  buildScheduleFireIdempotencyKey,
  InvalidCronExpressionError,
  InvalidTimezoneError,
  ScheduleValidationError,
  ScheduleStateError,
} from './index.js';

describe('domain-schedules — CronExpression & Timezones', () => {
  it('parses valid 5-field cron expressions', () => {
    const cron = new CronExpression('0 0 * * *', 'UTC');
    assert.equal(cron.expression, '0 0 * * *');
    assert.equal(cron.timezone, 'UTC');
  });

  it('rejects expressions with incorrect field counts', () => {
    assert.throws(
      () => new CronExpression('* * * *', 'UTC'),
      InvalidCronExpressionError
    );
    assert.throws(
      () => new CronExpression('* * * * * *', 'UTC'),
      InvalidCronExpressionError
    );
  });

  it('rejects out-of-range field values', () => {
    assert.throws(
      () => new CronExpression('60 * * * *', 'UTC'),
      InvalidCronExpressionError
    );
    assert.throws(
      () => new CronExpression('* 25 * * *', 'UTC'),
      InvalidCronExpressionError
    );
    assert.throws(
      () => new CronExpression('* * 32 * *', 'UTC'),
      InvalidCronExpressionError
    );
    assert.throws(
      () => new CronExpression('* * * 13 *', 'UTC'),
      InvalidCronExpressionError
    );
    assert.throws(
      () => new CronExpression('* * * * 8', 'UTC'),
      InvalidCronExpressionError
    );
  });

  it('validates IANA timezones strictly', () => {
    // Valid IANA zones
    assert.doesNotThrow(() => CronExpression.validateTimezone('UTC'));
    assert.doesNotThrow(() => CronExpression.validateTimezone('America/New_York'));
    assert.doesNotThrow(() => CronExpression.validateTimezone('Europe/London'));
    assert.doesNotThrow(() => CronExpression.validateTimezone('Asia/Tokyo'));

    // Invalid timezones
    assert.throws(() => CronExpression.validateTimezone('Invalid/Zone'), InvalidTimezoneError);
    assert.throws(() => CronExpression.validateTimezone(''), InvalidTimezoneError);
  });

  it('calculates next execution time correctly', () => {
    const cron = new CronExpression('0 12 * * *', 'UTC');
    // Start at 2026-09-10T10:00:00.000Z
    const after = new Date('2026-09-10T10:00:00.000Z');
    const next = cron.getNextRun(after);
    assert.equal(next.toISOString(), '2026-09-10T12:00:00.000Z');

    // If starting at 12:00:00, next should be next day 12:00:00
    const nextDay = cron.getNextRun(next);
    assert.equal(nextDay.toISOString(), '2026-09-11T12:00:00.000Z');
  });

  it('calculates next execution in non-UTC timezone', () => {
    // Midnight in America/New_York (EDT is UTC-4 in September)
    const cron = new CronExpression('0 0 * * *', 'America/New_York');
    const after = new Date('2026-09-10T02:00:00.000Z'); // 10pm Sept 9 EDT
    const next = cron.getNextRun(after);
    assert.equal(next.toISOString(), '2026-09-10T04:00:00.000Z'); // midnight EDT is 04:00 UTC
  });

  it('calculates missed execution runs between two timestamps', () => {
    const cron = new CronExpression('0 * * * *', 'UTC'); // hourly
    const since = new Date('2026-09-10T00:00:00.000Z');
    const until = new Date('2026-09-10T04:30:00.000Z');

    const missed = cron.getMissedRuns(since, until);
    assert.equal(missed.length, 4);
    assert.equal(missed[0]!.toISOString(), '2026-09-10T01:00:00.000Z');
    assert.equal(missed[3]!.toISOString(), '2026-09-10T04:00:00.000Z');
  });
});

describe('domain-schedules — Fire Bucket & Idempotency Key', () => {
  it('formats canonical UTC fire bucket', () => {
    const d = new Date('2026-09-10T04:00:00.123Z');
    const bucket = toFireBucket(d);
    assert.equal(bucket, '2026-09-10T04:00:00Z');
  });

  it('builds deterministic idempotency key', () => {
    const key = buildScheduleFireIdempotencyKey('sched-123', '2026-09-10T04:00:00Z');
    assert.equal(key, 'sched:sched-123:fire:2026-09-10T04:00:00Z');
  });
});

describe('domain-schedules — Schedule Aggregate Invariants', () => {
  const baseProps = {
    id: '018f8a2e-7c3b-7e11-9c1a-000000000001',
    organizationId: '018f8a2e-7c3b-7e11-9c1a-000000000002',
    projectId: '018f8a2e-7c3b-7e11-9c1a-000000000003',
    name: 'nightly-cleanup',
    kind: 'cron' as const,
    cronExpression: '0 0 * * *',
    timezone: 'UTC',
    jobType: 'maintenance.cleanup',
    priority: 0,
    catchUpPolicy: 'fire_once' as const,
    maxCatchUp: 10,
    overlapPolicy: 'forbid' as const,
    catchUpCursorAt: new Date('2026-09-10T00:00:00.000Z'),
    status: 'active' as const,
    createdAt: new Date('2026-09-10T00:00:00.000Z'),
    updatedAt: new Date('2026-09-10T00:00:00.000Z'),
  };

  it('creates valid cron Schedule', () => {
    const schedule = new Schedule(baseProps);
    assert.equal(schedule.id, baseProps.id);
    assert.equal(schedule.status, 'active');
  });

  it('rejects cron schedule with runAt set', () => {
    assert.throws(
      () =>
        new Schedule({
          ...baseProps,
          runAt: new Date('2026-10-01T00:00:00.000Z'),
        }),
      ScheduleValidationError
    );
  });

  it('validates one_shot schedule requires runAt and no cronExpression', () => {
    const oneShot = new Schedule({
      ...baseProps,
      kind: 'one_shot',
      cronExpression: undefined,
      runAt: new Date('2026-10-01T00:00:00.000Z'),
    });
    assert.equal(oneShot.kind, 'one_shot');

    assert.throws(
      () =>
        new Schedule({
          ...baseProps,
          kind: 'one_shot',
          cronExpression: '0 0 * * *',
          runAt: new Date('2026-10-01T00:00:00.000Z'),
        }),
      ScheduleValidationError
    );
  });

  it('transitions through pause and resume state machines', () => {
    const schedule = new Schedule(baseProps);
    const now = new Date('2026-09-10T01:00:00.000Z');

    schedule.pause(now);
    assert.equal(schedule.status, 'paused');
    assert.equal(schedule.pausedAt?.toISOString(), now.toISOString());

    // Idempotent pause
    assert.doesNotThrow(() => schedule.pause(now));

    const nextRun = new Date('2026-09-11T00:00:00.000Z');
    schedule.resume(now, nextRun);
    assert.equal(schedule.status, 'active');
    assert.equal(schedule.pausedAt, null);
    assert.equal(schedule.nextRunAt?.toISOString(), nextRun.toISOString());
  });

  it('advances next run and marks one_shot as completed', () => {
    const oneShot = new Schedule({
      ...baseProps,
      kind: 'one_shot',
      cronExpression: undefined,
      runAt: new Date('2026-10-01T00:00:00.000Z'),
    });

    const fireTime = new Date('2026-10-01T00:00:00.000Z');
    oneShot.advanceNextRun(null, fireTime, fireTime, 'job-123');

    assert.equal(oneShot.status, 'completed');
    assert.equal(oneShot.nextRunAt, null);
    assert.equal(oneShot.lastJobId, 'job-123');
  });
});
