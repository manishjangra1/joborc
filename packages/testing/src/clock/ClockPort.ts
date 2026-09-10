/**
 * ClockPort — injectable abstraction for time
 * Cited from /docs/09-testing/02-unit-testing.md §5.2 and /docs/01-engineering/11-testing-standards.md
 */

export interface ClockPort {
  /**
   * Return the current Date instance
   */
  now(): Date;

  /**
   * Return the current timestamp in epoch milliseconds
   */
  nowMillis(): number;

  /**
   * Return the current ISO string
   */
  nowIso(): string;
}
