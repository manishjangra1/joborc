/**
 * @jobinn/application-billing — Application Use-Cases & Handlers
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
} from '@jobinn/domain-billing';
import {
  PlanRepository,
  SubscriptionRepository,
  SpendLimitRepository,
  UsageRecordRepository,
  InvoiceRepository,
  EntitlementCachePort,
  StripeBillingPort,
  OutboxPort,
  AuditPort,
  ClockPort,
} from './ports.js';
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
} from '@jobinn/contracts-billing';

export interface BillingUseCasesDependencies {
  planRepo: PlanRepository;
  subscriptionRepo: SubscriptionRepository;
  spendLimitRepo: SpendLimitRepository;
  usageRecordRepo: UsageRecordRepository;
  invoiceRepo: InvoiceRepository;
  entitlementCache: EntitlementCachePort;
  stripePort?: StripeBillingPort;
  outbox: OutboxPort;
  audit: AuditPort;
  clock: ClockPort;
}

export class BillingUseCases {
  constructor(private readonly deps: BillingUseCasesDependencies) {}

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
          stripePriceId: pr.stripePriceId,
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

  // 6. Change Plan
  async changePlan(
    organizationId: string,
    targetPlanCode: string,
    targetPlanVersion?: number,
    actorId?: string
  ): Promise<SubscriptionDto> {
    const plan = await this.deps.planRepo.findPlan(targetPlanCode, targetPlanVersion);
    if (!plan) {
      throw new Error(`Target plan '${targetPlanCode}' not found`);
    }

    let sub = await this.deps.subscriptionRepo.findByOrgId(organizationId);
    if (!sub) {
      sub = Subscription.createDefaultFree(organizationId);
    }

    const fromPlan = sub.planCode;
    sub.changePlan(plan.code, plan.version);
    await this.deps.subscriptionRepo.save(sub);

    // Invalidate cache
    await this.deps.entitlementCache.invalidate(organizationId);

    // Audit & Outbox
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
        status: sub.status,
        actorId,
      },
    });

    return this.getSubscription(organizationId);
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

  // 11. Apply Stripe Webhook
  private readonly processedStripeEvents = new Set<string>();

  async applyStripeWebhook(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ eventId: string; status: 'applied' | 'duplicate' | 'ignored' }> {
    if (!this.deps.stripePort) {
      return { eventId: 'noop', status: 'ignored' };
    }

    const verified = await this.deps.stripePort.verifyWebhookSignature(rawBody, signatureHeader);

    if (this.processedStripeEvents.has(verified.eventId)) {
      return { eventId: verified.eventId, status: 'duplicate' };
    }
    this.processedStripeEvents.add(verified.eventId);

    // Route event type
    if (verified.eventType === 'invoice.paid' || verified.eventType === 'invoice.payment_succeeded') {
      const invoiceId = (verified.data.metadata as { jobinn_invoice_id?: string })?.jobinn_invoice_id;
      const orgId = (verified.data.metadata as { organization_id?: string })?.organization_id;
      if (invoiceId && orgId) {
        const inv = await this.deps.invoiceRepo.findById(orgId, invoiceId);
        if (inv) {
          inv.markPaid(verified.eventId);
          await this.deps.invoiceRepo.save(inv);
        }
      }
    }

    return { eventId: verified.eventId, status: 'applied' };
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
      periodStart: s.periodStart.toISOString(),
      periodEnd: s.periodEnd.toISOString(),
    };
  }

  private mapInvoiceToDto(inv: Invoice): InvoiceDto {
    return {
      id: inv.id,
      organizationId: inv.organizationId,
      status: inv.status,
      currency: inv.currency,
      periodStart: inv.periodStart.toISOString(),
      periodEnd: inv.periodEnd.toISOString(),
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
      createdAt: inv.createdAt.toISOString(),
      finalizedAt: inv.finalizedAt?.toISOString(),
      paidAt: inv.paidAt?.toISOString(),
    };
  }
}
