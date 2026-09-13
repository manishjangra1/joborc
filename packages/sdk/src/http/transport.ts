/**
 * @joborc/sdk — Pluggable HTTP transport and retry implementation (P7-01 / ADR-P7-HTTP / P7-05)
 */
import { ResolvedJobOrcConfig } from '../config.js';
import { JobOrcTransportError } from '../errors/types.js';
import { mapProblemJson } from '../errors/map-problem-json.js';
import { buildHeaders } from './headers.js';
import { computeDelay, DEFAULT_RETRY_POLICY, sleep, TransportRetryPolicy } from './retries.js';

export interface HttpRequest {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string; // e.g. "/v1/projects/xyz/jobs"
  headers?: Record<string, string>;
  body?: unknown;
  idempotent?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
  idempotencyKey?: string;
  apiKeyOverride?: string;
}

export interface HttpResponse<T = unknown> {
  status: number;
  headers: Headers;
  data: T;
  idempotencyReplayed?: boolean;
}

export interface HttpTransport {
  request<T = unknown>(req: HttpRequest): Promise<HttpResponse<T>>;
}

export class DefaultHttpTransport implements HttpTransport {
  private readonly config: ResolvedJobOrcConfig;
  private readonly retryPolicy: TransportRetryPolicy;

  constructor(config: ResolvedJobOrcConfig, retryPolicy?: Partial<TransportRetryPolicy>) {
    this.config = config;
    this.retryPolicy = {
      ...DEFAULT_RETRY_POLICY,
      maxRetries: config.maxRetries,
      ...retryPolicy,
    };
  }

  async request<T = unknown>(req: HttpRequest): Promise<HttpResponse<T>> {
    const apiKey = req.apiKeyOverride ?? this.config.apiKey;
    const hasBody = req.body !== undefined && req.method !== 'GET';
    const serializedBody = hasBody ? JSON.stringify(req.body) : undefined;

    // Generate stable requestId for the entire logical call (ADR-P7-RID-004)
    const { headers: initialHeaders, requestId } = buildHeaders({
      apiKey,
      defaultHeaders: this.config.defaultHeaders,
      customHeaders: req.headers,
      userAgentSuffix: this.config.userAgentSuffix,
      idempotencyKey: req.idempotencyKey,
      hasBody,
    });

    const isRetryEligible =
      req.method === 'GET' || req.idempotent === true || typeof req.idempotencyKey === 'string';

    const maxAttempts = isRetryEligible ? this.retryPolicy.maxRetries + 1 : 1;
    let attempt = 0;
    let lastError: unknown;

    const fullUrl = `${this.config.baseUrl}${req.path.startsWith('/') ? '' : '/'}${req.path}`;
    const timeoutMs = req.timeoutMs ?? this.config.timeoutMs;

    while (attempt < maxAttempts) {
      attempt++;

      // Setup abort controller for timeout and cancellation
      const timeoutController = new AbortController();
      let timeoutId: NodeJS.Timeout | undefined;

      if (timeoutMs > 0) {
        timeoutId = setTimeout(() => {
          timeoutController.abort(new Error(`Request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }

      const combinedSignal = req.signal
        ? anySignal([req.signal, timeoutController.signal])
        : timeoutController.signal;

      try {
        const response = await this.config.fetch(fullUrl, {
          method: req.method,
          headers: initialHeaders,
          body: serializedBody,
          signal: combinedSignal,
        });

        if (timeoutId) clearTimeout(timeoutId);

        // Check for successful 2xx response
        if (response.ok) {
          const idempotencyReplayed = response.headers.get('idempotency-replayed') === 'true';
          let data: T;

          if (response.status === 204) {
            data = {} as T;
          } else {
            const text = await response.text();
            data = (text.length > 0 ? JSON.parse(text) : {}) as T;
          }

          return {
            status: response.status,
            headers: response.headers,
            data,
            idempotencyReplayed,
          };
        }

        // Non-2xx response: parse Problem+JSON and map error
        const rawErrorBody = await response.text();
        const mappedError = mapProblemJson({
          status: response.status,
          headers: response.headers,
          rawBody: rawErrorBody,
          requestId,
        });

        // Check if status is retryable and we have attempts remaining
        if (
          isRetryEligible &&
          mappedError.retryable &&
          this.retryPolicy.retryOnStatuses.includes(response.status) &&
          attempt < maxAttempts
        ) {
          lastError = mappedError;
          const delayMs = computeDelay(attempt - 1, this.retryPolicy, mappedError.retryAfterSeconds);
          await sleep(delayMs, req.signal);
          continue;
        }

        throw mappedError;
      } catch (err: unknown) {
        if (timeoutId) clearTimeout(timeoutId);

        // If it's already a mapped JobOrcError thrown from non-2xx branch above
        if (err instanceof Error && 'code' in err && (err as { code?: string }).code?.startsWith('JOBORC-')) {
          throw err;
        }

        // User explicitly aborted via their signal
        if (req.signal?.aborted) {
          throw new JobOrcTransportError('Request aborted by caller', {
            code: 'JOBORC-TRANSPORT-ABORTED',
            requestId,
            retryable: false,
            cause: req.signal.reason ?? err,
          });
        }

        const isTimeout = timeoutController.signal.aborted;
        const transportErr = new JobOrcTransportError(
          isTimeout ? `Request timeout to ${req.method} ${fullUrl}` : `Network error: ${(err as Error).message}`,
          {
            code: isTimeout ? 'JOBORC-TRANSPORT-TIMEOUT' : 'JOBORC-TRANSPORT-NETWORK_ERROR',
            requestId,
            retryable: true,
            cause: err,
          }
        );

        if (isRetryEligible && attempt < maxAttempts) {
          lastError = transportErr;
          const delayMs = computeDelay(attempt - 1, this.retryPolicy);
          await sleep(delayMs, req.signal);
          continue;
        }

        throw transportErr;
      }
    }

    throw lastError;
  }
}

/**
 * Combines multiple AbortSignals into one.
 */
function anySignal(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      return controller.signal;
    }
    signal.addEventListener(
      'abort',
      () => {
        controller.abort(signal.reason);
      },
      { once: true }
    );
  }
  return controller.signal;
}
