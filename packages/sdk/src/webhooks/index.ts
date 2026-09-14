/**
 * @joborc/sdk — Webhook Signature Verification Utilities
 *
 * Facilitates verifying incoming JobOrc webhook HTTP payloads using HMAC-SHA256.
 * Header format:
 *   JobOrc-Signature: v1=<signature_hex>
 *   JobOrc-Timestamp: <timestamp_unix_seconds>
 * Signed string format:
 *   `${timestamp}.${rawBody}`
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface VerifyWebhookOptions {
  /** The raw UTF-8 request body string (do not pass parsed JSON) */
  rawBody: string;
  /** Value of the `JobOrc-Signature` or `joborc-signature` HTTP header */
  signatureHeader: string;
  /** Value of the `JobOrc-Timestamp` or `joborc-timestamp` HTTP header (or numeric unix timestamp in seconds) */
  timestampHeader: string | number;
  /** The webhook endpoint secret (or array of secrets during rotation) */
  secret: string | string[];
  /** Maximum acceptable clock skew in seconds (default: 300s = 5 minutes) */
  toleranceSeconds?: number;
  /** Optional custom current timestamp in seconds (defaults to Date.now() / 1000) */
  currentTimestampSeconds?: number;
}

export interface WebhookEvent<TData = Record<string, unknown>> {
  id: string;
  type: string;
  timestamp: string;
  organizationId: string;
  projectId?: string;
  data: TData;
}

/**
 * Verifies the cryptographic HMAC-SHA256 signature of an incoming JobOrc webhook request.
 *
 * @returns `true` if signature and timestamp are valid, `false` otherwise.
 */
export function verifyWebhookSignature(options: VerifyWebhookOptions): boolean {
  const {
    rawBody,
    signatureHeader,
    timestampHeader,
    secret,
    toleranceSeconds = 300,
    currentTimestampSeconds = Math.floor(Date.now() / 1000),
  } = options;

  if (!rawBody || !signatureHeader || !timestampHeader || !secret) {
    return false;
  }

  const timestampNum =
    typeof timestampHeader === 'number'
      ? timestampHeader
      : parseInt(timestampHeader, 10);

  if (isNaN(timestampNum)) {
    return false;
  }

  // 1. Clock skew check
  if (Math.abs(currentTimestampSeconds - timestampNum) > toleranceSeconds) {
    return false;
  }

  // 2. Parse signatures (e.g. "v1=abcd...,v1=ef01...")
  const incomingSignatures = signatureHeader
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.startsWith('v1='))
    .map((s) => s.slice(3));

  if (incomingSignatures.length === 0) {
    return false;
  }

  const secrets = Array.isArray(secret) ? secret : [secret];
  const signedPayload = `${timestampNum}.${rawBody}`;

  // 3. Verify against any active secret
  for (const sec of secrets) {
    if (!sec) continue;
    const expectedSig = createHmac('sha256', sec)
      .update(signedPayload, 'utf8')
      .digest('hex');
    const expectedBuffer = Buffer.from(expectedSig, 'hex');

    for (const incomingSig of incomingSignatures) {
      const incomingBuffer = Buffer.from(incomingSig, 'hex');
      if (
        incomingBuffer.length === expectedBuffer.length &&
        timingSafeEqual(incomingBuffer, expectedBuffer)
      ) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Verifies signature and parses the incoming JobOrc webhook body.
 * Throws an Error if verification fails.
 */
export function parseWebhookEvent<TData = Record<string, unknown>>(
  options: VerifyWebhookOptions
): WebhookEvent<TData> {
  const isValid = verifyWebhookSignature(options);
  if (!isValid) {
    throw new Error('Invalid JobOrc webhook signature or timestamp skew exceeded tolerance.');
  }

  return JSON.parse(options.rawBody) as WebhookEvent<TData>;
}
