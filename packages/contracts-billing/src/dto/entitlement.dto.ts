/**
 * @joborc/contracts-billing — Entitlement DTOs
 */

export type UsageDimension =
  | 'executions'
  | 'compute_b_le_1s'
  | 'compute_b_le_10s'
  | 'compute_b_le_60s'
  | 'compute_b_le_15m'
  | 'compute_b_gt_15m'
  | 'retention_tier_days'
  | 'seats'
  | 'concurrency'
  | 'projects'
  | 'schedules'
  | 'workflows';

export interface EntitlementSnapshotDto {
  organizationId: string;
  planCode: string;
  planTier: 'free' | 'pro' | 'team' | 'enterprise';
  planVersion: number;
  includedExecutions: number;
  usedExecutions: number;
  remainingExecutions: number;
  overageAllowed: boolean;
  maxConcurrency: number;
  retentionDays: number;
  includedSeats: number;
  usedSeats: number;
  features: Record<string, boolean | number | string>;
  spendLimitCents: number | null;
  spendLimitMode: 'hard_stop' | 'alert_only';
  periodStart: string;
  periodEnd: string;
}

export interface AuthorizeEnqueueResultDto {
  allowed: boolean;
  code?: string;
  reason?: string;
  overage?: boolean;
  remaining?: number;
}
