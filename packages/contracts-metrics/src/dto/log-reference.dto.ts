/**
 * @joborc/contracts-metrics — Log Reference DTOs
 */

export interface LogObjectRefDto {
  id: string;
  jobId: string;
  attemptId?: string | null;
  blobKey: string;
  contentType: string;
  byteSize: number;
  contentSha256?: string | null;
  compression?: string | null;
  createdAt: string;
}

export interface JobLogsResponseDto {
  object: 'job_logs';
  jobId: string;
  projectId: string;
  organizationId: string;
  logRefs: LogObjectRefDto[];
}
