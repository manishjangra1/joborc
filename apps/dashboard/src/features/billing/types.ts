export type PlanTier = 'free' | 'pro' | 'team' | 'enterprise';

export interface PlanPriceItem {
  id: string;
  interval: string;
  amountCents: number;
  currency: string;
  paddlePriceId?: string;
  /** @deprecated Use paddlePriceId */
  stripePriceId?: string;
}

export interface PlanQuotaItem {
  dimension: string;
  quantity: number;
}

export interface PlanOverageRate {
  dimension: string;
  unitAmountMicros: number;
}

export interface PlanCatalogItem {
  id: string;
  code: string;
  version: number;
  tier: PlanTier;
  displayName: string;
  description?: string | null;
  isPublic: boolean;
  allowsOverage: boolean;
  prices: PlanPriceItem[];
  includedQuotas: PlanQuotaItem[];
  overageRates: PlanOverageRate[];
  features: Record<string, boolean | number | string>;
}

export interface SpendLimitConfig {
  monthlySpendCapCents?: number | null;
  mode?: 'alert_only' | 'hard_stop';
  overageEnabled?: boolean;
}

export interface AccountSubscription {
  id?: string;
  organizationId?: string;
  planCode: string;
  planVersion: number;
  status: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  spendLimit?: SpendLimitConfig | null;
}

export interface QuotaMetric {
  dimension: string;
  label: string;
  used: number;
  included: number;
  unit?: string;
  unlimited?: boolean;
}

export interface AccountUsageSummary {
  periodStart?: string;
  periodEnd?: string;
  daysRemaining?: number;
  executions: {
    used: number;
    included: number;
    remaining: number;
    overage: number;
  };
  quotas: QuotaMetric[];
}

export interface InvoiceItem {
  id: string;
  number?: string;
  status: string;
  totalCents: number;
  currency: string;
  periodStart?: string;
  periodEnd?: string;
  hostedInvoiceUrl?: string | null;
  createdAt?: string;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role?: string;
  projectCount: number;
  projects: Array<{ id: string; name: string; slug: string }>;
}

export interface BillingAccountDetails {
  id: string;
  name: string;
  email: string;
  totalOrganizations: number;
  totalProjects: number;
}
