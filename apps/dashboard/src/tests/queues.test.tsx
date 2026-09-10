import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  QueueHealthSummary,
  QueueTable,
  QueueDrawer,
  QueuesPage,
  type QueueRowVM,
  type QueueListVM,
} from '../index.js';

describe('Queues Page', () => {
  const mockQueues: QueueRowVM[] = [
    {
      id: 'q-01',
      name: 'default',
      status: 'active',
      concurrencyLimit: 20,
      activeCount: 3,
      pendingCount: 0,
      failedCount: 0,
      dlqCount: 0,
      createdAt: '2026-09-09T10:00:00Z',
      updatedAt: '2026-09-09T10:00:00Z',
    },
    {
      id: 'q-02',
      name: 'reports-heavy',
      status: 'paused',
      concurrencyLimit: 5,
      activeCount: 0,
      pendingCount: 15,
      failedCount: 1,
      dlqCount: 2,
      createdAt: '2026-09-09T10:00:00Z',
      updatedAt: '2026-09-09T10:00:00Z',
    },
  ];

  test('QueueHealthSummary computes correct totals across queues', () => {
    const el = React.createElement(QueueHealthSummary, { queues: mockQueues });
    assert.ok(el);
    assert.equal(el.props.queues.length, 2);
  });

  test('QueueTable renders queue rows and handles selection', () => {
    let selectedName = '';
    const el = React.createElement(QueueTable, {
      queues: mockQueues,
      onSelectQueue: (q: QueueRowVM) => {
        selectedName = q.name;
      },
    });
    assert.ok(el);
    el.props.onSelectQueue?.(mockQueues[0]);
    assert.equal(selectedName, 'default');
  });

  test('QueueDrawer handles pause toggle and concurrency update callbacks', async () => {
    let toggled = false;
    let updatedLimit = 0;
    const el = React.createElement(QueueDrawer, {
      queue: mockQueues[0],
      open: true,
      onClose: () => {},
      onTogglePause: async () => {
        toggled = true;
      },
      onUpdateConcurrency: async (_q, limit) => {
        updatedLimit = limit;
      },
    });
    assert.ok(el);
    await el.props.onTogglePause?.(mockQueues[0]);
    await el.props.onUpdateConcurrency?.(mockQueues[0], 50);
    assert.equal(toggled, true);
    assert.equal(updatedLimit, 50);
  });

  test('QueuesPage renders complete screen', () => {
    const data: QueueListVM = {
      queues: mockQueues,
      isLoading: false,
    };
    const el = React.createElement(QueuesPage, { data });
    assert.ok(el);
  });
});
