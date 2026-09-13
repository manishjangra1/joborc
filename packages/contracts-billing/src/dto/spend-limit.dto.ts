/**
 * @joborc/contracts-billing — Spend Limit DTOs
 */

export type SpendLimitMode = 'hard_stop' | 'alert_only';

export interface SpendLimitDto {
  organizationId: string;
  monthlySpendCapCents: number | null;
  overageEnabled: boolean;
  mode: SpendLimitMode;
  updatedAt: string;
}

export interface SetSpendLimitRequestDto {
  amountCents: number | null;
  currency?: string;
  mode?: SpendLimitMode;
  overageEnabled?: boolean;
}
