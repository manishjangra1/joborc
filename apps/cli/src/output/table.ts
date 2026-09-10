/**
 * @jobinn/cli — Table & Key-Value Presentation Formatter
 */
import { colors } from '../ui/themes.js';

export function formatTable(headers: string[], rows: string[][], colorEnabled = true): string {
  if (headers.length === 0 && rows.length === 0) return '';

  const colWidths: number[] = headers.map((h) => h.length);
  for (const row of rows) {
    row.forEach((cell, i) => {
      const len = String(cell ?? '').length;
      if (!colWidths[i] || len > colWidths[i]) {
        colWidths[i] = len;
      }
    });
  }

  const pad = (str: string, len: number) => str + ' '.repeat(Math.max(0, len - str.length));

  const headerLine = headers.map((h, i) => pad(h.toUpperCase(), colWidths[i])).join('   ');
  const separator = colWidths.map((w) => '-'.repeat(w)).join('   ');
  const rowLines = rows.map((r) =>
    r.map((cell, i) => pad(String(cell ?? ''), colWidths[i])).join('   ')
  );

  return [
    colors.bold(headerLine, colorEnabled),
    colors.dim(separator, colorEnabled),
    ...rowLines,
  ].join('\n');
}

export function formatKeyValue(pairs: Record<string, unknown>, colorEnabled = true): string {
  const keys = Object.keys(pairs);
  if (keys.length === 0) return '';

  const maxKeyLen = Math.max(...keys.map((k) => k.length));
  const pad = (str: string) => str + ' '.repeat(Math.max(0, maxKeyLen - str.length));

  return keys
    .map((k) => {
      const val = pairs[k];
      const valStr = typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val ?? '');
      return `${colors.bold(pad(k), colorEnabled)} : ${valStr}`;
    })
    .join('\n');
}
