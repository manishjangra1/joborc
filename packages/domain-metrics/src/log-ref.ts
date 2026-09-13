/**
 * @joborc/domain-metrics — Log Object Reference Entity
 * Complies with /docs/03-database/06-metrics-logs-schema.md §10.6
 */

import { generateUuidV7 } from './uuid.js';

export interface LogObjectRefProps {
  id?: string;
  organizationId: string;
  projectId: string;
  jobId: string;
  attemptId?: string | null;
  blobKey: string;
  contentType?: string;
  byteSize: number;
  contentSha256?: string | null;
  compression?: string | null;
  retentionExpiresAt?: Date | null;
  createdAt?: Date;
}

export class LogObjectRef {
  public readonly id: string;
  public readonly organizationId: string;
  public readonly projectId: string;
  public readonly jobId: string;
  public readonly attemptId: string | null;
  public readonly blobKey: string;
  public readonly contentType: string;
  public readonly byteSize: number;
  public readonly contentSha256: string | null;
  public readonly compression: string | null;
  public readonly retentionExpiresAt: Date | null;
  public readonly createdAt: Date;

  constructor(props: LogObjectRefProps) {
    this.id = props.id ?? generateUuidV7();
    this.organizationId = props.organizationId;
    this.projectId = props.projectId;
    this.jobId = props.jobId;
    this.attemptId = props.attemptId ?? null;
    this.blobKey = props.blobKey;
    this.contentType = props.contentType ?? 'application/x-ndjson';
    this.byteSize = props.byteSize;
    this.contentSha256 = props.contentSha256 ?? null;
    this.compression = props.compression ?? null;
    this.retentionExpiresAt = props.retentionExpiresAt ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }
}
