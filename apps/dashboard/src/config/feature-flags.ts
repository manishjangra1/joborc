/**
 * Typed feature flags for dashboard surfaces.
 * Parsing matches the server: only the exact strings "true" and "false"
 * are boolean values. Unset uses the flag default. Other values are disabled.
 * Flags are not authorization — APIs remain authoritative.
 */
import { parseFeatureFlag } from '@joborc/config';

function envFlag(name: string, defaultValue = false): boolean {
  if (typeof process === 'undefined') return defaultValue;
  return parseFeatureFlag(process.env[name], defaultValue);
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
