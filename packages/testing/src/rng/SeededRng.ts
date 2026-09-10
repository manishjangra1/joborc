/**
 * SeededRng — deterministic pseudo-random generator (Mulberry32 algorithm)
 * Strictly per /docs/09-testing/02-unit-testing.md §5.3 and /docs/01-engineering/11-testing-standards.md
 * 
 * Rules:
 * - Deterministic sequence given seed
 * - Parallel-safe (instance-scoped state, never Math.random monkeypatching)
 */

import { RngPort } from './RngPort.js';

export class SeededRng implements RngPort {
  private state: number;
  public readonly initialSeed: number;

  constructor(seed: number = 1337) {
    this.initialSeed = Math.floor(seed);
    this.state = this.initialSeed;
  }

  /**
   * Return float in range [0, 1) using Mulberry32
   */
  nextFloat(): number {
    this.state |= 0;
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t >>> 0) / 4294967296);
  }

  /**
   * Return integer in range [min, max] inclusive
   */
  nextInt(min: number, max: number): number {
    if (min > max) {
      throw new Error(`min (${min}) must not exceed max (${max})`);
    }
    const low = Math.ceil(min);
    const high = Math.floor(max);
    return Math.floor(this.nextFloat() * (high - low + 1)) + low;
  }

  /**
   * Select a random element from a non-empty array
   */
  choice<T>(items: readonly T[]): T {
    if (!items || items.length === 0) {
      throw new Error('Cannot select choice from an empty array');
    }
    const idx = this.nextInt(0, items.length - 1);
    return items[idx];
  }

  /**
   * Reset generator to initial seed
   */
  reset(): void {
    this.state = this.initialSeed;
  }
}
