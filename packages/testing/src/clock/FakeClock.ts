/**
 * FakeClock — deterministic controllable clock for unit & integration tests
 * Strictly per /docs/09-testing/02-unit-testing.md §5.2 and /docs/01-engineering/11-testing-standards.md
 * 
 * Rules:
 * - Parallel-safe (instance-scoped, never global Date monkeypatching)
 * - Deterministic advancement without sleep/setTimeout
 */

import { ClockPort } from './ClockPort.js';

export class FakeClock implements ClockPort {
  private currentEpochMs: number;
  private readonly initialEpochMs: number;

  constructor(initialTime: Date | number | string = '2026-01-01T00:00:00.000Z') {
    this.currentEpochMs = FakeClock.toMillis(initialTime);
    this.initialEpochMs = this.currentEpochMs;
  }

  /**
   * Return current fake date
   */
  now(): Date {
    return new Date(this.currentEpochMs);
  }

  /**
   * Return current fake timestamp in epoch milliseconds
   */
  nowMillis(): number {
    return this.currentEpochMs;
  }

  /**
   * Return current fake ISO string
   */
  nowIso(): string {
    return new Date(this.currentEpochMs).toISOString();
  }

  /**
   * Freeze the clock at a specific date or now if omitted
   */
  freeze(time?: Date | number | string): void {
    if (time !== undefined) {
      this.currentEpochMs = FakeClock.toMillis(time);
    }
  }

  /**
   * Explicitly set the clock time
   */
  set(time: Date | number | string): void {
    this.currentEpochMs = FakeClock.toMillis(time);
  }

  /**
   * Advance fake clock by specified milliseconds
   */
  advance(ms: number): Date {
    if (ms < 0) {
      throw new Error(`Cannot advance FakeClock by negative duration: ${ms}ms`);
    }
    this.currentEpochMs += ms;
    return this.now();
  }

  /**
   * Advance fake clock by specified seconds
   */
  advanceSeconds(seconds: number): Date {
    return this.advance(seconds * 1000);
  }

  /**
   * Advance fake clock to an exact future Date
   */
  advanceTo(targetTime: Date | number | string): Date {
    const targetMs = FakeClock.toMillis(targetTime);
    if (targetMs < this.currentEpochMs) {
      throw new Error(`Cannot advanceTo a timestamp in the past: ${new Date(targetMs).toISOString()} < ${this.nowIso()}`);
    }
    this.currentEpochMs = targetMs;
    return this.now();
  }

  /**
   * Reset clock back to initial or specified time
   */
  reset(initialTime?: Date | number | string): void {
    this.currentEpochMs = initialTime !== undefined ? FakeClock.toMillis(initialTime) : this.initialEpochMs;
  }

  private static toMillis(time: Date | number | string): number {
    if (typeof time === 'number') {
      return time;
    }
    if (time instanceof Date) {
      return time.getTime();
    }
    const parsed = Date.parse(time);
    if (Number.isNaN(parsed)) {
      throw new Error(`Invalid date format for FakeClock: '${time}'`);
    }
    return parsed;
  }
}
