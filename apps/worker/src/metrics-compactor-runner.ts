/**
 * @joborc/worker — Metrics Rollup Compactor Background Runner
 * Periodically aggregates hourly/daily usage counters into rollups
 * Strictly per /docs/04-backend/metrics/README.md §6
 */

import { MetricsUseCases } from '@joborc/application-metrics';

export interface MetricsCompactorRunnerOptions {
  intervalMs?: number;
}

export class MetricsCompactorRunner {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private isProcessing = false;

  constructor(
    private metricsUseCases: MetricsUseCases,
    private options: MetricsCompactorRunnerOptions = {}
  ) { }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    const interval = this.options.intervalMs ?? 60000;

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

  async tick(): Promise<{ windowsProcessed: number }> {
    if (this.isProcessing) return { windowsProcessed: 0 };
    this.isProcessing = true;
    try {
      return await this.metricsUseCases.compactRollups('hour');
    } catch (err) {
      console.error('[MetricsCompactorRunner] Error during metrics rollup compaction tick:', err);
      return { windowsProcessed: 0 };
    } finally {
      this.isProcessing = false;
    }
  }
}
