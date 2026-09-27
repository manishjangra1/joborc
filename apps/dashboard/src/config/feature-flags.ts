/**
 * Typed feature flags for dashboard surfaces.
 * Prefer env-backed flags over scattered `if (true)` checks.
 */

function envFlag(name: string, defaultValue = false): boolean {
  if (typeof process === 'undefined') return defaultValue;
  const raw = process.env[name];
  if (raw === undefined || raw === '') return defaultValue;
  return raw === '1' || raw.toLowerCase() === 'true' || raw === 'yes';
}

export const FEATURE_FLAGS = {
  /** Schedules UI — backend may still 404 when disabled server-side. */
  schedules: envFlag('NEXT_PUBLIC_FEATURE_SCHEDULES', true),
  /** Metrics export controls */
  metricsExports: envFlag('NEXT_PUBLIC_FEATURE_METRICS_EXPORTS', true),
  /** SSE realtime (deferred P1 — polling remains default). */
  sseRealtime: envFlag('NEXT_PUBLIC_FEATURE_SSE', false),
} as const;
