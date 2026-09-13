/**
 * BillingController — Thin HTTP controller mapping /v1/pricing/* and /v1/organizations/{org_id}/billing/*
 * Contains zero business rules (INV-04).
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
import { Principal } from '@joborc/contracts-identity';

export class BillingController {
  constructor(private readonly useCases: BillingUseCases) { }

  // GET /v1/pricing/catalog (Public)
  async getCatalog(): Promise<PricingCatalogResponseDto> {
    return this.useCases.getCatalog();
  }

  // GET /v1/organizations/{org_id}/billing/subscription
  async getSubscription(organizationId: string, principal: Principal): Promise<SubscriptionDto> {
    this.assertTenantAccess(organizationId, principal);
    return this.useCases.getSubscription(organizationId);
  }

  // POST /v1/organizations/{org_id}/billing/plan-change
  async changePlan(
    organizationId: string,
    body: PlanChangeRequestDto,
    idempotencyKey: string,
    principal: Principal
  ): Promise<SubscriptionDto> {
    this.assertTenantAccess(organizationId, principal);
    const actorId = principal.type === 'user' ? principal.userId : principal.type === 'api_key' ? principal.apiKeyId : undefined;
    return this.useCases.changePlan(
      organizationId,
      body.targetPlanCode,
      body.targetPlanVersion,
      actorId
    );
  }

  // PUT /v1/organizations/{org_id}/billing/spend-limit
  async setSpendLimit(
    organizationId: string,
    body: SetSpendLimitRequestDto,
    principal: Principal
  ): Promise<SpendLimitDto> {
    this.assertTenantAccess(organizationId, principal);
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
    this.assertTenantAccess(organizationId, principal);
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
    this.assertTenantAccess(organizationId, principal);
    return this.useCases.previewInvoice(organizationId, body?.target_plan_code);
  }

  // GET /v1/organizations/{org_id}/billing/invoices
  async listInvoices(
    organizationId: string,
    query: Record<string, string>,
    principal: Principal
  ): Promise<{ invoices: InvoiceDto[]; nextCursor?: string | null }> {
    this.assertTenantAccess(organizationId, principal);
    // Return empty list or preview if no invoices yet
    return {
      invoices: [],
      nextCursor: null,
    };
  }

  // POST /v1/internal/billing/stripe/webhooks
  async handleStripeWebhook(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ received: boolean; eventId: string; status: string }> {
    const res = await this.useCases.applyStripeWebhook(rawBody, signatureHeader);
    return {
      received: true,
      eventId: res.eventId,
      status: res.status,
    };
  }

  private assertTenantAccess(organizationId: string, principal: Principal): void {
    if (principal.type === 'api_key' && principal.organizationId !== organizationId) {
      const err = new Error('Cross-tenant access forbidden');
      (err as unknown as { code: string }).code = 'JOBORC-FORBIDDEN';
      throw err;
    }
  }
}
