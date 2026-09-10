/**
 * @jobinn/application-workers — HTTP Delivery Client Port
 * Strictly per /docs/04-backend/worker-runtime/README.md §27.2
 */

export interface HttpDeliveryRequest {
  url: string;
  headers: Record<string, string>;
  body: unknown;
  timeoutMs?: number;
}

export interface HttpDeliveryResponse {
  statusCode: number;
  headers: Record<string, string>;
  body?: unknown;
}

export interface HttpDeliveryClient {
  deliver(req: HttpDeliveryRequest): Promise<HttpDeliveryResponse>;
}
