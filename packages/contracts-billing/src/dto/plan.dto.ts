/**
 * @joborc/contracts-billing — Plan DTOs
 */

export interface PlanPriceDto {
  id: string;
  interval: 'month' | 'year';
  amountCents: number;
  currency: string;
  paddlePriceId?: string | null;
  /** @deprecated Use paddlePriceId */
  stripePriceId?: string | null;
}

export interface PlanIncludedQuotaDto {
  dimension: string;
  quantity: number; // -1 for unlimited
}

export interface PlanOverageRateDto {
  dimension: string;
  unitAmountMicros: number;
}

export interface PlanFeatureDto {
  featureKey: string;
  isEnabled: boolean;
  limitValue?: number | null;
}

export interface PlanCatalogItemDto {
  id: string;
  code: string;
  version: number;
  tier: 'free' | 'pro' | 'team' | 'enterprise';
  displayName: string;
  description: string | null;
  isPublic: boolean;
  allowsOverage: boolean;
  prices: PlanPriceDto[];
  includedQuotas: PlanIncludedQuotaDto[];
  overageRates: PlanOverageRateDto[];
  features: Record<string, boolean | number | string>;
}

export interface PricingCatalogResponseDto {
  object: 'pricing_catalog';
  plans: PlanCatalogItemDto[];
}
