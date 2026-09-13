/**
 * @joborc/infra-billing-postgres — Billing Repositories
 * Strictly per /docs/04-backend/billing/repositories.md and /docs/03-database/07-billing-usage-schema.md
 *
 * Maps paddle_* DB columns onto domain stripe* fields (domain names unchanged).
 */

import type { Pool, PoolClient } from 'pg';
import {
  Plan,
  type PlanPrice,
  type PlanFeature,
  Subscription,
  type SubscriptionItem,
  type SubscriptionStatus,
  SpendLimit,
  UsageRecord,
  Invoice,
  type InvoiceLineItem,
  type InvoiceStatus,
} from '@joborc/domain-billing';
import {
  PlanRepository,
  SubscriptionRepository,
  SpendLimitRepository,
  UsageRecordRepository,
  InvoiceRepository,
} from '@joborc/application-billing';

type PlanRow = {
  code: string;
  version: number;
  name: string;
  description: string | null;
  is_public: boolean;
  is_self_serve: boolean;
  allows_overage: boolean;
};

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

async function loadPlanAggregate(
  client: Pool | PoolClient,
  code: string,
  version: number
): Promise<Plan | null> {
  const planRes = await client.query<PlanRow>(
    `SELECT code, version, name, description, is_public, is_self_serve, allows_overage
     FROM billing.plans
     WHERE code = $1 AND version = $2`,
    [code, version]
  );
  if (planRes.rowCount === 0) return null;
  const row = planRes.rows[0]!;

  const [pricesRes, quotasRes, overageRes, featuresRes] = await Promise.all([
    client.query<{
      id: string;
      plan_code: string;
      plan_version: number;
      currency: string;
      interval: 'month' | 'year';
      unit_amount_cents: number;
      paddle_price_id: string | null;
    }>(
      `SELECT id, plan_code, plan_version, currency, interval, unit_amount_cents, paddle_price_id
       FROM billing.plan_prices
       WHERE plan_code = $1 AND plan_version = $2
       ORDER BY interval, currency`,
      [code, version]
    ),
    client.query<{ dimension: string; quantity: string }>(
      `SELECT dimension, quantity
       FROM billing.plan_included_quotas
       WHERE plan_code = $1 AND plan_version = $2`,
      [code, version]
    ),
    client.query<{ dimension: string; unit_amount_micros: string }>(
      `SELECT dimension, unit_amount_micros
       FROM billing.plan_overage_rates
       WHERE plan_code = $1 AND plan_version = $2`,
      [code, version]
    ),
    client.query<{
      feature_key: string;
      is_enabled: boolean;
      limit_value: string | null;
    }>(
      `SELECT feature_key, is_enabled, limit_value
       FROM billing.plan_features
       WHERE plan_code = $1 AND plan_version = $2`,
      [code, version]
    ),
  ]);

  const prices: PlanPrice[] = pricesRes.rows.map((p) => ({
    id: String(p.id),
    planCode: p.plan_code,
    planVersion: Number(p.plan_version),
    currency: p.currency,
    interval: p.interval,
    unitAmountCents: Number(p.unit_amount_cents),
    stripePriceId: p.paddle_price_id,
    paddlePriceId: p.paddle_price_id,
  }));

  const includedQuotas = new Map<string, number>();
  for (const q of quotasRes.rows) {
    includedQuotas.set(q.dimension, Number(q.quantity));
  }

  const overageRates = new Map<string, number>();
  for (const o of overageRes.rows) {
    overageRates.set(o.dimension, Number(o.unit_amount_micros));
  }

  const features = new Map<string, PlanFeature>();
  for (const f of featuresRes.rows) {
    features.set(f.feature_key, {
      featureKey: f.feature_key,
      isEnabled: f.is_enabled,
      limitValue: f.limit_value == null ? null : Number(f.limit_value),
    });
  }

  return new Plan(
    row.code,
    Number(row.version),
    row.name,
    row.description,
    row.is_public,
    row.is_self_serve,
    row.allows_overage,
    prices,
    includedQuotas,
    overageRates,
    features
  );
}

export class PgPlanRepository implements PlanRepository {
  constructor(private readonly pool: Pool) {}

