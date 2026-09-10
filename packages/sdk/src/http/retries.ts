/**
 * @jobinn/sdk — Transport retry policy and backoff calculation (P7-05 / ADR-P7-RID-002 / ADR-P7-RID-006)
 */

export interface TransportRetryPolicy {
  /** Maximum number of retry attempts after the first attempt. Default: 3 */
  maxRetries: number;
  /** Base delay in milliseconds. Default: 100 */
  baseDelayMs: number;
  /** Maximum delay ceiling in milliseconds. Default: 2000 */
  maxDelayMs: number;
  /** Jitter ratio (0 to 1). Default: 0.2 (±20% variation) */
  jitterRatio: number;
  /** HTTP status codes eligible for transport retry */
  retryOnStatuses: number[];
}

export const DEFAULT_RETRY_POLICY: Readonly<TransportRetryPolicy> = Object.freeze({
  maxRetries: 3,
  baseDelayMs: 100,
  maxDelayMs: 2000,
  jitterRatio: 0.2,
  retryOnStatuses: [408, 429, 500, 502, 503, 504],
});

/**
 * Computes backoff delay with exponential scaling, random jitter, and bounded Retry-After capping.
 */
export function computeDelay(
  attempt: number,
  policy: TransportRetryPolicy = DEFAULT_RETRY_POLICY,
  retryAfterSeconds?: number
): number {
  const { baseDelayMs, maxDelayMs, jitterRatio } = policy;

  // Exponential backoff: baseDelay * 2^attempt
  const exponential = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt));

  // Add symmetric jitter
  const randomFactor = 1 + (Math.random() * 2 - 1) * jitterRatio;
  let delay = exponential * randomFactor;

  // Honor Retry-After when present, capped at maxDelayMs * 5 (ADR-P7-RID-006)
  if (typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0) {
    const retryAfterMs = retryAfterSeconds * 1000;
    const cappedRetryAfter = Math.min(retryAfterMs, maxDelayMs * 5);
    delay = Math.max(delay, cappedRetryAfter);
  }

  return Math.max(0, Math.round(delay));
}

/**
 * Asynchronous sleep helper for retry backoffs.
 */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      return reject(new Error('Operation aborted'));
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new Error('Operation aborted'));
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
