/**
 * PayloadRouter interface per JOBORC-P4-STORAGE §12.2 and JOBORC-P4-STORAGE-API §6.
 */

export type StorageMode = 'inline' | 'object';

export interface RouteDecision {
  readonly mode: StorageMode;
  readonly size: number;
  readonly hash: string;
}

export interface PayloadRouterPort {
  /**
   * Validates that payload does not exceed configured max payload limit.
   * Throws PayloadTooLargeError if size > payloadMaxBytes.
   */
  validateSize(payloadBytes: Uint8Array): void;

  /**
   * Determines if payload should be externalized to object store based on inline threshold.
   */
  shouldExternalize(payloadBytes: Uint8Array): boolean;

  /**
   * Computes SHA-256 hash and size, returning storage routing decision.
   */
  decide(payloadBytes: Uint8Array): RouteDecision;
}
