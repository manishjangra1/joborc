/**
 * @joborc/domain-billing — Subscription Aggregate
 */

import { generateUuidV7 } from './uuid.js';

export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'paused'
  | 'incomplete';

export interface SubscriptionItem {
  id: string;
  itemType: string;
  quantity: number;
  stripeSubscriptionItemId?: string | null;
  unitAmountCents?: number | null;
  metadata: Record<string, unknown>;
}

export class Subscription {
  constructor(
    public readonly id: string,
    public readonly organizationId: string,
    public planCode: string,
    public planVersion: number,
    public status: SubscriptionStatus,
    public currentPeriodStart: Date,
    public currentPeriodEnd: Date,
    public cancelAtPeriodEnd: boolean,
    public stripeSubscriptionId: string | null = null,
    public items: SubscriptionItem[] = [],
    public readonly createdAt: Date = new Date(),
    public updatedAt: Date = new Date()
  ) { }

  static createDefaultFree(organizationId: string, planVersion = 1): Subscription {
    const now = new Date();
    // 1 month rolling period
    const end = new Date(now);
    end.setMonth(end.getMonth() + 1);

    return new Subscription(
      generateUuidV7(),
      organizationId,
      'free',
      planVersion,
      'active',
      now,
      end,
      false,
      null,
      [
        {
          id: generateUuidV7(),
          itemType: 'base',
          quantity: 1,
          metadata: {},
        },
      ]
    );
  }

  changePlan(newPlanCode: string, newPlanVersion: number): void {
    this.planCode = newPlanCode;
    this.planVersion = newPlanVersion;
    this.updatedAt = new Date();
  }

  updateStatus(newStatus: SubscriptionStatus): void {
    this.status = newStatus;
    this.updatedAt = new Date();
  }
}
