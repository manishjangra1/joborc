import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NotificationsUseCases } from './use-cases.js';
import {
  FakeWebhookEndpointRepository,
  FakeWebhookDeliveryRepository,
  FakeNotificationPreferenceRepository,
  FakeSecretResolver,
} from './test-fakes.js';
import { InvalidWebhookEventFilterError } from '@joborc/domain-notifications';

describe('NotificationsUseCases — Webhook Management & Registry Validation', () => {
  function createSut() {
    const endpointRepo = new FakeWebhookEndpointRepository();
    const deliveryRepo = new FakeWebhookDeliveryRepository();
    const preferenceRepo = new FakeNotificationPreferenceRepository();
    const secretResolver = new FakeSecretResolver();
    const outbox = { publish: async () => { } };
    const audit = { record: async () => { } };
    const clock = { now: () => new Date('2026-09-12T12:00:00Z') };

    const useCases = new NotificationsUseCases({
      endpointRepo,
      deliveryRepo,
      preferenceRepo,
      secretResolver,
      outbox,
      audit,
      clock,
      allowHttpForTesting: true,
    });

    return { useCases, endpointRepo, deliveryRepo };
  }

  it('successfully creates endpoint with valid registered event filters', async () => {
    const { useCases } = createSut();
    const result = await useCases.createEndpoint('org_1', {
      url: 'https://api.example.com/webhooks/jobs',
      description: 'Job alerts',
      eventFilters: ['joborc.jobs.job.failed.v1', 'joborc.billing.*'],
    });

    assert.ok(result.endpoint.id);
    assert.ok(result.secret.startsWith('whsec_'));
    assert.equal(result.endpoint.status, 'enabled');
    assert.deepEqual(result.endpoint.eventFilters, [
      'joborc.jobs.job.failed.v1',
      'joborc.billing.*',
    ]);
  });

  it('rejects endpoint creation with unknown / unregistered event filters', async () => {
    const { useCases } = createSut();

    await assert.rejects(
      () =>
        useCases.createEndpoint('org_1', {
          url: 'https://api.example.com/webhooks/jobs',
          eventFilters: ['job.faild', 'unsupported.event.name'],
        }),
      (err: Error) => {
        assert.ok(err instanceof InvalidWebhookEventFilterError);
        assert.equal(err.code, 'JOBORC-WEBHOOK-EVENT-INVALID');
        return true;
      }
    );
  });

  it('rotates secret and sets 24-hour grace period', async () => {
    const { useCases } = createSut();
    const created = await useCases.createEndpoint('org_1', {
      url: 'https://api.example.com/webhooks/jobs',
    });

    const rotated = await useCases.rotateSecret('org_1', created.endpoint.id, 24);
    assert.ok(rotated.newSecret.startsWith('whsec_'));
    assert.notEqual(rotated.newSecret, created.secret);
    assert.ok(rotated.graceExpiresAt);
    assert.equal(rotated.endpoint.graceSecretLast4, created.endpoint.secretLast4);
  });
});
