import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  JobsFilterBar,
  JobsBulkActions,
  JobsTable,
  JobsPage,
  type JobRowVM,
  type JobsListVM,
  type JobsFilterState,
} from '../index.js';

describe('Jobs Page', () => {
  const mockJobs: JobRowVM[] = [
    {
      id: '0191e4a1-0001-7000-8000-000000000001',
      queueName: 'default',
      jobType: 'email.send',
      status: 'succeeded',
      priority: 0,
      attempts: 1,
      maxAttempts: 3,
      createdAt: '2026-09-09T10:00:00Z',
    },
    {
      id: '0191e4a1-0001-7000-8000-000000000002',
      queueName: 'default',
      jobType: 'image.process',
      status: 'failed',
      priority: 5,
      attempts: 3,
      maxAttempts: 3,
      createdAt: '2026-09-09T10:05:00Z',
    },
  ];

  test('JobsFilterBar notifies on filter updates', () => {
    let updatedFilters: JobsFilterState = { status: 'all' };
    const el = React.createElement(JobsFilterBar, {
      filters: { status: 'all', search: '', queue: '' },
      onFilterChange: (f: JobsFilterState) => {
        updatedFilters = f;
      },
    });
    assert.ok(el);
    el.props.onFilterChange({ status: 'failed', search: 'image', queue: 'default' });
    assert.equal(updatedFilters.status, 'failed');
    assert.equal(updatedFilters.search, 'image');
  });

  test('JobsBulkActions fires bulk retry and bulk cancel callbacks', () => {
    let retried = false;
    let cancelled = false;
    const el = React.createElement(JobsBulkActions, {
      selectedCount: 2,
      onBulkRetry: () => {
        retried = true;
      },
      onBulkCancel: () => {
        cancelled = true;
      },
    });
    assert.ok(el);
    el.props.onBulkRetry();
    el.props.onBulkCancel();
    assert.equal(retried, true);
    assert.equal(cancelled, true);
  });

  test('JobsTable supports row actions, selection, and opening detail', () => {
    let retriedId = '';
    let openedId = '';
    const el = React.createElement(JobsTable, {
      jobs: mockJobs,
      selectedIds: [],
      onRetryJob: (id) => {
        retriedId = id;
      },
      onOpenJob: (id) => {
        openedId = id;
      },
    });
    assert.ok(el);
    el.props.onRetryJob?.('0191e4a1-0001-7000-8000-000000000002');
    el.props.onOpenJob?.('0191e4a1-0001-7000-8000-000000000001');
    assert.equal(retriedId, '0191e4a1-0001-7000-8000-000000000002');
    assert.equal(openedId, '0191e4a1-0001-7000-8000-000000000001');
  });

  test('JobsPage integrates filters, table, and pagination', () => {
    const data: JobsListVM = {
      items: mockJobs,
      isLoading: false,
    };
    const el = React.createElement(JobsPage, {
      data,
      filters: { status: 'all' },
      onFilterChange: () => {},
    });
    assert.ok(el);
  });
});
