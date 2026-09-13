/**
 * @joborc/cli — Colors and UI Theme (Respects NO_COLOR / FORCE_COLOR)
 */
export function shouldUseColor(noColorFlag?: boolean): boolean {
  if (noColorFlag) return false;
  if (typeof process !== 'undefined') {
    if (process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== '') return false;
    if (process.env.FORCE_COLOR === '0') return false;
    if (process.env.FORCE_COLOR === '1' || process.env.FORCE_COLOR === 'true') return true;
    if (process.stdout && !process.stdout.isTTY) return false;
  }
  return true;
}

export const colors = {
  reset: (text: string, enabled = true) => (enabled ? `\x1b[0m${text}\x1b[0m` : text),
  bold: (text: string, enabled = true) => (enabled ? `\x1b[1m${text}\x1b[22m` : text),
  dim: (text: string, enabled = true) => (enabled ? `\x1b[2m${text}\x1b[22m` : text),
  cyan: (text: string, enabled = true) => (enabled ? `\x1b[36m${text}\x1b[39m` : text),
  green: (text: string, enabled = true) => (enabled ? `\x1b[32m${text}\x1b[39m` : text),
  yellow: (text: string, enabled = true) => (enabled ? `\x1b[33m${text}\x1b[39m` : text),
  red: (text: string, enabled = true) => (enabled ? `\x1b[31m${text}\x1b[39m` : text),
  magenta: (text: string, enabled = true) => (enabled ? `\x1b[35m${text}\x1b[39m` : text),
};
