/**
 * @joborc/contracts-metrics — Metrics Events
 */

export const METRICS_EVENT_TYPES = {
  ROLLUP_COMPLETED: 'joborc.metrics.rollup.completed.v1',
  EXPORT_REQUESTED: 'joborc.metrics.export.requested.v1',
  EXPORT_COMPLETED: 'joborc.metrics.export.completed.v1',
  EXPORT_FAILED: 'joborc.metrics.export.failed.v1',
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
