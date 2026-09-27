import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mapAuditEvents } from './audit-events.ts';
import { mapLogRefs } from './log-refs.ts';
import { invalidationsForRealtimeEvent, REALTIME_GAP_EVENT } from '../features/realtime/realtime-events.ts';
import { assignableInviteRoles } from '../features/team/assignable-roles.ts';
import { includeNavItem } from '../config/nav-filter.ts';

describe('audit response contract', () => {
  it('reads events and nextCursor', () => {
    const mapped = mapAuditEvents({
      events: [
        {
          id: 'e1',
          action: 'member.invited',
          actorId: 'user-1',
          occurredAt: '2026-09-27T00:00:00.000Z',
          eventType: 'joborc.identity.invitation.created.v1',
          organizationId: 'org-1',
          result: 'success',
        },
        {
          id: 'e2',
          action: 'job.cancelled',
          actorId: 'user-2',
          occurredAt: '2026-09-27T00:01:00.000Z',
          eventType: 'joborc.jobs.job.cancelled.v1',
          organizationId: 'org-1',
        },
      ],
      nextCursor: 'cursor-2',
    });
    assert.equal(mapped.events.length, 2);
    assert.equal(mapped.events[0]?.action, 'member.invited');
    assert.equal(mapped.nextCursor, 'cursor-2');
  });

  it('treats a missing or empty events array as an empty page', () => {
    assert.deepEqual(mapAuditEvents({ events: [], nextCursor: null }), {
      events: [],
      nextCursor: null,
    });
    assert.deepEqual(mapAuditEvents({}), { events: [], nextCursor: null });
  });
});

describe('log ref response contract', () => {
  it('reads logRefs and ignores unrelated list keys', () => {
    const refs = mapLogRefs({
      object: 'job_logs',
      logRefs: [
        {
          id: 'ref-1',
          jobId: 'job-1',
          blobKey: 'logs/job-1',
          contentType: 'text/plain',
          byteSize: 12,
          createdAt: '2026-09-27T00:00:00.000Z',
        },
      ],
    });
    assert.equal(refs.length, 1);
    assert.equal(refs[0]?.blobKey, 'logs/job-1');
    assert.equal(mapLogRefs({ object: 'job_logs', logRefs: [] }).length, 0);
  });
});

describe('realtime dashboard messages', () => {
  it('invalidates operational queries for job events and everything on a gap', () => {
    const job = invalidationsForRealtimeEvent(
      JSON.stringify({ eventType: 'joborc.jobs.job.cancelled.v1' }),
    );
    assert.ok(job.includes('jobs'));
    assert.ok(job.includes('deadLetter'));
    const gap = invalidationsForRealtimeEvent(JSON.stringify({ eventType: REALTIME_GAP_EVENT }));
    assert.ok(gap.includes('audit'));
    assert.ok(gap.includes('team'));
    assert.deepEqual(invalidationsForRealtimeEvent(''), []);
  });
});

describe('invite roles and navigation permissions', () => {
  it('never offers owner and hides roles the actor cannot assign', () => {
    const catalog = [
      { name: 'owner', permissions: ['billing:manage', 'members:manage', 'jobs:read'] },
      { name: 'admin', permissions: ['members:manage', 'jobs:read'] },
      { name: 'member', permissions: ['jobs:read'] },
      { name: 'billing', permissions: ['billing:manage'] },
    ];
    const admin = assignableInviteRoles(catalog, new Set(['members:manage', 'jobs:read']));
    assert.deepEqual(
      admin.map((role) => role.value),
      ['admin', 'member'],
    );
    assert.equal(admin.some((role) => role.value === 'owner'), false);
  });

  it('hides audit, workflows, and alerts without the read permission', () => {
    const flags = { audit: true, workflows: true, alerts: true, logsExplorer: true };
    const member = new Set<string>(['jobs:read']);
    assert.equal(includeNavItem({ featureId: 'audit', permission: 'audit:read' }, flags, member), false);
    assert.equal(includeNavItem({ featureId: 'workflows', permission: 'workflows:read' }, flags, member), false);
    assert.equal(includeNavItem({ featureId: 'alerts', permission: 'alerts:read' }, flags, member), false);
    assert.equal(includeNavItem({ featureId: 'logsExplorer', permission: 'jobs:read' }, flags, member), true);
    const viewer = new Set<string>(['jobs:read', 'audit:read', 'workflows:read', 'alerts:read']);
    assert.equal(includeNavItem({ featureId: 'audit', permission: 'audit:read' }, flags, viewer), true);
    assert.equal(includeNavItem({ featureId: 'audit', permission: 'audit:read' }, flags, null), false);
  });
});
