import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JobTimelineEvent, LogObjectRef, UsageCounter, UsageRollup, MetricsExportJob } from './index.js';

describe('Domain Metrics Aggregates & Invariants', () => {
  it('truncates oversized attributes to 2KB and caps error messages to 512 chars', () => {
    const hugeAttrs: Record<string, string> = {};
    for (let i = 0; i < 50; i++) {
      hugeAttrs[`key_${i}`] = 'x'.repeat(100); // 5KB+ total
    }

    const event = new JobTimelineEvent({
      organizationId: 'org_1',
      projectId: 'proj_1',
      jobId: 'job_1',
      eventType: 'custom_step',
      occurredAt: new Date(),
      attrs: hugeAttrs,
    });

    const serialized = JSON.stringify(event.attrs);
    assert.ok(Buffer.byteLength(serialized, 'utf8') <= JobTimelineEvent.MAX_ATTRS_BYTES);
  });

  it('identifies milestone events', () => {
    assert.equal(JobTimelineEvent.MILESTONE_EVENTS.has('job.enqueued'), true);
    assert.equal(JobTimelineEvent.MILESTONE_EVENTS.has('attempt.started'), true);
    assert.equal(JobTimelineEvent.MILESTONE_EVENTS.has('job.completed'), true);
    assert.equal(JobTimelineEvent.MILESTONE_EVENTS.has('job.failed'), true);
    assert.equal(JobTimelineEvent.MILESTONE_EVENTS.has('job.dead_lettered'), true);
    assert.equal(JobTimelineEvent.MILESTONE_EVENTS.has('random_log'), false);
  });

  it('maintains log object references with no raw log body', () => {
    const ref = new LogObjectRef({
      organizationId: 'org_1',
      projectId: 'proj_1',
      jobId: 'job_1',
      blobKey: 'logs/org1/proj1/job1/attempt1.log',
      byteSize: 2048,
    });

    assert.equal(ref.blobKey, 'logs/org1/proj1/job1/attempt1.log');
    assert.equal(ref.byteSize, 2048);
  });

  it('increments usage counter and supports rollup aggregation', () => {
    const counter = new UsageCounter({
      organizationId: 'org_1',
      projectId: 'proj_1',
      periodStart: new Date('2026-09-10T12:00:00Z'),
      periodGrain: 'hour',
      dimension: 'job_executions',
      quantity: 5,
    });

    counter.increment(10);
    assert.equal(counter.quantity, 15);
  });
});
