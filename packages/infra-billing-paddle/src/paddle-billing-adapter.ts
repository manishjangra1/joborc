/**
 * @joborc/infra-billing-paddle — Paddle Billing Adapter
 * Uses Paddle Billing REST API (api.paddle.com / sandbox-api.paddle.com).
 */

import { PaddleBillingPort } from '@joborc/application-billing';
import { PaddleSignatureInvalidError } from '@joborc/domain-billing';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface PaddleBillingAdapterConfig {
  apiKey: string;
  webhookSecret: string;
  env: 'sandbox' | 'production';
  /** Keys like `pro_month`, `team_year` mapped to Paddle price IDs */
  priceIds: Record<string, string>;
  clientToken?: string;
  /** Optional template with `{customerId}` / `{paddleCustomerId}` placeholders */
  customerPortalUrlTemplate?: string;
}

type PaddleApiResponse<T> = {
  data: T;
  meta?: Record<string, unknown>;
  error?: { detail?: string; code?: string };
};

export class PaddleBillingAdapter implements PaddleBillingPort {
  private readonly baseUrl: string;

  constructor(private readonly config: PaddleBillingAdapterConfig) {
    this.baseUrl =
      config.env === 'sandbox'
        ? 'https://sandbox-api.paddle.com'
        : 'https://api.paddle.com';
  }

  private isFakeMode(): boolean {
    if (this.config.env === 'production') return false;
    return !this.config.apiKey || this.config.apiKey.startsWith('test_');
  }

  private fakeCustomerId(organizationId: string): string {
    return `ctm_${organizationId.replace(/-/g, '').slice(0, 12)}`;
  }

  private fakeTransactionId(organizationId: string, planCode: string): string {
    return `txn_${organizationId.replace(/-/g, '').slice(0, 8)}_${planCode}`;
  }

  async ensureCustomer(
    organizationId: string,
    email?: string
  ): Promise<{ paddleCustomerId: string }> {
    if (this.isFakeMode()) {
      return { paddleCustomerId: this.fakeCustomerId(organizationId) };
    }

    // Paddle requires email on POST /customers; portal/checkout must always supply it.
    if (!email?.trim()) {
      throw new Error('Customer email is required to create or look up a Paddle customer');
    }
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await this.findCustomerByEmail(organizationId, normalizedEmail);
    if (existing) {
      return { paddleCustomerId: existing };
    }

    try {
      const created = await this.apiRequest<{ id: string }>('POST', '/customers', {
        email: normalizedEmail,
        custom_data: { organization_id: organizationId },
      });
      if (!created?.id) {
        throw new Error('Paddle ensureCustomer failed: missing customer id');
      }
      return { paddleCustomerId: created.id };
    } catch (err) {
      // Concurrent create or email already exists in this Paddle account.
      const retry = await this.findCustomerByEmail(organizationId, normalizedEmail);
      if (retry) {
        return { paddleCustomerId: retry };
      }
      throw err;
    }
  }

  private async findCustomerByEmail(
    organizationId: string,
    email: string
  ): Promise<string | null> {
    const listed = await this.apiRequest<
      | Array<{
          id: string;
          email?: string;
          custom_data?: Record<string, unknown> | null;
        }>
      | {
          id: string;
          email?: string;
          custom_data?: Record<string, unknown> | null;
        }
    >('GET', `/customers?email=${encodeURIComponent(email)}`);

    const customers = Array.isArray(listed) ? listed : listed ? [listed] : [];
    const orgMatch = customers.find(
      (c) => c.custom_data?.['organization_id'] === organizationId
    );
    if (orgMatch?.id) return orgMatch.id;
    // Reuse the email's existing customer rather than failing on duplicate create.
    return customers[0]?.id ?? null;
  }

  async verifyWebhookSignature(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ eventId: string; eventType: string; data: Record<string, unknown> }> {
    // Paddle-Signature: ts=<unix>;h1=<hex> (signed payload is `${ts}:${rawBody}`)
    const parts = signatureHeader.split(';');
    let timestamp = '';
    const signatures: string[] = [];

    for (const part of parts) {
      const trimmed = part.trim();
      const eq = trimmed.indexOf('=');
      if (eq < 0) continue;
      const k = trimmed.slice(0, eq);
      const v = trimmed.slice(eq + 1);
      if (k === 'ts') timestamp = v;
      if (k === 'h1' && v) signatures.push(v);
    }

    if (!timestamp || signatures.length === 0) {
      throw new PaddleSignatureInvalidError(
        'Missing timestamp or signature in Paddle-Signature header'
      );
    }

    if (!this.config.webhookSecret) {
      throw new PaddleSignatureInvalidError('Paddle webhook secret is not configured');
    }

    const signedPayload = `${timestamp}:${rawBody}`;
    const expectedSignature = createHmac('sha256', this.config.webhookSecret)
      .update(signedPayload, 'utf8')
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'hex');
    let matched = false;
    for (const signature of signatures) {
      const incomingBuf = Buffer.from(signature, 'hex');
      if (
        expectedBuf.length === incomingBuf.length &&
        timingSafeEqual(expectedBuf, incomingBuf)
      ) {
        matched = true;
        break;
      }
    }

