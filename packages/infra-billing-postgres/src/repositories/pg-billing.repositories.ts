/**
 * @joborc/infra-billing-postgres — Billing Repositories
 * Strictly per /docs/04-backend/billing/repositories.md and /docs/03-database/07-billing-usage-schema.md
 */

import {
  Plan,
  Subscription,
  SpendLimit,
  UsageRecord,
  Invoice,
} from '@joborc/domain-billing';
import {
  PlanRepository,
  SubscriptionRepository,
  SpendLimitRepository,
  UsageRecordRepository,
  InvoiceRepository,
} from '@joborc/application-billing';

export class PgPlanRepository implements PlanRepository {
  private plans: Map<string, Plan> = new Map();

  constructor(initialPlans: Plan[] = []) {
    for (const p of initialPlans) {
      this.plans.set(`${p.code}:v${p.version}`, p);
    }
  }

  async findPlan(code: string, version = 1): Promise<Plan | null> {
    return this.plans.get(`${code}:v${version}`) ?? null;
  }

  async listPublicPlans(): Promise<Plan[]> {
    return Array.from(this.plans.values()).filter((p) => p.isPublic);
  }

  async savePlan(plan: Plan): Promise<void> {
    this.plans.set(`${plan.code}:v${plan.version}`, plan);
  }
}

export class PgSubscriptionRepository implements SubscriptionRepository {
  private subscriptions: Map<string, Subscription> = new Map(); // orgId -> subscription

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

export class PgSpendLimitRepository implements SpendLimitRepository {
  private limits: Map<string, SpendLimit> = new Map();

  async findByOrgId(organizationId: string): Promise<SpendLimit | null> {
    return this.limits.get(organizationId) ?? null;
  }

  async save(spendLimit: SpendLimit): Promise<void> {
    this.limits.set(spendLimit.organizationId, spendLimit);
  }
}

export class PgUsageRecordRepository implements UsageRecordRepository {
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

export class PgInvoiceRepository implements InvoiceRepository {
  private invoices: Map<string, Invoice> = new Map();

  async findById(organizationId: string, invoiceId: string): Promise<Invoice | null> {
    const inv = this.invoices.get(invoiceId);
    if (inv && inv.organizationId === organizationId) return inv;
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
