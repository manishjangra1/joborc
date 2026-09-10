/**
 * @jobinn/sdk — Client configuration resolution and validation (P7-06 / P7-10)
 */
import { JobinnAuthenticationError, JobinnValidationError } from './errors/types.js';

export interface JobinnClientOptions {
  /**
   * Jobinn API Key (`jk_...` for project/enqueue operations, `jw_...` for workers).
   * Falls back to `process.env.JOBINN_API_KEY`.
   */
  apiKey?: string;

  /**
   * Target Project ID (UUID).
   * Falls back to `process.env.JOBINN_PROJECT_ID`.
   */
  projectId?: string;

  /**
   * Base URL of the Jobinn API (e.g. `https://api.jobinn.dev` or `http://localhost:8787`).
   * Falls back to `process.env.JOBINN_BASE_URL`.
   */
  baseUrl?: string;

  /**
   * Default timeout for HTTP requests in milliseconds.
   * @default 30000 (30 seconds)
   */
  timeoutMs?: number;

  /**
   * Maximum number of transport-level retries for idempotent requests.
   * @default 3
   */
  maxHttpRetries?: number;

  /**
   * Alias for `maxHttpRetries`.
   */
  maxTransportRetries?: number;

  /**
   * Whether to automatically generate an `Idempotency-Key` header on enqueue when omitted.
   * @default true
   */
  autoIdempotencyKey?: boolean;

  /**
   * When true, disables automatic Idempotency-Key generation (discouraged).
   * @default false
   */
  disableDefaultIdempotencyKey?: boolean;

  /**
   * Custom `fetch` implementation (e.g. for testing, proxies, or custom agents).
   * @default globalThis.fetch
   */
  fetch?: typeof globalThis.fetch;

  /**
   * Additional custom headers sent with every request.
   */
  defaultHeaders?: Record<string, string>;

  /**
   * Default queue name used when not specified on enqueue.
   * @default "default"
   */
  defaultQueue?: string;

  /**
   * Application-specific suffix appended to the `User-Agent` header.
   */
  userAgentSuffix?: string;

  /**
   * Allow unencrypted HTTP for non-localhost hosts (dangerous, use only in isolated dev/testing).
   * @default false
   */
  allowInsecureHttp?: boolean;
}

export interface ResolvedJobinnConfig {
  readonly apiKey: string;
  readonly projectId: string;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  readonly maxRetries: number;
  readonly autoIdempotencyKey: boolean;
  readonly fetch: typeof globalThis.fetch;
  readonly defaultHeaders: Readonly<Record<string, string>>;
  readonly defaultQueue: string;
  readonly userAgentSuffix?: string;
  readonly allowInsecureHttp: boolean;
}

/**
 * Checks if a hostname is a local loopback address.
 */
function isLocalhost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '[::1]' ||
    hostname === '0.0.0.0'
  );
}

/**
 * Resolves options against environment variables and performs fail-fast validation.
 */
