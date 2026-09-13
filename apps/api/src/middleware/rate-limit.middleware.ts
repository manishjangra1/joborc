/**
 * In-process token-bucket rate limiter for auth + enqueue protection.
 * For multi-instance production, front with edge/gateway limits; this provides a safe default.
 */

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
  remaining: number;
}

interface Bucket {
  tokens: number;
  updatedAtMs: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly capacity: number,
    private readonly refillPerSecond: number,
  ) {}

  consume(key: string, cost = 1): RateLimitResult {
    const now = Date.now();
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { tokens: this.capacity, updatedAtMs: now };
      this.buckets.set(key, bucket);
    }

    const elapsedSec = (now - bucket.updatedAtMs) / 1000;
    bucket.tokens = Math.min(this.capacity, bucket.tokens + elapsedSec * this.refillPerSecond);
    bucket.updatedAtMs = now;

    if (bucket.tokens < cost) {
      const deficit = cost - bucket.tokens;
      const retryAfterSeconds = Math.max(1, Math.ceil(deficit / this.refillPerSecond));
      return { allowed: false, retryAfterSeconds, remaining: 0 };
    }

    bucket.tokens -= cost;
    return { allowed: true, remaining: Math.floor(bucket.tokens) };
  }
}

export function clientKeyFromRequest(headers: Record<string, string | string[] | undefined>): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]!.trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return String(forwarded[0]).split(',')[0]!.trim();
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) return realIp;
  return 'unknown';
}
