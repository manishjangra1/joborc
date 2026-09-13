/**
 * @joborc/application-workers — Concurrency Port
 * Strictly per /docs/04-backend/worker-runtime/README.md §11, §26
 */

export interface ConcurrencyPort {
  tryAcquire(projectId: string, queueId: string, count: number): Promise<boolean>;
  release(projectId: string, queueId: string, count: number): Promise<void>;
  getInFlight(projectId: string, queueId: string): Promise<number>;
}
