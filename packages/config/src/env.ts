export type EnvMap = Record<string, string | undefined>;

export function readEnv(env: EnvMap, name: string): string | undefined {
  const value = env[name];
  if (!value?.trim()) return undefined;
  return value.trim();
}

export function firstEnv(env: EnvMap, names: readonly string[]): string | undefined {
  for (const name of names) {
    const value = readEnv(env, name);
    if (value) return value;
  }
  return undefined;
}

/**
 * Boolean feature-flag policy shared by API, worker, and dashboard:
 * - unset or blank → defaultValue
 * - "true" → enabled
 * - "false" → disabled
 * - any other explicit value → disabled
 *
 * Feature flags are not authorization. Server checks remain authoritative.
 */
export function parseFeatureFlag(raw: string | undefined, defaultValue = false): boolean {
  if (raw === undefined) return defaultValue;
  const value = raw.trim();
  if (value === '') return defaultValue;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return false;
}
