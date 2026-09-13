/**
 * @joborc/infra-notifications-http — Outbound Webhook HTTP Delivery Client
 * Complies with /docs/04-backend/notifications/README.md §15 (SSRF, timeout, response caps)
 */

import { HttpClientPort } from '@joborc/application-notifications';
import { SsrfGuard } from '@joborc/domain-notifications';

export class OutboundWebhookHttpClient implements HttpClientPort {
  constructor(private readonly allowHttpForTesting = false) { }

  async post(
    url: string,
    headers: Record<string, string>,
    body: string,
    timeoutMs = 5000
  ): Promise<{ statusCode: number; body: string }> {
    // Re-verify SSRF before each network call
    SsrfGuard.validateUrl(url, this.allowHttpForTesting);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...headers,
          'User-Agent': 'JobOrc-Webhook-Delivery/1.0',
        },
        body,
        signal: controller.signal,
      });

      // Cap response reading to 64 KiB per NTF-NFR
      const text = await response.text();
      const cappedBody = text.slice(0, 65536);

      return {
        statusCode: response.status,
        body: cappedBody,
      };
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw new Error(`Webhook POST timed out after ${timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
