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
