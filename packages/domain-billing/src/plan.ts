/**
 * @joborc/domain-billing — Plan Aggregate
 */

export interface PlanPrice {
  id: string;
  planCode: string;
  planVersion: number;
  currency: string;
  interval: 'month' | 'year';
  unitAmountCents: number;
  paddlePriceId?: string | null;
  /** @deprecated Use paddlePriceId */
  stripePriceId?: string | null;
}

export interface PlanIncludedQuota {
  dimension: string;
  quantity: number; // -1 for unlimited
}

export interface PlanOverageRate {
  dimension: string;
  unitAmountMicros: number; // in micro-dollars
}

export interface PlanFeature {
  featureKey: string;
  isEnabled: boolean;
  limitValue?: number | null;
}

export class Plan {
  constructor(
    public readonly code: string,
    public readonly version: number,
    public readonly name: string,
    public readonly description: string | null,
    public readonly isPublic: boolean,
    public readonly isSelfServe: boolean,
    public readonly allowsOverage: boolean,
    public readonly prices: PlanPrice[] = [],
    public readonly includedQuotas: Map<string, number> = new Map(),
    public readonly overageRates: Map<string, number> = new Map(),
    public readonly features: Map<string, PlanFeature> = new Map()
  ) {
    if (this.code === 'free' && this.allowsOverage) {
      throw new Error("Free plan cannot allow overage per Phase 0 PR-03 / BILL-R05.");
    }
  }

  getIncludedQuota(dimension: string): number {
    return this.includedQuotas.get(dimension) ?? 0;
  }

  getOverageRate(dimension: string): number {
    if (!this.allowsOverage) return 0;
    return this.overageRates.get(dimension) ?? 0;
  }

  isFeatureEnabled(featureKey: string): boolean {
    const f = this.features.get(featureKey);
    return f ? f.isEnabled : false;
  }
}
