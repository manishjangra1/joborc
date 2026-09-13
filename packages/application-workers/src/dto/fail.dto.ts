/**
 * @joborc/application-workers — Fail Job DTOs
 * Strictly per /docs/04-backend/worker-runtime/api.md §11
 */

export interface FailJobRequest {
  leaseToken: string;
  errorCode: string;
  errorMessage: string;
  retryable?: boolean;
}

export interface FailJobResponse {
  id: string;
  status: 'retrying' | 'failed';
}
