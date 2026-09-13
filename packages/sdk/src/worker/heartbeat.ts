/**
 * @joborc/sdk — Worker heartbeat tracker helper (P7-10)
 */
import { WorkersClient } from '../types/public.js';

export class HeartbeatTracker {
  private timer?: NodeJS.Timeout;
  private isStopped = false;

  constructor(
    private readonly workers: WorkersClient,
    private readonly leaseToken: string,
    private readonly intervalMs: number,
    private readonly onError?: (err: unknown) => void
  ) { }

  start(): void {
    if (this.isStopped) return;

    this.timer = setInterval(async () => {
      if (this.isStopped) return;
      try {
        await this.workers.heartbeat({ leaseToken: this.leaseToken });
      } catch (err: unknown) {
        if (!this.isStopped) {
          this.onError?.(err);
        }
      }
    }, this.intervalMs);

    // Unref so the interval doesn't prevent Node process exit
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  stop(): void {
    this.isStopped = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }
}
