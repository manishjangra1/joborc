/**
 * @jobinn/contracts-billing — Usage DTOs
 */

import { UsageDimension } from './entitlement.dto.js';

export interface UsageDimensionSummaryDto {
  dimension: UsageDimension | string;
  quantity: number;
  includedQuantity: number;
  overageQuantity: number;
  unitAmountMicros?: number;
}

export interface PeriodUsageSummaryDto {
  organizationId: string;
  periodStart: string;
  periodEnd: string;
  planCode: string;
  executions: {
    used: number;
    included: number;
    remaining: number;
    overage: number;
  };
  computeBuckets: {
    le1s: number;
    le10s: number;
    le60s: number;
    le15m: number;
    gt15m: number;
  };
  seats: {
    included: number;
    used: number;
  };
  dimensions: UsageDimensionSummaryDto[];
}
