/**
 * DeterministicIdGenerator — generates monotonic deterministic IDs and RFC 9562 UUIDv7 strings for testing
 * Strictly per /docs/09-testing/02-unit-testing.md §6 and /docs/04-backend/00-index.md INV-06
 */

import { IdGeneratorPort } from './IdGeneratorPort.js';

export class DeterministicIdGenerator implements IdGeneratorPort {
  private counter: number = 0;
  private readonly epochOffsetMs: number;

  constructor(initialOffsetMs: number = 1767225600000) { // 2026-01-01T00:00:00.000Z
    this.epochOffsetMs = initialOffsetMs;
  }

  /**
   * Return a sequential deterministic prefixed identifier
   */
  nextId(prefix: string = 'id'): string {
    this.counter += 1;
    const padded = this.counter.toString().padStart(6, '0');
    return `${prefix}_${padded}`;
  }

  /**
   * Return a valid UUIDv7 format string with deterministic monotonic components
   * Format: 018e0000-0000-7000-8000-000000000001
   */
  nextUuidv7(timestampMs?: number): string {
    this.counter += 1;
    const ms = timestampMs ?? (this.epochOffsetMs + this.counter * 1000);
    
    // 48-bit timestamp hex (12 chars)
    const timeHex = ms.toString(16).padStart(12, '0').slice(-12);
    const timeHigh = timeHex.slice(0, 8);
    const timeMid = timeHex.slice(8, 12);
    
    // 12-bit counter for version 7 (4 chars: 7xxx)
    const verSeq = `7${(this.counter % 4096).toString(16).padStart(3, '0')}`;
    
    // 62-bit random/variant (variant 10xx, 4 chars: 8xxx or 9xxx)
    const varSeq = `8${((this.counter * 31) % 4096).toString(16).padStart(3, '0')}`;
    const nodeSeq = this.counter.toString(16).padStart(12, '0').slice(-12);

    return `${timeHigh}-${timeMid}-${verSeq}-${varSeq}-${nodeSeq}`;
  }

  /**
   * Reset counter
   */
  reset(): void {
    this.counter = 0;
  }
}
