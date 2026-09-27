/**
 * @joborc/application-billing — Test Fakes & In-Memory Adapters
 */

import {
  Plan,
  Subscription,
  SpendLimit,
  EntitlementSnapshot,
  UsageRecord,
  Invoice,
} from '@joborc/domain-billing';
import {
  PlanRepository,
  SubscriptionRepository,
  SpendLimitRepository,
  UsageRecordRepository,
  InvoiceRepository,
  EntitlementCachePort,
  OutboxPort,
  AuditPort,
  ClockPort,
  PlanChangeIdempotencyPort,
  PlanChangeIdempotencyRecord,
} from './ports.js';
import { createStandardPlanCatalog } from './standard-plans.js';

export class FakePlanRepository implements PlanRepository {
  private plans: Map<string, Plan> = new Map();

  constructor(initialPlans: Plan[] = createStandardPlanCatalog()) {
    for (const p of initialPlans) {
      this.plans.set(`${p.code}:v${p.version}`, p);
    }
  }

  async findPlan(code: string, version = 1): Promise<Plan | null> {
    const key = `${code}:v${version}`;
    return this.plans.get(key) ?? null;
  }

  async listPublicPlans(): Promise<Plan[]> {
    return Array.from(this.plans.values()).filter((p) => p.isPublic);
  }

  async savePlan(plan: Plan): Promise<void> {
    this.plans.set(`${plan.code}:v${plan.version}`, plan);
  }
}

export class FakeSubscriptionRepository implements SubscriptionRepository {
  private subscriptions: Map<string, Subscription> = new Map();

  async findByOrgId(organizationId: string): Promise<Subscription | null> {
    return this.subscriptions.get(organizationId) ?? null;
  }

  async save(subscription: Subscription): Promise<void> {
    this.subscriptions.set(subscription.organizationId, subscription);
  }

  async listDueForPeriodClose(asOf: Date, limit = 50): Promise<Subscription[]> {
    const due: Subscription[] = [];
    for (const sub of this.subscriptions.values()) {
      if (sub.status === 'active' && sub.currentPeriodEnd <= asOf) {
        due.push(sub);
        if (due.length >= limit) break;
      }
    }
    return due;
  }
}

export class FakeSpendLimitRepository implements SpendLimitRepository {
  private limits: Map<string, SpendLimit> = new Map();

  async findByOrgId(organizationId: string): Promise<SpendLimit | null> {
    return this.limits.get(organizationId) ?? null;
  }

  async save(spendLimit: SpendLimit): Promise<void> {
    this.limits.set(spendLimit.organizationId, spendLimit);
  }
}

export class FakeUsageRecordRepository implements UsageRecordRepository {
  private records: Map<string, UsageRecord> = new Map(); // key = orgId:dedupeKey

  async insertIdempotent(record: UsageRecord): Promise<{ applied: boolean; record: UsageRecord }> {
    const key = `${record.organizationId}:${record.dedupeKey}`;
    if (this.records.has(key)) {
      return { applied: false, record: this.records.get(key)! };
    }
    this.records.set(key, record);
    return { applied: true, record };
  }

  async sumQuantity(
    organizationId: string,
    dimension: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<number> {
    let sum = 0;
    for (const rec of this.records.values()) {
      if (
        rec.organizationId === organizationId &&
        rec.dimension === dimension &&
        rec.occurredAt >= periodStart &&
        rec.occurredAt <= periodEnd
      ) {
        sum += rec.quantity;
      }
    }
    return sum;
  }

  async listByPeriod(
    organizationId: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<UsageRecord[]> {
    const list: UsageRecord[] = [];
    for (const rec of this.records.values()) {
      if (
        rec.organizationId === organizationId &&
        rec.occurredAt >= periodStart &&
        rec.occurredAt <= periodEnd
      ) {
        list.push(rec);
      }
    }
    return list;
  }
}

export class FakeInvoiceRepository implements InvoiceRepository {
  private invoices: Map<string, Invoice> = new Map();

  async findById(organizationId: string, invoiceId: string): Promise<Invoice | null> {
    const inv = this.invoices.get(invoiceId);
    if (inv && inv.organizationId === organizationId) {
      return inv;
    }
    return null;
  }

  async findByPaddleInvoiceId(paddleInvoiceId: string): Promise<Invoice | null> {
    for (const inv of this.invoices.values()) {
      if (inv.stripeInvoiceId === paddleInvoiceId) {
        return inv;
      }
    }
    return null;
  }

  async listByOrg(
    organizationId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ invoices: Invoice[]; nextCursor?: string | null }> {
    const limit = opts.limit ?? 25;
    const orgInvoices = Array.from(this.invoices.values()).filter(
      (inv) => inv.organizationId === organizationId
    );
    orgInvoices.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      invoices: orgInvoices.slice(0, limit),
      nextCursor: null,
    };
  }

  async save(invoice: Invoice): Promise<void> {
    this.invoices.set(invoice.id, invoice);
  }
}

export class FakeEntitlementCache implements EntitlementCachePort {
  private cache: Map<string, EntitlementSnapshot> = new Map();

  async get(organizationId: string): Promise<EntitlementSnapshot | null> {
    return this.cache.get(organizationId) ?? null;
  }

  async set(organizationId: string, snapshot: EntitlementSnapshot): Promise<void> {
    this.cache.set(organizationId, snapshot);
  }

  async invalidate(organizationId: string): Promise<void> {
    this.cache.delete(organizationId);
  }
}

export class FakeOutbox implements OutboxPort {
  public published: Array<{
    eventType: string;
    organizationId: string;
    data: Record<string, unknown>;
  }> = [];

  async publish(event: {
    eventType: string;
    organizationId: string;
    data: Record<string, unknown>;
  }): Promise<void> {
    this.published.push(event);
  }
}

export class FakeAudit implements AuditPort {
  public recorded: Array<{
    action: string;
    organizationId: string;
    actorId?: string;
    details: Record<string, unknown>;
  }> = [];

  async record(audit: {
    action: string;
    organizationId: string;
    actorId?: string;
    details: Record<string, unknown>;
  }): Promise<void> {
    this.recorded.push(audit);
  }
}

export class FakeClock implements ClockPort {
  constructor(private currentTime: Date = new Date('2026-09-09T12:00:00.000Z')) { }

  now(): Date {
    return new Date(this.currentTime);
  }

  advance(ms: number): void {
    this.currentTime = new Date(this.currentTime.getTime() + ms);
  }
}

export class InMemoryPlanChangeIdempotencyStore implements PlanChangeIdempotencyPort {
  private readonly records = new Map<string, PlanChangeIdempotencyRecord>();

  private keyOf(organizationId: string, key: string): string {
    return `${organizationId}::${key}`;
  }

  async get(organizationId: string, key: string): Promise<PlanChangeIdempotencyRecord | null> {
    return this.records.get(this.keyOf(organizationId, key)) ?? null;
  }

  async tryInsert(
    record: PlanChangeIdempotencyRecord,
  ): Promise<
    | { type: 'inserted'; record: PlanChangeIdempotencyRecord }
    | { type: 'conflict'; existing: PlanChangeIdempotencyRecord }
  > {
    const k = this.keyOf(record.organizationId, record.key);
    const existing = this.records.get(k);
    if (existing) {
      return { type: 'conflict', existing };
    }
    this.records.set(k, record);
    return { type: 'inserted', record };
  }
}
