/**
 * @joborc/infra-billing-stripe — Deprecated Stripe Adapter
 * Prefer @joborc/infra-billing-paddle. Kept for transitional builds.
 */

import { PaddleBillingPort } from '@joborc/application-billing';
import { PaddleSignatureInvalidError } from '@joborc/domain-billing';
import { createHmac, timingSafeEqual } from 'node:crypto';

/** @deprecated Use PaddleBillingAdapter from @joborc/infra-billing-paddle */
export class StripeBillingAdapter implements PaddleBillingPort {
  constructor(
    private readonly webhookSecret: string = 'whsec_test_stripe_secret',
    private readonly apiKey: string = 'sk_test_stripe_key'
  ) { }

  async ensureCustomer(organizationId: string, _email?: string): Promise<{ paddleCustomerId: string }> {
    return {
      paddleCustomerId: `ctm_${organizationId.slice(0, 12)}`,
    };
  }

  async verifyWebhookSignature(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ eventId: string; eventType: string; data: Record<string, unknown> }> {
    // Accept legacy Stripe-style headers for transitional tests, else Paddle format
    if (signatureHeader.includes('v1=') && signatureHeader.includes('t=')) {
      const parts = signatureHeader.split(',');
      let timestamp = '';
      let signature = '';
      for (const part of parts) {
        const [k, v] = part.split('=');
        if (k === 't') timestamp = v ?? '';
        if (k === 'v1') signature = v ?? '';
      }
      if (!timestamp || !signature) {
        throw new PaddleSignatureInvalidError('Missing timestamp or signature');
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
        throw new PaddleSignatureInvalidError('Signature verification failed');
      }
      const payload = JSON.parse(rawBody);
      return {
        eventId: payload.id ?? payload.event_id ?? `evt_${Date.now()}`,
        eventType: payload.type ?? payload.event_type ?? 'unknown',
        data: payload.data?.object ?? payload.data ?? {},
      };
    }

    const parts = signatureHeader.split(';');
    let timestamp = '';
    let signature = '';
    for (const part of parts) {
      const [k, v] = part.trim().split('=');
      if (k === 'ts') timestamp = v ?? '';
      if (k === 'h1') signature = v ?? '';
    }
    if (!timestamp || !signature) {
      throw new PaddleSignatureInvalidError('Missing timestamp or signature in Paddle-Signature header');
    }
    const signedPayload = `${timestamp}:${rawBody}`;
    const expectedSignature = createHmac('sha256', this.webhookSecret)
      .update(signedPayload, 'utf8')
      .digest('hex');
    const expectedBuf = Buffer.from(expectedSignature, 'hex');
    const incomingBuf = Buffer.from(signature, 'hex');
    if (
      expectedBuf.length !== incomingBuf.length ||
      !timingSafeEqual(expectedBuf, incomingBuf)
    ) {
      throw new PaddleSignatureInvalidError('Paddle signature verification failed');
    }
    const payload = JSON.parse(rawBody);
    return {
      eventId: payload.event_id ?? payload.id ?? `evt_${Date.now()}`,
      eventType: payload.event_type ?? payload.type ?? 'unknown',
      data: payload.data ?? {},
    };
  }

  async createCheckoutSession(
    organizationId: string,
    planCode: string,
    interval: 'month' | 'year' = 'month',
    successUrl = 'https://example.com/billing/success',
    _customerEmail?: string
  ): Promise<{ transactionId: string; checkoutUrl?: string }> {
    const transactionId = `txn_${organizationId.slice(0, 8)}_${planCode}`;
    return {
      transactionId,
      checkoutUrl: `https://checkout.stripe.com/c/pay/cs_test_${organizationId}_${planCode}_${interval}?success=${encodeURIComponent(successUrl)}`,
    };
  }

  async createCustomerPortalUrl(paddleCustomerId: string): Promise<{ portalUrl: string }> {
    return { portalUrl: `https://billing.stripe.com/p/session/test_${paddleCustomerId}` };
  }
}
