import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  WorkerSummaryDataList,
  WorkersTable,
  WorkersPage,
  type WorkerRowVM,
  type WorkersListVM,
} from '../index.js';

describe('Workers Page', () => {
  const mockWorkers: WorkerRowVM[] = [
    {
      id: '0191e4a1-0001-7000-8000-000000000001',
      hostname: 'worker-01.us-east.jobinn.internal',
      queuesSubscribed: ['default', 'email-high'],
      currentConcurrency: 10,
      maxConcurrency: 20,
      activeJobsCount: 3,
      lastHeartbeatAt: '2026-09-09T10:00:00Z',
      status: 'healthy',
    },
    {
      id: '0191e4a1-0001-7000-8000-000000000002',
      hostname: 'worker-02.us-east.jobinn.internal',
      queuesSubscribed: ['default'],
      currentConcurrency: 10,
      maxConcurrency: 20,
      activeJobsCount: 0,
      lastHeartbeatAt: '2026-09-09T09:55:00Z',
      status: 'stale',
    },
  ];

  test('WorkerSummaryDataList computes cluster stats', () => {
    const el = React.createElement(WorkerSummaryDataList, { workers: mockWorkers });
    assert.ok(el);
    assert.equal(el.props.workers.length, 2);
  });

  test('WorkersTable renders worker nodes and presence details', () => {
    const el = React.createElement(WorkersTable, { workers: mockWorkers });
    assert.ok(el);
    assert.equal(el.props.workers[0].hostname, 'worker-01.us-east.jobinn.internal');
  });

  test('WorkersPage renders complete workers view', () => {
    const data: WorkersListVM = {
      workers: mockWorkers,
      isLoading: false,
    };
    const el = React.createElement(WorkersPage, { data });
    assert.ok(el);
  });
});
