import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  auditActionForIntegrationEvent,
  integrationEventToPlatformEnvelope,
  InMemoryRealtimeHub,
  replayRealtimeBacklog,
  rememberRealtimeEvent,
  safeAuditMetadata,
  parseWorkflowDefinitionBody,
  assertAlertTransition,
  normalizeAlertState,
  FakeAuditRepository,
} from './index.js';
import type { PlatformEventEnvelope } from '@joborc/contracts-platform';
import type { AuditEventRecord } from './ports.js';

describe('operational audit mapping', () => {
  it('maps identity and job mutations and skips login', () => {
    assert.equal(
      auditActionForIntegrationEvent('joborc.identity.invitation.created.v1', {}),
      'member.invited',
    );
    assert.equal(
      auditActionForIntegrationEvent('joborc.identity.membership.updated.v1', { newRole: 'owner' }),
      'ownership.transferred',
    );
    assert.equal(
      auditActionForIntegrationEvent('joborc.identity.membership.updated.v1', { newRole: 'admin' }),
      'member.role_changed',
    );
    assert.equal(
      auditActionForIntegrationEvent('joborc.jobs.job.cancelled.v1', {}),
      'job.cancelled',
    );
    assert.equal(
      auditActionForIntegrationEvent('joborc.identity.user.login_succeeded.v1', { userId: 'u1' }),
      null,
    );
    assert.equal(auditActionForIntegrationEvent('joborc.jobs.job.enqueued.v1', {}), null);
  });

  it('keeps only safe audit metadata', () => {
    const metadata = safeAuditMetadata({
      role: 'member',
      email: 'a@b.c',
      token: 'jsess_secret',
      password: 'nope',
      keyHash: 'hash',
      scopes: ['jobs:read'],
    });
    assert.equal(metadata.role, 'member');
    assert.equal(metadata.email, 'a@b.c');
    assert.deepEqual(metadata.scopes, ['jobs:read']);
    assert.equal('token' in metadata, false);
    assert.equal('password' in metadata, false);
    assert.equal('keyHash' in metadata, false);
  });
});

describe('realtime payload and backlog', () => {
  it('drops job payload bodies from realtime envelopes', () => {
    const envelope = integrationEventToPlatformEnvelope({
      eventId: 'e1',
      eventType: 'joborc.jobs.job.cancelled.v1',
      organizationId: 'org',
      data: {
        jobId: 'job-1',
        status: 'cancelled',
        payload: { card: '4111' },
        password: 'secret',
        token: 'abc',
      },
    });
    assert.equal(envelope.payload.jobId, 'job-1');
    assert.equal(envelope.payload.status, 'cancelled');
    assert.equal('payload' in envelope.payload, false);
    assert.equal('password' in envelope.payload, false);
    assert.equal('token' in envelope.payload, false);
  });

  it('replays events after Last-Event-ID and reports a gap when the id aged out', async () => {
    const hub = new InMemoryRealtimeHub();
    const channel = 'joborc:rt:org:org-1';
    const first: PlatformEventEnvelope = {
      eventId: 'a',
      eventType: 'joborc.jobs.job.cancelled.v1',
      occurredAt: new Date().toISOString(),
      organizationId: 'org-1',
      payload: { jobId: '1' },
      schemaVersion: 1,
    };
    const second: PlatformEventEnvelope = { ...first, eventId: 'b', payload: { jobId: '2' } };
    await hub.publish(channel, first);
    await hub.publish(channel, second);
    const replay = await hub.replaySince(channel, 'a');
    assert.equal(replay.gap, false);
    assert.equal(replay.events.length, 1);
    assert.equal(replay.events[0]?.eventId, 'b');
    const missing = await hub.replaySince(channel, 'gone');
    assert.equal(missing.gap, true);

    const backlog = new Map<string, PlatformEventEnvelope[]>();
    rememberRealtimeEvent(backlog, channel, first, 1);
    rememberRealtimeEvent(backlog, channel, second, 1);
    assert.equal(replayRealtimeBacklog(backlog, channel, 'a').gap, true);
  });
});

