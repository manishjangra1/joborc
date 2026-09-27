/**
 * BillingController — Thin HTTP controller mapping /v1/pricing/* and /v1/organizations/{org_id}/billing/*
 * Contains zero business rules (INV-04). AuthZ via AuthorizePort.
 * Cited from /docs/04-backend/billing/api.md.
 */

import { BillingUseCases } from '@joborc/application-billing';
import {
  PricingCatalogResponseDto,
  SubscriptionDto,
  SpendLimitDto,
  PeriodUsageSummaryDto,
  InvoiceDto,
  InvoicePreviewResponseDto,
  PlanChangeRequestDto,
  SetSpendLimitRequestDto,
} from '@joborc/contracts-billing';
import { IDENTITY_ERROR_CODES, Principal } from '@joborc/contracts-identity';
import type { AuthorizePort, UserRepository } from '@joborc/application-identity';
import { requireOrgPermission } from '../require-permission.js';

export class BillingController {
  constructor(
    private readonly useCases: BillingUseCases,
    private readonly userRepo?: UserRepository,
    private readonly authz?: AuthorizePort,
  ) { }

  private async requireBillingRead(organizationId: string, principal: Principal): Promise<void> {
    if (!this.authz) {
      const err = new Error('Authorization service not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    await requireOrgPermission(this.authz, principal, 'billing:read', organizationId);
  }

  private async requireBillingManage(organizationId: string, principal: Principal): Promise<void> {
    if (!this.authz) {
      const err = new Error('Authorization service not configured');
      (err as unknown as { code: string }).code = 'JOBORC-AUTH-FORBIDDEN';
      throw err;
    }
    await requireOrgPermission(this.authz, principal, 'billing:manage', organizationId);
  }

  // GET /v1/pricing/catalog (Public)
  async getCatalog(): Promise<PricingCatalogResponseDto> {
    return this.useCases.getCatalog();
  }

  // GET /v1/organizations/{org_id}/billing/subscription
  async getSubscription(organizationId: string, principal: Principal): Promise<SubscriptionDto> {
    await this.requireBillingRead(organizationId, principal);
    return this.useCases.getSubscription(organizationId);
  }

  // POST /v1/organizations/{org_id}/billing/plan-change
  async changePlan(
    organizationId: string,
    body: PlanChangeRequestDto,
    idempotencyKey: string,
    principal: Principal
  ): Promise<SubscriptionDto> {
    await this.requireBillingManage(organizationId, principal);
    await this.assertEmailVerifiedForUserMutations(principal);
    if (!idempotencyKey?.trim()) {
      const err = new Error('Idempotency-Key header is required for plan changes');
      (err as unknown as { code: string }).code = 'JOBORC-VALIDATION-IDEMPOTENCY_KEY';
      throw err;
    }
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.changePlan(
      organizationId,
      body.targetPlanCode,
      body.targetPlanVersion,
      actorId,
      idempotencyKey.trim(),
    );
  }

  // PUT /v1/organizations/{org_id}/billing/spend-limit
  async setSpendLimit(
    organizationId: string,
    body: SetSpendLimitRequestDto,
    principal: Principal
  ): Promise<SpendLimitDto> {
    await this.requireBillingManage(organizationId, principal);
    await this.assertEmailVerifiedForUserMutations(principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.setSpendLimit(
      organizationId,
      {
        amountCents: body.amountCents,
        mode: body.mode,
        overageEnabled: body.overageEnabled,
      },
      actorId
    );
  }

  // GET /v1/organizations/{org_id}/billing/usage
  async getUsage(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<PeriodUsageSummaryDto> {
    await this.requireBillingRead(organizationId, principal);
    const start = query['period_start'] ? new Date(query['period_start']) : undefined;
    const end = query['period_end'] ? new Date(query['period_end']) : undefined;
    return this.useCases.getUsageSummary(organizationId, start, end);
  }

  // POST /v1/organizations/{org_id}/billing/preview
  async previewInvoice(
    organizationId: string,
    body: { target_plan_code?: string },
    principal: Principal
  ): Promise<InvoicePreviewResponseDto> {
    await this.requireBillingRead(organizationId, principal);
    return this.useCases.previewInvoice(organizationId, body?.target_plan_code);
  }

  // GET /v1/organizations/{org_id}/billing/invoices
  async listInvoices(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<{ invoices: InvoiceDto[]; nextCursor?: string | null }> {
    await this.requireBillingRead(organizationId, principal);
    const limit = query['limit'] ? Number.parseInt(query['limit'], 10) : undefined;
    return this.useCases.listInvoices(organizationId, {
      limit: Number.isFinite(limit) ? limit : undefined,
      cursor: query['cursor'],
    });
  }

  // POST /v1/organizations/{org_id}/billing/checkout
  async createCheckout(
    organizationId: string,
    body: {
      targetPlanCode?: string;
      target_plan_code?: string;
      billingInterval?: 'month' | 'year';
      billing_interval?: 'month' | 'year';
      successUrl?: string;
      success_url?: string;
      customerEmail?: string;
      customer_email?: string;
    },
    principal: Principal
  ): Promise<{ transactionId: string; checkoutUrl?: string }> {
    await this.requireBillingManage(organizationId, principal);
    await this.assertEmailVerifiedForUserMutations(principal);
    const targetPlanCode = body.targetPlanCode ?? body.target_plan_code;
    if (!targetPlanCode) {
      throw new Error('targetPlanCode is required');
    }
    const interval = body.billingInterval ?? body.billing_interval ?? 'month';
    const successUrl = body.successUrl ?? body.success_url ?? '';
    if (!successUrl) {
      throw new Error('successUrl is required');
    }
    let customerEmail = body.customerEmail ?? body.customer_email;
    if (!customerEmail && principal.type === 'user' && this.userRepo) {
      const user = await this.userRepo.findActiveById(principal.userId);
      customerEmail = user?.email;
    }
    return this.useCases.createCheckout(
      organizationId,
      targetPlanCode,
      interval,
      successUrl,
      customerEmail,
    );
  }

  // POST /v1/organizations/{org_id}/billing/portal
  async createCustomerPortal(
    organizationId: string,
    _body: { returnUrl?: string; return_url?: string } | undefined,
    principal: Principal
  ): Promise<{ portalUrl: string }> {
    await this.requireBillingManage(organizationId, principal);
    await this.assertEmailVerifiedForUserMutations(principal);
    let customerEmail: string | undefined;
    if (principal.type === 'user' && this.userRepo) {
      const user = await this.userRepo.findActiveById(principal.userId);
      customerEmail = user?.email;
    }
    return this.useCases.createCustomerPortal(organizationId, customerEmail);
  }

  // POST /v1/webhooks/paddle (and legacy stripe aliases)
  async handlePaddleWebhook(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ received: boolean; eventId: string; status: string }> {
    const res = await this.useCases.applyPaddleWebhook(rawBody, signatureHeader);
    return {
      received: true,
      eventId: res.eventId,
      status: res.status,
    };
  }

  /** @deprecated Use handlePaddleWebhook */
  async handleStripeWebhook(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ received: boolean; eventId: string; status: string }> {
    return this.handlePaddleWebhook(rawBody, signatureHeader);
  }

  /**
   * Dashboard billing mutations require a verified email (docs/04-backend/auth/README.md).
   * API-key principals are exempt (machine credentials created by a logged-in user).
   */
  private async assertEmailVerifiedForUserMutations(principal: Principal): Promise<void> {
    if (principal.type !== 'user' || !this.userRepo) return;
    const user = await this.userRepo.findActiveById(principal.userId);
    if (!user?.emailVerifiedAt) {
      const err = new Error('Verify your email before changing billing settings');
      (err as unknown as { code: string }).code = IDENTITY_ERROR_CODES.AUTH_EMAIL_NOT_VERIFIED;
      throw err;
    }
  }
}
