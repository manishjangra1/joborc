import { type OrphanGcUseCase } from '@joborc/application-storage';

export interface OrphanGcRunnerOptions {
  readonly intervalMs?: number; // default: 1 hour (3600000 ms)
}

/**
 * Background runner loop for Storage Orphan GC sweeps per JOBORC-P4-STORAGE §8.4.
 */
export class OrphanGcRunner {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    private readonly orphanGcUseCase: OrphanGcUseCase,
    private readonly options: OrphanGcRunnerOptions = {},
  ) { }

  async runOnce(): Promise<void> {
    try {
      await this.orphanGcUseCase.sweep();
    } catch (err) {
      console.error('Storage Orphan GC sweep failed:', err);
    }
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    const interval = this.options.intervalMs ?? 3600000;

    this.timer = setInterval(() => {
      void this.runOnce();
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
