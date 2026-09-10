/**
 * @jobinn/sdk — Idempotency key helper (P7-05 / ADR-SDK-003 / ADR-P7-RID-001)
 */
import { randomUUID } from 'node:crypto';

/**
 * Ensures an Idempotency-Key is present for state-mutating enqueue operations.
 * Auto-generates a high-entropy CSPRNG UUIDv4 when omitted and auto mode is enabled.
 */
export function ensureIdempotencyKey(
  providedKey: string | undefined,
  autoEnabled: boolean = true
): string | undefined {
  if (providedKey && typeof providedKey === 'string' && providedKey.trim().length > 0) {
    return providedKey.trim();
  }

  if (autoEnabled) {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    return randomUUID();
  }

  return undefined;
}
