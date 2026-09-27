/**
 * Table / list defaults — page sizes, polling intervals, stale times.
 */

export const TABLE_CONFIG = {
  jobsPageSize: 50,
  overviewJobsLimit: 30,
  queueJobsPreviewLimit: 15,
  deadLetterPageSize: 100,
  workersRefetchMs: 5_000,
  deadLetterRefetchMs: 5_000,
  metricsExportPollMs: 3_000,
  queryStaleTimeMs: 15_000,
  billingStaleTimeMs: 60_000,
  billingCatalogStaleTimeMs: 120_000,
  billingUsageStaleTimeMs: 30_000,
} as const;
