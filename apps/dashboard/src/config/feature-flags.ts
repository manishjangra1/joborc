/**
 * Typed feature flags for dashboard surfaces.
 * Parsing matches the server: only the exact strings "true" and "false"
 * are boolean values. Unset uses the flag default. Other values are disabled.
 * Flags are not authorization — APIs remain authoritative.
 *
 * Prefer `readFeatureFlags()` from a Server Component and pass the result
 * through `FeatureFlagsProvider` so SSR and hydration share one snapshot.
 * The module-level `FEATURE_FLAGS` is build-time for the client bundle and
 * can diverge from runtime Docker env if NEXT_PUBLIC_* were not build args.
 */
import { parseFeatureFlag } from '@joborc/config';

type EnvMap = Record<string, string | undefined>;

function envFlag(env: EnvMap, name: string, defaultValue = false): boolean {
  return parseFeatureFlag(env[name], defaultValue);
}

export function readFeatureFlags(env: EnvMap = process.env): {
  schedules: boolean;
  metricsExports: boolean;
  sseRealtime: boolean;
  enterpriseRbac: boolean;
  audit: boolean;
  commandPalette: boolean;
  workflows: boolean;
  alerts: boolean;
  logsExplorer: boolean;
  operatorConsole: boolean;
} {
  return {
    /** Schedules UI — backend may still 404 when disabled server-side. */
    schedules: envFlag(env, 'NEXT_PUBLIC_FEATURE_SCHEDULES', true),
    /** Metrics export controls */
    metricsExports: envFlag(env, 'NEXT_PUBLIC_FEATURE_METRICS_EXPORTS', true),
    sseRealtime: envFlag(env, 'NEXT_PUBLIC_FEATURE_SSE', false),
    enterpriseRbac: envFlag(env, 'NEXT_PUBLIC_FEATURE_ENTERPRISE_RBAC', false),
    audit: envFlag(env, 'NEXT_PUBLIC_FEATURE_AUDIT', false),
    commandPalette: envFlag(env, 'NEXT_PUBLIC_FEATURE_COMMAND_PALETTE', true),
    workflows: envFlag(env, 'NEXT_PUBLIC_FEATURE_WORKFLOWS', false),
    alerts: envFlag(env, 'NEXT_PUBLIC_FEATURE_ALERTS', false),
    logsExplorer: envFlag(env, 'NEXT_PUBLIC_FEATURE_LOGS_EXPLORER', false),
    operatorConsole: envFlag(env, 'NEXT_PUBLIC_FEATURE_OPERATOR_CONSOLE', false),
  };
}

/** Build-time / fallback snapshot. Prefer `useFeatureFlags()` under the provider. */
export const FEATURE_FLAGS = readFeatureFlags(
  typeof process !== 'undefined' ? process.env : {},
);

export type FeatureFlags = typeof FEATURE_FLAGS;
export type FeatureFlagId = keyof FeatureFlags;
