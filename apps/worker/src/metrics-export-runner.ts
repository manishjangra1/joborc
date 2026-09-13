/**
 * @joborc/worker — Metrics Export Batch Runner
 * Processes pending metrics.metrics_exports rows into blob store + signed URLs.
 */

import { MetricsUseCases } from '@joborc/application-metrics';

export interface MetricsExportRunnerOptions {
  intervalMs?: number;
  batchSize?: number;
}

export class MetricsExportRunner {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private isProcessing = false;

  constructor(
    private metricsUseCases: MetricsUseCases,
    private options: MetricsExportRunnerOptions = {},
  ) {}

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

  async tick(): Promise<{ processed: number }> {
    if (this.isProcessing) return { processed: 0 };
    this.isProcessing = true;
    try {
      return await this.metricsUseCases.processPendingExports(this.options.batchSize ?? 10);
    } catch (err) {
      console.error('[MetricsExportRunner] Error during metrics export tick:', err);
      return { processed: 0 };
    } finally {
      this.isProcessing = false;
    }
  }
}
