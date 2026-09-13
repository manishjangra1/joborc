/**
 * @joborc/cli — JSON Output Formatter
 */
import { redactSecrets } from '../errors/format-error.js';

export function formatJson(value: unknown): string {
  const jsonStr = JSON.stringify(value, null, 2);
  return redactSecrets(jsonStr);
}
