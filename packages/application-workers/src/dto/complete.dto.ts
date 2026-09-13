/**
 * @joborc/application-workers — Complete Job DTOs
 * Strictly per /docs/04-backend/worker-runtime/api.md §11
 */

export interface CompleteJobRequest {
  leaseToken: string;
  result?: unknown;
}

export interface CompleteJobResponse {
  id: string;
  status: 'succeeded';
}
