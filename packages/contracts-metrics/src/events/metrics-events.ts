/**
 * @jobinn/contracts-metrics — Metrics Events
 */

export const METRICS_EVENT_TYPES = {
  ROLLUP_COMPLETED: 'jobinn.metrics.rollup.completed.v1',
  EXPORT_REQUESTED: 'jobinn.metrics.export.requested.v1',
  EXPORT_COMPLETED: 'jobinn.metrics.export.completed.v1',
  EXPORT_FAILED: 'jobinn.metrics.export.failed.v1',
} as const;

export interface MetricsRollupCompletedEventData {
  organizationId: string;
  projectId: string;
  grain: 'hour' | 'day';
  bucketStart: string;
}

export interface MetricsExportCompletedEventData {
  organizationId: string;
  exportId: string;
  downloadUrl?: string | null;
  blobKey?: string | null;
}
