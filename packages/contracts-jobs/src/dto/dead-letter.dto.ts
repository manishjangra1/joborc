/**
 * @jobinn/contracts-jobs — Dead Letter DTOs
 * Strictly per /docs/04-backend/queue-service/api.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

export interface DeadLetterJobDto {
  id: string;
  projectId: string;
  jobId: string;
  queueId: string;
  reasonCode: string;
  reasonDetail?: string | null;
  lastAttemptId?: string | null;
  deadLetteredAt: string;
  redrivenAt?: string | null;
  createdAt: string;
  jobType?: string;
  status?: string;
  attemptCount?: number;
}

export interface DeadLetterListResponse {
  data: DeadLetterJobDto[];
  nextCursor?: string | null;
}
