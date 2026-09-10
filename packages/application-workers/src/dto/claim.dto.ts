/**
 * @jobinn/application-workers — Worker DTOs
 * Strictly per /docs/04-backend/worker-runtime/api.md §11, §26
 */

export interface ClaimJobsRequest {
  workerId: string;
  queues?: string[];
  limit?: number; // default 1, max 32
  waitSeconds?: number; // default 0, max 25
}

export interface ClaimedJobItem {
  id: string;
  queue: string;
  jobType: string;
  attemptNumber: number;
  payload: unknown;
  priority: number;
  leaseToken: string;
  visibilityTimeoutSeconds: number;
  traceparent?: string;
}

export interface ClaimJobsResponse {
  jobs: ClaimedJobItem[];
}
