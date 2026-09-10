/**
 * @jobinn/application-schedules — Job Enqueue Port (ACL to Jobs)
 * Strictly per PC-01 and /docs/04-backend/scheduler/README.md §11, §22
 */

export interface EnqueueJobSchedulePayload {
  organizationId: string;
  projectId: string;
  queueName?: string;
  jobType: string;
  payload: unknown;
  priority?: number;
  idempotencyKey: string;
  scheduledJobId?: string;
  traceparent?: string;
}

export interface EnqueueJobScheduleResult {
  jobId: string;
  isReplayed: boolean;
}

export interface JobEnqueuePort {
  enqueue(cmd: EnqueueJobSchedulePayload): Promise<EnqueueJobScheduleResult>;
}