describe('workflow definition parse', () => {
  it('accepts valid steps and rejects secrets in payload', () => {
    const body = parseWorkflowDefinitionBody(
      {
        steps: [
          { id: 'a', jobType: 'demo.echo', payload: { msg: 'hi' } },
          { id: 'b', jobType: 'demo.echo', dependsOn: ['a'] },
        ],
        concurrencyPolicy: 'forbid',
      },
      10,
    );
    assert.equal(body.steps.length, 2);
    assert.equal(body.concurrencyPolicy, 'forbid');
    assert.throws(
      () =>
        parseWorkflowDefinitionBody(
          { steps: [{ id: 'x', jobType: 't', payload: { apiKey: 'nope' } }] },
          10,
        ),
      /secret field/,
    );
  });

  it('enforces max step count', () => {
    assert.throws(
      () =>
        parseWorkflowDefinitionBody(
          {
            steps: [
              { id: 'a', jobType: 'demo.echo' },
              { id: 'b', jobType: 'demo.echo' },
            ],
          },
          1,
        ),
      /at most 1 steps/,
    );
  });
});

describe('alert transitions', () => {
  it('normalizes ok to normal and allows firing', () => {
    assert.equal(normalizeAlertState('ok'), 'normal');
    assert.doesNotThrow(() => assertAlertTransition('normal', 'firing'));
  });

  it('rejects invalid transitions', () => {
    assert.throws(() => assertAlertTransition('silenced', 'resolved'), /Invalid alert state/);
  });
});

describe('audit retention deleteOlderThan', () => {
  it('deletes oldest events before cutoff on fake repository', async () => {
    const repo = new FakeAuditRepository();
    const old: AuditEventRecord = {
      id: '1',
      eventType: 't',
      occurredAt: new Date('2020-01-01'),
      organizationId: 'org',
      actorType: 'system',
      actorId: 's',
      action: 'a',
    };
    const keep: AuditEventRecord = {
      ...old,
      id: '2',
      occurredAt: new Date('2030-01-01'),
    };
    await repo.record(old);
    await repo.record(keep);
    const deleted = await repo.deleteOlderThan(new Date('2025-01-01'), 10);
    assert.equal(deleted, 1);
    const listed = await repo.list('org', {});
    assert.equal(listed.events.length, 1);
    assert.equal(listed.events[0]?.id, '2');
  });
});

describe('workflow definition parse', () => {
  it('accepts valid steps and rejects secrets in payload', () => {
    const body = parseWorkflowDefinitionBody(
      {
        steps: [
          { id: 'a', jobType: 'demo.echo', payload: { msg: 'hi' } },
          { id: 'b', jobType: 'demo.echo', dependsOn: ['a'] },
        ],
        concurrencyPolicy: 'forbid',
      },
      10,
    );
    assert.equal(body.steps.length, 2);
    assert.equal(body.concurrencyPolicy, 'forbid');
    assert.throws(
      () =>
        parseWorkflowDefinitionBody(
          { steps: [{ id: 'x', jobType: 't', payload: { apiKey: 'nope' } }] },
          10,
        ),
      /secret field/,
    );
  });

  it('enforces max step count', () => {
    assert.throws(
      () =>
        parseWorkflowDefinitionBody(
          {
            steps: [
              { id: 'a', jobType: 'demo.echo' },
              { id: 'b', jobType: 'demo.echo' },
            ],
          },
          1,
        ),
      /at most 1 steps/,
    );
  });
});

describe('alert transitions', () => {
  it('normalizes ok to normal and allows firing', () => {
    assert.equal(normalizeAlertState('ok'), 'normal');
    assert.doesNotThrow(() => assertAlertTransition('normal', 'firing'));
  });

  it('rejects invalid transitions', () => {
    assert.throws(() => assertAlertTransition('silenced', 'resolved'), /Invalid alert state/);
  });
});

describe('audit retention deleteOlderThan', () => {
  it('deletes oldest events before cutoff on fake repository', async () => {
    const repo = new FakeAuditRepository();
    const old: AuditEventRecord = {
      id: '1',
      eventType: 't',
      occurredAt: new Date('2020-01-01'),
      organizationId: 'org',
      actorType: 'system',
      actorId: 's',
      action: 'a',
    };
    const keep: AuditEventRecord = {
      ...old,
      id: '2',
      occurredAt: new Date('2030-01-01'),
    };
    await repo.record(old);
    await repo.record(keep);
    const deleted = await repo.deleteOlderThan(new Date('2025-01-01'), 10);
    assert.equal(deleted, 1);
    const listed = await repo.list('org', {});
    assert.equal(listed.events.length, 1);
    assert.equal(listed.events[0]?.id, '2');
  });
});
