/**
 * @joborc/worker — Webhook Delivery Background Runner
 * Periodically processes pending webhook delivery attempts with backoff
 * Strictly per /docs/04-backend/notifications/README.md §7
 */

import { NotificationsUseCases } from '@joborc/application-notifications';

export interface WebhookDeliveryRunnerOptions {
  intervalMs?: number;
  batchSize?: number;
}

export class WebhookDeliveryRunner {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private isProcessing = false;

  constructor(
    private notificationsUseCases: NotificationsUseCases,
    private options: WebhookDeliveryRunnerOptions = {}
  ) { }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    const interval = this.options.intervalMs ?? 5000;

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

  async tick(): Promise<{ delivered: number; failed: number }> {
    if (this.isProcessing) return { delivered: 0, failed: 0 };
    this.isProcessing = true;
    try {
      return await this.notificationsUseCases.deliverDueWebhooks(this.options.batchSize ?? 50);
    } catch (err) {
      console.error('[WebhookDeliveryRunner] Error during webhook delivery tick:', err);
      return { delivered: 0, failed: 0 };
    } finally {
      this.isProcessing = false;
    }
  }
}
