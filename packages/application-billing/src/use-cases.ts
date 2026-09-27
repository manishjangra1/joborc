/**
 * @joborc/application-billing — Application Use-Cases & Handlers
 */

import {
  Plan,
  Subscription,
  SpendLimit,
  EntitlementSnapshot,
  EntitlementEvaluator,
  UsageRecord,
  Invoice,
  generateUuidV7,
  QuotaExceededError,
  SpendLimitHitError,
  FeatureDisabledError,
} from '@joborc/domain-billing';
import {
  PlanRepository,
  SubscriptionRepository,
  SpendLimitRepository,
  UsageRecordRepository,
  InvoiceRepository,
  EntitlementCachePort,
  PaddleBillingPort,
  OutboxPort,
  AuditPort,
  ClockPort,
  PlanChangeIdempotencyPort,
} from './ports.js';
import { createHash } from 'node:crypto';
import {
  PlanCatalogItemDto,
  PricingCatalogResponseDto,
  SubscriptionDto,
  SpendLimitDto,
  EntitlementSnapshotDto,
  PeriodUsageSummaryDto,
  InvoiceDto,
  InvoiceLineItemDto,
  InvoicePreviewResponseDto,
  BILLING_EVENT_TYPES,
} from '@joborc/contracts-billing';

function toIso(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid date value for ISO conversion: ${String(value)}`);
  }
  return d.toISOString();
}

function extractPaddlePaymentTotals(data: Record<string, unknown>): {
  totalCents: number;
  currency: string;
  hostedUrl: string | null;
} {
  const details =
    data.details && typeof data.details === 'object'
      ? (data.details as Record<string, unknown>)
      : {};
  const totals =
    details.totals && typeof details.totals === 'object'
      ? (details.totals as Record<string, unknown>)
      : data.totals && typeof data.totals === 'object'
        ? (data.totals as Record<string, unknown>)
        : {};
  const raw = totals.grand_total ?? totals.total ?? totals.subtotal ?? '0';
  const totalCents = Number.parseInt(String(raw).replace(/[^\d-]/g, ''), 10) || 0;
  const currency = String(
    totals.currency_code ?? data.currency_code ?? 'USD'
  ).toLowerCase();
  const checkout =
    data.checkout && typeof data.checkout === 'object'
      ? (data.checkout as Record<string, unknown>)
      : {};
  const hostedUrl =
    (typeof checkout.url === 'string' && checkout.url) ||
    (typeof data.invoice_url === 'string' && data.invoice_url) ||
    null;
  return { totalCents, currency, hostedUrl };
}

export interface BillingUseCasesDependencies {
  planRepo: PlanRepository;
  subscriptionRepo: SubscriptionRepository;
  spendLimitRepo: SpendLimitRepository;
  usageRecordRepo: UsageRecordRepository;
  invoiceRepo: InvoiceRepository;
  entitlementCache: EntitlementCachePort;
  paddlePort?: PaddleBillingPort;
  /** @deprecated Use paddlePort */
  stripePort?: PaddleBillingPort;
  outbox: OutboxPort;
  audit: AuditPort;
  clock: ClockPort;
  planChangeIdempotency?: PlanChangeIdempotencyPort;
}

export class BillingUseCases {
  constructor(private readonly deps: BillingUseCasesDependencies) { }

  // 1. Authorize Enqueue
  async authorizeEnqueue(
    organizationId: string,
    units = 1
  ): Promise<{ allowed: boolean; code?: string; reason?: string; overage?: boolean }> {
    const snapshot = await this.getEntitlementSnapshot(organizationId);

    // Estimate current spend for spend-cap check if on overage
    let currentSpendCents = 0;
    if (snapshot.planTier !== 'free' && snapshot.overageAllowed && snapshot.spendLimitCents !== null) {
      const overageExecutions = Math.max(0, snapshot.usedExecutions - snapshot.includedExecutions);
      // Rough execution rate approx 100 micros ($0.0001) per exec -> 10,000 exec = $1 (100 cents)
      currentSpendCents = Math.floor((overageExecutions * 100) / 10000);
    }

    return EntitlementEvaluator.authorizeEnqueue(snapshot, units, currentSpendCents);
  }

  // 2. Get Entitlement Snapshot (cached)
  async getEntitlementSnapshot(organizationId: string): Promise<EntitlementSnapshot> {
    const cached = await this.deps.entitlementCache.get(organizationId);
    if (cached) {
      return cached;
    }

    let sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    if (!sub) {
      // Auto-provision Free subscription if missing
      sub = Subscription.createDefaultFree(organizationId);
      await this.deps.subscriptionRepo.save(sub);
    }

    const plan = await this.deps.planRepo.findPlan(sub.planCode, sub.planVersion);
    if (!plan) {
      throw new Error(`Plan '${sub.planCode}' v${sub.planVersion} not found in catalog`);
    }

    const usedExecutions = await this.deps.usageRecordRepo.sumQuantity(
      organizationId,
      'executions',
      sub.currentPeriodStart,
      sub.currentPeriodEnd
    );

    const spendLimit = await this.deps.spendLimitRepo.findByOrgId(organizationId);
    const snapshot = EntitlementEvaluator.buildSnapshot(sub, plan, usedExecutions, 1, spendLimit);

    await this.deps.entitlementCache.set(organizationId, snapshot, 60); // 60s cache TTL
    return snapshot;
  }

  // 3. Record Usage (idempotent metering)
  async recordUsage(input: {
    dedupeKey: string;
    organizationId: string;
    projectId?: string | null;
    dimension: string;
    quantity: number;
    occurredAt?: Date;
    resourceType?: string | null;
    resourceId?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<{ applied: boolean; record: UsageRecord }> {
    let sub = await this.deps.subscriptionRepo.findByOrgId(input.organizationId);
    if (!sub) {
      sub = Subscription.createDefaultFree(input.organizationId);
      await this.deps.subscriptionRepo.save(sub);
    }

    const record = new UsageRecord({
      organizationId: input.organizationId,
      projectId: input.projectId ?? null,
      dimension: input.dimension,
      quantity: input.quantity,
      occurredAt: input.occurredAt ?? this.deps.clock.now(),
      billingPeriodStart: sub.currentPeriodStart,
      dedupeKey: input.dedupeKey,
      resourceType: input.resourceType ?? null,
      resourceId: input.resourceId ?? null,
      metadata: input.metadata ?? {},
    });

    const result = await this.deps.usageRecordRepo.insertIdempotent(record);

    if (result.applied) {
      // Check usage threshold (e.g. 80% watermark)
      const plan = await this.deps.planRepo.findPlan(sub.planCode, sub.planVersion);
      if (plan && plan.getIncludedQuota(input.dimension) > 0) {
        const totalUsed = await this.deps.usageRecordRepo.sumQuantity(
          input.organizationId,
          input.dimension,
          sub.currentPeriodStart,
          sub.currentPeriodEnd
        );
        const included = plan.getIncludedQuota(input.dimension);
        const ratio = totalUsed / included;
        if (ratio >= 0.8 && ratio < 1.0) {
          await this.deps.outbox.publish({
            eventType: BILLING_EVENT_TYPES.USAGE_THRESHOLD,
            organizationId: input.organizationId,
            data: {
              organizationId: input.organizationId,
              dimension: input.dimension,
              usedQuantity: totalUsed,
              includedQuantity: included,
              thresholdPercent: 80,
            },
          });
        }
      }
    }

    return result;
  }

  // 4. Get Pricing Catalog
  async getCatalog(): Promise<PricingCatalogResponseDto> {
    const plans = await this.deps.planRepo.listPublicPlans();
    return {
      object: 'pricing_catalog',
      plans: plans.map((p) => ({
        id: `plan_${p.code}_v${p.version}`,
        code: p.code,
        version: p.version,
        tier: p.code as 'free' | 'pro' | 'team' | 'enterprise',
        displayName: p.name,
        description: p.description,
        isPublic: p.isPublic,
        allowsOverage: p.allowsOverage,
        prices: p.prices.map((pr) => ({
          id: pr.id,
          interval: pr.interval,
          amountCents: pr.unitAmountCents,
          currency: pr.currency,
          paddlePriceId: pr.paddlePriceId ?? pr.stripePriceId,
          stripePriceId: pr.stripePriceId ?? pr.paddlePriceId,
        })),
        includedQuotas: Array.from(p.includedQuotas.entries()).map(([dim, qty]) => ({
          dimension: dim,
          quantity: qty,
        })),
        overageRates: Array.from(p.overageRates.entries()).map(([dim, rate]) => ({
          dimension: dim,
          unitAmountMicros: rate,
        })),
        features: Object.fromEntries(
          Array.from(p.features.entries()).map(([k, v]) => [
            k,
            v.limitValue !== undefined && v.limitValue !== null ? v.limitValue : v.isEnabled,
          ])
        ),
      })),
    };
  }

  // 5. Get Subscription
  async getSubscription(organizationId: string): Promise<SubscriptionDto> {
    let sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    if (!sub) {
      sub = Subscription.createDefaultFree(organizationId);
      await this.deps.subscriptionRepo.save(sub);
    }

    const snapshot = await this.getEntitlementSnapshot(organizationId);
    const spendLimit = await this.deps.spendLimitRepo.findByOrgId(organizationId);

    return {
      id: sub.id,
      organizationId: sub.organizationId,
      planCode: sub.planCode,
      planVersion: sub.planVersion,
      status: sub.status,
      currentPeriodStart: sub.currentPeriodStart.toISOString(),
      currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      stripeSubscriptionId: sub.stripeSubscriptionId,
      items: sub.items.map((it) => ({
        id: it.id,
        itemType: it.itemType,
        quantity: it.quantity,
        unitAmountCents: it.unitAmountCents,
        metadata: it.metadata,
      })),
      entitlements: this.mapSnapshotToDto(snapshot),
      spendLimit: spendLimit
        ? {
          organizationId: spendLimit.organizationId,
          monthlySpendCapCents: spendLimit.monthlySpendCapCents,
          overageEnabled: spendLimit.overageEnabled,
          mode: spendLimit.mode,
          updatedAt: spendLimit.updatedAt.toISOString(),
        }
        : null,
      createdAt: sub.createdAt.toISOString(),
      updatedAt: sub.updatedAt.toISOString(),
    };
  }

  // 6. Change Plan (Free/local). Paid upgrades should use createCheckout.
  async changePlan(
    organizationId: string,
    targetPlanCode: string,
    targetPlanVersion?: number,
    actorId?: string,
    idempotencyKey?: string,
  ): Promise<SubscriptionDto> {
    const plan = await this.deps.planRepo.findPlan(targetPlanCode, targetPlanVersion);
    if (!plan) {
      throw new Error(`Target plan '${targetPlanCode}' not found`);
    }

    if (plan.code !== 'free' && this.deps.paddlePort?.createCheckoutSession) {
      const err = new Error(
        'Paid plan changes require Paddle checkout. Use POST .../billing/checkout',
      );
      (err as unknown as { code: string }).code = 'JOBORC-BILLING-CHECKOUT_REQUIRED';
      throw err;
    }

    const requestHash = createHash('sha256')
      .update(JSON.stringify({ organizationId, targetPlanCode: plan.code, targetPlanVersion: plan.version }))
      .digest('hex');

    if (idempotencyKey && this.deps.planChangeIdempotency) {
      const existing = await this.deps.planChangeIdempotency.get(organizationId, idempotencyKey);
      if (existing) {
        if (existing.requestHash !== requestHash) {
          const err = new Error('Idempotency key was reused with a different plan-change payload');
          (err as unknown as { code: string }).code = 'JOBORC-IDEMPOTENCY-CONFLICT';
          throw err;
        }
        return this.getSubscription(organizationId);
      }
    }

    let sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    if (!sub) {
      sub = Subscription.createDefaultFree(organizationId);
    }

    const fromPlan = sub.planCode;
    sub.changePlan(plan.code, plan.version);
    await this.deps.subscriptionRepo.save(sub);

    if (idempotencyKey && this.deps.planChangeIdempotency) {
      const insertResult = await this.deps.planChangeIdempotency.tryInsert({
        organizationId,
        key: idempotencyKey,
        requestHash,
        resultPlanCode: plan.code,
        resultPlanVersion: plan.version,
        createdAt: this.deps.clock.now(),
      });
      if (insertResult.type === 'conflict') {
        if (insertResult.existing.requestHash !== requestHash) {
          const err = new Error('Idempotency key was reused with a different plan-change payload');
          (err as unknown as { code: string }).code = 'JOBORC-IDEMPOTENCY-CONFLICT';
          throw err;
        }
        return this.getSubscription(organizationId);
      }
    }

    await this.deps.entitlementCache.invalidate(organizationId);

    await this.deps.audit.record({
      action: 'billing.plan_changed',
      organizationId,
      actorId,
      details: { fromPlan, toPlan: plan.code, planVersion: plan.version },
    });

    await this.deps.outbox.publish({
      eventType: BILLING_EVENT_TYPES.SUBSCRIPTION_CHANGED,
      organizationId,
      data: {
        organizationId,
        subscriptionId: sub.id,
        fromPlanCode: fromPlan,
        toPlanCode: plan.code,
        planVersion: plan.version,
      },
    });

    return this.getSubscription(organizationId);
  }

  async createCheckout(
    organizationId: string,
    targetPlanCode: string,
    interval: 'month' | 'year',
    successUrl: string,
    customerEmail?: string,
  ): Promise<{ transactionId: string; checkoutUrl?: string }> {
    if (!this.deps.paddlePort?.createCheckoutSession) {
      throw new Error('Paddle checkout is not configured');
    }
    const plan = await this.deps.planRepo.findPlan(targetPlanCode);
    if (!plan || plan.code === 'free') {
      throw new Error('Checkout is only available for paid plans');
    }
    await this.deps.paddlePort.ensureCustomer(organizationId, customerEmail);
    return this.deps.paddlePort.createCheckoutSession(
      organizationId,
      targetPlanCode,
      interval,
      successUrl,
      customerEmail,
    );
  }

  async createCustomerPortal(
    organizationId: string,
    customerEmail?: string,
  ): Promise<{ portalUrl: string }> {
    if (!this.deps.paddlePort?.createCustomerPortalUrl) {
      throw new Error('Paddle customer portal is not configured');
    }
    const ensured = await this.deps.paddlePort.ensureCustomer(
      organizationId,
      customerEmail,
    );
    return this.deps.paddlePort.createCustomerPortalUrl(ensured.paddleCustomerId);
  }

  // 7. Set Spend Limit
  async setSpendLimit(
    organizationId: string,
    params: {
      amountCents: number | null;
      mode?: 'hard_stop' | 'alert_only';
      overageEnabled?: boolean;
    },
    actorId?: string
  ): Promise<SpendLimitDto> {
    let spendLimit = await this.deps.spendLimitRepo.findByOrgId(organizationId);
    if (!spendLimit) {
      spendLimit = new SpendLimit(organizationId, params.amountCents);
    }

    spendLimit.update(
      params.amountCents,
      params.overageEnabled ?? spendLimit.overageEnabled,
      params.mode ?? spendLimit.mode
    );

    await this.deps.spendLimitRepo.save(spendLimit);
    await this.deps.entitlementCache.invalidate(organizationId);

    await this.deps.audit.record({
      action: 'billing.spend_limit_updated',
      organizationId,
      actorId,
      details: {
        amountCents: spendLimit.monthlySpendCapCents,
        mode: spendLimit.mode,
        overageEnabled: spendLimit.overageEnabled,
      },
    });

    await this.deps.outbox.publish({
      eventType: BILLING_EVENT_TYPES.SPEND_LIMIT_UPDATED,
      organizationId,
      data: {
        organizationId,
        amountCents: spendLimit.monthlySpendCapCents,
        mode: spendLimit.mode,
        overageEnabled: spendLimit.overageEnabled,
      },
    });

    return {
      organizationId: spendLimit.organizationId,
      monthlySpendCapCents: spendLimit.monthlySpendCapCents,
      overageEnabled: spendLimit.overageEnabled,
      mode: spendLimit.mode,
      updatedAt: spendLimit.updatedAt.toISOString(),
    };
  }

  // 8. Get Usage Summary
  async getUsageSummary(
    organizationId: string,
    periodStart?: Date,
    periodEnd?: Date
  ): Promise<PeriodUsageSummaryDto> {
    const sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    const start = periodStart ?? sub?.currentPeriodStart ?? new Date();
    const end = periodEnd ?? sub?.currentPeriodEnd ?? new Date();
    const planCode = sub?.planCode ?? 'free';
    const plan = await this.deps.planRepo.findPlan(planCode, sub?.planVersion);

    const execUsed = await this.deps.usageRecordRepo.sumQuantity(organizationId, 'executions', start, end);
    const execInc = plan?.getIncludedQuota('executions') ?? 0;
    const execRem = execInc === -1 ? -1 : Math.max(0, execInc - execUsed);
    const execOver = execInc === -1 ? 0 : Math.max(0, execUsed - execInc);

    const le1s = await this.deps.usageRecordRepo.sumQuantity(organizationId, 'compute_b_le_1s', start, end);
    const le10s = await this.deps.usageRecordRepo.sumQuantity(organizationId, 'compute_b_le_10s', start, end);
    const le60s = await this.deps.usageRecordRepo.sumQuantity(organizationId, 'compute_b_le_60s', start, end);
    const le15m = await this.deps.usageRecordRepo.sumQuantity(organizationId, 'compute_b_le_15m', start, end);
    const gt15m = await this.deps.usageRecordRepo.sumQuantity(organizationId, 'compute_b_gt_15m', start, end);

    return {
      organizationId,
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
      planCode,
      executions: {
        used: execUsed,
        included: execInc,
        remaining: execRem,
        overage: execOver,
      },
      computeBuckets: {
        le1s,
        le10s,
        le60s,
        le15m,
        gt15m,
      },
      seats: {
        included: plan?.getIncludedQuota('seats') ?? 1,
        used: 1,
      },
      dimensions: [
        {
          dimension: 'executions',
          quantity: execUsed,
          includedQuantity: execInc,
          overageQuantity: execOver,
          unitAmountMicros: plan?.getOverageRate('executions'),
        },
      ],
    };
  }

  // 9. Preview Invoice
  async previewInvoice(
    organizationId: string,
    targetPlanCode?: string
  ): Promise<InvoicePreviewResponseDto> {
    const sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    const planCode = targetPlanCode ?? sub?.planCode ?? 'free';
    const plan = await this.deps.planRepo.findPlan(planCode);
    if (!plan) throw new Error(`Plan '${planCode}' not found`);

    const basePrice = plan.prices.find((p) => p.interval === 'month') ?? plan.prices[0];
    const baseCents = basePrice?.unitAmountCents ?? 0;

    const summary = await this.getUsageSummary(organizationId);
    const overageMicros = plan.getOverageRate('executions');
    const overageCents = Math.floor((summary.executions.overage * overageMicros) / 1000000);

    const lineItems: InvoiceLineItemDto[] = [
      {
        id: generateUuidV7(),
        lineType: 'subscription',
        dimension: null,
        description: `${plan.name} Plan Monthly Base`,
        quantity: 1,
        unitAmountCents: baseCents,
        amountCents: baseCents,
        metadata: {},
      },
    ];

    if (overageCents > 0) {
      lineItems.push({
        id: generateUuidV7(),
        lineType: 'overage',
        dimension: 'executions',
        description: `Executions Overage (${summary.executions.overage} units)`,
        quantity: summary.executions.overage,
        unitAmountCents: Math.ceil(overageMicros / 10000),
        amountCents: overageCents,
        metadata: {},
      });
    }

    const total = lineItems.reduce((acc, it) => acc + it.amountCents, 0);

    return {
      organizationId,
      estimatedTotalCents: total,
      currency: 'usd',
      lineItems,
    };
  }

  // 9b. List Invoices
  async listInvoices(
    organizationId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ invoices: InvoiceDto[]; nextCursor?: string | null }> {
    const page = await this.deps.invoiceRepo.listByOrg(organizationId, opts);
    return {
      invoices: page.invoices.map((inv) => this.mapInvoiceToDto(inv)),
      nextCursor: page.nextCursor ?? null,
    };
  }

  // 10. Close Billing Period
  async closeBillingPeriod(organizationId: string): Promise<InvoiceDto | null> {
    const sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    if (!sub || sub.status !== 'active') return null;

    const preview = await this.previewInvoice(organizationId, sub.planCode);
    const invoice = Invoice.createDraft(
      organizationId,
      sub.currentPeriodStart,
      sub.currentPeriodEnd,
      preview.currency
    );

    for (const item of preview.lineItems) {
      invoice.addLineItem({
        lineType: item.lineType,
        dimension: item.dimension ?? null,
        description: item.description,
        quantity: item.quantity,
        unitAmountCents: item.unitAmountCents,
        amountCents: item.amountCents,
        metadata: item.metadata,
      });
    }

    invoice.finalize();
    await this.deps.invoiceRepo.save(invoice);

    // Roll subscription period forward
    const newStart = new Date(sub.currentPeriodEnd);
    const newEnd = new Date(newStart);
    newEnd.setMonth(newEnd.getMonth() + 1);
    sub.currentPeriodStart = newStart;
    sub.currentPeriodEnd = newEnd;
    await this.deps.subscriptionRepo.save(sub);

    await this.deps.entitlementCache.invalidate(organizationId);

    await this.deps.outbox.publish({
      eventType: BILLING_EVENT_TYPES.INVOICE_FINALIZED,
      organizationId,
      data: {
        organizationId,
        invoiceId: invoice.id,
        periodStart: invoice.periodStart.toISOString(),
        periodEnd: invoice.periodEnd.toISOString(),
        totalCents: invoice.totalCents,
        currency: invoice.currency,
      },
    });

    return this.mapInvoiceToDto(invoice);
  }

  // 11. Apply Paddle Webhook
  private readonly processedPaddleEvents = new Set<string>();

  private get billingPort(): PaddleBillingPort | undefined {
    return this.deps.paddlePort ?? this.deps.stripePort;
  }

  async applyPaddleWebhook(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ eventId: string; status: 'applied' | 'duplicate' | 'ignored' }> {
    const port = this.billingPort;
    if (!port) {
      return { eventId: 'noop', status: 'ignored' };
    }

    const verified = await port.verifyWebhookSignature(rawBody, signatureHeader);

    if (this.processedPaddleEvents.has(verified.eventId)) {
      return { eventId: verified.eventId, status: 'duplicate' };
    }
    this.processedPaddleEvents.add(verified.eventId);

    const paidEvents = new Set([
      'invoice.paid',
      'invoice.payment_succeeded',
      'transaction.completed',
      'transaction.paid',
    ]);

    if (paidEvents.has(verified.eventType)) {
      const meta = (verified.data.metadata ??
        verified.data.custom_data ??
        {}) as { joborc_invoice_id?: string; organization_id?: string; plan_code?: string };
      const invoiceId = meta.joborc_invoice_id;
      const orgId = meta.organization_id;
      const planCode = meta.plan_code;
      if (invoiceId && orgId) {
        const inv = await this.deps.invoiceRepo.findById(orgId, invoiceId);
        if (inv) {
          inv.markPaid(String(verified.data.id ?? verified.eventId));
          await this.deps.invoiceRepo.save(inv);
        }
      }
      // Checkout custom_data carries plan_code — apply subscription upgrade after payment.
      if (orgId && planCode && planCode !== 'free') {
        const plan = await this.deps.planRepo.findPlan(planCode);
        if (plan) {
          let sub = await this.deps.subscriptionRepo.findByOrgId(orgId);
          if (!sub) {
            sub = Subscription.createDefaultFree(orgId);
          }
          sub.changePlan(plan.code, plan.version);
          await this.deps.subscriptionRepo.save(sub);
          await this.deps.entitlementCache.invalidate(orgId);
          await this.deps.audit.record({
            action: 'billing.plan_changed_via_paddle',
            organizationId: orgId,
            details: {
              toPlan: plan.code,
              planVersion: plan.version,
              paddleEventId: verified.eventId,
            },
          });
        }
      }
      // Persist a paid invoice for checkout transactions so Invoice History is populated.
      if (orgId) {
        await this.recordPaidInvoiceFromPaddleEvent(orgId, planCode, verified.data);
      }
    }

    return { eventId: verified.eventId, status: 'applied' };
  }

  private async recordPaidInvoiceFromPaddleEvent(
    organizationId: string,
    planCode: string | undefined,
    data: Record<string, unknown>
  ): Promise<void> {
    const paddleTxnId = String(data.id ?? data.transaction_id ?? '').trim();
    if (!paddleTxnId) return;

    const existing = await this.deps.invoiceRepo.findByPaddleInvoiceId(paddleTxnId);
    if (existing) return;

    const sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    const periodStart = sub?.currentPeriodStart ?? this.deps.clock.now();
    const periodEnd = sub?.currentPeriodEnd ?? (() => {
      const end = new Date(periodStart);
      end.setMonth(end.getMonth() + 1);
      return end;
    })();

    const { totalCents, currency, hostedUrl } = extractPaddlePaymentTotals(data);

    let amountCents = totalCents;
    let description = planCode
      ? `JobOrc ${planCode} plan`
      : 'JobOrc subscription';

    if (planCode) {
      const plan = await this.deps.planRepo.findPlan(planCode);
      if (plan) {
        description = `${plan.name} plan`;
        if (amountCents <= 0) {
          const monthly = plan.prices.find((p) => p.interval === 'month');
          amountCents = monthly?.unitAmountCents ?? 0;
        }
      }
    }

    if (amountCents <= 0) return;

    const invoice = Invoice.createDraft(organizationId, periodStart, periodEnd, currency);
    invoice.addLineItem({
      lineType: 'subscription',
      dimension: null,
      description,
      quantity: 1,
      unitAmountCents: amountCents,
      amountCents,
      metadata: {
        paddle_transaction_id: paddleTxnId,
        ...(planCode ? { plan_code: planCode } : {}),
      },
    });
    invoice.finalize();
    invoice.markPaid(paddleTxnId);
    invoice.hostedInvoiceUrl = hostedUrl;
    await this.deps.invoiceRepo.save(invoice);

    await this.deps.outbox.publish({
      eventType: BILLING_EVENT_TYPES.INVOICE_FINALIZED,
      organizationId,
      data: {
        organizationId,
        invoiceId: invoice.id,
        periodStart: toIso(invoice.periodStart),
        periodEnd: toIso(invoice.periodEnd),
        totalCents: invoice.totalCents,
        currency: invoice.currency,
        paddleTransactionId: paddleTxnId,
      },
    });
  }

  /** @deprecated Use applyPaddleWebhook */
  async applyStripeWebhook(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ eventId: string; status: 'applied' | 'duplicate' | 'ignored' }> {
    return this.applyPaddleWebhook(rawBody, signatureHeader);
  }

  private mapSnapshotToDto(s: EntitlementSnapshot): EntitlementSnapshotDto {
    return {
      organizationId: s.organizationId,
      planCode: s.planCode,
      planTier: s.planTier,
      planVersion: s.planVersion,
      includedExecutions: s.includedExecutions,
      usedExecutions: s.usedExecutions,
      remainingExecutions: s.remainingExecutions,
      overageAllowed: s.overageAllowed,
      maxConcurrency: s.maxConcurrency,
      retentionDays: s.retentionDays,
      includedSeats: s.includedSeats,
      usedSeats: s.usedSeats,
      features: s.features,
      spendLimitCents: s.spendLimitCents,
      spendLimitMode: s.spendLimitMode,
      periodStart: toIso(s.periodStart),
      periodEnd: toIso(s.periodEnd),
    };
  }

  private mapInvoiceToDto(inv: Invoice): InvoiceDto {
    return {
      id: inv.id,
      organizationId: inv.organizationId,
      status: inv.status,
      currency: inv.currency,
      periodStart: toIso(inv.periodStart),
      periodEnd: toIso(inv.periodEnd),
      subtotalCents: inv.subtotalCents,
      totalCents: inv.totalCents,
      stripeInvoiceId: inv.stripeInvoiceId,
      hostedInvoiceUrl: inv.hostedInvoiceUrl,
      pdfBlobKey: inv.pdfBlobKey,
      lineItems: inv.lineItems.map((li) => ({
        id: li.id,
        lineType: li.lineType,
        dimension: li.dimension,
        description: li.description,
        quantity: li.quantity,
        unitAmountCents: li.unitAmountCents,
        amountCents: li.amountCents,
        metadata: li.metadata,
      })),
      createdAt: toIso(inv.createdAt),
      finalizedAt: inv.finalizedAt ? toIso(inv.finalizedAt) : null,
      paidAt: inv.paidAt ? toIso(inv.paidAt) : null,
    };
  }
}
