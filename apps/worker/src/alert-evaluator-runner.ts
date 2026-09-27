import type { AlertUseCases } from '@joborc/application-platform';

export interface AlertEvaluatorRunnerOptions {
  readonly intervalMs?: number;
  readonly maxRulesPerTick?: number;
}

/**
 * Periodically evaluates enabled alert rules.
 */
export class AlertEvaluatorRunner {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    private readonly alertUseCases: AlertUseCases,
    private readonly options: AlertEvaluatorRunnerOptions = {},
  ) {}

  async runOnce(): Promise<number> {
    const limit = this.options.maxRulesPerTick ?? 100;
    return this.alertUseCases.evaluateAll(limit);
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    const interval = this.options.intervalMs ?? 30_000;
    this.timer = setInterval(() => {
      void this.runOnce().catch((err) => {
        console.error('[joborc-worker] AlertEvaluatorRunner tick error:', err);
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
