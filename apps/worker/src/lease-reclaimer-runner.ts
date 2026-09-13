/**
 * @joborc/worker — Lease Reclaimer Background Runner
 * Periodically scans for stalled running jobs exceeding visibility timeout
 * Strictly per /docs/04-backend/worker-runtime/README.md §9.2
 */

import { ReclaimStalledLeasesUseCase } from '@joborc/application-workers';

export interface LeaseReclaimerOptions {
  intervalMs?: number;
  visibilityTimeoutSeconds?: number;
  batchSize?: number;
}

export class LeaseReclaimerRunner {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private isProcessing = false;

  constructor(
    private reclaimUseCase: ReclaimStalledLeasesUseCase,
    private organizationId: string,
    private projectId: string,
    private options: LeaseReclaimerOptions = {}
  ) { }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    const interval = this.options.intervalMs ?? 15000;

    this.timer = setInterval(async () => {
      await this.tick();
    }, interval);
  }

  stop(): void {
    this.isRunning = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async tick(): Promise<{ scanned: number; reclaimed: number }> {
    if (this.isProcessing) return { scanned: 0, reclaimed: 0 };
    this.isProcessing = true;
    try {
      return await this.reclaimUseCase.execute({
        organizationId: this.organizationId,
        projectId: this.projectId,
        batchSize: this.options.batchSize ?? 50,
        visibilityTimeoutSeconds: this.options.visibilityTimeoutSeconds ?? 30,
      });
    } catch (err) {
      console.error('[LeaseReclaimerRunner] Error during reclaim tick:', err);
      return { scanned: 0, reclaimed: 0 };
    } finally {
      this.isProcessing = false;
    }
  }
}
