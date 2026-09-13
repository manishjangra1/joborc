/**
 * @joborc/application-workers — Fake HTTP Delivery Client
 * Includes SSRF checking per /docs/04-backend/worker-runtime/README.md §27.2
 */

import { WorkerSsrfBlockedError } from '@joborc/domain-workers';
import { HttpDeliveryClient, HttpDeliveryRequest, HttpDeliveryResponse } from '../ports/http-delivery-client.port.js';

export class FakeHttpDeliveryClient implements HttpDeliveryClient {
  private handler?: (req: HttpDeliveryRequest) => Promise<HttpDeliveryResponse> | HttpDeliveryResponse;
  public requests: HttpDeliveryRequest[] = [];
  public enforceSsrfProtection = true;

  setHandler(handler: (req: HttpDeliveryRequest) => Promise<HttpDeliveryResponse> | HttpDeliveryResponse): void {
    this.handler = handler;
  }

  async deliver(req: HttpDeliveryRequest): Promise<HttpDeliveryResponse> {
    this.requests.push(req);

    if (this.enforceSsrfProtection) {
      this.checkSsrf(req.url);
    }

    if (this.handler) {
      return await this.handler(req);
    }

    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json' },
      body: { ok: true },
    };
  }

  private checkSsrf(urlStr: string): void {
    let parsed: URL;
    try {
      parsed = new URL(urlStr);
    } catch {
      throw new WorkerSsrfBlockedError(`Invalid URL format: ${urlStr}`);
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new WorkerSsrfBlockedError(`Protocol not supported: ${parsed.protocol}`);
    }

    const host = parsed.hostname.toLowerCase();

    // Block private/link-local/metadata IPs & localhost
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      (host.startsWith('172.') && Number.parseInt(host.split('.')[1] ?? '0', 10) >= 16 && Number.parseInt(host.split('.')[1] ?? '0', 10) <= 31)
    ) {
      throw new WorkerSsrfBlockedError(`SSRF target blocked: ${host}`);
    }
  }

  clear(): void {
    this.requests = [];
    this.handler = undefined;
  }
}
