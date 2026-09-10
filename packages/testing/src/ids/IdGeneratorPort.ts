/**
 * IdGeneratorPort — injectable abstraction for generating IDs
 * Cited from /docs/09-testing/02-unit-testing.md §5 and /docs/04-backend/00-index.md INV-06
 */

export interface IdGeneratorPort {
  /**
   * Return a deterministic unique ID with optional prefix
   */
  nextId(prefix?: string): string;

  /**
   * Return a deterministic RFC 9562 compliant UUIDv7 string
   */
  nextUuidv7(timestampMs?: number): string;
}