  async findPlan(code: string, version = 1): Promise<Plan | null> {
    return loadPlanAggregate(this.pool, code, version);
  }

  async listPublicPlans(): Promise<Plan[]> {
    const { rows } = await this.pool.query<{ code: string; version: number }>(
      `SELECT code, version
       FROM billing.plans
       WHERE is_public = true
       ORDER BY code, version`
    );
    const plans: Plan[] = [];
    for (const row of rows) {
      const plan = await loadPlanAggregate(this.pool, row.code, Number(row.version));
      if (plan) plans.push(plan);
    }
    return plans;
  }

  async savePlan(plan: Plan): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `INSERT INTO billing.plans (
           code, version, name, description, is_public, is_self_serve, allows_overage
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (code, version) DO UPDATE SET
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           is_public = EXCLUDED.is_public,
           is_self_serve = EXCLUDED.is_self_serve,
           allows_overage = EXCLUDED.allows_overage`,
        [
          plan.code,
          plan.version,
          plan.name,
          plan.description,
          plan.isPublic,
          plan.isSelfServe,
          plan.allowsOverage,
        ]
      );

      await client.query(
        `DELETE FROM billing.plan_prices WHERE plan_code = $1 AND plan_version = $2`,
        [plan.code, plan.version]
      );
      for (const price of plan.prices) {
        await client.query(
          `INSERT INTO billing.plan_prices (
             id, plan_code, plan_version, currency, interval, unit_amount_cents, paddle_price_id
           ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            price.id,
            plan.code,
            plan.version,
            price.currency,
            price.interval,
            price.unitAmountCents,
            price.paddlePriceId ?? price.stripePriceId ?? null,
          ]
        );
      }

      await client.query(
        `DELETE FROM billing.plan_included_quotas WHERE plan_code = $1 AND plan_version = $2`,
        [plan.code, plan.version]
      );
      for (const [dimension, quantity] of plan.includedQuotas) {
        await client.query(
          `INSERT INTO billing.plan_included_quotas (plan_code, plan_version, dimension, quantity)
           VALUES ($1, $2, $3, $4)`,
          [plan.code, plan.version, dimension, quantity]
        );
      }

      await client.query(
        `DELETE FROM billing.plan_overage_rates WHERE plan_code = $1 AND plan_version = $2`,
        [plan.code, plan.version]
      );
      for (const [dimension, unitAmountMicros] of plan.overageRates) {
        await client.query(
          `INSERT INTO billing.plan_overage_rates (plan_code, plan_version, dimension, unit_amount_micros)
           VALUES ($1, $2, $3, $4)`,
          [plan.code, plan.version, dimension, unitAmountMicros]
        );
      }

      await client.query(
        `DELETE FROM billing.plan_features WHERE plan_code = $1 AND plan_version = $2`,
        [plan.code, plan.version]
      );
      for (const feature of plan.features.values()) {
        await client.query(
          `INSERT INTO billing.plan_features (
             plan_code, plan_version, feature_key, is_enabled, limit_value
           ) VALUES ($1, $2, $3, $4, $5)`,
          [
            plan.code,
            plan.version,
            feature.featureKey,
            feature.isEnabled,
            feature.limitValue ?? null,
          ]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

type SubscriptionRow = {
  id: string;
  organization_id: string;
  plan_code: string;
  plan_version: number;
  status: SubscriptionStatus;
  current_period_start: Date;
  current_period_end: Date;
  cancel_at_period_end: boolean;
  paddle_subscription_id: string | null;
  created_at: Date;
  updated_at: Date;
};

type SubscriptionItemRow = {
  id: string;
  item_type: string;
  quantity: number;
  paddle_subscription_item_id: string | null;
  unit_amount_cents: number | null;
  metadata: unknown;
};

function mapSubscription(row: SubscriptionRow, items: SubscriptionItem[]): Subscription {
  return new Subscription(
    String(row.id),
    String(row.organization_id),
    row.plan_code,
    Number(row.plan_version),
    row.status,
    new Date(row.current_period_start),
    new Date(row.current_period_end),
    row.cancel_at_period_end,
    row.paddle_subscription_id,
    items,
    new Date(row.created_at),
    new Date(row.updated_at)
  );
}

function mapSubscriptionItem(row: SubscriptionItemRow): SubscriptionItem {
  return {
    id: String(row.id),
    itemType: row.item_type,
    quantity: Number(row.quantity),
    stripeSubscriptionItemId: row.paddle_subscription_item_id,
    unitAmountCents: row.unit_amount_cents == null ? null : Number(row.unit_amount_cents),
    metadata: asRecord(row.metadata),
  };
}

export class PgSubscriptionRepository implements SubscriptionRepository {
  constructor(private readonly pool: Pool) {}

  private async loadItems(client: Pool | PoolClient, subscriptionId: string): Promise<SubscriptionItem[]> {
    const { rows } = await client.query<SubscriptionItemRow>(
      `SELECT id, item_type, quantity, paddle_subscription_item_id, unit_amount_cents, metadata
       FROM billing.subscription_items
       WHERE subscription_id = $1
       ORDER BY item_type, id`,
      [subscriptionId]
    );
    return rows.map(mapSubscriptionItem);
  }

  async findByOrgId(organizationId: string): Promise<Subscription | null> {
    const { rows } = await this.pool.query<SubscriptionRow>(
      `SELECT id, organization_id, plan_code, plan_version, status,
              current_period_start, current_period_end, cancel_at_period_end,
              paddle_subscription_id, created_at, updated_at
       FROM billing.subscriptions
       WHERE organization_id = $1`,
      [organizationId]
    );
    if (rows.length === 0) return null;
    const row = rows[0]!;
    const items = await this.loadItems(this.pool, row.id);
    return mapSubscription(row, items);
  }

  async save(subscription: Subscription): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Clear items for any existing org subscription before upsert (PK may change).
      await client.query(
        `DELETE FROM billing.subscription_items
         WHERE subscription_id IN (
           SELECT id FROM billing.subscriptions WHERE organization_id = $1
         )`,
        [subscription.organizationId]
      );

      await client.query(
        `INSERT INTO billing.subscriptions (
           id, organization_id, plan_code, plan_version, status,
           current_period_start, current_period_end, cancel_at_period_end,
           paddle_subscription_id, created_at, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (organization_id) DO UPDATE SET
           id = EXCLUDED.id,
           plan_code = EXCLUDED.plan_code,
           plan_version = EXCLUDED.plan_version,
           status = EXCLUDED.status,
           current_period_start = EXCLUDED.current_period_start,
           current_period_end = EXCLUDED.current_period_end,
           cancel_at_period_end = EXCLUDED.cancel_at_period_end,
           paddle_subscription_id = EXCLUDED.paddle_subscription_id,
           updated_at = EXCLUDED.updated_at`,
        [
          subscription.id,
          subscription.organizationId,
          subscription.planCode,
          subscription.planVersion,
          subscription.status,
          subscription.currentPeriodStart,
          subscription.currentPeriodEnd,
          subscription.cancelAtPeriodEnd,
          subscription.stripeSubscriptionId,
          subscription.createdAt,
          subscription.updatedAt,
        ]
      );

      for (const item of subscription.items) {
        await client.query(
          `INSERT INTO billing.subscription_items (
             id, subscription_id, item_type, quantity,
             paddle_subscription_item_id, unit_amount_cents, metadata
           ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
          [
            item.id,
            subscription.id,
            item.itemType,
            item.quantity,
            item.stripeSubscriptionItemId ?? null,
            item.unitAmountCents ?? null,
            JSON.stringify(item.metadata ?? {}),
          ]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async listDueForPeriodClose(asOf: Date, limit = 50): Promise<Subscription[]> {
    const { rows } = await this.pool.query<SubscriptionRow>(
      `SELECT id, organization_id, plan_code, plan_version, status,
              current_period_start, current_period_end, cancel_at_period_end,
              paddle_subscription_id, created_at, updated_at
       FROM billing.subscriptions
       WHERE status = 'active' AND current_period_end <= $1
       ORDER BY current_period_end ASC
       LIMIT $2`,
      [asOf, limit]
    );

    const result: Subscription[] = [];
    for (const row of rows) {
      const items = await this.loadItems(this.pool, row.id);
      result.push(mapSubscription(row, items));
    }
    return result;
  }
}

export class PgSpendLimitRepository implements SpendLimitRepository {
  constructor(private readonly pool: Pool) {}

  async findByOrgId(organizationId: string): Promise<SpendLimit | null> {
    const { rows } = await this.pool.query<{
      organization_id: string;
      monthly_spend_cap_cents: number | null;
      overage_enabled: boolean;
      mode: 'hard_stop' | 'alert_only';
      updated_at: Date;
    }>(
      `SELECT organization_id, monthly_spend_cap_cents, overage_enabled, mode, updated_at
       FROM billing.spend_limits
       WHERE organization_id = $1`,
      [organizationId]
    );
    if (rows.length === 0) return null;
    const row = rows[0]!;
    return new SpendLimit(
      String(row.organization_id),
      row.monthly_spend_cap_cents == null ? null : Number(row.monthly_spend_cap_cents),
      row.overage_enabled,
      row.mode,
      new Date(row.updated_at)
    );
  }

  async save(spendLimit: SpendLimit): Promise<void> {
    await this.pool.query(
      `INSERT INTO billing.spend_limits (
         organization_id, monthly_spend_cap_cents, overage_enabled, mode, updated_at
       ) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (organization_id) DO UPDATE SET
         monthly_spend_cap_cents = EXCLUDED.monthly_spend_cap_cents,
         overage_enabled = EXCLUDED.overage_enabled,
         mode = EXCLUDED.mode,
         updated_at = EXCLUDED.updated_at`,
      [
        spendLimit.organizationId,
        spendLimit.monthlySpendCapCents,
        spendLimit.overageEnabled,
        spendLimit.mode,
        spendLimit.updatedAt,
      ]
    );
  }
}

type UsageRecordRow = {
  id: string;
  organization_id: string;
  project_id: string | null;
  dimension: string;
  quantity: string;
  occurred_at: Date;
  billing_period_start: Date;
  dedupe_key: string;
  resource_type: string | null;
  resource_id: string | null;
  metadata: unknown;
  created_at: Date;
};

function mapUsageRecord(row: UsageRecordRow): UsageRecord {
  return new UsageRecord({
    id: String(row.id),
    organizationId: String(row.organization_id),
    projectId: row.project_id == null ? null : String(row.project_id),
    dimension: row.dimension,
    quantity: Number(row.quantity),
    occurredAt: new Date(row.occurred_at),
    billingPeriodStart: new Date(row.billing_period_start),
    dedupeKey: row.dedupe_key,
    resourceType: row.resource_type,
    resourceId: row.resource_id,
    metadata: asRecord(row.metadata),
    createdAt: new Date(row.created_at),
  });
}

export class PgUsageRecordRepository implements UsageRecordRepository {
  constructor(private readonly pool: Pool) {}

  async insertIdempotent(
    record: UsageRecord
  ): Promise<{ applied: boolean; record: UsageRecord }> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const insertRes = await client.query<UsageRecordRow>(
        `INSERT INTO billing.usage_records (
           id, organization_id, project_id, dimension, quantity, occurred_at,
           billing_period_start, dedupe_key, resource_type, resource_id, metadata, created_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)
         ON CONFLICT (organization_id, dedupe_key) DO NOTHING
         RETURNING id, organization_id, project_id, dimension, quantity, occurred_at,
                   billing_period_start, dedupe_key, resource_type, resource_id, metadata, created_at`,
        [
          record.id,
          record.organizationId,
          record.projectId,
          record.dimension,
          record.quantity,
          record.occurredAt,
          record.billingPeriodStart,
          record.dedupeKey,
          record.resourceType,
          record.resourceId,
          JSON.stringify(record.metadata ?? {}),
          record.createdAt,
        ]
      );

      if ((insertRes.rowCount ?? 0) > 0) {
        await client.query(
          `INSERT INTO billing.usage_record_dedupe (organization_id, dedupe_key, usage_record_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (organization_id, dedupe_key) DO NOTHING`,
          [record.organizationId, record.dedupeKey, record.id]
        );
        await client.query('COMMIT');
        return { applied: true, record: mapUsageRecord(insertRes.rows[0]!) };
      }

      const existing = await client.query<UsageRecordRow>(
        `SELECT id, organization_id, project_id, dimension, quantity, occurred_at,
                billing_period_start, dedupe_key, resource_type, resource_id, metadata, created_at
         FROM billing.usage_records
         WHERE organization_id = $1 AND dedupe_key = $2`,
        [record.organizationId, record.dedupeKey]
      );
      await client.query('COMMIT');
      return { applied: false, record: mapUsageRecord(existing.rows[0]!) };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async sumQuantity(
    organizationId: string,
    dimension: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<number> {
    const { rows } = await this.pool.query<{ sum: string | null }>(
      `SELECT COALESCE(SUM(quantity), 0)::bigint AS sum
       FROM billing.usage_records
       WHERE organization_id = $1
         AND dimension = $2
         AND occurred_at >= $3
         AND occurred_at <= $4`,
      [organizationId, dimension, periodStart, periodEnd]
    );
    return Number(rows[0]?.sum ?? 0);
  }

  async listByPeriod(
    organizationId: string,
    periodStart: Date,
    periodEnd: Date
  ): Promise<UsageRecord[]> {
    const { rows } = await this.pool.query<UsageRecordRow>(
      `SELECT id, organization_id, project_id, dimension, quantity, occurred_at,
              billing_period_start, dedupe_key, resource_type, resource_id, metadata, created_at
       FROM billing.usage_records
       WHERE organization_id = $1
         AND occurred_at >= $2
         AND occurred_at <= $3
       ORDER BY occurred_at ASC, id ASC`,
      [organizationId, periodStart, periodEnd]
    );
    return rows.map(mapUsageRecord);
  }
}

type InvoiceRow = {
  id: string;
  organization_id: string;
  status: InvoiceStatus;
  currency: string;
  period_start: Date;
  period_end: Date;
  subtotal_cents: number;
  total_cents: number;
  paddle_invoice_id: string | null;
  hosted_invoice_url: string | null;
  pdf_blob_key: string | null;
  created_at: Date;
  finalized_at: Date | null;
  paid_at: Date | null;
};

type InvoiceLineRow = {
  id: string;
  invoice_id: string;
  line_type: string;
  dimension: string | null;
  description: string;
  quantity: string;
  unit_amount_cents: number;
  amount_cents: number;
  metadata: unknown;
};

function mapInvoiceLine(row: InvoiceLineRow): InvoiceLineItem {
  return {
    id: String(row.id),
    invoiceId: String(row.invoice_id),
    lineType: row.line_type,
    dimension: row.dimension,
    description: row.description,
    quantity: Number(row.quantity),
    unitAmountCents: Number(row.unit_amount_cents),
    amountCents: Number(row.amount_cents),
    metadata: asRecord(row.metadata),
  };
}

function mapInvoice(row: InvoiceRow, lineItems: InvoiceLineItem[]): Invoice {
  return new Invoice(
    String(row.id),
    String(row.organization_id),
    row.status,
    row.currency,
    new Date(row.period_start),
    new Date(row.period_end),
    Number(row.subtotal_cents),
    Number(row.total_cents),
    row.paddle_invoice_id,
    row.hosted_invoice_url,
    row.pdf_blob_key,
    lineItems,
    new Date(row.created_at),
    row.finalized_at ? new Date(row.finalized_at) : null,
    row.paid_at ? new Date(row.paid_at) : null
  );
}

export class PgInvoiceRepository implements InvoiceRepository {
  constructor(private readonly pool: Pool) {}

  private async loadLines(client: Pool | PoolClient, invoiceId: string): Promise<InvoiceLineItem[]> {
    const { rows } = await client.query<InvoiceLineRow>(
      `SELECT id, invoice_id, line_type, dimension, description, quantity,
              unit_amount_cents, amount_cents, metadata
       FROM billing.invoice_line_items
       WHERE invoice_id = $1
       ORDER BY id`,
      [invoiceId]
    );
    return rows.map(mapInvoiceLine);
  }

  async findById(organizationId: string, invoiceId: string): Promise<Invoice | null> {
    const { rows } = await this.pool.query<InvoiceRow>(
      `SELECT id, organization_id, status, currency, period_start, period_end,
              subtotal_cents, total_cents, paddle_invoice_id, hosted_invoice_url,
              pdf_blob_key, created_at, finalized_at, paid_at
       FROM billing.invoices
       WHERE organization_id = $1 AND id = $2`,
      [organizationId, invoiceId]
    );
    if (rows.length === 0) return null;
    const lines = await this.loadLines(this.pool, invoiceId);
    return mapInvoice(rows[0]!, lines);
  }

  async findByPaddleInvoiceId(paddleInvoiceId: string): Promise<Invoice | null> {
    const { rows } = await this.pool.query<InvoiceRow>(
      `SELECT id, organization_id, status, currency, period_start, period_end,
              subtotal_cents, total_cents, paddle_invoice_id, hosted_invoice_url,
              pdf_blob_key, created_at, finalized_at, paid_at
       FROM billing.invoices
       WHERE paddle_invoice_id = $1
       LIMIT 1`,
      [paddleInvoiceId]
    );
    if (rows.length === 0) return null;
    const row = rows[0]!;
    const lines = await this.loadLines(this.pool, row.id);
    return mapInvoice(row, lines);
  }

  async listByOrg(
    organizationId: string,
    opts: { limit?: number; cursor?: string } = {}
  ): Promise<{ invoices: Invoice[]; nextCursor?: string | null }> {
    const limit = opts.limit ?? 25;
    const params: unknown[] = [organizationId, limit + 1];
    let cursorClause = '';
    if (opts.cursor) {
      cursorClause = `AND (created_at, id) < (
        SELECT created_at, id FROM billing.invoices WHERE id = $3 AND organization_id = $1
      )`;
      params.push(opts.cursor);
    }

    const { rows } = await this.pool.query<InvoiceRow>(
      `SELECT id, organization_id, status, currency, period_start, period_end,
              subtotal_cents, total_cents, paddle_invoice_id, hosted_invoice_url,
              pdf_blob_key, created_at, finalized_at, paid_at
       FROM billing.invoices
       WHERE organization_id = $1
       ${cursorClause}
       ORDER BY created_at DESC, id DESC
       LIMIT $2`,
      params
    );

    const page = rows.slice(0, limit);
    const invoices: Invoice[] = [];
    for (const row of page) {
      const lines = await this.loadLines(this.pool, row.id);
      invoices.push(mapInvoice(row, lines));
    }

    const nextCursor = rows.length > limit ? String(page[page.length - 1]!.id) : null;
    return { invoices, nextCursor };
  }

  async save(invoice: Invoice): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `INSERT INTO billing.invoices (
           id, organization_id, status, currency, period_start, period_end,
           subtotal_cents, total_cents, paddle_invoice_id, hosted_invoice_url,
           pdf_blob_key, created_at, finalized_at, paid_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           currency = EXCLUDED.currency,
           period_start = EXCLUDED.period_start,
           period_end = EXCLUDED.period_end,
           subtotal_cents = EXCLUDED.subtotal_cents,
           total_cents = EXCLUDED.total_cents,
           paddle_invoice_id = EXCLUDED.paddle_invoice_id,
           hosted_invoice_url = EXCLUDED.hosted_invoice_url,
           pdf_blob_key = EXCLUDED.pdf_blob_key,
           finalized_at = EXCLUDED.finalized_at,
           paid_at = EXCLUDED.paid_at`,
        [
          invoice.id,
          invoice.organizationId,
          invoice.status,
          invoice.currency,
          invoice.periodStart,
          invoice.periodEnd,
          invoice.subtotalCents,
          invoice.totalCents,
          invoice.stripeInvoiceId,
          invoice.hostedInvoiceUrl,
          invoice.pdfBlobKey,
          invoice.createdAt,
          invoice.finalizedAt,
          invoice.paidAt,
        ]
      );

      await client.query(`DELETE FROM billing.invoice_line_items WHERE invoice_id = $1`, [
        invoice.id,
      ]);

      for (const line of invoice.lineItems) {
        await client.query(
          `INSERT INTO billing.invoice_line_items (
             id, invoice_id, line_type, dimension, description, quantity,
             unit_amount_cents, amount_cents, metadata
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
          [
            line.id,
            invoice.id,
            line.lineType,
            line.dimension,
            line.description,
            line.quantity,
            line.unitAmountCents,
            line.amountCents,
            JSON.stringify(line.metadata ?? {}),
          ]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
