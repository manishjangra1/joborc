/**
 * @joborc/contracts-billing — Billing Events
 */

export const BILLING_EVENT_TYPES = {
  SUBSCRIPTION_CHANGED: 'joborc.billing.subscription.changed.v1',
  SPEND_LIMIT_UPDATED: 'joborc.billing.spend_limit.updated.v1',
  SPEND_LIMIT_APPROACHING: 'joborc.billing.spend_limit.approaching.v1',
  SPEND_LIMIT_HIT: 'joborc.billing.spend_limit.hit.v1',
  USAGE_THRESHOLD: 'joborc.billing.usage.threshold.v1',
  INVOICE_FINALIZED: 'joborc.billing.invoice.finalized.v1',
  INVOICE_PAID: 'joborc.billing.invoice.paid.v1',
  STRIPE_CUSTOMER_LINKED: 'joborc.billing.stripe.customer_linked.v1',
  ENTITLEMENTS_INVALIDATED: 'joborc.billing.entitlements.invalidated.v1',
} as const;

export interface BillingEventEnvelope<T = unknown> {
  eventId: string;
  eventType: string;
  occurredAt: string;
  organizationId: string;
  requestId?: string;
  traceId?: string;
  data: T;
}

export interface SubscriptionChangedEventData {
  organizationId: string;
  subscriptionId: string;
  fromPlanCode?: string;
  toPlanCode: string;
  planVersion: number;
  status: string;
  actorId?: string;
}

export interface SpendLimitUpdatedEventData {
  organizationId: string;
  amountCents: number | null;
  mode: 'hard_stop' | 'alert_only';
  overageEnabled: boolean;
}

export interface SpendLimitHitEventData {
  organizationId: string;
  spentCents: number;
  limitCents: number;
  mode: 'hard_stop' | 'alert_only';
}

export interface UsageThresholdEventData {
  organizationId: string;
  dimension: string;
  usedQuantity: number;
  includedQuantity: number;
  thresholdPercent: number;
}

export interface InvoiceFinalizedEventData {
  organizationId: string;
  invoiceId: string;
  periodStart: string;
  periodEnd: string;
  totalCents: number;
  currency: string;
}
