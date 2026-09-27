import type { AuditUseCases } from '@joborc/application-platform';

export interface AuditRetentionRunnerOptions {
  readonly intervalMs?: number;
  readonly retentionDays?: number;
  readonly batchSize?: number;
  readonly maxBatches?: number;
}

/**
 * Purges audit rows older than the configured retention window.
 */
export class AuditRetentionRunner {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    private readonly auditUseCases: AuditUseCases,
    private readonly options: AuditRetentionRunnerOptions = {},
  ) {}

  async runOnce(): Promise<{ deleted: number; batches: number }> {
    return this.auditUseCases.purgeOlderThan({
      retentionDays: this.options.retentionDays ?? 90,
      batchSize: this.options.batchSize ?? 500,
      maxBatches: this.options.maxBatches ?? 20,
    });
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    const interval = this.options.intervalMs ?? 3_600_000;
    this.timer = setInterval(() => {
      void this.runOnce().catch((err) => {
        console.error('[joborc-worker] AuditRetentionRunner tick error:', err);
      });
    }, interval);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
  }
}
