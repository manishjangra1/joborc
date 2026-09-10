/**
 * @jobinn/domain-jobs — Retry Policy Service
 * Strictly per /docs/04-backend/queue-service/README.md §24
 */

export interface RetryEvaluation {
  shouldRetry: boolean;
  nextRunAt?: Date;
  backoffSeconds?: number;
  reason: 'RETRY_SCHEDULED' | 'ATTEMPTS_EXHAUSTED' | 'NON_RETRYABLE_ERROR';
}

export interface RetryPolicyConfig {
  initialBackoffSeconds?: number; // default 1
  maxBackoffSeconds?: number; // default 3600 (1 hour)
  backoffMultiplier?: number; // default 2
  jitterFactor?: number; // default 0.2 (±20%)
}

export class RetryPolicyService {
  public static evaluate(
    attemptCount: number,
    maxAttempts: number,
    now = new Date(),
    isExplicitNonRetryable = false,
    config: RetryPolicyConfig = {}
  ): RetryEvaluation {
    if (isExplicitNonRetryable) {
      return {
        shouldRetry: false,
        reason: 'NON_RETRYABLE_ERROR',
      };
    }

    if (attemptCount >= maxAttempts) {
      return {
        shouldRetry: false,
        reason: 'ATTEMPTS_EXHAUSTED',
      };
    }

    const initial = config.initialBackoffSeconds ?? 1;
    const max = config.maxBackoffSeconds ?? 3600;
    const multiplier = config.backoffMultiplier ?? 2;
    const jitter = config.jitterFactor ?? 0.2;

    // Exponential calculation: initial * multiplier ^ (attemptCount - 1)
    const rawBackoff = Math.min(max, initial * Math.pow(multiplier, Math.max(0, attemptCount - 1)));

    // Apply jitter: rawBackoff * (1 + random(-jitter, +jitter))
    const jitterDelta = (Math.random() * 2 - 1) * jitter;
    const backoffSeconds = Math.max(1, Math.round(rawBackoff * (1 + jitterDelta)));

    const nextRunAt = new Date(now.getTime() + backoffSeconds * 1000);

    return {
      shouldRetry: true,
      nextRunAt,
      backoffSeconds,
      reason: 'RETRY_SCHEDULED',
    };
  }
}
