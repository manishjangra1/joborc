import { JobOrcAuthenticationError, JobOrcValidationError } from './errors/types.js';

const BIND_HOSTNAMES = new Set(['0.0.0.0', '::', '::0']);
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

function isLoopbackHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (LOOPBACK_HOSTNAMES.has(host) || BIND_HOSTNAMES.has(host)) return true;
  return /^127(?:\.\d{1,3}){3}$/.test(host);
}

export const DEFAULT_PRODUCTION_BASE_URL = 'https://joborc.eanvi.com';

export interface JobOrcClientOptions {
  /**
   * JobOrc API Key (`jk_...` for project/enqueue operations, `jw_...` for workers).
   * Falls back to `process.env.JOBORC_API_KEY`.
   */
  apiKey?: string;

  /**
   * Target Project ID (UUID).
   * Optional — when omitted, the SDK uses key-scoped `/v1/...` routes and the
   * API resolves the project from the API key. Falls back to `process.env.JOBORC_PROJECT_ID`.
   */
  projectId?: string;

  /**
   * Base URL of the JobOrc API.
   * Optional — defaults to production `https://joborc.eanvi.com`.
   * Overridden by `process.env.JOBORC_BASE_URL` or explicit option.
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

export interface ResolvedJobOrcConfig {
  readonly apiKey: string;
  /** Null when using key-scoped routes (project inferred from API key). */
  readonly projectId: string | null;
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
 * Resolves options against environment variables and performs fail-fast validation.
 */
export function resolveConfig(options?: JobOrcClientOptions): ResolvedJobOrcConfig {
  const opts = options ?? {};

  // 1. Resolve API key
  const rawApiKey = opts.apiKey ?? (typeof process !== 'undefined' ? process.env?.JOBORC_API_KEY : undefined);
  if (!rawApiKey || typeof rawApiKey !== 'string' || rawApiKey.trim().length === 0) {
    throw new JobOrcAuthenticationError(
      'JOBORC: Missing API key. Pass `apiKey` in createJobOrc() or set the `JOBORC_API_KEY` environment variable.',
      { code: 'JOBORC-AUTH-MISSING_KEY' }
    );
  }
  const apiKey = rawApiKey.trim();

  // 2. Resolve Project ID (optional — key-scoped routes when omitted)
  const rawProjectId =
    opts.projectId ?? (typeof process !== 'undefined' ? process.env?.JOBORC_PROJECT_ID : undefined);
  const projectId =
    rawProjectId && typeof rawProjectId === 'string' && rawProjectId.trim().length > 0
      ? rawProjectId.trim()
      : null;

  // 3. Resolve Base URL — defaults to production endpoint
  const rawBaseUrl =
    opts.baseUrl ??
    (typeof process !== 'undefined' ? process.env?.JOBORC_BASE_URL : undefined) ??
    DEFAULT_PRODUCTION_BASE_URL;

  if (!rawBaseUrl || typeof rawBaseUrl !== 'string' || rawBaseUrl.trim().length === 0) {
    throw new JobOrcValidationError(
      'JOBORC: Missing baseUrl. Pass `baseUrl` in createJobOrc() or set the `JOBORC_BASE_URL` environment variable.',
      { code: 'JOBORC-VALIDATION-MISSING_BASE_URL' }
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawBaseUrl.trim());
  } catch {
    throw new JobOrcValidationError(`JOBORC: Invalid baseUrl format: "${rawBaseUrl}". Must be a valid absolute URL.`, {
      code: 'JOBORC-VALIDATION-INVALID_BASE_URL',
    });
  }

  // Reject embedded userinfo (ADR-P7-AUTH-009)
  if (parsedUrl.username || parsedUrl.password) {
    throw new JobOrcValidationError('JOBORC: baseUrl must not contain embedded user credentials.', {
      code: 'JOBORC-SECURITY-USERINFO_IN_URL',
    });
  }

  const allowInsecure = opts.allowInsecureHttp ?? false;

  // TLS Check (ADR-P7-AUTH-007)
  if (parsedUrl.protocol === 'http:' && !isLoopbackHostname(parsedUrl.hostname) && !allowInsecure) {
    throw new JobOrcValidationError(
      `JOBORC: Insecure HTTP protocol rejected for non-localhost host "${parsedUrl.hostname}". Use HTTPS or set allowInsecureHttp: true.`,
      { code: 'JOBORC-SECURITY-INSECURE_HTTP' }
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
    throw new JobOrcValidationError('JOBORC: timeoutMs must be a positive integer.', {
      code: 'JOBORC-VALIDATION-INVALID_TIMEOUT',
    });
  }

  const maxRetries = opts.maxTransportRetries ?? opts.maxHttpRetries ?? 3;
  if (maxRetries < 0) {
    throw new JobOrcValidationError('JOBORC: maxTransportRetries must be >= 0.', {
      code: 'JOBORC-VALIDATION-INVALID_RETRIES',
    });
  }

  const autoIdempotencyKey = opts.disableDefaultIdempotencyKey ? false : (opts.autoIdempotencyKey ?? true);

  const fetchImpl = opts.fetch ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new JobOrcValidationError(
      'JOBORC: No valid `fetch` implementation found in environment or configuration.',
      { code: 'JOBORC-CONFIG-MISSING_FETCH' }
    );
  }

  const sanitizedUserAgentSuffix = opts.userAgentSuffix
    ? opts.userAgentSuffix.replace(/[\r\n\t]/g, ' ').trim().slice(0, 128)
    : undefined;

  const resolved: ResolvedJobOrcConfig = Object.freeze({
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
