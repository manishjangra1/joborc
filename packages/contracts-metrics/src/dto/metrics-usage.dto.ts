/**
 * @jobinn/contracts-metrics — Usage Metrics DTOs
 */

export interface UsageMetricSeriesPointDto {
  bucketStart: string;
  quantity: number;
}

export interface MetricsUsageSummaryDto {
  object: 'metrics_usage_summary';
  organizationId: string;
  projectId?: string | null;
  periodStart: string;
  periodEnd: string;
  granularity: 'hour' | 'day';
  dimensions: {
    executions: number;
    computeBuckets: {
      le1s: number;
      le10s: number;
      le60s: number;
      le15m: number;
      gt15m: number;
    };
    [key: string]: unknown;
  };
  series?: Record<string, UsageMetricSeriesPointDto[]>;
}
