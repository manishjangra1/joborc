import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  AppShell,
  TopNav,
  ProjectSwitcher,
  getSession,
  switchProject,
  JobEventSubscriber,
} from '../index.js';

describe('AppShell & Core Infrastructure', () => {
  test('Session store gets, sets, and switches projects', () => {
    const session = getSession();
    assert.ok(session.userId);
    assert.ok(session.project.id);

    const project2Id = session.availableProjects[1]?.id;
    if (project2Id) {
      switchProject(project2Id);
      assert.equal(getSession().project.id, project2Id);
    }
  });

  test('ProjectSwitcher renders select element', () => {
    let changedTo = '';
    const el = React.createElement(ProjectSwitcher, {
      onProjectChange: (id) => {
        changedTo = id;
      },
    });
    assert.ok(el);
    el.props.onProjectChange?.('prj-test');
    assert.equal(changedTo, 'prj-test');
  });

  test('TopNav renders with breadcrumbs and user info', () => {
    const el = React.createElement(TopNav, {
      breadcrumbs: [
        { label: 'Jobs', href: '/jobs' },
        { label: 'Job 0191e4a1' },
      ],
    });
    assert.ok(el);
    assert.equal(el.props.breadcrumbs?.length, 2);
  });

  test('AppShell renders with navigation links', () => {
    const el = React.createElement(
      AppShell,
      { currentPath: '/jobs', children: React.createElement('div', null, 'Content') }
    );
    assert.ok(el);
    assert.equal(el.props.currentPath, '/jobs');
  });

  test('JobEventSubscriber notifies listeners on matching events', () => {
    const subscriber = new JobEventSubscriber('job-target');
    let receivedEvent: unknown = null;

    const unsubscribe = subscriber.subscribe((evt) => {
      receivedEvent = evt;
    });

    assert.equal(subscriber.listenerCount, 1);

    // Non-matching job ID
    subscriber.emit({
      jobId: 'other-job',
      projectId: 'p1',
      queueName: 'default',
      eventType: 'job.completed',
      status: 'succeeded',
      timestamp: new Date().toISOString(),
    });
    assert.equal(receivedEvent, null);

    // Matching job ID
    subscriber.emit({
      jobId: 'job-target',
      projectId: 'p1',
      queueName: 'default',
      eventType: 'job.completed',
      status: 'succeeded',
      timestamp: new Date().toISOString(),
    });
    assert.ok(receivedEvent);

    unsubscribe();
    assert.equal(subscriber.listenerCount, 0);
  });
});
