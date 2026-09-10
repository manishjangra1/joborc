/**
 * @jobinn/domain-billing — Usage Record Entity
 */

import { generateUuidV7 } from './uuid.js';

export interface UsageRecordProps {
  id?: string;
  organizationId: string;
  projectId?: string | null;
  dimension: string;
  quantity: number;
  occurredAt: Date;
  billingPeriodStart: Date;
  dedupeKey: string;
  resourceType?: string | null;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export class UsageRecord {
  public readonly id: string;
  public readonly organizationId: string;
  public readonly projectId: string | null;
  public readonly dimension: string;
  public readonly quantity: number;
  public readonly occurredAt: Date;
  public readonly billingPeriodStart: Date;
  public readonly dedupeKey: string;
  public readonly resourceType: string | null;
  public readonly resourceId: string | null;
  public readonly metadata: Record<string, unknown>;
  public readonly createdAt: Date;

  constructor(props: UsageRecordProps) {
    if (props.quantity <= 0) {
      throw new Error('Usage record quantity must be positive.');
    }
    if (!props.dedupeKey) {
      throw new Error('Usage record must include a dedupeKey.');
    }

    this.id = props.id ?? generateUuidV7();
    this.organizationId = props.organizationId;
    this.projectId = props.projectId ?? null;
    this.dimension = props.dimension;
    this.quantity = props.quantity;
    this.occurredAt = props.occurredAt;
    this.billingPeriodStart = props.billingPeriodStart;
    this.dedupeKey = props.dedupeKey;
    this.resourceType = props.resourceType ?? null;
    this.resourceId = props.resourceId ?? null;
    this.metadata = props.metadata ?? {};
    this.createdAt = props.createdAt ?? new Date();
  }
}
