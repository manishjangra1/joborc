/**
 * @jobinn/sdk — HTTP headers builder (P7-01 / P7-06 / P7-07)
 */
import { randomUUID } from 'node:crypto';
import { SDK_USER_AGENT } from '../version.js';

export interface BuildHeadersOptions {
  apiKey: string;
  defaultHeaders?: Readonly<Record<string, string>>;
  customHeaders?: Record<string, string>;
  userAgentSuffix?: string;
  requestId?: string;
  idempotencyKey?: string;
  hasBody?: boolean;
}

/**
 * Assembles and normalizes headers for an outgoing HTTP request.
 * Ensures Authorization is always strictly set from config (ADR-P7-AUTH-008).
 */
export function buildHeaders(options: BuildHeadersOptions): { headers: Record<string, string>; requestId: string } {
  const {
    apiKey,
    defaultHeaders = {},
    customHeaders = {},
    userAgentSuffix,
    requestId: existingRequestId,
    idempotencyKey,
    hasBody,
  } = options;

  const requestId =
    existingRequestId ??
    (typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : randomUUID());

  let userAgent = SDK_USER_AGENT;
  if (userAgentSuffix) {
    userAgent += ` ${userAgentSuffix}`;
  }

  const result: Record<string, string> = {
    accept: 'application/json',
    ...defaultHeaders,
    ...customHeaders,
    'user-agent': userAgent,
    'x-request-id': requestId,
  };

  if (hasBody) {
    result['content-type'] = 'application/json';
  }

  if (idempotencyKey) {
    result['idempotency-key'] = idempotencyKey;
  }

  // Authorization is non-overridable from config (ADR-P7-AUTH-008)
  result['authorization'] = `Bearer ${apiKey}`;

  return { headers: result, requestId };
}
