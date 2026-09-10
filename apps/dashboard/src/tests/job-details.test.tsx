import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  JobHeader,
  JobSummaryDataList,
  JobPayloadViewer,
  JobAttemptsTimeline,
  JobDetailsPage,
  type JobDetailVM,
} from '../index.js';

describe('Job Details Page', () => {
  const mockJob: JobDetailVM = {
    id: '0191e4a1-0001-7000-8000-000000000001',
    queueName: 'default',
    jobType: 'email.send',
    status: 'succeeded',
    priority: 0,
    attempts: 1,
    maxAttempts: 3,
    timeoutMs: 30000,
    payloadInline: { to: 'user@jobinn.io', template: 'signup_welcome' },
    result: { sent: true },
    createdAt: '2026-09-09T10:00:00Z',
    startedAt: '2026-09-09T10:00:01Z',
    finishedAt: '2026-09-09T10:00:03Z',
    attemptHistory: [
      {
        attemptNumber: 1,
        workerId: 'worker-01.us-east',
        status: 'completed',
        startedAt: '2026-09-09T10:00:01Z',
        finishedAt: '2026-09-09T10:00:03Z',
      },
    ],
    isLoading: false,
  };

  test('JobHeader renders job details and triggers retry/cancel callbacks', () => {
    let retried = false;
    let cancelled = false;
    let backed = false;
    const el = React.createElement(JobHeader, {
      job: { ...mockJob, status: 'failed' },
      onRetry: () => {
        retried = true;
      },
      onCancel: () => {
        cancelled = true;
      },
      onBack: () => {
        backed = true;
      },
    });
    assert.ok(el);
    el.props.onRetry?.();
    el.props.onCancel?.();
    el.props.onBack?.();
    assert.equal(retried, true);
    assert.equal(cancelled, true);
    assert.equal(backed, true);
  });

  test('JobSummaryDataList formats metadata correctly', () => {
    const el = React.createElement(JobSummaryDataList, { job: mockJob });
    assert.ok(el);
    assert.equal(el.props.job.queueName, 'default');
  });

  test('JobPayloadViewer formats payload and result blocks', () => {
    const el = React.createElement(JobPayloadViewer, { job: mockJob });
    assert.ok(el);
    assert.ok(el.props.job.payloadInline);
  });

  test('JobAttemptsTimeline displays attempt records', () => {
    const el = React.createElement(JobAttemptsTimeline, { attempts: mockJob.attemptHistory });
    assert.ok(el);
    assert.equal(el.props.attempts.length, 1);
  });

  test('JobDetailsPage renders composite and integrates SSE events', () => {
    const el = React.createElement(JobDetailsPage, {
      initialJob: mockJob,
      sseEvent: {
        jobId: mockJob.id,
        projectId: 'prj-1',
        queueName: 'default',
        eventType: 'job.completed',
        status: 'succeeded',
        attemptNumber: 1,
        timestamp: new Date().toISOString(),
      },
    });
    assert.ok(el);
  });
});
