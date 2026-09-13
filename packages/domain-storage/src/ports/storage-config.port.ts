/**
 * Storage configuration port per JOBORC-P2-12 and JOBORC-P4-STORAGE §24.
 * Thresholds and GC grace defaults come from configuration — never hardcoded domain literals.
 */

export interface StorageConfigPort {
  /**
   * Default: 32768 (32 KiB)
   */
  readonly payloadInlineThresholdBytes: number;

  /**
   * Default: 262144 (256 KiB)
   */
  readonly payloadMaxBytes: number;

  /**
   * Default: 24 hours
   */
  readonly blobGcGraceHours: number;
}
