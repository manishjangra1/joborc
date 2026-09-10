import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WebhookEndpoint, WebhookDelivery, HmacSigner, SsrfGuard } from './index.js';

describe('Domain Notifications Aggregates & Invariants', () => {
  it('blocks private IP ranges and localhost in SSRF guard', () => {
    assert.throws(() => SsrfGuard.validateUrl('http://localhost:8080/webhook', true));
    assert.throws(() => SsrfGuard.validateUrl('http://127.0.0.1:3000/webhook', true));
    assert.throws(() => SsrfGuard.validateUrl('http://169.254.169.254/metadata', true));
    assert.throws(() => SsrfGuard.validateUrl('https://10.0.0.1/hook'));
    assert.throws(() => SsrfGuard.validateUrl('https://172.16.0.1/hook'));
    assert.throws(() => SsrfGuard.validateUrl('https://192.168.1.1/hook'));

    const parsed = SsrfGuard.validateUrl('https://api.myapp.com/webhooks/jobinn');
    assert.equal(parsed.hostname, 'api.myapp.com');
  });

  it('generates secret and matches event filters', () => {
    const { rawSecret, last4 } = WebhookEndpoint.generateSecret();
    assert.ok(rawSecret.startsWith('whsec_'));
    assert.equal(rawSecret.slice(-4), last4);

    const endpoint = new WebhookEndpoint({
      id: 'ep_1',
      organizationId: 'org_1',
      url: 'https://api.myapp.com/webhook',
      status: 'enabled',
      secretCiphertext: 'enc_sec',
      secretLast4: last4,
      eventFilters: ['job.*'],
    });

    assert.equal(endpoint.matchesEvent('job.completed'), true);
    assert.equal(endpoint.matchesEvent('job.failed'), true);
    assert.equal(endpoint.matchesEvent('schedule.fired'), false);
  });

  it('manages webhook delivery entity state and failure progression', () => {
    const delivery = new WebhookDelivery({
      organizationId: 'org_1',
      endpointId: 'ep_1',
      eventId: 'evt_1',
      eventType: 'job.failed',
      payload: { jobId: 'j_1' },
    });

    assert.equal(delivery.attempt, 0);
    assert.equal(delivery.status, 'pending');

    delivery.recordFailure(500, 'Internal Server Error');
    assert.equal(delivery.attempt, 1);
    assert.equal(delivery.status, 'pending');
    assert.equal(delivery.httpStatus, 500);
  });

  it('signs and verifies payload with single and dual secrets', () => {
    const sec1 = 'whsec_secret_one';
    const sec2 = 'whsec_secret_two';
    const ts = 1700000000;
    const body = '{"hello":"world"}';

    const sig1 = HmacSigner.sign(sec1, ts, body);
    const sig2 = HmacSigner.sign(sec2, ts, body);
    const header = HmacSigner.formatHeader([sig1, sig2]);

    assert.equal(HmacSigner.verify(sec1, header, ts, body, 300, ts), true);
    assert.equal(HmacSigner.verify(sec2, header, ts, body, 300, ts), true);
    assert.equal(HmacSigner.verify('whsec_invalid', header, ts, body, 300, ts), false);
  });
});
