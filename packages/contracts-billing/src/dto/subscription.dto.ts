/**
 * @joborc/contracts-billing — Subscription DTOs
 */

import { EntitlementSnapshotDto } from './entitlement.dto.js';
import { SpendLimitDto } from './spend-limit.dto.js';

export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'paused'
  | 'incomplete';

export interface SubscriptionItemDto {
  id: string;
  itemType: string;
  quantity: number;
  unitAmountCents?: number | null;
  metadata: Record<string, unknown>;
}

export interface SubscriptionDto {
  id: string;
  organizationId: string;
  planCode: string;
  planVersion: number;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId?: string | null;
  items: SubscriptionItemDto[];
  entitlements: EntitlementSnapshotDto;
  spendLimit?: SpendLimitDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlanChangeRequestDto {
  targetPlanCode: string;
  targetPlanVersion?: number;
  billingInterval?: 'month' | 'year';
}
