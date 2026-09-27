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
  sseRealtime: envFlag('NEXT_PUBLIC_FEATURE_SSE', false),
  enterpriseRbac: envFlag('NEXT_PUBLIC_FEATURE_ENTERPRISE_RBAC', false),
  audit: envFlag('NEXT_PUBLIC_FEATURE_AUDIT', false),
  commandPalette: envFlag('NEXT_PUBLIC_FEATURE_COMMAND_PALETTE', true),
  workflows: envFlag('NEXT_PUBLIC_FEATURE_WORKFLOWS', false),
  alerts: envFlag('NEXT_PUBLIC_FEATURE_ALERTS', false),
  logsExplorer: envFlag('NEXT_PUBLIC_FEATURE_LOGS_EXPLORER', false),
  operatorConsole: envFlag('NEXT_PUBLIC_FEATURE_OPERATOR_CONSOLE', false),
} as const;

export type FeatureFlagId = keyof typeof FEATURE_FLAGS;
