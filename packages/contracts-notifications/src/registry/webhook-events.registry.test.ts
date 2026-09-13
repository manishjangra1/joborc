import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  WEBHOOK_EVENT_DEFINITIONS,
  WEBHOOK_CATEGORIES,
  isValidWebhookEventFilter,
  getWebhookEventById,
  formatWebhookEventShort,
  getWebhookEventsByCategory,
} from './webhook-events.registry.js';

describe('Authoritative Webhook Event Registry', () => {
  it('contains expected categories and predefined events', () => {
    assert.ok(WEBHOOK_EVENT_DEFINITIONS.length >= 15);
    assert.deepEqual(WEBHOOK_CATEGORIES, [
      'Jobs',
      'Queues',
      'Schedules',
      'Billing',
      'Identity',
      'Notifications',
    ]);
  });

  it('validates exact event IDs and wildcard filters correctly', () => {
    assert.equal(isValidWebhookEventFilter('joborc.jobs.job.failed.v1'), true);
    assert.equal(isValidWebhookEventFilter('joborc.billing.invoice.finalized.v1'), true);
    assert.equal(isValidWebhookEventFilter('joborc.schedules.schedule.fired.v1'), true);
    assert.equal(isValidWebhookEventFilter('*'), true);
    assert.equal(isValidWebhookEventFilter('joborc.jobs.*'), true);
    assert.equal(isValidWebhookEventFilter('joborc.billing.*'), true);

    // Invalid / misspelled events
    assert.equal(isValidWebhookEventFilter('job.faild'), false);
    assert.equal(isValidWebhookEventFilter('random.unsupported.event'), false);
    assert.equal(isValidWebhookEventFilter(''), false);
  });

  it('retrieves event definitions and formats short names', () => {
    const jobFailed = getWebhookEventById('joborc.jobs.job.failed.v1');
    assert.ok(jobFailed);
    assert.equal(jobFailed?.name, 'Job Failed');
    assert.equal(jobFailed?.category, 'Jobs');

    assert.equal(formatWebhookEventShort('joborc.jobs.job.failed.v1'), 'job.failed');
    assert.equal(formatWebhookEventShort('joborc.billing.invoice.finalized.v1'), 'invoice.finalized');
  });

  it('groups all events cleanly by category', () => {
    const grouped = getWebhookEventsByCategory();
    assert.ok(grouped.Jobs.length > 0);
    assert.ok(grouped.Queues.length > 0);
    assert.ok(grouped.Schedules.length > 0);
    assert.ok(grouped.Billing.length > 0);
    assert.ok(grouped.Identity.length > 0);
    assert.ok(grouped.Notifications.length > 0);
  });
});
