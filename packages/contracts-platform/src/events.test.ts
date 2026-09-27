import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PLATFORM_EVENT_TYPES, type PlatformEventEnvelope } from './events.js';

describe('@joborc/contracts-platform — PlatformEventEnvelope', () => {
  it('accepts a minimal valid envelope shape', () => {
    const envelope: PlatformEventEnvelope = {
      eventId: '018f0000-0000-7000-8000-000000000001',
      eventType: PLATFORM_EVENT_TYPES.JOB_LIFECYCLE,
      occurredAt: '2026-09-27T12:00:00.000Z',
      organizationId: '018f0000-0000-7000-8000-000000000002',
      payload: { jobId: 'job-1', status: 'queued' },
      schemaVersion: 1,
    };

    assert.equal(envelope.schemaVersion, 1);
    assert.equal(envelope.eventType, PLATFORM_EVENT_TYPES.JOB_LIFECYCLE);
    assert.ok(!('password' in envelope.payload));
  });
});
