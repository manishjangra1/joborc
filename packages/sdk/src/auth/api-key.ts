/**
 * @joborc/sdk — Authentication helpers and secret redaction (P7-06)
 */

/**
 * Redacts API keys and Bearer tokens from strings/logs/errors to prevent secret leakage.
 * Replaces values like "Bearer jk_live_12345" with "Bearer jk_***" and "jw_live_123" with "jw_***".
 */
export function redactSecrets(value: string): string {
  if (!value) return value;
  // Redact Authorization Bearer tokens
  let result = value.replace(/Bearer\s+([a-zA-Z0-9_\-\.]+)/gi, (_match, token: string) => {
    const prefix = token.slice(0, 3);
    return `Bearer ${prefix}***`;
  });

  // Redact standalone JobOrc keys (jk_*, jw_*)
  result = result.replace(/\b(jk_|jw_)[a-zA-Z0-9_\-\.]+\b/g, (_match, prefix: string) => {
    return `${prefix}***`;
  });

  return result;
}

/**
 * Validates that an API key is a valid non-empty string.
 */
export function validateApiKey(apiKey: unknown): string {
  if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
    throw new Error('JOBORC: API key must be a non-empty string.');
  }
  return apiKey.trim();
}
