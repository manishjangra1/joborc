/**
 * @joborc/domain-metrics — Metrics Export Job Entity
 */

import { generateUuidV7 } from './uuid.js';

export type MetricsExportStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface MetricsExportJobProps {
  id?: string;
  organizationId: string;
  projectId?: string | null;
  periodStart: Date;
  periodEnd: Date;
  granularity: 'hour' | 'day';
  groupBy?: string | null;
  status?: MetricsExportStatus;
  blobKey?: string | null;
  downloadUrl?: string | null;
  errorMessage?: string | null;
  createdAt?: Date;
  completedAt?: Date | null;
  expiresAt?: Date | null;
}

export class MetricsExportJob {
  public readonly id: string;
  public readonly organizationId: string;
  public readonly projectId: string | null;
  public readonly periodStart: Date;
  public readonly periodEnd: Date;
  public readonly granularity: 'hour' | 'day';
  public readonly groupBy: string | null;
  public status: MetricsExportStatus;
  public blobKey: string | null;
  public downloadUrl: string | null;
  public errorMessage: string | null;
  public readonly createdAt: Date;
  public completedAt: Date | null;
  public expiresAt: Date | null;

  constructor(props: MetricsExportJobProps) {
    this.id = props.id ?? generateUuidV7();
    this.organizationId = props.organizationId;
    this.projectId = props.projectId ?? null;
    this.periodStart = props.periodStart;
    this.periodEnd = props.periodEnd;
    this.granularity = props.granularity;
    this.groupBy = props.groupBy ?? null;
    this.status = props.status ?? 'pending';
    this.blobKey = props.blobKey ?? null;
    this.downloadUrl = props.downloadUrl ?? null;
    this.errorMessage = props.errorMessage ?? null;
    this.createdAt = props.createdAt ?? new Date();
    this.completedAt = props.completedAt ?? null;
    this.expiresAt = props.expiresAt ?? null;
  }

  markProcessing(): void {
    this.status = 'processing';
  }

  markCompleted(blobKey: string, downloadUrl: string, ttlHours = 24): void {
    this.status = 'completed';
    this.blobKey = blobKey;
    this.downloadUrl = downloadUrl;
    this.completedAt = new Date();

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + ttlHours);
    this.expiresAt = expiresAt;
  }

  markFailed(error: string): void {
    this.status = 'failed';
    this.errorMessage = error;
    this.completedAt = new Date();
  }
}
