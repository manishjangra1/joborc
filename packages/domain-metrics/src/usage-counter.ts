/**
 * @jobinn/domain-metrics — Usage Counter & Rollup Entities
 */

import { generateUuidV7 } from './uuid.js';

export interface UsageCounterProps {
  id?: string;
  organizationId: string;
  projectId: string;
  periodStart: Date;
  periodGrain: 'hour' | 'day';
  dimension: string;
  dims?: Record<string, string>;
  quantity?: number;
  updatedAt?: Date;
}

export class UsageCounter {
  public readonly id: string;
  public readonly organizationId: string;
  public readonly projectId: string;
  public readonly periodStart: Date;
  public readonly periodGrain: 'hour' | 'day';
  public readonly dimension: string;
  public readonly dims: Record<string, string>;
  public quantity: number;
  public updatedAt: Date;

  constructor(props: UsageCounterProps) {
    this.id = props.id ?? generateUuidV7();
    this.organizationId = props.organizationId;
    this.projectId = props.projectId;
    this.periodStart = props.periodStart;
    this.periodGrain = props.periodGrain;
    this.dimension = props.dimension;
    this.dims = props.dims ?? {};
    this.quantity = props.quantity ?? 0;
    this.updatedAt = props.updatedAt ?? new Date();
  }

  increment(amount: number): void {
    if (amount < 0) throw new Error('Increment amount cannot be negative');
    this.quantity += amount;
    this.updatedAt = new Date();
  }
}

export interface UsageRollupProps {
  organizationId: string;
  projectId: string;
  windowStart: Date;
  grain: 'hour' | 'day';
  dimension: string;
  quantity: number;
}

export class UsageRollup {
  public readonly organizationId: string;
  public readonly projectId: string;
  public readonly windowStart: Date;
  public readonly grain: 'hour' | 'day';
  public readonly dimension: string;
  public quantity: number;

  constructor(props: UsageRollupProps) {
    this.organizationId = props.organizationId;
    this.projectId = props.projectId;
    this.windowStart = props.windowStart;
    this.grain = props.grain;
    this.dimension = props.dimension;
    this.quantity = props.quantity;
  }
}
