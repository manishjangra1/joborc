/**
 * @joborc/application-billing — Application Ports
 */

import {
  Plan,
  Subscription,
  SpendLimit,
  EntitlementSnapshot,
  UsageRecord,
  Invoice,
} from '@joborc/domain-billing';

export interface PlanRepository {
  findPlan(code: string, version?: number): Promise<Plan | null>;
  listPublicPlans(): Promise<Plan[]>;
  savePlan(plan: Plan): Promise<void>;
}

export interface SubscriptionRepository {
  findByOrgId(organizationId: string): Promise<Subscription | null>;
  save(subscription: Subscription): Promise<void>;
  listDueForPeriodClose(asOf: Date, limit?: number): Promise<Subscription[]>;
}

export interface SpendLimitRepository {
  findByOrgId(organizationId: string): Promise<SpendLimit | null>;
  save(spendLimit: SpendLimit): Promise<void>;
}

export interface UsageRecordRepository {
  insertIdempotent(record: UsageRecord): Promise<{ applied: boolean; record: UsageRecord }>;
  sumQuantity(
    organizationId: string,
    dimension: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<number>;
  listByPeriod(
    organizationId: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<UsageRecord[]>;
}

export interface InvoiceRepository {
  findById(organizationId: string, invoiceId: string): Promise<Invoice | null>;
  findByPaddleInvoiceId(paddleInvoiceId: string): Promise<Invoice | null>;
  listByOrg(
    organizationId: string,
    opts?: { limit?: number; cursor?: string }
  ): Promise<{ invoices: Invoice[]; nextCursor?: string | null }>;
  save(invoice: Invoice): Promise<void>;
}

export interface EntitlementCachePort {
  get(organizationId: string): Promise<EntitlementSnapshot | null>;
  set(organizationId: string, snapshot: EntitlementSnapshot, ttlSeconds?: number): Promise<void>;
  invalidate(organizationId: string): Promise<void>;
}

export interface PaddleBillingPort {
  ensureCustomer(
    organizationId: string,
    email?: string
  ): Promise<{ paddleCustomerId: string }>;
  verifyWebhookSignature(
    rawBody: string,
    signatureHeader: string
  ): Promise<{ eventId: string; eventType: string; data: Record<string, unknown> }>;
  createCheckoutSession?(
    organizationId: string,
    planCode: string,
    interval: 'month' | 'year',
    successUrl: string,
    customerEmail?: string
  ): Promise<{ transactionId: string; checkoutUrl?: string }>;
  createCustomerPortalUrl?(paddleCustomerId: string): Promise<{ portalUrl: string }>;
}

/** @deprecated Use PaddleBillingPort */
export type StripeBillingPort = PaddleBillingPort;

export interface OutboxPort {
  publish(event: {
    eventId?: string;
    eventType: string;
    occurredAt?: Date;
    organizationId: string;
    projectId?: string | null;
    requestId?: string | null;
    data: Record<string, unknown>;
  }): Promise<void>;
}

export interface AuditPort {
  record(audit: {
    action: string;
    organizationId: string;
    actorId?: string;
    details: Record<string, unknown>;
  }): Promise<void>;
}

export interface ClockPort {
  now(): Date;
}

/** Idempotency store for billing plan-change (org-scoped). */
export interface PlanChangeIdempotencyRecord {
  organizationId: string;
  key: string;
  requestHash: string;
  resultPlanCode: string;
  resultPlanVersion: number;
  createdAt: Date;
}

export interface PlanChangeIdempotencyPort {
  get(organizationId: string, key: string): Promise<PlanChangeIdempotencyRecord | null>;
  tryInsert(record: PlanChangeIdempotencyRecord): Promise<
    | { type: 'inserted'; record: PlanChangeIdempotencyRecord }
    | { type: 'conflict'; existing: PlanChangeIdempotencyRecord }
  >;
}
