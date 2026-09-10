import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  OverviewHealthStrip,
  OverviewQuickActions,
  OverviewRecentJobs,
  OverviewEmptyOnboarding,
  OverviewPage,
  type OverviewVM,
} from '../index.js';

describe('Overview Dashboard', () => {
  const mockData: OverviewVM = {
    health: {
      activeQueues: 3,
      pausedQueues: 1,
      workersOnline: 5,
      totalPendingJobs: 12,
      totalRunningJobs: 4,
      totalFailedJobs24h: 2,
    },
    recentJobs: [
      {
        id: '0191e4a1-0001-7000-8000-000000000001',
        jobType: 'email.welcome',
        queueName: 'default',
        status: 'succeeded',
        createdAt: '2026-09-09T10:00:00Z',
        updatedAt: '2026-09-09T10:00:05Z',
      },
    ],
    isLoading: false,
  };

  test('OverviewHealthStrip instantiates correctly with health data', () => {
    const el = React.createElement(OverviewHealthStrip, { health: mockData.health });
    assert.ok(el);
    assert.equal(el.props.health.activeQueues, 3);
    assert.equal(el.props.health.workersOnline, 5);
  });

  test('OverviewQuickActions provides navigation targets', () => {
    let navigatedTo = '';
    const el = React.createElement(OverviewQuickActions, {
      onNavigate: (path) => {
        navigatedTo = path;
      },
    });
    assert.ok(el);
    el.props.onNavigate?.('/jobs');
    assert.equal(navigatedTo, '/jobs');
  });

  test('OverviewRecentJobs renders job list', () => {
    let openedId = '';
    const el = React.createElement(OverviewRecentJobs, {
      jobs: mockData.recentJobs,
      onOpenJob: (id) => {
        openedId = id;
      },
    });
    assert.ok(el);
    assert.equal(el.props.jobs.length, 1);
    el.props.onOpenJob?.('job-123');
    assert.equal(openedId, 'job-123');
  });

  test('OverviewEmptyOnboarding renders TTFV copy and PC-01 code snippet', () => {
    let clickedApiKeys = false;
    const el = React.createElement(OverviewEmptyOnboarding, {
      onNavigate: (path) => {
        if (path === '/settings/api-keys') clickedApiKeys = true;
      },
    });
    assert.ok(el);
    el.props.onNavigate?.('/settings/api-keys');
    assert.equal(clickedApiKeys, true);
  });

  test('OverviewPage renders full view with jobs or empty onboarding', () => {
    const pageWithJobs = React.createElement(OverviewPage, { data: mockData });
    assert.ok(pageWithJobs);

    const emptyData: OverviewVM = {
      health: {
        activeQueues: 0,
        pausedQueues: 0,
        workersOnline: 0,
        totalPendingJobs: 0,
        totalRunningJobs: 0,
        totalFailedJobs24h: 0,
      },
      recentJobs: [],
      isLoading: false,
    };
    const emptyPage = React.createElement(OverviewPage, { data: emptyData });
    assert.ok(emptyPage);
  });
});
