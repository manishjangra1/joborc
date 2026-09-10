/**
 * @jobinn/domain-workers — In-Flight Concurrency Slots
 * Strictly per /docs/04-backend/worker-runtime/README.md §5.5 and §26
 */

import { WorkerInvalidRequestError } from './errors.js';

export class ConcurrencyBudget {
  private activeSlots = 0;

  constructor(readonly maxCapacity: number) {
    if (maxCapacity < 1) {
      throw new WorkerInvalidRequestError('Concurrency capacity must be at least 1');
    }
  }

  get available(): number {
    return Math.max(0, this.maxCapacity - this.activeSlots);
  }

  get active(): number {
    return this.activeSlots;
  }

  tryAcquire(count = 1): boolean {
    if (count <= 0) return true;
    if (this.available < count) {
      return false;
    }
    this.activeSlots += count;
    return true;
  }

  release(count = 1): void {
    if (count <= 0) return;
    this.activeSlots = Math.max(0, this.activeSlots - count);
  }
}
