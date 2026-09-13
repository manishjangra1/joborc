/**
 * @joborc/cli — Error Formatter (JOBORC-P8-02 ADR-P8-ERRJSON)
 */
import { OutputMode } from '../types/index.js';
import { extractErrorInfo } from './map-exit-code.js';

export function redactSecrets(text: string): string {
  if (!text) return text;
  return text
    .replace(/(?:Bearer\s+|api-key\s+|apiKey[:=]\s*|JOBORC_API_KEY[:=]\s*)(jk_[A-Za-z0-9_]{10,})/gi, '***REDACTED***')
    .replace(/(jk_[A-Za-z0-9_]{4})[A-Za-z0-9_]{16,}([A-Za-z0-9_]{4})/g, '$1...$2')
    .replace(/(Bearer\s+)[A-Za-z0-9\-._~+/]+=*/gi, '$1***REDACTED***');
}

export function formatError(err: unknown, mode: OutputMode, hint?: string): string {
  const info = extractErrorInfo(err);

  if (mode === 'json') {
    const jsonPayload: Record<string, unknown> = {
      ok: false,
      exitCode: info.exitCode,
      code: info.code,
      status: info.status,
      title: info.title,
      detail: redactSecrets(info.detail),
      requestId: info.requestId,
      retryAfterSec: info.retryAfterSec,
      hint: hint ? redactSecrets(hint) : undefined,
    };
    // Clean up undefined fields
    for (const key of Object.keys(jsonPayload)) {
      if (jsonPayload[key] === undefined) {
        delete jsonPayload[key];
      }
    }
    return JSON.stringify(jsonPayload, null, 2);
  }

  const lines: string[] = [];
  lines.push(`Error: ${info.title || 'Error'} (${info.code})`);
  if (info.detail) {
    lines.push(`detail: ${redactSecrets(info.detail)}`);
  }
  if (info.requestId) {
    lines.push(`requestId: ${info.requestId}`);
  }
  if (info.retryAfterSec !== undefined) {
    lines.push(`retryAfter: ${info.retryAfterSec}s`);
  }
  if (hint) {
    lines.push(`hint: ${redactSecrets(hint)}`);
  }

  return lines.join('\n');
}
