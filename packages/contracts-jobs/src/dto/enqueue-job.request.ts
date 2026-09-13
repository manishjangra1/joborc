/**
 * @joborc/contracts-jobs — API Request DTOs
 * Strictly per /docs/04-backend/queue-service/api.md
 */

export interface EnqueueJobRequest {
  queue?: string; // default "default"
  jobType: string;
  payload: unknown;
  priority?: number;
  runAt?: string; // RFC3339
  delaySeconds?: number; // alt to runAt; server resolves runAt = now + delaySeconds
  maxAttempts?: number;
  timeoutSeconds?: number;
}

export interface CreateQueueRequest {
  name: string;
  description?: string | null;
  concurrencyLimit?: number;
  defaultPriority?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
}

export interface UpdateQueueRequest {
  description?: string | null;
  concurrencyLimit?: number;
  defaultPriority?: number;
  visibilityTimeoutSeconds?: number;
  rateLimitPerSecond?: number | null;
  isPaused?: boolean;
}

export interface ReplayJobRequest {
  resetAttempts?: boolean;
}
