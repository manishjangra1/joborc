/**
 * RngPort — injectable abstraction for pseudo-random number generation
 * Cited from /docs/09-testing/02-unit-testing.md §5.3
 */

export interface RngPort {
  /**
   * Return float in range [0, 1)
   */
  nextFloat(): number;

  /**
   * Return integer in range [min, max] inclusive
   */
  nextInt(min: number, max: number): number;

  /**
   * Return a random element from an array
   */
  choice<T>(items: readonly T[]): T;
}
