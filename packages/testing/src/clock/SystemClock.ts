/**
 * SystemClock — production wall-clock implementation of ClockPort
 * Cited from /docs/09-testing/02-unit-testing.md
 */

import { ClockPort } from './ClockPort.js';

export class SystemClock implements ClockPort {
  now(): Date {
    return new Date();
  }

  nowMillis(): number {
    return Date.now();
  }

  nowIso(): string {
    return new Date().toISOString();
  }
}