    if (!matched) {
      throw new PaddleSignatureInvalidError('Paddle signature verification failed');
    }

    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const dataRaw = payload['data'];
    const data =
      dataRaw && typeof dataRaw === 'object' && !Array.isArray(dataRaw)
        ? (dataRaw as Record<string, unknown>)
        : {};

    return {
      eventId: String(payload['event_id'] ?? payload['id'] ?? `evt_${Date.now()}`),
      eventType: String(payload['event_type'] ?? payload['type'] ?? 'unknown'),
      data,
    };
  }

  async createCheckoutSession(
    organizationId: string,
    planCode: string,
    interval: 'month' | 'year',
    successUrl: string,
    customerEmail?: string
  ): Promise<{ transactionId: string; checkoutUrl?: string }> {
    void successUrl; // overlay success URL is set client-side via Paddle.js settings
    const priceKey = `${planCode}_${interval}`;
    const priceId =
      this.config.priceIds[priceKey] ??
      this.config.priceIds[`${planCode}:${interval}`] ??
      this.config.priceIds[planCode];

    if (this.isFakeMode()) {
      const transactionId = this.fakeTransactionId(organizationId, planCode);
      return {
        transactionId,
        checkoutUrl: `https://checkout.paddle.com/test/${transactionId}?success=${encodeURIComponent(successUrl)}`,
      };
    }

    if (!priceId) {
      throw new Error(`No Paddle price configured for plan '${planCode}' interval '${interval}'`);
    }

    const { paddleCustomerId } = await this.ensureCustomer(organizationId, customerEmail);

    // Overlay checkout (Paddle.js) does not need checkout.url on the transaction.
    // Passing an unapproved domain (e.g. http://localhost:3000) causes 400s.
    // Default payment link in Paddle dashboard still required — use https://localhost/
    const payload: Record<string, unknown> = {
      items: [{ price_id: priceId, quantity: 1 }],
      customer_id: paddleCustomerId,
      custom_data: { organization_id: organizationId, plan_code: planCode },
      collection_mode: 'automatic',
    };

    const created = await this.apiRequest<{
      id: string;
      checkout?: { url?: string };
    }>('POST', '/transactions', payload);

    if (!created?.id) {
      throw new Error('Paddle createCheckoutSession failed: missing transaction id');
    }

    return {
      transactionId: created.id,
      checkoutUrl: created.checkout?.url,
    };
  }

  async createCustomerPortalUrl(
    paddleCustomerId: string
  ): Promise<{ portalUrl: string }> {
    if (this.isFakeMode()) {
      const template =
        this.config.customerPortalUrlTemplate ??
        'https://customer-portal.paddle.com/test/{customerId}';
      return {
        portalUrl: template
          .replaceAll('{customerId}', paddleCustomerId)
          .replaceAll('{paddleCustomerId}', paddleCustomerId),
      };
    }

    try {
      const session = await this.apiRequest<{
        id: string;
        urls?: { general?: { overview?: string } };
      }>('POST', `/customers/${encodeURIComponent(paddleCustomerId)}/portal-sessions`, {});

      const overview = session?.urls?.general?.overview;
      if (overview) {
        return { portalUrl: overview };
      }
    } catch {
      // Fall through to dashboard URL template
    }

    const template = this.config.customerPortalUrlTemplate;
    if (!template) {
      throw new Error(
        'Paddle portal session unavailable and PADDLE_CUSTOMER_PORTAL_URL is not configured'
      );
    }

    return {
      portalUrl: template
        .replaceAll('{customerId}', paddleCustomerId)
        .replaceAll('{paddleCustomerId}', paddleCustomerId),
    };
  }

  private async apiRequest<T>(
    method: string,
    path: string,
    body?: Record<string, unknown>
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.config.apiKey}`,
      'Content-Type': 'application/json',
    };

    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const json = (await res.json()) as PaddleApiResponse<T> | T;
    if (!res.ok) {
      const err =
        json && typeof json === 'object' && 'error' in json
          ? (json as PaddleApiResponse<T>).error
          : undefined;
      throw new Error(
        `Paddle API ${method} ${path} failed (${res.status}): ${err?.detail ?? res.statusText}`
      );
    }

    if (json && typeof json === 'object' && 'data' in json) {
      return (json as PaddleApiResponse<T>).data;
    }
    return json as T;
  }
}
