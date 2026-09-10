/**
 * @jobinn/application-workers — In-Memory Concurrency Port
 */

import { ConcurrencyPort } from '../ports/concurrency-port.js';

export class InMemoryConcurrencyPort implements ConcurrencyPort {
  // Key: `${projectId}:${queueId}` -> count
  private inFlightMap = new Map<string, number>();
  // Key: `${projectId}:${queueId}` -> max limit
  private limitsMap = new Map<string, number>();

  setQueueLimit(projectId: string, queueId: string, limit: number): void {
    this.limitsMap.set(`${projectId}:${queueId}`, limit);
  }

  async tryAcquire(projectId: string, queueId: string, count: number): Promise<boolean> {
    if (count <= 0) return true;
    const key = `${projectId}:${queueId}`;
    const current = this.inFlightMap.get(key) ?? 0;
    const limit = this.limitsMap.get(key) ?? Number.MAX_SAFE_INTEGER;

    if (current + count > limit) {
      return false;
    }

    this.inFlightMap.set(key, current + count);
    return true;
  }

  async release(projectId: string, queueId: string, count: number): Promise<void> {
    if (count <= 0) return;
    const key = `${projectId}:${queueId}`;
    const current = this.inFlightMap.get(key) ?? 0;
    this.inFlightMap.set(key, Math.max(0, current - count));
  }

  async getInFlight(projectId: string, queueId: string): Promise<number> {
    const key = `${projectId}:${queueId}`;
    return this.inFlightMap.get(key) ?? 0;
  }

  clear(): void {
    this.inFlightMap.clear();
    this.limitsMap.clear();
  }
}
