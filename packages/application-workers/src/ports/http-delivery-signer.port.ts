/**
 * @jobinn/application-workers — HTTP Delivery Signer Port
 * Strictly per /docs/04-backend/worker-runtime/README.md §27 and /docs/01-engineering/09-api-standards.md
 */

import { createHmac } from 'node:crypto';

export interface DeliverySignatureResult {
  readonly signatureHeader: string; // e.g., "v1=<hex>"
  readonly timestampHeader: string; // unix epoch seconds
  readonly deliveryId: string;
}

export interface HttpDeliverySigner {
  sign(bodyJson: string, secret: string, deliveryId: string, timestamp?: number): DeliverySignatureResult;
  verify(bodyJson: string, secret: string, signatureHeader: string, timestampHeader: string, toleranceSeconds?: number): boolean;
}

export class DefaultHttpDeliverySigner implements HttpDeliverySigner {
  sign(bodyJson: string, secret: string, deliveryId: string, timestamp: number = Math.floor(Date.now() / 1000)): DeliverySignatureResult {
    const timestampStr = timestamp.toString();
    const payloadToSign = `${timestampStr}.${bodyJson}`;
    const hmac = createHmac('sha256', secret).update(payloadToSign).digest('hex');

    return {
      signatureHeader: `v1=${hmac}`,
      timestampHeader: timestampStr,
      deliveryId,
    };
  }

  verify(
    bodyJson: string,
    secret: string,
    signatureHeader: string,
    timestampHeader: string,
    toleranceSeconds = 300
  ): boolean {
    const parsedTimestamp = Number.parseInt(timestampHeader, 10);
    if (Number.isNaN(parsedTimestamp)) return false;

    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - parsedTimestamp) > toleranceSeconds) {
      return false;
    }

    const match = signatureHeader.match(/^v1=([a-f0-9]+)$/i);
    if (!match || !match[1]) return false;

    const expectedSig = this.sign(bodyJson, secret, 'dummy', parsedTimestamp).signatureHeader;
    return expectedSig.toLowerCase() === signatureHeader.toLowerCase();
  }
}
