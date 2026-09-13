/**
 * @joborc/infra-billing-stripe — Stripe Adapter
 * Complies with /docs/04-backend/billing/README.md and /docs/01-engineering/09-api-standards.md §12.6
 */

import { StripeBillingPort } from '@joborc/application-billing';
import { StripeSignatureInvalidError } from '@joborc/domain-billing';
import { createHmac, timingSafeEqual } from 'node:crypto';

export class StripeBillingAdapter implements StripeBillingPort {
  constructor(
    private readonly webhookSecret: string = 'whsec_test_stripe_secret',
    private readonly apiKey: string = 'sk_test_stripe_key'
  ) { }

  async ensureCustomer(organizationId: string, email?: string): Promise<{ stripeCustomerId: string }> {
    return {
      stripeCustomerId: `cus_${organizationId.slice(0, 12)}`,
    };
  }

  async verifyWebhookSignature(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ eventId: string; eventType: string; data: Record<string, unknown> }> {
    // Format: t=1234567,v1=hexsignature
    const parts = signatureHeader.split(',');
    let timestamp = '';
    let signature = '';

    for (const part of parts) {
      const [k, v] = part.split('=');
      if (k === 't') timestamp = v ?? '';
      if (k === 'v1') signature = v ?? '';
    }

    if (!timestamp || !signature) {
      throw new StripeSignatureInvalidError('Missing timestamp or signature in Stripe-Signature header');
    }

    const signedPayload = `${timestamp}.${rawBody}`;
    const expectedSignature = createHmac('sha256', this.webhookSecret)
      .update(signedPayload, 'utf8')
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'hex');
    const incomingBuf = Buffer.from(signature, 'hex');

    if (
      expectedBuf.length !== incomingBuf.length ||
      !timingSafeEqual(expectedBuf, incomingBuf)
    ) {
      throw new StripeSignatureInvalidError('Stripe signature verification failed');
    }

    const payload = JSON.parse(rawBody);
    return {
      eventId: payload.id ?? `evt_${Date.now()}`,
      eventType: payload.type ?? 'unknown',
      data: payload.data?.object ?? payload.data ?? {},
    };
  }

  async createCheckoutSession(
    organizationId: string,
    planCode: string,
    interval: 'month' | 'year' = 'month'
  ): Promise<{ checkoutUrl: string }> {
    return {
      checkoutUrl: `https://checkout.stripe.com/c/pay/cs_test_${organizationId}_${planCode}_${interval}`,
    };
  }
}
