/**
 * @jobinn/contracts-metrics — Export DTOs
 */

export type MetricsExportStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface MetricsExportDto {
  id: string;
  organizationId: string;
  projectId?: string | null;
  periodStart: string;
  periodEnd: string;
  granularity: 'hour' | 'day';
  groupBy?: string | null;
  status: MetricsExportStatus;
  downloadUrl?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  completedAt?: string | null;
  expiresAt?: string | null;
}

export interface StartMetricsExportRequestDto {
  periodStart: string;
  periodEnd: string;
  granularity?: 'hour' | 'day';
  groupBy?: 'project' | 'queue';
  projectId?: string | null;
}
