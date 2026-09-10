/**
 * @jobinn/application-billing — Application Ports
 */

import {
  Plan,
  Subscription,
  SpendLimit,
  EntitlementSnapshot,
  UsageRecord,
  Invoice,
} from '@jobinn/domain-billing';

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

export interface StripeBillingPort {
  ensureCustomer(organizationId: string, email?: string): Promise<{ stripeCustomerId: string }>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): Promise<{ eventId: string; eventType: string; data: Record<string, unknown> }>;
  createCheckoutSession?(organizationId: string, planCode: string, interval: 'month' | 'year'): Promise<{ checkoutUrl: string }>;
}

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