export function resolveConfig(options?: JobinnClientOptions): ResolvedJobinnConfig {
  const opts = options ?? {};

  // 1. Resolve API key
  const rawApiKey = opts.apiKey ?? (typeof process !== 'undefined' ? process.env?.JOBINN_API_KEY : undefined);
  if (!rawApiKey || typeof rawApiKey !== 'string' || rawApiKey.trim().length === 0) {
    throw new JobinnAuthenticationError(
      'JOBINN: Missing API key. Pass `apiKey` in createJobinn() or set the `JOBINN_API_KEY` environment variable.',
      { code: 'JOBINN-AUTH-MISSING_KEY' }
    );
  }
  const apiKey = rawApiKey.trim();

  // 2. Resolve Project ID
  const rawProjectId =
    opts.projectId ?? (typeof process !== 'undefined' ? process.env?.JOBINN_PROJECT_ID : undefined);
  if (!rawProjectId || typeof rawProjectId !== 'string' || rawProjectId.trim().length === 0) {
    throw new JobinnValidationError(
      'JOBINN: Missing Project ID. Pass `projectId` in createJobinn() or set the `JOBINN_PROJECT_ID` environment variable.',
      { code: 'JOBINN-VALIDATION-MISSING_PROJECT_ID' }
    );
  }
  const projectId = rawProjectId.trim();

  // 3. Resolve Base URL
  const rawBaseUrl =
    opts.baseUrl ??
    (typeof process !== 'undefined' ? process.env?.JOBINN_BASE_URL : undefined) ??
    'https://api.jobinn.dev';

  if (typeof rawBaseUrl !== 'string' || rawBaseUrl.trim().length === 0) {
    throw new JobinnValidationError(
      'JOBINN: Missing baseUrl. Pass `baseUrl` in createJobinn() or set the `JOBINN_BASE_URL` environment variable.',
      { code: 'JOBINN-VALIDATION-MISSING_BASE_URL' }
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawBaseUrl.trim());
  } catch {
    throw new JobinnValidationError(`JOBINN: Invalid baseUrl format: "${rawBaseUrl}". Must be a valid absolute URL.`, {
      code: 'JOBINN-VALIDATION-INVALID_BASE_URL',
    });
  }

  // Reject embedded userinfo (ADR-P7-AUTH-009)
  if (parsedUrl.username || parsedUrl.password) {
    throw new JobinnValidationError('JOBINN: baseUrl must not contain embedded user credentials.', {
      code: 'JOBINN-SECURITY-USERINFO_IN_URL',
    });
  }

  const allowInsecure = opts.allowInsecureHttp ?? false;

  // TLS Check (ADR-P7-AUTH-007)
  if (parsedUrl.protocol === 'http:' && !isLocalhost(parsedUrl.hostname) && !allowInsecure) {
    throw new JobinnValidationError(
      `JOBINN: Insecure HTTP protocol rejected for non-localhost host "${parsedUrl.hostname}". Use HTTPS or set allowInsecureHttp: true.`,
      { code: 'JOBINN-SECURITY-INSECURE_HTTP' }
    );
  }

  // Normalize baseUrl: strip trailing slashes, remove /v1 suffix if caller passed it
  let normalizedBaseUrl = parsedUrl.origin;
  let pathname = parsedUrl.pathname.replace(/\/+$/, '');
  if (pathname.endsWith('/v1')) {
    pathname = pathname.slice(0, -3).replace(/\/+$/, '');
  }
  if (pathname.length > 0) {
    normalizedBaseUrl += pathname;
  }

  const timeoutMs = opts.timeoutMs ?? 30000;
  if (timeoutMs <= 0) {
    throw new JobinnValidationError('JOBINN: timeoutMs must be a positive integer.', {
      code: 'JOBINN-VALIDATION-INVALID_TIMEOUT',
    });
  }

  const maxRetries = opts.maxTransportRetries ?? opts.maxHttpRetries ?? 3;
  if (maxRetries < 0) {
    throw new JobinnValidationError('JOBINN: maxTransportRetries must be >= 0.', {
      code: 'JOBINN-VALIDATION-INVALID_RETRIES',
    });
  }

  const autoIdempotencyKey = opts.disableDefaultIdempotencyKey ? false : (opts.autoIdempotencyKey ?? true);

  const fetchImpl = opts.fetch ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new JobinnValidationError(
      'JOBINN: No valid `fetch` implementation found in environment or configuration.',
      { code: 'JOBINN-CONFIG-MISSING_FETCH' }
    );
  }

  const sanitizedUserAgentSuffix = opts.userAgentSuffix
    ? opts.userAgentSuffix.replace(/[\r\n\t]/g, ' ').trim().slice(0, 128)
    : undefined;

  const resolved: ResolvedJobinnConfig = Object.freeze({
    apiKey,
    projectId,
    baseUrl: normalizedBaseUrl,
    timeoutMs,
    maxRetries,
    autoIdempotencyKey,
    fetch: fetchImpl,
    defaultHeaders: Object.freeze({ ...(opts.defaultHeaders ?? {}) }),
    defaultQueue: opts.defaultQueue ?? 'default',
    userAgentSuffix: sanitizedUserAgentSuffix,
    allowInsecureHttp: allowInsecure,
  });

  return resolved;
}
